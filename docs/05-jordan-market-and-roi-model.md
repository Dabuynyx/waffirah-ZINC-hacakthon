# 05 — Jordan Market Context, Financial Model & ROI Validation

> **Integrity Rule:** Every benchmark below distinguishes **Verified Public Data**, **Industry Literature**, and **Modeled Estimates**. No projected savings are presented as measured field results.

---

## 1. Verified Jordan Waste Management Landscape (2025–2026)

| Dimension | Verified Finding | Source Basis |
| :--- | :--- | :--- |
| **Al-Ghabawi Landfill (Amman)** | Receives **~3,200–4,000 tons/day** of municipal solid waste (growing **>5%/yr**); located ~40 km east of Amman (Al-Madouneh). Spikes noticeably during **Ramadan and Eid**. | GAM / EcoMENA / GIHUB |
| **Landfill Gas-to-Energy** | Engineered sanitary landfill with multi-cell design (Cells 1–4 closed; 5–6 active) and **~4.8–5+ MW** methane capture plant generating electricity to offset GAM demand. | EBRD / World Bank / GIHUB |
| **Commercial Sector Share** | Commercial facilities generate **30–40%** of Amman's total daily waste. | GAM / EDAMA |
| **Formal Recycling Rate** | Estimated at only **7–10%** of Amman's waste volume (informal waste pickers handle an unrecorded fraction). | EDAMA / USAID Recycling in Jordan Activity |
| **National Per-Capita MSW** | Roughly **0.95 kg / capita / day** in urban areas. | Climate Transparency Platform |
| **Legal Framework** | **Waste Management Framework Law No. 16 of 2020** explicitly authorizes **private-sector participation** in collection, transport, sorting, and recycling; embeds *Extended Producer Responsibility (EPR)*, *Polluter Pays Principle (PPP)*, and source separation. | FAOLEX / Jordan Official Legislation / MDPI |

### Strategic Go-to-Market Verdict: Commercial Beachhead First (Not Municipal-First)

| Target Segment | Fit for WAFFIRHA Phase 1 | Why / Key Reality |
| :--- | :---: | :--- |
| **Business Parks, Universities, Malls & Hospitals** *(e.g., King Hussein Business Park / ZINC, UJ, PSUT, GJU, Abdali, Taj, City Mall)* | **BEST BEACHHEAD** | Controlled indoor/semi-protected bins, existing Wi-Fi/power options, strong ESG/recycling mandates, **variable fill rates**, shorter procurement cycles, high visibility. |
| **Private Recycling & Commercial Waste Contractors** *(e.g., corporate sorters, social initiatives like Green Wheelz)* | **STRONG FIT** | Directly monetize fuel/driver savings + material purity; enabled by Law No. 16 of 2020; operate dispersed pickup networks where dynamic routing yields highest % savings. |
| **Municipalities (GAM / Joint Services Councils)** | **Phase 2 (Scale)** | Long public tender cycles, fixed route contracts, rough mechanical tipping, harsh sun/dust/vandalism, and **many dense residential bins fill 100% daily** (limiting dynamic-routing upside). |

**Obstacles to Adoption in Jordan That We Must Address Honestly:**
- Cheap virgin materials vs. recycled feedstock compress private recycling margins (making **logistics cost savings** critical).
- Street-level sensor **theft, vandalism, heat (35–42°C summer), and washdowns**.
- Driver change management (simple Arabic/English mobile UX beats complex software).
- Informal waste-picker activity alters fill levels unpredictably (also an anomaly signal if weight drops sharply).

---

## 2. Verified Fuel, Emissions & Fleet Cost Parameters (Late 2026)

### Jordan Retail Diesel Price Trend (MEMR Monthly Fuel Pricing Committee)

| Period | Diesel Price (JOD / Liter) | Status |
| :--- | :---: | :--- |
| Oct 2025 | 0.685 JOD/L | Verified (TotalEnergies JO) |
| Dec 2025 | 0.705 JOD/L | Verified (thefuelprice.com) |
| May 2026 | 0.790 JOD/L | Verified (thefuelprice.com) |
| Jun – Sep 2026 | 0.850 JOD/L | Verified (Petra News Agency) |
| **Oct – Dec 2026 (Current Default)** | **0.900 JOD/L** | **Verified** (GlobalPetrolPrices / MEMR) |

> [!IMPORTANT]
> **Make `diesel_price_jod_per_l` an editable setting in the dashboard** (default **`0.900 JOD/L`**) because MEMR updates prices monthly. Also show sensitivity if diesel moves between 0.70 and 1.00 JOD/L.

### Emissions & Fuel Burn Profiles (Must Match Vehicle Class!)

| Parameter | Heavy Municipal Compactor (RCV) | Light Commercial Recycling Van | Source / Classification |
| :--- | :---: | :---: | :--- |
| **Driving Fuel Burn** | **60–85 L/100 km** *(default modeled: **70 L/100 km** = 0.70 L/km)* | **14–18 L/100 km** *(default modeled: **16 L/100 km** = 0.16 L/km)* | Heavy RCV: peer-reviewed stop-and-go studies; Light van: engineering assumption (validate w/ pilot fleet!) |
| **Idle / PTO Hydraulic Fuel per Skipped Stop** | **0.25–0.50 L/stop** *(default: **0.35 L**)* | **0.03–0.08 L/stop** *(default: **0.05 L**)* | **Assumption** — display separately from driving fuel! |
| **Diesel CO₂e Emission Factor** | **2.68 kg CO₂e / L** *(Tank-to-Wheel / Scope 1)* | **2.68 kg CO₂e / L** *(Tank-to-Wheel / Scope 1)* | **Verified** (IPCC / EPA / GLEC standard baseline) |
| **Driver Labor Cost (JOD/hr)** | Editable input *(default modeled: **3.50 JOD/hr**)* | Editable input *(default modeled: **3.50 JOD/hr**)* | **Assumption** — verify w/ local contractor |

*Why vehicle class matters:* Never apply a heavy 80 L/100 km compactor fuel rate to a small commercial recycling van—judges with logistics experience will catch that immediately.

---

## 3. Transparent Calculation Formulas

Every KPI card on the dashboard should expose a tooltip or drawer showing these exact formulas:

$$\text{Distance\_Saved\_km} = \text{Baseline\_km} - \text{Optimized\_km}$$

$$\text{Diesel\_Saved\_L} = \left(\text{Distance\_Saved\_km} \times \frac{\text{L\_per\_100km}}{100}\right) + \left(\text{Skipped\_Stops} \times \text{Idle\_PTO\_L\_per\_stop}\right)$$

$$\text{Fuel\_Cost\_Saved\_JOD} = \text{Diesel\_Saved\_L} \times \text{Diesel\_Price\_JOD\_per\_L}$$

$$\text{Driver\_Hours\_Saved} = \frac{\text{Baseline\_Minutes} - \text{Optimized\_Minutes}}{60}$$

$$\text{Labor\_Cost\_Saved\_JOD} = \text{Driver\_Hours\_Saved} \times \text{Driver\_Hourly\_JOD}$$

$$\text{CO}_2\text{\_Avoided\_kg} = \text{Diesel\_Saved\_L} \times 2.68$$

$$\text{Payback\_Months} = \frac{\text{Hardware\_Capex\_JOD}}{\text{Monthly\_Total\_Savings\_JOD} - \text{Monthly\_Connectivity\_and\_SaaS\_Opex\_JOD}}$$

*(Exclude tire/brake/maintenance savings from headline figures unless flagged as an optional multiplier, because avoiding double-counting builds judge trust.)*

---

## 4. Critical Audit of the 20–40% Savings Claim

### Credible External Evidence
- **Sensoneo** commercial/municipal deployments report **20–30% fuel and collection-cost reductions**, noting that fixed-schedule bins are routinely emptied while only **24–45% full**.
- **Enevo** case studies cite **up to 40% waste logistics cost reduction** on dispersed dynamic-collection routes.
- **Academic dynamic CVRP literature** confirms large distance cuts when stop-selection filters out under-filled containers while minimizing idle/compaction cycles.

### When 20–40% **IS** Achievable vs. When It Is **NOT**

| Achievable (20–40% Realistic) | NOT Achievable (<10% or Negative ROI) |
| :--- | :--- |
| Dispersed commercial, mall, campus, industrial, and **recycling** containers | Dense high-rise residential streets where bins reach **90–100% daily** |
| High variance in fill rates (e.g., weekdays vs. weekends, seasonal offices) | Wet food/organic bins requiring **mandatory daily pickup** for odor/hygiene regardless of fill |
| Routes where average fill at pickup is currently **<50%** | Fleets already running well-optimized tight loops |

---

## 5. Worked Illustrative Pilot Example (20 Commercial Containers in Amman)

*Clearly labeled as **MODELED ESTIMATE** using **honest production hardware BOM** (not the 15 JOD tabletop BOM).*

**Assumptions:**
- **20 dispersed commercial containers** (multi-waste recycling + general), served **3×/week** (~13 runs/month) on a static **42 km/run** loop vs. modeled **28 km/run** optimized (**33% distance reduction**, **8 skipped stops/run**).
- **Honest Deployment Capex:** 20 outdoor retrofit units × **55 JOD** = **1,100 JOD** *(incl. IP67 enclosure, sealed sensor, LPWAN/cellular, battery)*.
- **Recurring Connectivity Opex:** 20 × **1.00 JOD/mo** = **20 JOD/mo**.
- **Diesel Price:** **0.900 JOD/L** | **Driver Time Saved:** 0.8 hrs/run × 13 runs = 10.4 hrs/mo (~36 JOD/mo @ 3.50 JOD/hr).

| Metric (Monthly, 13 Runs) | Scenario A: Light Recycling Van (`16 L/100km`, `0.05 L/stop`) | Scenario B: Heavy Compactor (`70 L/100km`, `0.35 L/stop`) |
| :--- | :---: | :---: |
| Distance Saved | 182 km | 182 km |
| Driving Diesel Saved | 29.1 L | 127.4 L |
| Idle/PTO Diesel Saved (104 skipped stops) | 5.2 L | 36.4 L |
| **Total Diesel Saved** | **34.3 L** | **163.8 L** |
| **Diesel Cost Saved (@ 0.900 JOD/L)** | **30.9 JOD** | **147.4 JOD** |
| **Driver Labor Saved (@ 3.50 JOD/hr)** | **36.4 JOD** | **36.4 JOD** |
| **Gross Monthly Operational Savings** | **67.3 JOD** | **183.8 JOD** |
| **Net Monthly Savings (after 20 JOD connectivity)** | **47.3 JOD** | **163.8 JOD** |
| **Estimated Simple Payback on 1,100 JOD Capex** | **~23.3 months** *(slow on a single tiny van)* | **~6.7 months** *(compelling!)* |
| **CO₂e Avoided (Monthly / Annual)** | **92 kg / 1.1 t** | **439 kg / 5.3 t** |

**What this honest math teaches us (huge strategic insight!):**
- On a **small light van alone**, 1,100 JOD of sensors takes ~2 years to pay back from fuel + time alone — *unless* it unlocks **more clients per truck** (revenue capacity) or **avoids missed overflow fines**.
- On a **heavy compactor fleet** (high fuel burn + PTO compaction + long hauls toward Al-Ghabawi), payback drops dramatically to **~6–8 months**!

---

## 6. Recommended Commercial Model for Jordan (Working Hypothesis)

> [!IMPORTANT]
> **Non-Endorsement Disclaimer:** No Jordanian municipality (including GAM), university, mall, business park, or private contractor is currently a signed customer, partner, or supporter of WAFFIRHA. All target segments below are researched pilot candidates only.

| Revenue Component | Recommended Structure (Jordan Commercial Phase 1) | Rationale |
| :--- | :--- | :--- |
| **Hardware + Installation (Capex)** | **65–90 JOD / container** one-time (covers ~38–68 JOD outdoor BOM + mounting/commissioning) *or* bundled into a 24-month Hardware-as-a-Service lease | Keeps upfront hurdle far below imported 500–2,000+ JOD smart dumpsters |
| **Per-Container SaaS + Connectivity** | **3.50–6.00 JOD / container / month** (includes LPWAN/NB-IoT SIM, dashboard, alerts, driver PWA, support) | Predictable recurring revenue; easily offset when a heavy truck saves 100+ JOD/mo in diesel |
| **Fleet Optimization Tier (Contractors)** | **50–120 JOD / fleet / month** for multi-vehicle CVRP-S routing, Arabic/English reporting, and API export | Monetizes multi-client private recycling contractors |
| **Enterprise / Municipal SLA** | Annual maintenance & battery-replacement contract (2–3 yr cycle) | Addresses Jordan's #1 municipal fear: abandoned hardware after warranty |

## 7. Evidence Required to Validate Post-Hackathon

Before presenting any savings as *proven*:
1. Run a **30-day shadow-mode pilot** at 1 controlled host (e.g., **KHBP / ZINC** or **University of Jordan**): sensors log silently while trucks continue normal schedules.
2. Record **actual baseline odometer km, diesel fuel receipts, driver shift logs, and visual % fill at pickup**.
3. Switch to dynamic routing for **Days 31–60** and compare measured fuel/km/overflows side-by-side.
