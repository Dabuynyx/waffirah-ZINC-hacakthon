# TASK-007 — Pluggable ESP32 Dual-Sensor Firmware Implementation (`IFillSensor`/`IWeightSensor` + Sim Mode)

**Task ID:** `CLAUDE/TASK-007`  
**Owner:** Claude *(Primary Builder)*  
**Supporting Agent:** Antigravity *(Bench Testing Oversight & Review)*  
**Priority:** HIGH  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` & `TASK-003` from the same run)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-003` *(same run — do **NOT** wait for hardware purchase or Day 1 gate; build pluggable drivers + `SimulatedSensorDriver` + host unit tests immediately)*  
- **Integration:** Local Hardware Purchase Confirmed + Physical Bench Validation (`docs/02`) + `REPLIT/TASK-002` (`Reserved VM` URL)  
- **Deployment:** Venue 2.4 GHz Hotspot Soak Test (Day 13)  
**Expected Deliverables:** PlatformIO/Arduino ESP32 firmware with `IFillSensor`/`IWeightSensor` abstraction, pluggable drivers (`VL53L0X`, `HC-SR04`, `VL53L1X`, `HX711`, `SimulatedSensorDriver`), `config.h`, dual-core FreeRTOS, 20-entry ring buffer, host unit tests, and bench calibration guide  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Implement the **ESP32 dual-sensor prototype firmware** on branch `claude/task-007-esp32-firmware` matching `CLAUDE/TASK-003` and `CLAUDE/TASK-001` (`v1.0.0`) so physical container `BIN-01` streams reliable, filtered distance + weight telemetry over HTTPS to Replit `Reserved VM`.

## 2. Background
This task executes Days 3–4 of the 14-day roadmap **only after** hardware is purchased in Amman and Hackathon Day 1 begins. Building it directly from Claude's `TASK-003` spec ensures dual-core isolation, I2C hang recovery, HX711 10 Hz stability, and offline ring-buffer resilience.

## 3. Scope
- **Pluggable Sensor Abstraction:** Implement `IFillSensor` and `IWeightSensor` interfaces, separate driver files (`VL53L0XDriver`, `HCSR04Driver`, `VL53L1XDriver`, `HX711Driver`, **`SimulatedSensorDriver`**), and `config.h` for pin assignments, calibration values, and sampling intervals.
- **Graceful Single-Sensor Health:** Independent sensor health checks so if one sensor fails, the other continues reporting accurately.
- **Do NOT describe hardware as verified** until physically bench-tested with purchased components (explicitly distinguish `SimulatedSensorDriver` host tests from physical bench tests!).
- **ESP32 firmware project** (`firmware/esp32-bin01/`, PlatformIO or Arduino structure) using `RobTillaart/HX711` (`fastProcessor = true`, 10 Hz), `pololu/vl53l0x-arduino`, and `bblanchon/ArduinoJson`.
- Dual-core FreeRTOS tasks (`Core 1` sensor acquisition; `Core 0` Wi-Fi + `mbedTLS` HTTPS POST).
- 10-sample median + MAD/IQR outlier filter, I2C 9-pulse SCL recovery, `<25 mm` obstruction detection, `8190`/`65535` range guards, `-0.2..0.0 kg` deadband, `>5.0 kg` overload flag.
- 20-entry static RAM ring buffer (`seq`, `uptime_s`, exponential backoff `2→4→8→16→30 s`, drop-oldest).
- Exact `X-Device-Key` HTTPS POST matching `CLAUDE/TASK-001` `v1.0.0` (never hardcode Wi-Fi credentials or keys in Git — use ignored `secrets.h` + committed `secrets.h.example`!).
- Host-runnable unit tests verifying filter math against `specs/sensor-filtering-test-vectors.json`.

## 4. Requirements
- Match pinout in `docs/02` (`VL53L0X`: `GPIO 21/22`; `HX711`: `GPIO 18/19`; **avoid `GPIO 12`** strapping pin!).
- Respect `1 req / 2 s` backend rate limit (heartbeat every 4–5 s; delta trigger ≥5% / ≥0.15 kg).
- Log `ESP.getFreeHeap()` and flag warning if `<120 KB`.
- Keep `empty_mm` / `full_mm` **server-side only** (firmware sends `raw_distance_mm`!).
- Zero real secrets committed to Git.

## 5. Constraints
- Proceed directly in the same continuous run (single branch e.g. `claude/full-build-v1` or `claude/task-007-esp32-firmware`) using `SimulatedSensorDriver` and host tests — do **NOT** wait for hardware purchase.
- **Honesty rule:** Never claim physical hardware tests passed until flashed and verified on the actual ESP32 + sensors + demo bin!

## 6. Execution Guidance
Keep filter/ring-buffer logic in pure C++ headers with zero Arduino globals so host-side tests (`g++` / PlatformIO native) run cleanly before flashing onto hardware.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Compiles cleanly for `esp32dev` (with pinned libraries from `docs/07`).
2. Host-runnable filter & ring-buffer tests pass all vectors in `specs/sensor-filtering-test-vectors.json`.
3. `secrets.h.example` provided; zero real credentials in Git.
4. Payload matches `CLAUDE/TASK-001` `v1.0.0` exactly (`X-Device-Key` header, `raw_distance_mm`, `seq`, `uptime_s`, `rssi_dbm`, `free_heap_bytes`, `sensor_status`).

### Graceful-Degradation Requirements
1. Disconnecting Wi-Fi/Replit queues up to 20 readings in RAM ring buffer and drains cleanly on reconnect without rebooting.
2. Disconnecting `VL53L0X` or `HX711` sends fault health status without hanging the watchdog or crashing FreeRTOS.

### Optional Enhancements
1. Onboard LED blink indicator when `POST /api/v1/telemetry` returns `trigger_collection: true`.

## 8. Testing and Verification
- Run host-side unit tests for filter & ring buffer (always required).
- When hardware arrives (Days 3–4): run 30-min HTTPS soak test to Replit `Reserved VM`, confirm flat free heap, test 60 s hotspot drop/reconnect, calibrate with 1.0/1.5 L water bottle. Explicitly state whether tests were *host-simulated* or *physical hardware*.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-007`: `REVIEW`
2. **Exact files created, modified, or deleted:** `firmware/esp32-bin01/`, `tests/firmware-contract.test.ts`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `bb8f103`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** Host tests in `gcc:13` with address and undefined-behaviour checks: 101 of 101 passed. The C++ payloads pass the server's own validation. ESP32 compile: all four sensor configurations build with PlatformIO at `43c0494` (flash 73% at most, RAM 15%). The first attempt failed on a missing include, now fixed. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. All 158 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 passed (compile only, not run on a board). Must-Pass 2 to 4 passed. Graceful 1 and 2 were checked in host logic only. The LED indicator is written and untested.
7. **Known limitations and unresolved issues:** **Nothing ran on a real ESP32, sensor or load cell.** The 30-minute soak, Wi-Fi drop and calibration tests are open. The server cannot tell the `esp32dev-sim` build from real readings, so never use it in a demo.
8. **External dependencies and configuration required:** ESP32, VL53L0X, HX711, 5 kg load cell, `secrets.h`
9. **Remaining work and recommended next task:** Bench test with real hardware

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*
