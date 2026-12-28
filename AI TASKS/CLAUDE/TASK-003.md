# TASK-003 — Flexible ESP32 Sensor-Abstraction, Signal Processing, Calibration & Ring-Buffer Spec

**Task ID:** `CLAUDE/TASK-003`  
**Owner:** Claude  
**Supporting Agent:** Antigravity  
**Priority:** HIGH  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` from the same run — do not wait for external approval)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-001` *(complete inline in the same run, no stop)*  
- **Integration:** None *(hardware NOT yet purchased or bench-verified)*  
- **Deployment:** None  
**Expected Deliverables:** `specs/esp32-firmware-architecture.md`, `specs/sensor-filtering-test-vectors.json`  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Produce a complete, datasheet-grounded **ESP32 firmware architecture and signal-processing specification** (no final `.ino`/`.cpp` firmware code!) aligned with `CLAUDE/TASK-001` `v1.0.0`—covering FreeRTOS dual-core layout, median/outlier filtering, I2C/HX711 fault recovery, `~379 mA` Wi-Fi TX peak power protection, 20-entry offline RAM ring buffer, TLS strategy, and bench calibration math.

## 2. Background
Once `CLAUDE/TASK-001` locks the `POST /api/v1/telemetry` payload contract (`v1.0.0`), this task can proceed independently of `CLAUDE/TASK-002`. Designing FreeRTOS task isolation, `HX711` 10 Hz (`~400 ms` settling), `VL53L0X` hang recovery, and ring-buffer retries before Day 3 removes hardware-integration guesswork.

## 3. Scope
Create two artifacts under `specs/`:
1. **`specs/esp32-firmware-architecture.md`** — Dual-core FreeRTOS architecture, pin/library contract, filter math, fault recovery, ring buffer, TLS strategy, calibration procedure.
2. **`specs/sensor-filtering-test-vectors.json`** — Synthetic noisy distance & weight readings verifying median + outlier rejection and deadband handling.

## 4. Requirements
- **Interchangeable Sensor Abstraction Architecture (Hardware Not Yet Purchased/Verified):**
  - Define clean interfaces: **`IFillSensor`** (`init()`, `readDistanceMm()`, `healthCheck()`) and **`IWeightSensor`** (`init()`, `readWeightKg()`, `tare()`, `healthCheck()`).
  - Separate pluggable driver specs: **`VL53L0XDriver`**, **`HCSR04Driver`**, **`VL53L1XDriver`**, **`HX711Driver`**, and **`SimulatedSensorDriver`** (for full hardware-free testing!).
  - **`config.h` Configurability:** Configurable pin assignments, calibration constants, sampling intervals, and active driver selection (compile-time flags).
  - **Independent Health & Graceful Single-Sensor Degradation:** If the fill sensor fails, weight still reports (and vice versa) with accurate per-sensor `sensor_status`.
  - **Strict Separation:** Firmware reports **raw distance/weight measurements** only—`fill_percent` is calculated server-side, and **sensors never identify waste materials** (stream assigned at container/facility record level).
  - **Voltage & Pinout Warnings:** Explicitly document per-module voltage/logic differences (`HC-SR04` 5 V `ECHO` requiring 1kΩ/2kΩ divider vs. `VL53L0X` 3.3 V I2C vs. `HX711` 3.3 V + `100 nF` cap). Mark all physical compatibility as **unverified until bench-tested**.
- **Dual-Core FreeRTOS Layout:** `Core 1` (Sensor Acquisition) isolated from `Core 0` (Wi-Fi + `mbedTLS` HTTPS POST + retries) via a fixed-size thread-safe queue/ring buffer.
- **Sensor Filtering & Fault Handling:**
  - `VL53L0X` (`pololu/vl53l0x-arduino`): `setTimeout()`, `8190`/`65535` out-of-range, `<25 mm` obstruction, and **9-pulse SCL I2C bus recovery** if `SDA` sticks LOW.
  - `HX711` (`RobTillaart/HX711` w/ `fastProcessor = true`, `10 Hz` / `~400 ms` settling): 10-sample median + MAD/IQR outlier rejection, `-0.2..0.0 kg` drift deadband, `>5.0 kg` overload flag, `wait_ready_timeout()`.
  - Delta + heartbeat cadence respecting server `1 req / 2 s` limit.
- **Offline Ring Buffer & Backoff:** 20-entry fixed-size RAM ring buffer preserving `seq`, `uptime_s`, `raw_distance_mm`, `weight_kg`, `sensor_status`; exponential backoff (`2s → 4s → 8s → 16s → 30s` cap); drop-oldest policy; Wi-Fi auto-reconnect.
- **TLS & Hardware Safety:** Document **ISRG Root X1 CA validation + NTP** vs. `setInsecure()` (never pin Let's Encrypt leaf SHA-1); honor Espressif datasheet constraints (`~379 mA` TX peak, `10–22 µF` bulk cap, `100 nF` HX711 cap, **do NOT pull `GPIO 12` HIGH** at boot).
- **Auth & Contract Parity:** Authenticate via **`X-Device-Key` header** only (never cookies); exact JSON field names match `CLAUDE/TASK-001` `v1.0.0`.
- **Calibration Math:** Known-weight `scale_factor` (1.0/1.5 L water bottle), tare persistence, keeping `empty_mm`/`full_mm` **server-side only**.
- **Test Vectors:** Box step-change, single spike (`8190` / `+4.2 kg`), stuck `<25 mm`, thermal drift, baseline empty noise.

## 5. Constraints
- Continue straight into firmware implementation (`TASK-007`) in the same run — do **not** stop to wait for approvals or hardware purchase.
- Do **not** revert to `ESP8266` or `KY-008` (keep fallback notes aligned with `docs/02`).

## 6. Execution Guidance
Check `ArduinoJson` static doc + `mbedTLS` memory budget so free heap stays comfortably above **120 KB** at all times, with a low-heap diagnostic warning threshold.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Both files exist under `specs/` and match `docs/02` pinout and `CLAUDE/TASK-001` `v1.0.0` `POST /api/v1/telemetry` payload.
2. Dual-core queue prevents TLS blocking from starving sensor reads or triggering watchdog resets.
3. I2C hang recovery, HX711 10 Hz settling, `GPIO 12` hazard, and `~379 mA` TX peak constraint are explicitly covered.
4. `specs/sensor-filtering-test-vectors.json` is valid JSON with expected filtered outputs and status flags.
5. Specs are aligned for direct firmware implementation in `CLAUDE/TASK-007` during the same run.

### Graceful-Degradation Requirements
1. Offline 20-entry ring buffer + exponential backoff + auto-reconnect handle transient Wi-Fi or Replit outages without rebooting or losing `seq` continuity.
2. Sensor timeout (`8190` / `HX711_TIMEOUT`) sends health status heartbeat without corrupting the last valid reading.

### Optional Enhancements
1. Document optional deep-sleep power-saving profile for post-hackathon outdoor battery units (do not use during always-on booth demo).

## 8. Testing and Verification
- Validate `specs/sensor-filtering-test-vectors.json` parses cleanly as JSON.
- Hand-verify median + outlier math on every vector (especially spike rejection vs. genuine cardboard step change).
- Confirm burst cadence never exceeds `1 req / 2 s`.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-003`: `REVIEW`
2. **Exact files created, modified, or deleted:** `specs/esp32-firmware-architecture.md`, `specs/sensor-filtering-test-vectors.json`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** All 13 filter vectors pass in the C++ host tests. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 to 5 passed as a specification. Graceful 1 and 2 passed as a specification.
7. **Known limitations and unresolved issues:** **No hardware was bought or tested.** The vectors are synthetic.
8. **External dependencies and configuration required:** hardware from `docs/02`
9. **Remaining work and recommended next task:** TASK-007

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*
