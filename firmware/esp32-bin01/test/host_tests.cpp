// Runs on a computer, not on the board. It proves the logic, not the hardware.
#include <cstring>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include "../src/core/Filter.h"
#include "../src/core/Protocol.h"
#include "../src/core/RingBuffer.h"
#include "vectors.gen.h"

static int failed = 0, passed = 0;
#define CHECK(name, cond) do { if (cond) passed++; else { failed++; std::cout << "FAIL " << name << " (" #cond ")\n"; } } while (0)

int main() {
  for (const auto& v : VECTORS) {
    const auto r = v.weight ? core::filterWeight(v.samples, 10) : core::filterDistance(v.samples, 10);
    CHECK(v.name, r.ok == v.ok);
    if (v.ok) CHECK(v.name, std::fabs(r.value - v.value) < 0.0015f);
    if (v.weight && v.ok) CHECK(v.name, core::isOverload(r.value) == v.overload);
  }
  { core::Window w; for (int i = 0; i < 9; i++) w.add(NAN); CHECK("window", !w.full() && w.failures() == 9); w.add(1); w.add(2); CHECK("window wraps", w.full() && w.failures() == 8); }

  core::RingBuffer<core::Reading, 20> b; core::Reading r, o;
  for (uint32_t i = 1; i <= 25; i++) { r.seq = i; CHECK("push", b.push(r) == (i <= 20)); }
  CHECK("holds 20", b.size() == 20); b.peek(o); CHECK("oldest dropped", o.seq == 6);
  r.seq = 26; b.push(r); CHECK("in-flight entry already dropped", !b.popIf(6) && b.size() == 20);
  for (uint32_t i = 7; i <= 26; i++) { b.peek(o); CHECK("drains in order", o.seq == i && b.popIf(i)); }
  CHECK("empty", !b.peek(o) && !b.popIf(0));

  uint32_t w = 0; const uint32_t want[] = {2000, 4000, 8000, 16000, 30000, 30000};
  for (uint32_t x : want) { w = core::nextBackoffMs(w); CHECK("backoff", w == x); }

  core::Reading a; a.tof = core::Tof::OK; a.cell = core::Cell::OK; a.distance_mm = 400; core::Reading c = a;
  CHECK("first", core::shouldQueue(0, 0, false, a, c));
  CHECK("quiet", !core::shouldQueue(3999, 0, true, a, c)); CHECK("heartbeat", core::shouldQueue(4000, 0, true, a, c));
  c.distance_mm = 385; CHECK("rate limit", !core::shouldQueue(2099, 0, true, a, c)); CHECK("15 mm", core::shouldQueue(2100, 0, true, a, c));
  c.distance_mm = 386; CHECK("14 mm", !core::shouldQueue(3000, 0, true, a, c)); c = a; c.weight_kg = 0.15f; CHECK("0.15 kg", core::shouldQueue(3000, 0, true, a, c));
  c = a; c.cell = core::Cell::TIMEOUT; CHECK("fault reported early", core::shouldQueue(2100, 0, true, a, c));
  CHECK("millis wrap", !core::shouldQueue(1000, 0xFFFFFFFFu - 500, true, a, a) && core::shouldQueue(3600, 0xFFFFFFFFu - 500, true, a, a));

  using A = core::Action;
  CHECK("answers", core::actionFor(200) == A::DONE && core::actionFor(422) == A::DISCARD && core::actionFor(400) == A::DISCARD && core::actionFor(401) == A::RETRY_KEY && core::actionFor(429) == A::RETRY && core::actionFor(503) == A::RETRY && core::actionFor(-1) == A::RETRY);

  // The same file is checked against the server's schema in tests/firmware-contract.test.ts.
  std::ostringstream made; char buf[384]; core::Reading p;
  auto add = [&](const char* sep) { const size_t n = core::buildPayload(buf, sizeof buf, "ESP32-BIN01-A", p, -58, 241320); CHECK("fits", n > 0 && n == std::strlen(buf)); made << sep << buf; };
  p.seq = 1042; p.uptime_s = 4168; p.distance_mm = 230; p.weight_kg = 0.42f; p.tof = core::Tof::OK; p.cell = core::Cell::OK; add("[\n");
  p.tof = core::Tof::TIMEOUT; add(",\n"); p.tof = core::Tof::OUT_OF_RANGE; p.cell = core::Cell::TIMEOUT; add(",\n");
  p.seq = 4294967295u; p.uptime_s = 4294967295u; p.tof = core::Tof::OK; p.cell = core::Cell::OK; p.weight_kg = -49.9999f; add(",\n"); made << "\n]\n";
  std::ifstream f("test/payload-samples.json"); std::stringstream saved; saved << f.rdbuf(); std::string s = saved.str(); s.erase(std::remove(s.begin(), s.end(), '\r'), s.end());
  if (s != made.str()) { std::ofstream("test/payload-samples.actual.json") << made.str(); }
  CHECK("payload matches test/payload-samples.json", s == made.str());
  char tiny[40]; CHECK("small buffer refused", core::buildPayload(tiny, sizeof tiny, "ESP32-BIN01-A", p, 0, 0) == 0);

  std::cout << passed << " checks passed, " << failed << " failed (host logic only, no hardware)\n";
  return failed ? 1 : 0;
}
