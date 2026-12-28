#pragma once
#include <Arduino.h>
#include <Wire.h>
#include "config.h"
/** Frees a sensor that is holding SDA low: 9 clock pulses, then a STOP, then a fresh start. */
inline void recoverI2C() {
  Wire.end();
  pinMode(PIN_SDA, INPUT_PULLUP);
  pinMode(PIN_SCL, OUTPUT_OPEN_DRAIN);
  digitalWrite(PIN_SCL, HIGH);
  for (int i = 0; i < 9; i++) { digitalWrite(PIN_SCL, LOW); delayMicroseconds(5); digitalWrite(PIN_SCL, HIGH); delayMicroseconds(5); }
  pinMode(PIN_SDA, OUTPUT_OPEN_DRAIN);
  digitalWrite(PIN_SDA, LOW); delayMicroseconds(5);
  digitalWrite(PIN_SDA, HIGH); delayMicroseconds(5);
  Wire.begin(PIN_SDA, PIN_SCL, 400000);
  Wire.setTimeOut(50);
}
