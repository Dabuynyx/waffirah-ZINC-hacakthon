import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import YAML from "yaml";
import * as contract from "../shared/contract";
import { type H, harness } from "./setup/harness";
let h: H; beforeAll(async () => { h = await harness(); }); afterAll(() => h.close());
const api = YAML.parse(readFileSync("specs/openapi-v1.yaml", "utf8"), { merge: true });
it("migration is an exact copy of the canonical schema", () => expect(readFileSync("server/db/migrations/0001_init.sql", "utf8")).toBe(readFileSync("specs/database-schema.sql", "utf8")));
it("every $ref resolves", () => { const bad: string[] = []; (function walk(o: any) { if (o && typeof o === "object") { if (o.$ref && !o.$ref.slice(2).split("/").reduce((a: any, k: string) => a?.[k], api)) bad.push(o.$ref); Object.values(o).forEach(walk); } })(api); expect(bad).toEqual([]); });
it("database enums match OpenAPI and the shared types", async () => {
  const labels = async (t: string) => (await h.db.query("SELECT enumlabel FROM pg_enum JOIN pg_type ON enumtypid = pg_type.oid WHERE typname = $1 ORDER BY enumsortorder", [t])).rows.map((r) => r.enumlabel);
  const s = api.components.schemas;
  for (const [db, name] of [["waste_stream", "WasteStream"], ["data_source", "DataSource"], ["condition_state", "ConditionState"], ["pickup_exception", "PickupException"], ["solver_source", "SolverSource"], ["confidence_level", "Confidence"]]) expect(await labels(db)).toEqual(s[name].enum);
  expect(await labels("waste_stream")).toEqual([...contract.WASTE_STREAMS]); expect(await labels("pickup_exception")).toEqual([...contract.PICKUP_EXCEPTIONS]);
});
it("every documented endpoint exists, and nothing undocumented does", async () => {
  const documented: string[] = [];
  for (const [path, ops] of Object.entries<any>(api.paths)) for (const m of Object.keys(ops).filter((k) => ["get", "post", "patch"].includes(k))) documented.push(`${m} ${path.replace("/api/v1", "").replace(/\{(\w+)\}/g, ":$1")}`);
  const served = readFileSync("server/app.ts", "utf8").matchAll(/(?:api|app)\.(get|post|patch)\("(\/[^"]+)"/g);
  expect([...served].map((m) => `${m[1]} ${m[2].replace("/api/v1", "")}`).filter((x) => x !== "get /healthz").sort()).toEqual(documented.sort());
});
it("a real snapshot matches the documented required fields", async () => {
  const snap = (await h.client().get("/snapshot")).body, s = api.components.schemas;
  for (const k of s.Snapshot.required) expect(snap).toHaveProperty(k);
  for (const c of snap.containers) for (const k of Object.keys(s.Container.properties)) expect(c).toHaveProperty(k);
});
