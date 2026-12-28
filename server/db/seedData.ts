// Demo network from docs/06 section 3. Everything except BIN-01 is SIMULATED. No named place is a customer or partner.
import type { WasteStream } from "../../shared/contract";
import type { Profile } from "../simulator/profiles";
export const ORG = "ORG-DEMO";
export const LOCATION_NOTE = "PLACEHOLDER_VERIFY_ON_OSM_DAY1";
type Row = [id: string, en: string, ar: string, zone: string, facility: string, stream: WasteStream, fill: number, weight: number, profile: Profile, rate: number, pickupHoursAgo: number];
export const BINS: Row[] = [
  ["BIN-01", "ZINC, King Hussein Business Park", "زينك، مجمع الملك الحسين للأعمال", "KHBP", "FAC-KHBP", "CARDBOARD", 5, 0, "BUSINESS", 0, 1],
  ["BIN-02", "KHBP Building 23 Courtyard", "ساحة مبنى 23، مجمع الأعمال", "KHBP", "FAC-KHBP", "ORGANIC", 84, 29.5, "BUSINESS", 2.0, 20],
  ["BIN-03", "University of Jordan, Main Gate", "الجامعة الأردنية، البوابة الرئيسية", "University", "FAC-UJ", "PLASTIC_METAL", 78, 6.8, "CAMPUS", 1.8, 30],
  ["BIN-04", "University of Jordan, Engineering", "الجامعة الأردنية، كلية الهندسة", "University", "FAC-UJ", "CARDBOARD", 32, 3.1, "CAMPUS", 1.0, 26],
  ["BIN-05", "University of Jordan, Cafeteria", "الجامعة الأردنية، الكافتيريا", "University", "FAC-UJ", "ORGANIC", 48, 34.0, "CAFETERIA", 1.6, 18],
  ["BIN-06", "Abdali Boulevard, North Plaza", "بوليفارد العبدلي، الساحة الشمالية", "Abdali", "FAC-ABDALI", "PLASTIC_METAL", 88, 8.2, "MALL", 1.8, 32],
  ["BIN-07", "Abdali Mall, Service Dock", "العبدلي مول، رصيف الخدمة", "Abdali", "FAC-ABDALI", "CARDBOARD", 91, 14.5, "MALL", 1.8, 34],
  ["BIN-08", "Abdali Mall, Food Court", "العبدلي مول، ساحة المطاعم", "Abdali", "FAC-ABDALI", "ORGANIC", 36, 11.2, "MALL", 1.5, 6],
  ["BIN-09", "Mecca Street, Commercial Hub A", "شارع مكة، المجمع التجاري أ", "Mecca Street", "FAC-MECCA", "GENERAL", 28, 10.4, "STREET", 1.1, 16],
  ["BIN-10", "Mecca Street, Electronics Row", "شارع مكة، محلات الإلكترونيات", "Mecca Street", "FAC-MECCA", "CARDBOARD", 76, 9.0, "STREET", 1.6, 30],
  ["BIN-11", "Taj Mall, Abdoun Rear Bay", "تاج مول، عبدون، المدخل الخلفي", "Abdoun", "FAC-TAJ", "ORGANIC", 82, 31.8, "MALL", 1.8, 21],
  ["BIN-12", "Taj Mall, Parking Level 1", "تاج مول، موقف الطابق الأول", "Abdoun", "FAC-TAJ", "PLASTIC_METAL", 41, 3.6, "MALL", 1.1, 24],
  ["BIN-13", "City Mall, Dabouq West", "سيتي مول، دابوق الغربية", "Dabouq", "FAC-CITY", "CARDBOARD", 22, 2.4, "MALL", 1.0, 14],
  ["BIN-14", "Al-Hussein Medical City Area", "منطقة مدينة الحسين الطبية", "Dabouq", "FAC-KHMC", "GENERAL", 86, 38.4, "STREET", 1.8, 28],
  ["BIN-15", "Khalda Main Street, Plaza", "شارع خلدا الرئيسي، الساحة", "Khalda", "FAC-KHALDA", "GENERAL", 34, 12.1, "STREET", 1.1, 18],
  ["BIN-16", "Sweifieh, Wakalat Street", "الصويفية، شارع الوكالات", "Sweifieh", "FAC-SWEIFIEH", "PLASTIC_METAL", 79, 7.1, "MALL", 1.7, 30],
  ["BIN-17", "Rainbow Street, Jabal Amman", "شارع الرينبو، جبل عمّان", "Jabal Amman", "FAC-RAINBOW", "ORGANIC", 55, 26.5, "STREET", 1.4, 26],
  ["BIN-18", "7th Circle, Business Strip", "الدوار السابع، الشارع التجاري", "7th Circle", "FAC-C7", "GENERAL", 19, 6.8, "STREET", 1.0, 10],
];
export const STREAM_DEFAULTS: Record<WasteStream, { fill: number; weight: number; max: number; hygiene: number }> = {
  ORGANIC: { fill: 80, weight: 25, max: 60, hygiene: 24 },
  CARDBOARD: { fill: 75, weight: 20, max: 30, hygiene: 72 },
  PLASTIC_METAL: { fill: 75, weight: 15, max: 25, hygiene: 72 },
  GENERAL: { fill: 80, weight: 35, max: 70, hygiene: 48 },
};
export const ACTORS = [["ADMIN-01", "ADMIN"], ["DRV-01", "DRIVER"], ["DRV-02", "DRIVER"], ["DRV-03", "DRIVER"]] as const;
export const VEHICLES = [
  { id: "VAN-01", en: "Recycling Van 01", ar: "شاحنة إعادة التدوير 01", cls: "LIGHT_VAN", streams: ["CARDBOARD", "PLASTIC_METAL"], mode: "MULTI_COMPARTMENT_VERIFIED", vol: 3000, kg: 800, fuel: 16, idle: 0.05, driver: "DRV-01" },
  { id: "TRUCK-01", en: "Compactor 01", ar: "ضاغطة 01", cls: "HEAVY_COMPACTOR", streams: ["ORGANIC", "GENERAL"], mode: "SINGLE_STREAM", vol: 8000, kg: 4000, fuel: 70, idle: 0.35, driver: "DRV-02" },
  { id: "TRUCK-02", en: "Compactor 02", ar: "ضاغطة 02", cls: "HEAVY_COMPACTOR", streams: ["ORGANIC", "GENERAL"], mode: "SINGLE_STREAM", vol: 8000, kg: 4000, fuel: 70, idle: 0.35, driver: "DRV-03" },
];
export const COMPARTMENTS = [
  { id: "VAN-01-A", vehicle: "VAN-01", stream: "CARDBOARD", vol: 1500, kg: 400 },
  { id: "VAN-01-B", vehicle: "VAN-01", stream: "PLASTIC_METAL", vol: 1500, kg: 400 },
];
export const DEPOT = "DEPOT-01";
