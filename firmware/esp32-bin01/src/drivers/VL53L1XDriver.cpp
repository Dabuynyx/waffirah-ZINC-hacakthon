#include "config.h"
#if FILL_SENSOR == FILL_VL53L1X
#include <VL53L1X.h>
#include "I2CBus.h"
#include "Sensors.h"
class VL53L1XDriver : public IFillSensor {
 public:
  bool init() override {
    recoverI2C();
    tof_.setTimeout(100);
    ok_ = tof_.init();
    if (ok_) { tof_.setDistanceMode(VL53L1X::Short); tof_.setMeasurementTimingBudget(33000); tof_.startContinuous(50); }
    return ok_;
  }
  int readDistanceMm() override {
    if (!ok_) return DISTANCE_FAILED;
    const uint16_t mm = tof_.read();
    if (tof_.timeoutOccurred()) return DISTANCE_FAILED;
    return tof_.ranging_data.range_status == VL53L1X::RangeValid ? mm : 8190;
  }
  SensorHealth healthCheck() override { return ok_ && tof_.last_status == 0 ? SensorHealth::OK : SensorHealth::FAULT; }
 private:
  VL53L1X tof_;
  bool ok_ = false;
};
IFillSensor& fillSensor() { static VL53L1XDriver d; return d; }
#endif
