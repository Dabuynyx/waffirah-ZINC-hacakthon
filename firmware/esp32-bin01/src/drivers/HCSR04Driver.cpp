#include "config.h"
#if FILL_SENSOR == FILL_HCSR04
#include <Arduino.h>
#include "Sensors.h"
// ECHO is a 5 V signal. It needs a 1k and 2k divider before GPIO 17.
class HCSR04Driver : public IFillSensor {
 public:
  bool init() override { pinMode(PIN_TRIG, OUTPUT); pinMode(PIN_ECHO, INPUT); digitalWrite(PIN_TRIG, LOW); return true; }
  int readDistanceMm() override {
    digitalWrite(PIN_TRIG, HIGH); delayMicroseconds(10); digitalWrite(PIN_TRIG, LOW);
    const unsigned long us = pulseIn(PIN_ECHO, HIGH, 25000);
    seen_ = us > 0;
    return us ? static_cast<int>(us * 0.1715f) : DISTANCE_FAILED;
  }
  SensorHealth healthCheck() override { return seen_ ? SensorHealth::OK : SensorHealth::FAULT; }
 private:
  bool seen_ = false;
};
IFillSensor& fillSensor() { static HCSR04Driver d; return d; }
#endif
