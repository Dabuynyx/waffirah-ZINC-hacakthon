import { defineConfig } from "vitest/config";
export default defineConfig({ test: { globalSetup: "tests/setup/postgres.ts", env: { LOG: "off" }, testTimeout: 20_000, hookTimeout: 30_000, maxWorkers: 4 } });
