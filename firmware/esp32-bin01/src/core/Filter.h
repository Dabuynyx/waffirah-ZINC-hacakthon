#pragma once
// Pure C++ with no Arduino code, so the same file runs in the host tests.
#include <algorithm>
#include <cmath>
#include <cstddef>

namespace core {
constexpr size_t WINDOW = 10;
constexpr size_t MIN_GOOD = 5;

struct Filtered { bool ok; float value; };

inline float medianOf(float* v, size_t n) {
  std::sort(v, v + n);
  return n % 2 ? v[n / 2] : (v[n / 2 - 1] + v[n / 2]) / 2.0f;
}
/** Range check, then MAD outlier rejection, then the median of what is left. */
inline Filtered medianMad(const float* samples, size_t n, float lo, float hi, float floorDev) {
  float good[WINDOW], dev[WINDOW];
  size_t k = 0;
  for (size_t i = 0; i < n && k < WINDOW; i++)
    if (!std::isnan(samples[i]) && samples[i] >= lo && samples[i] <= hi) good[k++] = samples[i];
  if (k < MIN_GOOD) return {false, 0};
  const float mid = medianOf(good, k);
  for (size_t i = 0; i < k; i++) dev[i] = std::fabs(good[i] - mid);
  const float limit = std::max(3.0f * 1.4826f * medianOf(dev, k), floorDev);
  size_t kept = 0;
  for (size_t i = 0; i < k; i++)
    if (std::fabs(good[i] - mid) <= limit) good[kept++] = good[i];
  return {true, medianOf(good, kept)};
}
inline Filtered filterDistance(const float* s, size_t n) {
  Filtered r = medianMad(s, n, 0, 2000, 5.0f);  // 8190 and 65535 mean "no target"
  r.value = std::round(r.value);
  return r;
}
constexpr float OVERLOAD_KG = 5.0f;
inline Filtered filterWeight(const float* s, size_t n) {
  Filtered r = medianMad(s, n, -50, 50, 0.02f);
  if (r.ok && r.value >= -0.2f && r.value <= 0) r.value = 0;
  return r;
}
inline bool isOverload(float kg) { return kg > OVERLOAD_KG; }

/** The last 10 samples, oldest replaced first. NAN marks a failed read. */
class Window {
 public:
  void add(float v) { data_[next_] = v; next_ = (next_ + 1) % WINDOW; if (size_ < WINDOW) size_++; }
  void clear() { size_ = next_ = 0; }
  bool full() const { return size_ == WINDOW; }
  const float* data() const { return data_; }
  size_t size() const { return size_; }
  size_t failures() const { size_t c = 0; for (size_t i = 0; i < size_; i++) c += std::isnan(data_[i]); return c; }
 private:
  float data_[WINDOW] = {};
  size_t next_ = 0, size_ = 0;
};
}  // namespace core
