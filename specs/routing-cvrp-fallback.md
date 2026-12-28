# Waste-segregated routing and offline fallback

**contract_version:** `"1.0.0"` · **Code:** `server/routing/` · **Fixtures:** `specs/routing-test-fixtures.json`

## 1. Why segregation is enforced outside VROOM

VROOM checks only that a vehicle has the skills a job needs. A van with both cardboard and plastic skills can be given both on one trip, and its capacity is one shared pool. VROOM has no concept of physically separate compartments. So WAFFIRHA separates streams before solving and checks the result again afterwards.

## 2. Pipeline, identical for both solvers

1. **Eligibility gate.** A vehicle needs to be available and have an assigned driver. Its load on board reduces the remaining capacity. A `SINGLE_STREAM` vehicle carrying a load is locked to that stream until it unloads. A `MULTI_COMPARTMENT_VERIFIED` vehicle offers only its verified compartments.
2. **Partition.**
   - Verified multi-compartment vehicles take jobs for their compartments first.
   - Each remaining stream then gets one unused single-stream vehicle, most urgent stream first. The vehicle that supports the fewest other waiting streams is chosen, then the lowest ID.
   - Jobs that do not fit move on to another compatible vehicle if one is free.
3. **Solve** each vehicle group with `ORS_VROOM` (3 s budget) or `CACHED_2OPT`.
4. **Validate** every route with `validateRouteCompatibility()`. Any violation returns `422` and nothing is saved.
5. **Save** all routes in one transaction. Jobs without a vehicle are returned as `unassigned` with a reason, and are never hidden.

A vehicle that has already collected stops keeps them. They stay at the front of the new route, and only the rest is solved again, starting from the last collected stop.

## 3. `validateRouteCompatibility(vehicle, jobs)`

Returns `{ valid, violations: [{ code, message, container_id?, compartment_id? }] }`.

| Code | Rule |
| :--- | :--- |
| `UNSUPPORTED_STREAM` | the vehicle does not list the stream |
| `MIXED_STREAMS_SINGLE_COMPARTMENT` | more than one stream, including the load on board, on a `SINGLE_STREAM` vehicle |
| `UNVERIFIED_COMPARTMENT` | a multi-compartment vehicle has no compartment for the stream, or it is not verified |
| `COMPARTMENT_VOLUME_EXCEEDED`, `COMPARTMENT_WEIGHT_EXCEEDED` | one compartment is over its own limit, even if the truck has space elsewhere |
| `VEHICLE_VOLUME_EXCEEDED`, `VEHICLE_WEIGHT_EXCEEDED` | the total is over the vehicle limit |

There is no warning-only mode.

## 4. Load estimates and integer scaling

- `volume_l = fill_percent / 100 * capacity_liters`
- With a valid load cell, weight is the measured value. Without one, `weight_kg = fill_percent / 100 * capacity_liters * density`, flagged `weight_is_estimated`.
- Default densities in kg per litre, modeled: `ORGANIC 0.25`, `CARDBOARD 0.05`, `PLASTIC_METAL 0.035`, `GENERAL 0.16`.
- VROOM takes integers only. Volume is sent in decilitres and weight in grams. Amounts round up and capacities round down, so `0.42 kg` becomes `420` and a route can never be rounded into an overload.
- A verified multi-compartment vehicle sends two capacity slots per compartment. A job fills only the slots of its own compartment, so VROOM cannot borrow space from another one.

## 5. `CACHED_2OPT`

```text
for each vehicle group, in ID order:
  take jobs by (priority, container_id) while they fit; the rest are left over
  order them by nearest neighbour on the cached road distance, ties by container_id
  repeat: reverse any segment that shortens the full depot-to-depot tour
          (the matrix is asymmetric, so recompute the whole tour)
  until nothing improves
  join the cached road polylines leg by leg
```

The result is the same every time for the same input. A leg with no cached polyline is marked `DEGRADED_GEOMETRY`, its `polyline` is `null`, and the map shows a gap notice instead of a straight line. If a matrix cell is missing, the request fails with `503 ROAD_MATRIX_MISSING`. A straight-line distance is never used.

## 6. Falling back

A missing key, timeout, non-200 response, malformed result, or a job that ORS leaves out all switch the whole run to `CACHED_2OPT`. The 3 s budget covers all ORS calls in the run together, so a fallback finishes in under 3.5 s.

## 7. Fixed and optimized comparison

| | Fixed baseline | WAFFIRHA plan |
| :--- | :--- | :--- |
| Label | Static Fixed Schedule (Modeled Baseline) | WAFFIRHA Dynamic Plan (Modeled Estimate) |
| Stops | all containers, in container ID order | only containers that need collection |
| Matrix, depot, vehicles, 4 min per stop | same | same |
| Stream separation | same | same |

Part of the saving comes from skipping bins and part from better ordering. `baseline_best_order_km` reports the baseline distance after 2-opt, so the two effects can be told apart. Containers that needed collection but had no vehicle are listed in `unserved_container_ids`, so an incomplete plan cannot look like a saving.

## 8. After the hackathon

If demand exceeds the fleet, a vehicle can return to the depot, unload, and start a second trip. Each trip is validated on its own. This is not implemented.
