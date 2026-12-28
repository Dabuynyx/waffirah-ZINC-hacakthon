-- WAFFIRHA canonical schema. contract_version: "1.0.0" (SELF-LOCKED, see AI TASKS/README.md section 1)
-- PostgreSQL 15+, no extensions. server/db/migrations/0001_init.sql is a byte-identical copy (enforced by a test).

CREATE TYPE waste_stream      AS ENUM ('ORGANIC','CARDBOARD','PLASTIC_METAL','GENERAL');
CREATE TYPE data_source       AS ENUM ('HARDWARE_LIVE','SIMULATED','REPLAY_FALLBACK');
CREATE TYPE condition_state   AS ENUM ('NORMAL','HIGH_FILL','HIGH_WEIGHT','COLLECTION_REQUIRED','POSSIBLE_OVERFLOW',
                                       'SENSOR_OBSTRUCTION','INVALID_READING','STALE_TELEMETRY','SUSPECTED_DEVICE_FAILURE',
                                       'CONFLICTING_MEASUREMENTS');
CREATE TYPE compartment_mode  AS ENUM ('SINGLE_STREAM','MULTI_COMPARTMENT_VERIFIED');
CREATE TYPE pickup_exception  AS ENUM ('BLOCKED_ACCESS','OVERWEIGHT','CONTAMINATED_STREAM','BIN_MISSING');
CREATE TYPE solver_source     AS ENUM ('ORS_VROOM','CACHED_2OPT');
CREATE TYPE user_role         AS ENUM ('VIEWER','DRIVER','ADMIN');
CREATE TYPE device_health     AS ENUM ('ONLINE','DELAYED','OFFLINE');
CREATE TYPE confidence_level  AS ENUM ('HIGH','MEDIUM','LOW');
CREATE TYPE alert_severity    AS ENUM ('INFO','WARNING','CRITICAL');
CREATE TYPE route_status      AS ENUM ('ACTIVE','SUPERSEDED','COMPLETED');
CREATE TYPE geometry_quality  AS ENUM ('ROAD','DEGRADED_GEOMETRY');

-- Anonymised demo actors only. Never store names, phone numbers, addresses or national IDs.
CREATE TABLE actors (
  actor_id        text PRIMARY KEY,
  role            user_role NOT NULL,
  organization_id text NOT NULL
);

CREATE TABLE containers (
  container_id         text PRIMARY KEY,
  organization_id      text NOT NULL,
  facility_id          text NOT NULL,
  name_en              text NOT NULL,
  name_ar              text NOT NULL,
  zone                 text NOT NULL,
  lat                  double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng                  double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  location_note        text,
  waste_stream         waste_stream NOT NULL,          -- set by people, never inferred from sensors
  capacity_liters      double precision NOT NULL CHECK (capacity_liters > 0),
  max_weight_kg        double precision NOT NULL CHECK (max_weight_kg > 0),
  empty_mm             integer NOT NULL,
  full_mm              integer NOT NULL CHECK (full_mm >= 0),
  tare_offset_kg       double precision NOT NULL DEFAULT 0,
  fill_threshold_pct   double precision NOT NULL DEFAULT 75 CHECK (fill_threshold_pct > 0 AND fill_threshold_pct <= 100),
  weight_threshold_kg  double precision NOT NULL CHECK (weight_threshold_kg > 0),
  max_hygiene_hours    integer NOT NULL CHECK (max_hygiene_hours > 0),
  is_hardware_bound    boolean NOT NULL DEFAULT false,
  sim_profile          text,
  sim_rate_pct_per_hr  double precision,
  CHECK (empty_mm > full_mm),
  CHECK (weight_threshold_kg <= max_weight_kg)
);

-- Latest authoritative state, one row per container. engine_state holds debounce counters so a restart loses nothing.
CREATE TABLE container_status (
  container_id        text PRIMARY KEY REFERENCES containers ON DELETE CASCADE,
  data_source         data_source,
  fill_percent        double precision CHECK (fill_percent BETWEEN 0 AND 100),
  weight_kg           double precision CHECK (weight_kg >= 0),
  condition_state     condition_state NOT NULL DEFAULT 'NORMAL',
  collection_required boolean NOT NULL DEFAULT false,
  trigger_reasons     text[] NOT NULL DEFAULT '{}',
  priority            smallint CHECK (priority BETWEEN 1 AND 3),
  confidence          confidence_level NOT NULL DEFAULT 'LOW',
  follow_up_exception pickup_exception,
  last_reading_at     timestamptz,
  last_pickup_at      timestamptz,
  eta_status          text NOT NULL DEFAULT 'INSUFFICIENT_DATA'
                      CHECK (eta_status IN ('OK','STABLE','INSUFFICIENT_DATA','STALE_DATA')),
  eta_hours_to_full   double precision,
  fill_rate_pct_per_hr    double precision,
  weight_rate_kg_per_hr   double precision,
  eta_confidence      confidence_level,
  engine_state        jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE waste_stream_audit_log (
  id           bigserial PRIMARY KEY,
  container_id text NOT NULL REFERENCES containers ON DELETE CASCADE,
  old_stream   waste_stream NOT NULL,
  new_stream   waste_stream NOT NULL,
  changed_by   text NOT NULL,
  changed_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (old_stream <> new_stream)
);

CREATE TABLE devices (
  device_id               text PRIMARY KEY,
  container_id            text NOT NULL UNIQUE REFERENCES containers ON DELETE CASCADE,
  active_key_hash         text NOT NULL,               -- salted SHA-256, hex
  previous_key_hash       text,
  previous_key_expires_at timestamptz,
  last_seq                bigint,
  last_uptime_s           bigint,
  last_rssi_dbm           integer,
  last_free_heap_bytes    integer,
  last_seen_at            timestamptz,
  health_state            device_health NOT NULL DEFAULT 'OFFLINE',
  CHECK ((previous_key_hash IS NULL) = (previous_key_expires_at IS NULL))
);

CREATE TABLE telemetry_readings (
  id              bigserial PRIMARY KEY,
  container_id    text NOT NULL REFERENCES containers ON DELETE CASCADE,
  data_source     data_source NOT NULL,
  seq             bigint,
  raw_distance_mm integer,
  fill_percent    double precision CHECK (fill_percent BETWEEN 0 AND 100),
  weight_kg       double precision,
  quality_flags   text[] NOT NULL DEFAULT '{}',
  received_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX telemetry_container_time_idx ON telemetry_readings (container_id, received_at DESC);
CREATE INDEX telemetry_time_idx ON telemetry_readings (received_at);

-- Provenance guard in the database itself: simulated rows can never be written for a physical container.
CREATE FUNCTION reject_simulated_on_hardware() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.data_source = 'SIMULATED'
     AND EXISTS (SELECT 1 FROM containers c WHERE c.container_id = NEW.container_id AND c.is_hardware_bound) THEN
    RAISE EXCEPTION 'SIMULATED data is not allowed on hardware-bound container %', NEW.container_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER telemetry_provenance_guard BEFORE INSERT OR UPDATE ON telemetry_readings
  FOR EACH ROW EXECUTE FUNCTION reject_simulated_on_hardware();
CREATE TRIGGER status_provenance_guard BEFORE INSERT OR UPDATE ON container_status
  FOR EACH ROW EXECUTE FUNCTION reject_simulated_on_hardware();

CREATE TABLE vehicles (
  vehicle_id          text PRIMARY KEY,
  organization_id     text NOT NULL,
  label_en            text NOT NULL,
  label_ar            text NOT NULL,
  vehicle_class       text NOT NULL CHECK (vehicle_class IN ('LIGHT_VAN','HEAVY_COMPACTOR')),
  supported_streams   waste_stream[] NOT NULL CHECK (cardinality(supported_streams) > 0),
  compartment_mode    compartment_mode NOT NULL DEFAULT 'SINGLE_STREAM',
  max_volume_liters   double precision NOT NULL CHECK (max_volume_liters > 0),
  max_weight_kg       double precision NOT NULL CHECK (max_weight_kg > 0),
  fuel_l_per_100km    double precision NOT NULL CHECK (fuel_l_per_100km > 0),
  idle_pto_l_per_stop double precision NOT NULL CHECK (idle_pto_l_per_stop >= 0),
  depot_id            text NOT NULL,
  assigned_driver_id  text REFERENCES actors,
  is_available        boolean NOT NULL DEFAULT true
);

CREATE TABLE vehicle_compartments (
  compartment_id                   text PRIMARY KEY,
  vehicle_id                       text NOT NULL REFERENCES vehicles ON DELETE CASCADE,
  assigned_waste_stream            waste_stream NOT NULL,
  max_volume_liters                double precision NOT NULL CHECK (max_volume_liters > 0),
  max_weight_kg                    double precision NOT NULL CHECK (max_weight_kg > 0),
  is_physically_separated_verified boolean NOT NULL DEFAULT false,
  verified_by                      text,
  verified_at                      timestamptz,
  UNIQUE (vehicle_id, assigned_waste_stream),
  CHECK (NOT is_physically_separated_verified OR (verified_by IS NOT NULL AND verified_at IS NOT NULL))
);

-- Load on board per stream since the last unload.
CREATE TABLE vehicle_loads (
  vehicle_id    text NOT NULL REFERENCES vehicles ON DELETE CASCADE,
  waste_stream  waste_stream NOT NULL,
  volume_liters double precision NOT NULL DEFAULT 0 CHECK (volume_liters >= 0),
  weight_kg     double precision NOT NULL DEFAULT 0 CHECK (weight_kg >= 0),
  PRIMARY KEY (vehicle_id, waste_stream)
);

-- Purge rule: every login deletes rows that expired or were revoked more than 7 days ago. No cron needed.
CREATE TABLE sessions (
  session_id         bigserial PRIMARY KEY,
  session_token_hash text NOT NULL UNIQUE,             -- HMAC-SHA-256 of the 256-bit cookie token
  role               user_role NOT NULL CHECK (role <> 'VIEWER'),
  actor_id           text NOT NULL REFERENCES actors,
  expires_at         timestamptz NOT NULL,
  revoked_at         timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE INDEX sessions_expiry_idx ON sessions (expires_at);

CREATE TABLE routes (
  route_id            bigserial PRIMARY KEY,
  run_id              uuid NOT NULL,
  organization_id     text NOT NULL,
  route_type          text NOT NULL DEFAULT 'OPTIMIZED' CHECK (route_type = 'OPTIMIZED'),
  vehicle_id          text NOT NULL REFERENCES vehicles,
  status              route_status NOT NULL DEFAULT 'ACTIVE',
  waste_streams       waste_stream[] NOT NULL,
  total_distance_km   double precision NOT NULL CHECK (total_distance_km >= 0),
  drive_minutes       double precision NOT NULL CHECK (drive_minutes >= 0),
  service_minutes     double precision NOT NULL CHECK (service_minutes >= 0),
  solver_source       solver_source NOT NULL,
  geometry_quality    geometry_quality NOT NULL,
  geometry            jsonb NOT NULL,                  -- [{from,to,quality,polyline|null}]
  computed_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX routes_run_idx ON routes (run_id);
CREATE UNIQUE INDEX routes_one_active_per_vehicle ON routes (vehicle_id) WHERE status = 'ACTIVE';

CREATE TABLE route_stops (
  stop_id             bigserial PRIMARY KEY,
  route_id            bigint NOT NULL REFERENCES routes ON DELETE CASCADE,
  container_id        text NOT NULL REFERENCES containers,
  stop_sequence       integer NOT NULL CHECK (stop_sequence > 0),
  waste_stream        waste_stream NOT NULL,
  snapshot_fill_pct   double precision,
  snapshot_weight_kg  double precision,
  weight_is_estimated boolean NOT NULL DEFAULT false,
  trigger_reasons     text[] NOT NULL,
  priority            smallint NOT NULL CHECK (priority BETWEEN 1 AND 3),
  picked_up_at        timestamptz,
  exception           pickup_exception,
  exception_at        timestamptz,
  completed_by        text,
  UNIQUE (route_id, stop_sequence),
  UNIQUE (route_id, container_id),
  CHECK (picked_up_at IS NULL OR exception IS NULL)
);

CREATE TABLE unload_events (
  id            bigserial PRIMARY KEY,
  vehicle_id    text NOT NULL REFERENCES vehicles,
  depot_id      text NOT NULL,
  volume_liters double precision NOT NULL,
  weight_kg     double precision NOT NULL,
  unloaded_by   text NOT NULL,
  unloaded_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE alerts (
  id           bigserial PRIMARY KEY,
  container_id text NOT NULL REFERENCES containers ON DELETE CASCADE,
  alert_type   text NOT NULL,
  severity     alert_severity NOT NULL,
  data_source  data_source,
  message_en   text NOT NULL,
  message_ar   text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  resolved_at  timestamptz
);
CREATE UNIQUE INDEX alerts_one_open_per_type ON alerts (container_id, alert_type) WHERE resolved_at IS NULL;

CREATE TABLE road_matrix_cache (
  from_id    text NOT NULL,
  to_id      text NOT NULL,
  distance_m integer NOT NULL CHECK (distance_m >= 0),
  duration_s integer NOT NULL CHECK (duration_s >= 0),
  source     text NOT NULL,
  fetched_at timestamptz NOT NULL,
  PRIMARY KEY (from_id, to_id)
);

CREATE TABLE route_polylines (
  from_id    text NOT NULL,
  to_id      text NOT NULL,
  polyline   text NOT NULL,                            -- encoded polyline, precision 5
  source     text NOT NULL,
  fetched_at timestamptz NOT NULL,
  PRIMARY KEY (from_id, to_id)
);

CREATE TABLE app_settings (
  id                      boolean PRIMARY KEY DEFAULT true CHECK (id),
  diesel_price_jod_per_l  double precision NOT NULL DEFAULT 0.900 CHECK (diesel_price_jod_per_l > 0),
  driver_hourly_jod       double precision NOT NULL DEFAULT 3.50 CHECK (driver_hourly_jod >= 0),
  planning_horizon_hours  double precision NOT NULL DEFAULT 6 CHECK (planning_horizon_hours > 0),
  replay_mode             boolean NOT NULL DEFAULT false,
  simulator_running       boolean NOT NULL DEFAULT true
);
