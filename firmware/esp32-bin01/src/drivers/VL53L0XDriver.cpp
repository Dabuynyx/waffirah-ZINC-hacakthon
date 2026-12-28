#include "config.h"
#if FILL_SENSOR == FILL_VL53L0X
#include <VL53L0X.h>
#include "I2CBus.h"
#include "Sensors.h"
class VL53L0XDriver : public IFillSensor {
 public:
  bool init() override {
    recoverI2C();
    tof_.setTimeout(100);
    ok_ = tof_.init();
    if (ok_) { tof_.setMeasurementTimingBudget(33000); tof_.startContinuous(); }
    return ok_;
  }
  int readDistanceMm() override {
    if (!ok_) return DISTANCE_FAILED;
    const uint16_t mm = tof_.readRangeContinuousMillimeters();
    return tof_.timeoutOccurred() || tof_.last_status != 0 ? DISTANCE_FAILED : mm;
  }
  SensorHealth healthCheck() override { return ok_ && tof_.readReg(VL53L0X::IDENTIFICATION_MODEL_ID) == 0xEE ? SensorHealth::OK : SensorHealth::FAULT; }
 private:
  VL53L0X tof_;
  bool ok_ = false;
};
IFillSensor& fillSensor() { static VL53L0XDriver d; return d; }
#endif
