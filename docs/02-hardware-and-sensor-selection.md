# 02 — Hardware & Sensor Selection Analysis

> **Status:** Purchasing & Architecture Decision Document (Research Only — No Hardware Purchased or Programmed).  
> **Local Market Basis:** Amman retail electronics listings reviewed from **MikroElectron** (Queen Rania St), **Waslleh**, and **Abela Electronics** (Accessed `2026-12-26`). Retail single-unit prices in JOD fluctuate with stock.

> [!IMPORTANT]
> **Critical Measurement Boundary (Engineering Correction):**  
> Weight (`HX711 + Load Cell`) and distance (`VL53L0X` / `HC-SR04`) sensors **DO NOT identify waste materials** (plastic vs. cardboard vs. organic). They measure **force/mass** and **single-point surface distance** only. Waste categories are assigned at the **container/facility record level** (see [03 — System Architecture & Measurement Validation](03-system-architecture-and-iot-protocol.md)).

---

## Executive Decision (Single Primary Recommendation)

> [!TIP]
> **Recommended Hackathon Prototype Configuration:**  
> **`ESP32 DevKit (38-pin)` + `VL53L0X (GY-VL53L0XV2 I2C)` + `5 kg Straight-Bar Load Cell & HX711`**  
> Mounted on a **35–45 cm indoor rigid plastic demo bin** fitted with a **white/light-colored liner**, powered by a **5 V USB wall adapter**, with **1× `HC-SR04` + 1kΩ/2kΩ resistors** kept on standby as a ~2 JOD backup.

This document delivers all **16 required hardware selection, electrical, mechanical, assembly, calibration, and troubleshooting specifications**.

---

## 1. Comprehensive Candidate Sensor Comparison Table

| Candidate Sensor | What It Measures | Range & Practical Accuracy | Voltage & Logic Levels | Power Draw (Typical) | Interface & GPIOs | ESP Compatibility | Supporting Parts Needed | Environment & Surface Limits | Calibration & Failure Modes | Amman Retail Price (JOD, Working Est.) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **5 kg Straight-Bar Load Cell + HX711** | **Force / Mass** (strain-gauge bridge + 24-bit ADC) | 0–5 kg; ~1–5 g resolution *(keep total load incl. bin ≤3.5–4.0 kg to limit creep)* | HX711 rated 2.7–5.5 V; **best at 3.3 V w/ 100 nF decoupling cap** (or SparkFun split 5 V AVDD / 3.3 V DVDD) | ~1.5 mA active; <1 µA sleep | 2 digital pins (`DT`, `SCK`) | Good on ESP32/ESP8266 **with** `RobTillaart/HX711` `fastProcessor` + 10 Hz mode | **2× rigid mounting plates + M4/M5 bolts + spacers** (Z-cantilever); 100 nF ceramic cap | Immune to dust, light, and black bags. Sensitive to **uneven floors, off-center loads, vibration, moisture on bare adhesive, and impact overloads**. | Tare + known-weight factor; **thermal zero drift & creep**; #1 failure = plates touching (mechanical bypass). | **~6.00–15.00 JOD** *(HX711: 2.75–3.00; 5 kg cell: ~3.50–5.00; bundled kit up to 15.00 at MikroElectron)* |
| **HC-SR04 Ultrasonic** | **Surface Distance** (40 kHz acoustic echo) | 2–400 cm (±3 mm ideal; ±1–2 cm in bins) | **5 V ONLY** (`ECHO` outputs **5 V!**) | ~15 mA active burst | 2 digital pins (`TRIG`, `ECHO`) | **Danger:** `ECHO` **damages 3.3 V ESP pins** without a voltage divider! | **1kΩ + 2kΩ resistor divider** on `ECHO`; rigid lid mount | **Immune to sunlight & black bags.** Wide **15–30° cone** bounces off narrow demo-bin walls. Soft foam/fabric absorbs echoes. | Minor temp drift; fails on angled soft trash or narrow bins (<30 cm wide). | **1.90–2.50 JOD** *(MikroElectron)* |
| **JSN-SR04T** *(Research Addition)* | **Surface Distance** (waterproof acoustic probe) | **25–450 cm** *(20–25 cm blind zone!)* | 3.0–5.5 V *(level-shift `ECHO` if powered at 5 V)* | ~8–30 mA burst | 2 digital pins (`TRIG`, `ECHO`) | Good (verify `ECHO` voltage) | Cable gland; divider if 5 V | **Best for outdoor 1.2 m dumpsters** (IP65/67 probe). **UNSUITABLE for 35–45 cm demo bin** due to blind zone! | Blind zone outputs bogus values when waste enters top 25 cm. | **~9.00 JOD** *(Abela Electronics)* |
| **KY-008 Laser + Receiver** | **Binary Beam-Break** (Full / Not Full only) | Line-of-sight across bin | **5 V** transmitter | ~30 mA continuous (650 nm, 5 mW) | 1 digital input | Poor practical value | Opposite-wall optical mount | **Fails in bright ambient light**, single paper corner triggers "100% FULL", bump breaks alignment. **5 mW Class 3R eye hazard** near judges! | No continuous % fill; constant misalignment. | **~2.50–3.00 JOD** *(REJECTED)* |
| **VL53L0X (`GY-VL53L0XV2`)** | **Surface Distance** (940 nm VCSEL Laser ToF, DS11555) | **1.2 m** default/high-accuracy; **2 m** long-range (dark); **±3%** accuracy, **1 mm** resolution | Bare chip **2.6–3.5 V (2.8 V nom.)**; breakout has **LDO + I2C level shifter (2.8–5 V safe!)** | ~19 mA ranging; ~5 µA standby | **I2C** (`SDA`, `SCL`, `0x29`) | **Excellent** (native 3.3 V safe) | Flat lid mount; **white/light liner** for demo | **~25° FOV** avoids narrow bin walls; internal 940 nm IR filters aid ambient immunity. **Still limited:** matte black bags reduce max range & direct sun adds IR noise; dust/moisture on lens locks reading to `0 mm`. | Server-side `empty_mm`/`full_mm` calibration; fails on dirty lens or direct glare. | **4.75–6.00 JOD** *(Waslleh / Abela)* — **AVOID `GY-53` serial variant (13.90 JOD at MikroElectron)!** |
| **VL53L1X** | **Surface Distance** (next-gen 940 nm Laser ToF) | 4–400 cm; configurable narrow ROI | Breakout 3.3–5 V w/ LDO & level shifter | ~16–20 mA ranging | **I2C** (`SDA`, `SCL`, `0x29`) | **Excellent** | Same as VL53L0X | Better ambient IR filtering & dark-target handling than VL53L0X; still affected by direct desert sun and lens grime. | Overkill for 40 cm demo bin; strong for deep (1–2 m) **indoor** commercial bins. | **13.50 JOD** *(MikroElectron)* |

---

## 2. Best Single-Sensor, Dual-Sensor & Overall Configurations

1. **Best Single-Sensor Configuration:** **`VL53L0X (GY-VL53L0XV2)`** (~4.75–6.00 JOD) for an indoor tabletop bin (narrow beam, native 3.3 V I2C, zero level-shifting). *Runner-up if outdoor/black bags/wide bin ≥35 cm:* `HC-SR04` + 1kΩ/2kΩ divider.
2. **Best Dual-Sensor Configuration:** **`VL53L0X (GY-VL53L0XV2) + 5 kg Straight-Bar Load Cell & HX711`**. Zero functional overlap (distance vs. mass) and zero bus conflict (I2C vs. 2 digital pins).
3. **Best Overall Hackathon Configuration (Primary Recommendation):** **`ESP32 DevKit (38-pin)` + `VL53L0X (GY-VL53L0XV2)` + `5 kg Straight-Bar Load Cell & HX711`** on a 35–45 cm indoor bin with a white liner, powered by a 5 V USB wall adapter, with 1× `HC-SR04` + resistors as a ~2 JOD spare.
   - *Why dual-sensor justifies the extra ~7 JOD:* It lets us live-demo **volume-triggered pickup** (bulky cardboard box inside a `CARDBOARD`-assigned bin) AND **weight-triggered pickup** (dense 2 L water bottle inside an `ORGANIC`-assigned bin) without claiming the sensors identify material composition!

---

## 3. Recommended Microcontroller (`ESP32` vs. `ESP8266`)

| Criterion | **ESP32 DevKit (38-pin)** *(RECOMMENDED)* | **ESP8266 (NodeMCU / D1 Mini)** *(Fallback Only)* |
| :--- | :--- | :--- |
| **Free Heap After Wi-Fi** | **~200–300 KB** (520 KB SRAM total) | **~35–45 KB** (~80 KB total) |
| **HTTPS / TLS to Replit** | **`mbedTLS` + hardware crypto** — stable | `BearSSL` consumes **~28 KB** → **frequent OOM crashes** |
| **CPU** | Dual-core 240 MHz FreeRTOS | Single-core 80/160 MHz |
| **Safe GPIOs** | **~18 safe pins** | **~4–5 safe pins** (`GPIO 0, 2, 15, 16` boot traps) |
| **Wi-Fi Band** | **2.4 GHz ONLY** *(no 5 GHz, no captive portals)* | **2.4 GHz ONLY** |
| **Amman Retail Price** | **3.50–5.00 JOD** | **3.00–5.50 JOD** |

**Exact Recommended Variants:** `ESP32-WROOM-32 DevKit (38-pin, USB-C or Micro-USB, CP2102 or CH340)` + `GY-VL53L0XV2` (I2C) + `5 kg Straight-Bar Load Cell (YZC-133 style)` + `HX711 24-bit ADC breakout`.

---

## 4. Mechanical Integration & Practical No-Solder Assembly

### Load Cell Mechanics (Critical Realities)
- **Single vs. 4-Point Load Cell:** A single straight-bar (single-point) 5 kg load cell **is sufficient** for a small tabletop demo bin (≤25 cm base) *provided* it is rigidly bolted in a **Z-cantilever** between two stiff plates (top platform + bottom base) with **3–5 mm spacers** so the top and bottom plates **never touch**. For full-size commercial bins (>60 L), 4× half-bridge load cells in a Wheatstone bridge are required.
- **Bin's Own Weight:** A 35–45 cm plastic bin + top plate weighs **~0.6–1.0 kg**. Because the 5 kg cell's safe linear range is ~3.5–4.0 kg (70–80% of rated capacity to minimize creep), you retain **~2.5–3.0 kg of usable demo payload**—plenty for a 2.0 L water bottle! Tare the empty bin+plate weight at startup.
- **Off-Center Waste:** Single-point bar cells are internally compensated for mild eccentric loads, *but* heavy items shoved hard against one corner of a wide flexible plate can still shift readings by **±5–15%**. Keep the top plate rigid (acrylic/MDF) and roughly match the bin base footprint.
- **Distance Sensor Mounting & Protection:** Mount `VL53L0X` flush and strictly level under the lid/rim pointing straight down, recessed inside a short matte-black hood to block venue spotlights. Peel off any protective film on the tiny optical window. Keep ESP32/HX711/breadboard in a small dry plastic project box underneath the base plate away from spills.

### No-Solder / Practical Assembly Options
- **Zero-Solder Path:** Buy `ESP32`, `HX711`, and `GY-VL53L0XV2` **with header pins already soldered** (verify in-store on Queen Rania St!). Use a **mini breadboard + female-to-male / female-to-female Dupont jumper wires** for all MCU/sensor connections.
- **Load Cell Wires:** Straight-bar load cells usually ship with **4 bare tinned wires** (Red, Black, Green, White). If your `HX711` board does **not** have screw terminals, either ask the shop to solder a 4-pin header/terminal block (~0.50 JOD) or use **Wago / screw terminal blocks**—never twist bare wires loosely onto `HX711` pads (microvolt signals will jump wildly!).
- **Power-Bank Compatibility Warning:** Many modern USB power banks **auto-shutoff** when current draw drops below ~50–100 mA. Use a **5 V USB wall adapter** at the booth; if using a power bank, test it continuously for 30 minutes beforehand.

---

## 5. Complete Amman Shopping List & Honest BOM (JOD)

| Item | Exact Spec | Amman Store | Est. Price (JOD) |
| :--- | :--- | :--- | :---: |
| **Microcontroller** | ESP32 DevKit 38-pin (pre-soldered headers) | MikroElectron / Waslleh | 4.00 – 5.00 |
| **Fill-Level Sensor** | **`GY-VL53L0XV2`** I2C Breakout *(NOT `GY-53`!)* | Waslleh / Abela | 4.75 – 6.00 |
| **Weight Sensor** | 5 kg Straight-Bar Load Cell *(buy bare if kit is 15 JOD)* | MikroElectron / Abela | 3.50 – 5.00 |
| **Weight Amplifier** | HX711 24-bit ADC Breakout (pre-soldered headers) | MikroElectron | 2.75 – 3.00 |
| **Wires & Breadboard** | Dupont jumpers (M–F, F–F) + mini breadboard | MikroElectron | 1.50 – 2.50 |
| **Passives & Terminals** | 1× 100 nF ceramic cap + 1kΩ & 2kΩ resistors + 4-pos screw terminal | MikroElectron | 0.50 |
| **Cantilever Mount** | 2× stiff wood/acrylic plates + M4/M5 bolts, nuts & spacers | Local hardware shop | 2.00 – 4.00 |
| **Demo Bin + Liner** | 35–45 cm rigid plastic indoor bin + white liner | Local home store | 3.00 – 5.00 |
| **Backup Sensor** | 1× `HC-SR04` Ultrasonic *(emergency spare)* | MikroElectron | 1.90 – 2.50 |
| **Power Supply** | Existing 5 V USB wall charger + data USB cable | Reused | 0.00 |
| **Total Prototype BOM** | *Electronics only: ~17.00–22.00 JOD* | *Full bench prototype* | **~22.00 – 31.00 JOD** |
| **Outdoor Production BOM** | *IP67 + waterproof ultrasonic/radar + NB-IoT/LoRaWAN + Li-SOCl₂ battery @ 100+ units (no load cell)* | *Engineering Estimate* | **~38.00 – 68.00 JOD** |

---

## 6. Complete Pin-to-Pin Wiring Table & Power Requirements (`ESP32 38-Pin`)

```mermaid
flowchart LR
    PSU["5V USB Wall Adapter"] -->|USB| ESP["ESP32 DevKit (38-pin)"]
    ESP -->|"3V3, GND, GPIO21 SDA, GPIO22 SCL"| TOF["VL53L0X (GY-VL53L0XV2)"]
    ESP -->|"3V3, GND (+100nF Cap), GPIO18 DT, GPIO19 SCK"| HX["HX711 (10 Hz Mode)"]
    LC["5kg Load Cell"] -->|"Red E+, Black E-, Green A+, White A-"| HX
    ESP -.->|"Backup: VIN 5V, GPIO16 TRIG, GPIO17 ECHO via 1k/2k Divider"| US["HC-SR04 Spare"]
```

| Module | Pin | Connects To (`ESP32`) | Voltage / Electrical Notes |
| :--- | :--- | :--- | :--- |
| **`VL53L0X`** | `VIN` / `GND` | `3V3` / `GND` | Shared 3.3 V rail & common ground (~19 mA) |
| **`VL53L0X`** | `SDA` / `SCL` | `GPIO 21` / `GPIO 22` | Hardware I2C (onboard breakout pull-ups included) |
| **`HX711`** | `VCC` / `GND` | `3V3` / `GND` | **Add 100 nF ceramic cap across `VCC–GND` at HX711 pins** (~1.5 mA) |
| **`HX711`** | `DT` / `SCK` | `GPIO 18` / `GPIO 19` | Pull `RATE` LOW = **10 Hz** (**~400 ms settling** vs. ~50 ms at 80 Hz); `PD_SCK` high >60 µs enters power-down (0.3 µA AVDD / 0.2 µA DVDD). `AVDD`/`DVDD`: **2.6–5.5 V** (Avia datasheet). |
| **Load Cell** | `Red/Blk` & `Grn/Wht` | HX711 `E+/E-` & `A+/A-` | Verify ~1 kΩ across E+/E- with multimeter |
| **Spare `HC-SR04`** | `VCC/GND`, `TRIG`, `ECHO` | `VIN (5V)/GND`, `GPIO 16`, **1kΩ→`GPIO 17`←2kΩ→`GND`** | Divider drops 5 V echo to **3.33 V** |

**Peak Power Budget (Verified — Espressif ESP32-WROOM-32 Datasheet):** `802.11b 1 Mbps` averages **~239 mA** and **peaks up to ~379 mA** (`802.11g`: ~276 mA peak; `802.11n`: ~258 mA peak) + `VL53L0X` (~19 mA) + `HX711` (~1.5 mA) = **~400 mA transient peak**. Supply a **≥500 mA–1 A regulated 5 V USB wall adapter** and keep a **10–22 µF decoupling capacitor** near the 3.3 V rail to prevent brownout resets. **Strapping/Avoid Pins:** `GPIO 0, 2, 5, 12, 15` (strapping — **never pull `GPIO 12` HIGH at boot** or it switches `VDD_SDIO` to 1.8 V and risks damaging 3.3 V flash!), `GPIO 6–11` (internal SPI flash), `GPIO 34–39` (input-only).

---

## 7. Recommended Libraries, Assembly, Testing, Calibration & Troubleshooting

### Verified Libraries (Do Not Install Yet — Build Phase Only)
- **`RobTillaart/HX711`** (actively maintained; `fastProcessor = true` for ESP32/ESP8266; built-in `read_median()`).
- **`pololu/vl53l0x-arduino`** (clean I2C init + `setTimeout()` to prevent hangs).
- **`bblanchon/ArduinoJson`** (zero-fragmentation static JSON serialization).

### Assembly Sequence (Day 3)
1. Assemble Z-cantilever base + spacers + load cell (arrow pointing **down**) + top plate; verify 3–5 mm air gap all around.
2. Wire `ESP32` + `VL53L0X` only on breadboard → run **Individual Test A**.
3. Wire `HX711` + `100 nF cap` + Load Cell → run **Individual Test B**.
4. Combine both sensors + Wi-Fi HTTPS POST to Replit `Reserved VM` → run **30-Minute Soak Test**.
5. Mount `VL53L0X` under lid rim, place bin on top plate, insert **white liner**, and run final calibration.

### Individual Component Tests & Calibration
- **Test A (`VL53L0X`):** I2C scan finds `0x29`. Hold white cardboard at 10, 20, 30, 40 cm → confirm ±1 cm vs. ruler.
- **Test B (`HX711`):** Warm up **10 min**. Tare empty bin. Place unopened **1.0 L / 1.5 L water bottle** (1.00 / 1.50 kg) → compute `scale_factor` → verify 0.5 kg and 2.0 kg within ±2%.
- **Server-Side Bin Calibration:** Measure `empty_mm` (empty floor) and `full_mm` (rim minus 30 mm) and store in PostgreSQL `containers` table—never hardcode in firmware.

### Quick Troubleshooting Guide

| Symptom | Likely Root Cause | Immediate Fix |
| :--- | :--- | :--- |
| `VL53L0X` stuck at `0 mm` or `8190` | Protective film still on lens, dust/smudge, or I2C wiring swapped | Peel film, wipe lens gently, verify `SDA=21`/`SCL=22`, check `0x29` scan |
| `VL53L0X` reads erratic in bright room | Venue spotlight / sunlight flooding 940 nm IR | Add matte-black hood around sensor; switch to white bin liner |
| `HX711` reads `0` or doesn't change | Top & bottom plates touching (mechanical bypass) | Loosen/add spacers so free end of load cell hovers 3–5 mm clear |
| `HX711` jumps wildly on Wi-Fi send | 3.3 V rail RF noise or 80 Hz rate | Add `100 nF` cap at `VCC–GND`, force 10 Hz mode, use 10-sample median |
| `ESP32` won't connect to Wi-Fi | Venue AP is 5 GHz-only or has captive portal | Switch to dedicated **2.4 GHz mobile hotspot** |
| HTTPS POST times out | Replit running on sleeping `Autoscale` | Switch Replit deployment to **`Reserved VM`** |

### Local Backup Alternatives
- No `GY-VL53L0XV2` → `HC-SR04` (1.90–2.50 JOD) + 1kΩ/2kΩ divider (wider bin ≥30 cm) OR `VL53L1X` (13.50 JOD).
- No 5 kg cell → **10 kg or 20 kg straight-bar cell** (same wiring, safer against overload).
- No `ESP32` → `NodeMCU ESP8266` (`D2/GPIO4` SDA, `D1/GPIO5` SCL, `D5/GPIO14` DT, `D6/GPIO12` SCK; 160 MHz + scoped `BearSSL` pointer).
