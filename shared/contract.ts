// v1.0.0 contract types shared by server and client. Field names match specs/openapi-v1.yaml.
export const CONTRACT_VERSION = "1.0.0";
export const WASTE_STREAMS = ["ORGANIC", "CARDBOARD", "PLASTIC_METAL", "GENERAL"] as const;
export type WasteStream = (typeof WASTE_STREAMS)[number];
export type DataSource = "HARDWARE_LIVE" | "SIMULATED" | "REPLAY_FALLBACK";
export type ConditionState =
  | "NORMAL" | "HIGH_FILL" | "HIGH_WEIGHT" | "COLLECTION_REQUIRED" | "POSSIBLE_OVERFLOW" | "SENSOR_OBSTRUCTION"
  | "INVALID_READING" | "STALE_TELEMETRY" | "SUSPECTED_DEVICE_FAILURE" | "CONFLICTING_MEASUREMENTS";
export type TriggerReason = "VOLUME" | "WEIGHT" | "FORECAST" | "HYGIENE";
export type Health = "ONLINE" | "DELAYED" | "OFFLINE";
export type Confidence = "HIGH" | "MEDIUM" | "LOW";
export type Role = "VIEWER" | "DRIVER" | "ADMIN";
export const PICKUP_EXCEPTIONS = ["BLOCKED_ACCESS", "OVERWEIGHT", "CONTAMINATED_STREAM", "BIN_MISSING"] as const;
export type PickupException = (typeof PICKUP_EXCEPTIONS)[number];
export type SolverSource = "ORS_VROOM" | "CACHED_2OPT";
export type GeometryQuality = "ROAD" | "DEGRADED_GEOMETRY";
export type EtaStatus = "OK" | "STABLE" | "INSUFFICIENT_DATA" | "STALE_DATA";

export interface Container {
  container_id: string; name_en: string; name_ar: string; zone: string; facility_id: string;
  lat: number; lng: number; location_note: string | null;
  waste_stream: WasteStream; capacity_liters: number; max_weight_kg: number;
  empty_mm: number; full_mm: number; fill_threshold_pct: number; weight_threshold_kg: number; max_hygiene_hours: number;
  is_hardware_bound: boolean;
  data_source: DataSource | null; fill_percent: number | null; weight_kg: number | null;
  condition_state: ConditionState; collection_required: boolean; trigger_reasons: TriggerReason[]; priority: 1 | 2 | 3 | null;
  confidence: Confidence; follow_up_exception: PickupException | null;
  last_reading_at: string | null; last_pickup_at: string | null;
  eta_status: EtaStatus; eta_hours_to_full: number | null; fill_rate_pct_per_hr: number | null;
  weight_rate_kg_per_hr: number | null; eta_confidence: Confidence | null;
  health: Health | null; rssi_dbm: number | null;
}
export interface Alert {
  id: number; container_id: string; alert_type: string; severity: "INFO" | "WARNING" | "CRITICAL";
  data_source: DataSource | null; message_en: string; message_ar: string; created_at: string;
}
export interface Stop {
  stop_id: number; container_id: string; stop_sequence: number; name_en: string; name_ar: string; lat: number; lng: number;
  waste_stream: WasteStream; snapshot_fill_pct: number | null; snapshot_weight_kg: number | null; weight_is_estimated: boolean;
  trigger_reasons: TriggerReason[]; priority: 1 | 2 | 3; picked_up_at: string | null; exception: PickupException | null;
}
export interface RouteLeg { from: string; to: string; quality: GeometryQuality; polyline: string | null }
export interface Route {
  route_id: number; run_id: string; vehicle_id: string; status: "ACTIVE" | "SUPERSEDED" | "COMPLETED"; waste_streams: WasteStream[];
  total_distance_km: number; drive_minutes: number; service_minutes: number; solver_source: SolverSource;
  geometry_quality: GeometryQuality; geometry: RouteLeg[]; computed_at: string; stops: Stop[];
}
export interface Compartment {
  compartment_id: string; assigned_waste_stream: WasteStream; max_volume_liters: number; max_weight_kg: number;
  is_physically_separated_verified: boolean; verified_by: string | null; verified_at: string | null;
}
export interface Vehicle {
  vehicle_id: string; label_en: string; label_ar: string; vehicle_class: "LIGHT_VAN" | "HEAVY_COMPACTOR";
  supported_streams: WasteStream[]; compartment_mode: "SINGLE_STREAM" | "MULTI_COMPARTMENT_VERIFIED";
  max_volume_liters: number; max_weight_kg: number; fuel_l_per_100km: number; idle_pto_l_per_stop: number;
  depot_id: string; is_available: boolean; compartments: Compartment[];
  load: { waste_stream: WasteStream; volume_liters: number; weight_kg: number }[];
}
export interface Settings { diesel_price_jod_per_l: number; driver_hourly_jod: number; planning_horizon_hours: number }
export interface Snapshot {
  contract_version: string; server_time: string; role: Role; replay_mode: boolean; replay_source: "RECORDED_HARDWARE" | "SCRIPTED_SAMPLE" | null;
  simulator_running: boolean; settings: Settings; containers: Container[]; alerts: Alert[]; routes: Route[]; vehicles: Vehicle[];
}
export interface PlanTotals {
  distance_km: number; minutes: number; stops: number; diesel_driving_l: number; diesel_idle_l: number; diesel_l: number;
}
export interface Comparison {
  contract_version: string; label: string; run_id: string | null; solver_source: SolverSource | null; computed_at: string | null;
  baseline: PlanTotals & { label: string; routes: { vehicle_id: string; container_ids: string[]; distance_km: number; geometry: RouteLeg[] }[] };
  optimized: (PlanTotals & { label: string }) | null;
  baseline_best_order_km: number;
  unserved_container_ids: string[];
  savings: Savings | null;
  settings: Settings; assumptions: string[];
}
export interface Savings {
  distance_saved_km: number; distance_saved_pct: number; skipped_stops: number; diesel_driving_saved_l: number; diesel_idle_saved_l: number;
  diesel_saved_l: number; fuel_cost_saved_jod: number; driver_hours_saved: number; labor_cost_saved_jod: number;
  total_saved_jod: number; co2_avoided_kg: number;
}
export interface Me { role: Role; actor_id: string | null; vehicle_id: string | null; expires_at: string | null }
export interface ApiError { error: { code: string; message: string; details?: unknown } }
