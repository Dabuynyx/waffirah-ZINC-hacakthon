#include "config.h"
#if FILL_SENSOR == FILL_SIMULATED || WEIGHT_SENSOR == WEIGHT_SIMULATED
#include <Arduino.h>
#include "Sensors.h"
// For checking Wi-Fi, TLS and the API with a bare board. These numbers are not measurements.
// The server cannot tell them from real ones, so never use this build in front of an audience.
static int phase() { return (millis() / 20000) % 4; }  // empty, box, box and bottle, collected
#endif
#if FILL_SENSOR == FILL_SIMULATED
class SimulatedFill : public IFillSensor {
 public:
  bool init() override { return true; }
  int readDistanceMm() override { const int p = phase(); return (p == 1 || p == 2 ? 135 : 392) + static_cast<int>(random(-2, 3)); }
  SensorHealth healthCheck() override { return SensorHealth::OK; }
};
IFillSensor& fillSensor() { static SimulatedFill d; return d; }
#endif
#if WEIGHT_SENSOR == WEIGHT_SIMULATED
class SimulatedWeight : public IWeightSensor {
 public:
  bool init() override { return true; }
  float readWeightKg() override { const int p = phase(); return (p == 1 ? 0.15f : p == 2 ? 2.15f : 0.0f) + random(-3, 4) / 1000.0f; }
  void tare() override {}
  bool calibrate(float) override { return true; }
  SensorHealth healthCheck() override { return SensorHealth::OK; }
};
IWeightSensor& weightSensor() { static SimulatedWeight d; return d; }
#endif
