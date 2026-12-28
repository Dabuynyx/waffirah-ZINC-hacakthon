#pragma once
enum class SensorHealth { OK, FAULT };
constexpr int DISTANCE_FAILED = -1;
struct IFillSensor {
  virtual ~IFillSensor() = default;
  virtual bool init() = 0;
  virtual int readDistanceMm() = 0;  // DISTANCE_FAILED on timeout
  virtual SensorHealth healthCheck() = 0;
};
struct IWeightSensor {
  virtual ~IWeightSensor() = default;
  virtual bool init() = 0;
  virtual float readWeightKg() = 0;  // NAN on timeout
  virtual void tare() = 0;
  virtual bool calibrate(float knownKg) = 0;
  virtual SensorHealth healthCheck() = 0;
};
IFillSensor& fillSensor();
IWeightSensor& weightSensor();
