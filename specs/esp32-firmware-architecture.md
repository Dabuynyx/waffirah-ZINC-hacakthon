# ESP32 firmware architecture for BIN-01

**contract_version:** `"1.0.0"` · **Code:** `firmware/esp32-bin01/` · **Vectors:** `specs/sensor-filtering-test-vectors.json`

> **Hardware status: unverified.** No board or sensor has been bought or bench-tested. Everything here comes from datasheets and `docs/02`.

## 1. What the firmware does

It measures raw distance and raw weight, filters them, and posts them. It does not calculate fill percent, does not know the waste stream, and cannot identify materials. `empty_mm` and `full_mm` exist only on the server.

## 2. Tasks

| Core | Task | Work |
| :-: | :--- | :--- |
| 1 | `sensorTask` | reads both sensors, filters, decides when to send, pushes to the ring buffer |
| 0 | `networkTask` | Wi-Fi, TLS, POST, retry with backoff |

The ring buffer sits between them behind a mutex that is held only while copying one entry. A slow TLS handshake therefore never delays a sensor read. Both tasks feed the watchdog. All network calls have timeouts shorter than the watchdog period.

## 3. Sensor interfaces

```cpp
struct IFillSensor   { virtual bool init(); virtual int   readDistanceMm(); virtual SensorHealth healthCheck(); };
struct IWeightSensor { virtual bool init(); virtual float readWeightKg();   virtual void tare(); virtual SensorHealth healthCheck(); };
```

`config.h` selects `VL53L0XDriver` (default), `VL53L1XDriver`, `HCSR04Driver`, `HX711Driver` or `SimulatedSensorDriver` at compile time. Each sensor has its own health. If one fails, the other keeps reporting and `sensor_status` shows which one is down.

## 4. Pins and power

| Part | Pins | Supply | Notes |
| :--- | :--- | :--- | :--- |
| VL53L0X or VL53L1X | SDA 21, SCL 22 | 3.3 V | I2C address `0x29` |
| HX711 | DT 18, SCK 19 | 3.3 V | 100 nF across VCC and GND at the module, RATE low for 10 Hz |
| HC-SR04 (spare) | TRIG 16, ECHO 17 | 5 V | **ECHO is 5 V.** It needs a 1 kΩ and 2 kΩ divider |

- **Never pull GPIO 12 high at boot.** It switches the flash supply to 1.8 V. Also avoid GPIO 0, 2, 5, 15 and 6 to 11.
- Wi-Fi transmit peaks near 379 mA. Use a 5 V adapter rated for at least 500 mA and a 10 to 22 µF capacitor on the 3.3 V rail.

## 5. Filtering

1. Take 10 samples. Drop values outside the physical range.
2. Fewer than 5 left: the sensor has failed for this cycle.
3. Find the median and the median absolute deviation (MAD). Drop samples further than `max(3 * 1.4826 * MAD, floor)` from the median. The floor is 5 mm for distance and 0.02 kg for weight.
4. The result is the median of what remains.

A single spike is removed. A real step, such as a box dropped in, passes as soon as most of the window has moved.

- Distance: `8190`, `65535` and values above 2000 mm are out of range. A result below 25 mm is still sent. The server treats it as a covered lens.
- Weight: values from -0.2 to 0 kg become 0. Values above 5.0 kg set an overload flag for the local log. The value is sent unchanged.
- HX711 needs about 400 ms to settle at 10 Hz. `wait_ready_timeout()` stops a missing chip from blocking the task.
- **Stuck I2C bus:** if SDA stays low, clock SCL 9 times, send a STOP, restart `Wire`, then initialise the sensor again.

## 6. When to send

- A heartbeat every 4 s.
- Earlier if distance moves by at least 15 mm or weight by at least 0.15 kg.
- Never less than 2.1 s after the previous request. The server allows one request per 2 s.

A 15 mm change is about 5% of the demo bin. The firmware compares distance because it does not know the calibration.

## 7. Offline buffer

A fixed array of 20 entries holds `seq`, `uptime_s`, distance, weight and status. When it is full, the oldest entry is dropped. Failures wait 2, 4, 8, 16, then 30 s. After a success the wait resets and entries drain in order, one every 2.1 s. An entry is removed only after the server answers.

| Answer | Action |
| :--- | :--- |
| 200 | remove, continue |
| 400, 422 | remove. Sending it again cannot succeed |
| 401 | keep, back off, log a key problem |
| 429, 5xx, timeout | keep, back off |

`seq` starts at 1 on each boot. The server recognises a reboot because `uptime_s` went down.

## 8. TLS and memory

- Validate the server against **ISRG Root X1** or Google Trust Services root certificates from `secrets.h`, after setting the clock over NTP. Check which root the final `.replit.app` address uses before flashing.
- `setInsecure()` is a compile-time choice for bench work only. It logs a warning at boot. Never pin a leaf certificate, because it changes every few weeks.
- Authentication is the `X-Device-Key` header. The key is in `secrets.h`, which Git ignores.
- Free heap is sent with each packet. A warning is logged below 120 KB. JSON is built in a fixed 384-byte buffer.

## 9. Calibration

1. Warm up for 10 min.
2. Empty bin on the plate: `tare()`, saved in NVS.
3. Place an unopened 1.5 L bottle: `scale_factor = (raw - raw_empty) / 1.5`.
4. Check 0.5 kg and 2.0 kg within 2%.
5. Measure the empty and full distances and enter them in the admin panel.

## 10. Later

Outdoor battery units could use deep sleep between readings. The booth demo must not.
