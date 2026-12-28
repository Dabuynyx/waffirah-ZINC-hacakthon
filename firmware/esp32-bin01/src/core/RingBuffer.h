#pragma once
#include <cstddef>
namespace core {
/** Fixed size, no heap. When full, the oldest entry is dropped. T needs a `seq` field. */
template <typename T, size_t N>
class RingBuffer {
 public:
  bool push(const T& v) {  // returns false when an old entry was dropped
    const bool dropped = size_ == N;
    if (dropped) { head_ = (head_ + 1) % N; size_--; }
    data_[(head_ + size_++) % N] = v;
    return !dropped;
  }
  bool peek(T& out) const { if (!size_) return false; out = data_[head_]; return true; }
  /** Removes the oldest entry only if it is still the one that was sent. A push may have dropped it meanwhile. */
  bool popIf(unsigned long seq) {
    if (!size_ || data_[head_].seq != seq) return false;
    head_ = (head_ + 1) % N; size_--;
    return true;
  }
  size_t size() const { return size_; }
 private:
  T data_[N] = {};
  size_t head_ = 0, size_ = 0;
};
}  // namespace core
