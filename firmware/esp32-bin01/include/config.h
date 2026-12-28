#pragma once
#include <stdint.h>
// Sensor choice. platformio.ini can override these.
#define FILL_VL53L0X 1
#define FILL_VL53L1X 2
#define FILL_HCSR04 3
#define FILL_SIMULATED 4
#define WEIGHT_HX711 1
#define WEIGHT_SIMULATED 2
#ifndef FILL_SENSOR
#define FILL_SENSOR FILL_VL53L0X
#endif
#ifndef WEIGHT_SENSOR
#define WEIGHT_SENSOR WEIGHT_HX711
#endif

// Pins from docs/02. Never pull GPIO 12 high at boot.
constexpr int PIN_SDA = 21, PIN_SCL = 22;
constexpr int PIN_HX711_DT = 18, PIN_HX711_SCK = 19;
constexpr int PIN_TRIG = 16, PIN_ECHO = 17;
constexpr int PIN_LED = 2;  // on-board LED, driven only after boot

constexpr uint32_t SAMPLE_MS = 100;           // HX711 gives 10 samples per second
constexpr float DEFAULT_SCALE_FACTOR = 420000.0f;  // raw units per kg. Placeholder until you calibrate
constexpr float CALIBRATION_KG = 1.5f;
constexpr uint32_t LOW_HEAP_BYTES = 120 * 1024;
constexpr uint32_t WATCHDOG_S = 30;           // longer than all network timeouts together
