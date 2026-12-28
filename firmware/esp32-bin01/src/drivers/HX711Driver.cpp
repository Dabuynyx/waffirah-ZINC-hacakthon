#include "config.h"
#if WEIGHT_SENSOR == WEIGHT_HX711
#include <Arduino.h>
#include <HX711.h>
#include <Preferences.h>
#include "Sensors.h"
class HX711Driver : public IWeightSensor {
 public:
  bool init() override {
    Preferences p;
    p.begin("bin01", true);
    offset_ = p.getFloat("offset", 0);
    scale_ = p.getFloat("scale", DEFAULT_SCALE_FACTOR);
    p.end();
    adc_.begin(PIN_HX711_DT, PIN_HX711_SCK, true);  // fastProcessor: the ESP32 clock is too quick without it
    return ready();
  }
  float readWeightKg() override { float raw; return read(raw) ? (raw - offset_) / scale_ : NAN; }
  void tare() override { float raw; if (average(raw)) { offset_ = raw; save("offset", raw); } }
  bool calibrate(float knownKg) override {
    float raw;
    if (knownKg <= 0 || !average(raw) || fabsf(raw - offset_) < 1000) return false;
    scale_ = (raw - offset_) / knownKg;
    save("scale", scale_);
    return true;
  }
  SensorHealth healthCheck() override { return ready() ? SensorHealth::OK : SensorHealth::FAULT; }
 private:
  // read() waits forever if the chip is missing, so always check readiness first.
  bool ready() { return adc_.wait_ready_timeout(150, 1); }
  bool read(float& raw) { if (!ready()) return false; raw = adc_.read(); return true; }
  bool average(float& out) { float sum = 0, raw; for (int i = 0; i < 20; i++) { if (!read(raw)) return false; sum += raw; } out = sum / 20; return true; }
  static void save(const char* k, float v) { Preferences p; p.begin("bin01", false); p.putFloat(k, v); p.end(); }
  HX711 adc_;
  float offset_ = 0, scale_ = DEFAULT_SCALE_FACTOR;
};
IWeightSensor& weightSensor() { static HX711Driver d; return d; }
#endif
