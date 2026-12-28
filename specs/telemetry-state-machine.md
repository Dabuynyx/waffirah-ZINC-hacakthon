# Telemetry state machine

**contract_version:** `"1.0.0"` · **Implements:** `docs/03` section 3B · **Code:** `server/stateMachine/engine.ts`

The engine is a pure function. It takes the saved counters, one reading and the container settings, and returns the new counters, one `condition_state`, and the collection decision. The JSON block at the end is executed by `tests/state-machine.test.ts`.

## 1. Two outputs, not one

`condition_state` says what the manager should know first. `collection_required` says whether a truck should come. They are separate because a bin can be both overweight and have a broken distance sensor. In that case the state is `INVALID_READING`, and the weight trigger still sends a truck.

When several conditions hold, the first match wins:

| Order | State | Enter | Leave |
| :-: | :--- | :--- | :--- |
| 1 | `SUSPECTED_DEVICE_FAILURE` | no packet for more than 300 s, or more than 5 invalid packets in a row | next valid packet |
| 2 | `STALE_TELEMETRY` | no packet for more than 30 s (`DELAYED`), more than 90 s (`OFFLINE`) | next packet |
| 3 | `INVALID_READING` | either sensor is not `OK`, or distance is above 2000 mm, or weight is outside -0.2 to 6.0 kg | next valid packet |
| 4 | `SENSOR_OBSTRUCTION` | distance below 25 mm, or a suspicious jump that stays (section 3) | distance is at least 25 mm and the jump has cleared or weight has moved |
| 5 | `POSSIBLE_OVERFLOW` | fill at least 95% for 3 readings in a row, or weight at least `max_weight_kg` | fill below 90% and weight below 95% of the maximum |
| 6 | `CONFLICTING_MEASUREMENTS` | weight falls more than 50% (from at least 0.5 kg) with no pickup in the last 10 min, while fill falls less than 10 points | fill falls 10 points, weight returns to 80%, or a pickup is confirmed |
| 7 | `HIGH_WEIGHT` | weight at least `weight_threshold_kg` | weight at most 90% of the threshold |
| 8 | `HIGH_FILL` | fill at least `fill_threshold_pct` (75) | fill at most the threshold minus 7 (68) |
| 9 | `COLLECTION_REQUIRED` | only a forecast or hygiene trigger is active | trigger clears |
| 10 | `NORMAL` | nothing above | |

Staleness applies to hardware-bound containers only. The weight range limits apply to the 5 kg demo cell only. The simulator has no sensors to fail.

## 2. Collection triggers

| Reason | Rule |
| :--- | :--- |
| `VOLUME` | the `HIGH_FILL` latch is on and the lens is not obstructed or under suspicion |
| `WEIGHT` | the `HIGH_WEIGHT` latch is on |
| `FORECAST` | `eta_hours_to_full <= planning_horizon_hours`, status `OK`, and R² at least 0.8 |
| `HYGIENE` | hours since last pickup is at least `max_hygiene_hours` |

Priority is 1 for overflow, a weight trigger, or fill of at least 90%. It is 2 for volume or hygiene and 3 for forecast only.

**Bulky cardboard is not a fault.** High fill with a small weight gain is `HIGH_FILL`. Obstruction needs a jump of more than 50 points within 5 s **and** a weight change below 0.02 kg **and** a second reading that stays within 5 points. The volume trigger waits for that second reading.

## 3. Suspicious jump

1. A reading jumps more than 50 points within 5 s and weight moves less than 0.02 kg. The engine marks it as a suspect and holds the volume trigger.
2. The next reading stays within 5 points and weight is still unchanged: `SENSOR_OBSTRUCTION`.
3. If weight moves by 0.02 kg or more, or fill drops back, the suspicion clears.

## 4. Packet rules

- `fill_percent = clamp((empty_mm - raw_distance_mm) / (empty_mm - full_mm) * 100, 0, 100)`, computed on the server only.
- `weight_kg = raw - tare_offset_kg`. Values from -0.2 to 0 become 0 (`DRIFT_CLAMPED`). Values above 5.0 are kept and flagged `OVERLOAD_WARNING`.
- An invalid sensor never overwrites its last valid value. The other sensor keeps updating.
- A packet with `seq <= last_seq` is rejected with `422 REPLAYED_SEQUENCE`, unless `uptime_s < last_uptime_s`, which means the board rebooted. Then the new `seq` is accepted as is.
- `received_at` is set by the server. The device clock is never used.
- A pickup confirmation never changes a hardware reading. For 10 minutes afterwards the container is left out of routing, which gives the crew time to empty it.

## 5. Route recalculation

A new container needing collection starts an automatic recalculation, at most once every 15 s. A container that stops needing collection does not. A manual request always runs.

## 6. Diagram

```mermaid
stateDiagram-v2
  [*] --> NORMAL
  NORMAL --> HIGH_FILL: fill >= 75
  HIGH_FILL --> NORMAL: fill <= 68
  NORMAL --> HIGH_WEIGHT: weight >= threshold
  HIGH_WEIGHT --> NORMAL: weight <= 90% of threshold
  NORMAL --> COLLECTION_REQUIRED: forecast or hygiene
  HIGH_FILL --> POSSIBLE_OVERFLOW: fill >= 95 x3
  HIGH_WEIGHT --> POSSIBLE_OVERFLOW: weight >= max
  NORMAL --> SENSOR_OBSTRUCTION: under 25 mm or pinned jump
  NORMAL --> INVALID_READING: sensor fault
  NORMAL --> CONFLICTING_MEASUREMENTS: weight halves, fill stays
  INVALID_READING --> SUSPECTED_DEVICE_FAILURE: more than 5 in a row
  NORMAL --> STALE_TELEMETRY: silent over 30 s
  STALE_TELEMETRY --> SUSPECTED_DEVICE_FAILURE: silent over 300 s
  STALE_TELEMETRY --> NORMAL: packet arrives
```

## 7. Executable vectors

Settings for all vectors: `empty_mm 400`, `full_mm 60`, `fill_threshold_pct 75`, `weight_threshold_kg 1.5`, `max_weight_kg 5`, `max_hygiene_hours 72`, last pickup 1 h before `t` 0. `t` is seconds. `d` is distance in mm, `w` is weight in kg. `tof` and `cell` default to `OK`. A step without `d` and `w` is a clock check with no packet.

```json
[
  {"name":"empty bin is normal","steps":[{"t":0,"d":400,"w":0.0}],"expect":{"state":"NORMAL","collect":false,"fill":0}},
  {"name":"bulky cardboard is HIGH_FILL, not a fault","steps":[{"t":0,"d":395,"w":0.0},{"t":4,"d":135,"w":0.15},{"t":8,"d":135,"w":0.15}],"expect":{"state":"HIGH_FILL","collect":true,"reasons":["VOLUME"],"confidence":"HIGH"}},
  {"name":"dense waste triggers on weight at low fill","steps":[{"t":0,"d":395,"w":0.0},{"t":4,"d":290,"w":2.0}],"expect":{"state":"HIGH_WEIGHT","collect":true,"reasons":["WEIGHT"]}},
  {"name":"fill hysteresis holds at 70 percent","steps":[{"t":0,"d":230,"w":0.1},{"t":4,"d":140,"w":0.3},{"t":8,"d":162,"w":0.3}],"expect":{"state":"HIGH_FILL","collect":true}},
  {"name":"fill hysteresis releases at 68 percent","steps":[{"t":0,"d":230,"w":0.1},{"t":4,"d":140,"w":0.3},{"t":8,"d":169,"w":0.3}],"expect":{"state":"NORMAL","collect":false}},
  {"name":"two readings at 97 percent are not yet overflow","steps":[{"t":0,"d":130,"w":0.4},{"t":4,"d":70,"w":0.5},{"t":8,"d":70,"w":0.5}],"expect":{"state":"HIGH_FILL","collect":true}},
  {"name":"three readings at 97 percent are overflow","steps":[{"t":0,"d":130,"w":0.4},{"t":4,"d":70,"w":0.5},{"t":8,"d":70,"w":0.5},{"t":12,"d":70,"w":0.5}],"expect":{"state":"POSSIBLE_OVERFLOW","collect":true,"priority":1}},
  {"name":"covered lens never sends a truck","steps":[{"t":0,"d":395,"w":0.1},{"t":4,"d":12,"w":0.1}],"expect":{"state":"SENSOR_OBSTRUCTION","collect":false}},
  {"name":"pinned jump without weight is obstruction","steps":[{"t":0,"d":395,"w":0.1},{"t":4,"d":80,"w":0.1},{"t":8,"d":80,"w":0.1}],"expect":{"state":"SENSOR_OBSTRUCTION","collect":false}},
  {"name":"jump that springs back clears itself","steps":[{"t":0,"d":395,"w":0.1},{"t":4,"d":80,"w":0.1},{"t":8,"d":390,"w":0.1}],"expect":{"state":"NORMAL","collect":false}},
  {"name":"out of range distance keeps last valid fill","steps":[{"t":0,"d":230,"w":0.2},{"t":4,"d":8190,"w":0.2,"tof":"TOF_TIMEOUT"}],"expect":{"state":"INVALID_READING","collect":false,"fill":50,"confidence":"LOW"}},
  {"name":"broken lens does not hide a heavy bin","steps":[{"t":0,"d":230,"w":0.2},{"t":4,"d":8190,"w":2.1,"tof":"TOF_TIMEOUT"}],"expect":{"state":"INVALID_READING","collect":true,"reasons":["WEIGHT"]}},
  {"name":"six invalid packets suggest a dead device","steps":[{"t":0,"d":230,"w":0.2},{"t":4,"d":8190,"w":0.2},{"t":8,"d":8190,"w":0.2},{"t":12,"d":8190,"w":0.2},{"t":16,"d":8190,"w":0.2},{"t":20,"d":8190,"w":0.2},{"t":24,"d":8190,"w":0.2}],"expect":{"state":"SUSPECTED_DEVICE_FAILURE","collect":false}},
  {"name":"silent for 45 s is delayed","steps":[{"t":0,"d":230,"w":0.2},{"t":45}],"expect":{"state":"STALE_TELEMETRY","health":"DELAYED","confidence":"LOW"}},
  {"name":"silent for 120 s is offline","steps":[{"t":0,"d":230,"w":0.2},{"t":120}],"expect":{"state":"STALE_TELEMETRY","health":"OFFLINE"}},
  {"name":"silent for 301 s is suspected failure","steps":[{"t":0,"d":230,"w":0.2},{"t":301}],"expect":{"state":"SUSPECTED_DEVICE_FAILURE","health":"OFFLINE"}},
  {"name":"packet after silence recovers","steps":[{"t":0,"d":230,"w":0.2},{"t":120},{"t":124,"d":230,"w":0.2}],"expect":{"state":"NORMAL","health":"ONLINE"}},
  {"name":"weight vanishes while fill stays","steps":[{"t":0,"d":230,"w":1.2},{"t":4,"d":230,"w":0.3}],"expect":{"state":"CONFLICTING_MEASUREMENTS","collect":false,"confidence":"MEDIUM"}},
  {"name":"small negative drift is zero","steps":[{"t":0,"d":400,"w":-0.12}],"expect":{"state":"NORMAL","collect":false,"weight":0}},
  {"name":"weight at the maximum is overflow at once","steps":[{"t":0,"d":300,"w":0.2},{"t":4,"d":250,"w":5.2}],"expect":{"state":"POSSIBLE_OVERFLOW","collect":true,"priority":1}}
]
```
