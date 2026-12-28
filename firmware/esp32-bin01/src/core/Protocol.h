#pragma once
// Contract v1.0.0: when to send, what to send, and what each answer means.
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>

namespace core {
enum class Tof : uint8_t { OK, TIMEOUT, OUT_OF_RANGE };
enum class Cell : uint8_t { OK, TIMEOUT };

struct Reading {
  uint32_t seq = 0, uptime_s = 0;
  int distance_mm = 0;
  float weight_kg = 0;
  Tof tof = Tof::TIMEOUT;
  Cell cell = Cell::TIMEOUT;
};

constexpr uint32_t HEARTBEAT_MS = 4000, MIN_GAP_MS = 2100;
constexpr int DELTA_MM = 15;
constexpr float DELTA_KG = 0.15f;

/** Unsigned subtraction keeps this correct when millis() wraps after 49 days. */
inline bool shouldQueue(uint32_t now, uint32_t lastQueued, bool any, const Reading& prev, const Reading& cur) {
  if (!any) return true;
  const uint32_t gap = now - lastQueued;
  if (gap < MIN_GAP_MS) return false;
  if (gap >= HEARTBEAT_MS || prev.tof != cur.tof || prev.cell != cur.cell) return true;
  if (cur.tof == Tof::OK && std::abs(cur.distance_mm - prev.distance_mm) >= DELTA_MM) return true;
  return cur.cell == Cell::OK && std::fabs(cur.weight_kg - prev.weight_kg) >= DELTA_KG - 1e-4f;
}
inline uint32_t nextBackoffMs(uint32_t current) {
  if (current == 0) return 2000;
  return current >= 16000 ? 30000 : current * 2;
}
enum class Action { DONE, DISCARD, RETRY, RETRY_KEY };
inline Action actionFor(int http) {
  if (http == 200) return Action::DONE;
  if (http == 401) return Action::RETRY_KEY;
  if (http == 400 || http == 413 || http == 422) return Action::DISCARD;
  return Action::RETRY;  // 429, 5xx and negative connection errors
}
/** Returns the length, or 0 if the buffer is too small. A failed sensor sends null, never a made-up number. */
inline size_t buildPayload(char* out, size_t cap, const char* device, const Reading& r, int rssi, uint32_t heap) {
  char mm[12] = "null", kg[20] = "null";
  if (r.tof == Tof::OK) snprintf(mm, sizeof mm, "%d", r.distance_mm);
  if (r.cell == Cell::OK && std::isfinite(r.weight_kg)) snprintf(kg, sizeof kg, "%.3f", static_cast<double>(r.weight_kg));
  if (rssi > 0) rssi = 0;
  if (rssi < -127) rssi = -127;
  const char* tof = r.tof == Tof::OK ? "OK" : r.tof == Tof::TIMEOUT ? "TOF_TIMEOUT" : "TOF_OUT_OF_RANGE";
  const int n = snprintf(out, cap,
      "{\"device_id\":\"%s\",\"seq\":%lu,\"raw_distance_mm\":%s,\"weight_kg\":%s,\"rssi_dbm\":%d,\"uptime_s\":%lu,\"free_heap_bytes\":%lu,"
      "\"sensor_status\":{\"tof\":\"%s\",\"loadcell\":\"%s\"}}",
      device, static_cast<unsigned long>(r.seq), mm, kg, rssi, static_cast<unsigned long>(r.uptime_s), static_cast<unsigned long>(heap), tof,
      r.cell == Cell::OK ? "OK" : "HX711_TIMEOUT");
  return n > 0 && static_cast<size_t>(n) < cap ? static_cast<size_t>(n) : 0;
}
}  // namespace core
