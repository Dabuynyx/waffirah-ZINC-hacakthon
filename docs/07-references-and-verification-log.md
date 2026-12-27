# 07 — Source & Verification Register

> **Access Date for All Sources Below:** `2026-12-26`  
> **Claim Classification Taxonomy Used Across This Repository:**  
> `Verified fact` · `Research-supported finding` · `Engineering recommendation` · `Working assumption` · `Untested hypothesis` · `Demonstration estimate`

---

## 1. Primary Source Register

| Source Title | Direct URL | Publisher / Org | What It Actually Verifies | Known Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Replit Deployments Documentation** | https://docs.replit.com/cloud-services/deployments/ | Replit | Autoscale scale-to-zero behavior (~15 min idle), Reserved VM always-on model, Scheduled Deployments, pricing tiers (~$15/mo shared 0.5 vCPU/2 GiB) | Pricing & credit rules may change; confirm hackathon credit grant on Day 1 |
| **Replit PostgreSQL & Secrets Docs** | https://docs.replit.com/cloud-services/storage-and-databases/sql-database | Replit | Separate Dev vs. Production DBs, Agent read-only prod replica restriction, $0.16/compute hr + $0.35/GiB-mo, Dev vs. Deployment secrets | Changing deployment type can clear deployment secrets |
| **ESP8266 Arduino Core BearSSL Docs** | https://arduino-esp8266.readthedocs.io/en/latest/esp8266wifi/bearssl-client-secure-class.html | ESP8266 Community / Arduino Core | BearSSL requires ~6 KB secondary stack + ~22 KB per-connection TLS buffer on ~35–45 KB free heap | Exact free heap depends on firmware libraries & JSON buffer size |
| **SparkFun HX711 Load Cell Hookup Guide** | https://learn.sparkfun.com/tutorials/load-cell-amplifier-hx711-breakout-hookup-guide | SparkFun Electronics | Avia HX711 24-bit ADC behavior, split 5 V analog / 3.3 V digital considerations, 10 Hz vs. 80 Hz noise trade-off, cantilever mounting | Generic green HX711 clones lack split AVDD/DVDD pads |
| **MikroElectron Amman Store Catalog** | https://mikroelectron.com/ | MikroElectron (Amman, Jordan) | Local Amman retail listings: HX711 (2.75–3.00 JOD), HC-SR04 (1.90–2.50 JOD), VL53L1X (13.50 JOD), GY-53 VL53L0X (13.90 JOD), 5 kg+HX711 kit (15.00 JOD), ESP32 DevKit (3.50–5.00 JOD) | Retail prices & Queen Rania St stock fluctuate daily; call before purchase |
| **Waslleh & Abela Electronics Catalogs** | https://waslleh.com/ · https://abelaelectronic.com/ | Waslleh / Abela (Amman, Jordan) | `GY-VL53L0XV2` (~4.75–6.00 JOD), `JSN-SR04T` waterproof ultrasonic (~9.00 JOD) | Online stock may lag in-store availability |
| **STMicroelectronics VL53L0X Datasheet (DS11555)** | https://www.st.com/resource/en/datasheet/vl53l0x.pdf | STMicroelectronics | `VDD` **2.6–3.5 V (2.8 V nom.)**, **~25° FOV**, **1 mm** resolution, **±3%** accuracy, 1.2 m default / 2 m dark long-range, internal 940 nm IR filter | Bare chip differs from breakout board (which adds LDO + I2C level shift) |
| **Avia Semiconductor HX711 Datasheet** | https://cdn.sparkfun.com/datasheets/Sensors/ForceFlex/hx711_english.pdf | Avia Semiconductor | `DVDD`/`AVDD` **2.6–5.5 V**, 10 Hz (`~400 ms` settling) vs. 80 Hz (`~50 ms`), power-down (`PD_SCK` >60 µs: 0.3 µA AVDD / 0.2 µA DVDD) | Generic green clones omit separate AVDD/DVDD split pads |
| **Espressif ESP32-WROOM-32 Datasheet** | https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32_datasheet_en.pdf | Espressif Systems | 520 KB SRAM, 2.4 GHz Wi-Fi only, **TX peak ~379 mA** (`802.11b 1 Mbps`; ~258–276 mA g/n), 5 strapping pins (`GPIO 0, 2, 5, 12, 15`) | Peak current spikes require ≥500 mA–1 A rail + decoupling cap |
| **OpenRouteService Optimization API (VROOM) & Quotas** | https://openrouteservice.org/dev/#/api-docs/optimization/post · https://giscience.github.io/openrouteservice/ | HeiGIT / OpenRouteService | Standard free tier: **Optimization 500/day, 40/min (50 jobs / 3 vehicles)**; **Matrix V2 500/day (3,500 elements)**; **Directions V2 2,000/day (50 waypoints)** | Public hosted tier has no enterprise SLA; self-host via Docker for scale |
| **Jordan Retail Diesel Prices (2025–2026)** | https://www.globalpetrolprices.com/Jordan/diesel_prices/ | GlobalPetrolPrices / Jordan MEMR | Late-2026 (Oct–Dec 2026) Jordan diesel retail price = **0.900 JOD/L** (up from 0.685–0.705 JOD/L in late 2025) | MEMR adjusts fuel prices monthly; must stay editable in UI |
| **Jordan Waste Management Framework Law No. 16 of 2020** | https://www.fao.org/faolex/ | FAOLEX / Government of Jordan | Authorizes private-sector participation in collection, transport, sorting & recycling; embeds EPR, PPP, and source separation | Secondary bylaws & municipal enforcement vary by governorate |
| **GAM / Al-Ghabawi Landfill & Recycling Data** | https://www.edama.jo/ · https://www.ecomena.org/ | EDAMA / EcoMENA / GAM / GIHUB | Al-Ghabawi receives 3,200–4,000 tons/day (~40 km east of Amman), 4.8–5+ MW LFG-to-energy, commercial sector = 30–40% of waste, formal recycling = 7–10% | Informal waste-picker recovery is not fully captured in formal 7–10% figure |
| **Diesel CO₂e Emission Factor (Tank-to-Wheel)** | https://www.epa.gov/climateleadership/ghg-emission-factors-hub | US EPA / IPCC / GLEC Framework | Standard Scope 1 diesel combustion factor ≈ **2.68 kg CO₂e / L** | Excludes upstream Well-to-Tank (WTT) refining emissions |
| **Smart Waste Dynamic Routing Benchmarks** | https://www.sensoneo.com/ | Sensoneo / Enevo / Peer-Reviewed VRP | 20–30% (Sensoneo) to 40% (Enevo) collection cost/fuel savings when baseline bins are emptied 24–45% full | Vendor case studies; savings drop <10% on dense daily-full residential routes |

---

## 2. Open-Source GitHub Repositories Reviewed (Technical Assessment, Not Star Counts)

| Repository | Direct URL | Technical Assessment & Maintenance Verdict |
| :--- | :--- | :--- |
| **`RobTillaart/HX711`** | https://github.com/RobTillaart/HX711 | **RECOMMENDED.** Actively maintained superset of `bogde/HX711`; explicit `fastProcessor` flag for ESP32/ESP8266; built-in `read_median()` spike rejection. |
| **`bogde/HX711`** | https://github.com/bogde/HX711 | **Legacy reference.** Stable classic API, fewer recent updates; requires careful timeout handling on fast ESP clocks. |
| **`pololu/vl53l0x-arduino`** | https://github.com/pololu/vl53l0x-arduino | **RECOMMENDED.** Clean I2C initialization and `setTimeout()` protection against hung sensors. |
| **`VROOM-Project/vroom`** | https://github.com/VROOM-Project/vroom | **Core C++ VRP engine** powering ORS Optimization API; native multi-dimensional capacities, skills, and time windows. |
| **`GIScience/openrouteservice`** | https://github.com/GIScience/openrouteservice | **RECOMMENDED** external API for hackathon; Docker self-hostable post-hackathon when exceeding 50 jobs / 3 vehicles. |

---

## 3. Explicit Unverified Assumptions & Field Validation Log

| # | Unverified Item | Classification | How & When to Verify |
| :---: | :--- | :--- | :--- |
| **1** | Live Queen Rania St stock & exact unit price for `GY-VL53L0XV2` and bare 5 kg load cell | `Working assumption` | Call/visit MikroElectron, Waslleh & Abela **before Day 1** |
| **2** | ZINC venue Wi-Fi firewall / captive portal & indoor 4G/5G hotspot signal | `Untested hypothesis` | Test 2 Jordanian carriers (Zain/Orange) on-site during setup |
| **3** | Private Amman recycling van fuel burn (`16 L/100 km`), idle PTO burn, and driver hourly wage (`3.50 JOD/hr`) | `Working assumption` | Interview 2–3 local Amman contractors; keep all 3 editable in UI |
| **4** | Road-accessible entrance coordinates for all 18 Amman demo pins | `Demonstration estimate` | Manually snap all 18 pins on Leaflet/OSM on Day 1 before caching matrix |
| **5** | Actual fill-rate variance & measured fuel savings at a real Jordanian pilot site | `Untested hypothesis` | Run 30-day shadow-mode pilot post-hackathon before claiming measured savings |
| **6** | ZINC × Replit Hackathon credit grant for `Reserved VM` & Prod PostgreSQL | `Working assumption` | Confirm with hackathon organizers on Day 1 |
