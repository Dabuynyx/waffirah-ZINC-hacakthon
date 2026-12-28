#!/bin/sh
# Needs only g++. Run from firmware/esp32-bin01, or use `npm run firmware:test`.
set -e
g++ -std=c++17 -Wall -Wextra -Werror -fsanitize=address,undefined -g -o /tmp/host_tests test/host_tests.cpp
/tmp/host_tests
