// WAFFIRHA BIN-01. Core 1 reads the sensors, core 0 talks to the server. See specs/esp32-firmware-architecture.md.
#include <Arduino.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <esp_task_wdt.h>
#include <time.h>
#include "config.h"
#include "core/Filter.h"
#include "core/Protocol.h"
#include "core/RingBuffer.h"
#include "drivers/Sensors.h"
#if __has_include("secrets.h")
#include "secrets.h"
#else
#error "Copy include/secrets.h.example to include/secrets.h and fill it in."
#endif

static core::RingBuffer<core::Reading, 20> buffer;
static SemaphoreHandle_t bufferLock;

static void pause(uint32_t ms) {  // long waits must not starve the watchdog
  while (ms) { const uint32_t step = ms > 1000 ? 1000 : ms; vTaskDelay(pdMS_TO_TICKS(step)); esp_task_wdt_reset(); ms -= step; }
}

static void serialCommands() {
  switch (Serial.available() ? Serial.read() : 0) {
    case 't': weightSensor().tare(); Serial.println("[scale] tared"); break;
    case 'c': Serial.println(weightSensor().calibrate(CALIBRATION_KG) ? "[scale] calibrated" : "[scale] calibration failed: tare first, then add the known weight"); break;
  }
}

static void sensorTask(void*) {
  esp_task_wdt_add(nullptr);
  core::Window mm, kg;
  core::Reading last;
  bool any = false;
  uint32_t lastQueued = 0, lastRetry = millis(), seq = 0;
  if (!fillSensor().init()) Serial.println("[tof] not found");
  if (!weightSensor().init()) Serial.println("[scale] not found");
  TickType_t wake = xTaskGetTickCount();
  for (;;) {
    esp_task_wdt_reset();
    serialCommands();
    const int d = fillSensor().readDistanceMm();
    mm.add(d == DISTANCE_FAILED ? NAN : static_cast<float>(d));
    kg.add(weightSensor().readWeightKg());
    const uint32_t now = millis();
    if (mm.full()) {
      const core::Filtered fd = core::filterDistance(mm.data(), mm.size()), fw = core::filterWeight(kg.data(), kg.size());
      core::Reading r;
      r.uptime_s = now / 1000;
      r.tof = fd.ok ? core::Tof::OK : mm.failures() >= core::MIN_GOOD ? core::Tof::TIMEOUT : core::Tof::OUT_OF_RANGE;
      r.cell = fw.ok ? core::Cell::OK : core::Cell::TIMEOUT;
      r.distance_mm = static_cast<int>(fd.value);
      r.weight_kg = fw.value;
      if (core::shouldQueue(now, lastQueued, any, last, r)) {
        r.seq = ++seq;
        if (fd.ok && r.distance_mm < 25) Serial.println("[tof] lens may be covered");
        if (fw.ok && core::isOverload(r.weight_kg)) Serial.println("[scale] over 5 kg");
        xSemaphoreTake(bufferLock, portMAX_DELAY);
        const bool kept = buffer.push(r);
        xSemaphoreGive(bufferLock);
        if (!kept) Serial.println("[buffer] full, oldest reading dropped");
        last = r; lastQueued = now; any = true;
      }
      // One failed sensor never stops the other. Try to bring it back every 5 s.
      if (now - lastRetry > 5000) {
        lastRetry = now;
        if (r.tof == core::Tof::TIMEOUT) { esp_task_wdt_reset(); fillSensor().init(); }
        if (r.cell == core::Cell::TIMEOUT) weightSensor().init();
      }
    }
    vTaskDelayUntil(&wake, pdMS_TO_TICKS(SAMPLE_MS));
    if (xTaskGetTickCount() - wake > pdMS_TO_TICKS(1000)) wake = xTaskGetTickCount();  // do not rush to catch up
  }
}

static bool online() {
  if (WiFi.status() != WL_CONNECTED) return false;
#ifndef ALLOW_INSECURE_TLS
  if (time(nullptr) < 1700000000) return false;  // certificates cannot be checked before the clock is set
#endif
  return true;
}

static void networkTask(void*) {
  esp_task_wdt_add(nullptr);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  configTime(0, 0, "pool.ntp.org", "time.google.com");
  static WiFiClientSecure tls;
#ifdef ALLOW_INSECURE_TLS
  tls.setInsecure();
  Serial.println("[tls] WARNING: certificate checks are off. Bench use only.");
#else
  tls.setCACert(ROOT_CA_PEM);
#endif
  tls.setHandshakeTimeout(8);
  static HTTPClient http;
  http.setReuse(true);
  http.setConnectTimeout(6000);
  http.setTimeout(6000);
  uint32_t backoff = 0, offlineSince = millis();
  for (;;) {
    esp_task_wdt_reset();
    if (!online()) {
      if (millis() - offlineSince > 20000) { offlineSince = millis(); WiFi.disconnect(); WiFi.begin(WIFI_SSID, WIFI_PASSWORD); }
      pause(250);
      continue;
    }
    offlineSince = millis();
    core::Reading r;
    xSemaphoreTake(bufferLock, portMAX_DELAY);
    const bool have = buffer.peek(r);
    xSemaphoreGive(bufferLock);
    if (!have) { pause(50); continue; }

    const uint32_t started = millis(), heap = ESP.getFreeHeap();
    if (heap < LOW_HEAP_BYTES) Serial.printf("[heap] low: %lu bytes\n", static_cast<unsigned long>(heap));
    char body[384];
    const size_t len = core::buildPayload(body, sizeof body, DEVICE_ID, r, WiFi.RSSI(), heap);
    int code = -1;
    if (http.begin(tls, API_URL)) {
      http.addHeader("Content-Type", "application/json");
      http.addHeader("X-Device-Key", DEVICE_KEY);
      code = http.POST(reinterpret_cast<uint8_t*>(body), len);
      if (code == 200) {
        JsonDocument reply;
        if (!deserializeJson(reply, http.getString())) digitalWrite(PIN_LED, reply["trigger_collection"].as<bool>() ? HIGH : LOW);
      }
      http.end();
    }
    const core::Action action = core::actionFor(code);
    Serial.printf("[post] seq=%lu code=%d heap=%lu\n", static_cast<unsigned long>(r.seq), code, static_cast<unsigned long>(heap));
    if (action == core::Action::DONE || action == core::Action::DISCARD) {
      xSemaphoreTake(bufferLock, portMAX_DELAY);
      buffer.popIf(r.seq);
      xSemaphoreGive(bufferLock);
      backoff = 0;
      const uint32_t took = millis() - started;
      if (took < core::MIN_GAP_MS) pause(core::MIN_GAP_MS - took);
    } else {
      if (action == core::Action::RETRY_KEY) Serial.println("[post] the server rejected the device key");
      backoff = core::nextBackoffMs(backoff);
      pause(backoff);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT);
  digitalWrite(PIN_LED, LOW);
  bufferLock = xSemaphoreCreateMutex();
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  const esp_task_wdt_config_t wdt = {WATCHDOG_S * 1000, 0, true};
  esp_task_wdt_reconfigure(&wdt);
#else
  esp_task_wdt_init(WATCHDOG_S, true);
#endif
  xTaskCreatePinnedToCore(sensorTask, "sensors", 6144, nullptr, 2, nullptr, 1);
  xTaskCreatePinnedToCore(networkTask, "network", 12288, nullptr, 1, nullptr, 0);
}
void loop() { vTaskDelay(portMAX_DELAY); }
