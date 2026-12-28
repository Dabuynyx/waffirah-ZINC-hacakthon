import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { Packet } from "../server/telemetry";
const samples = JSON.parse(readFileSync("firmware/esp32-bin01/test/payload-samples.json", "utf8"));
it.each<any>(samples)("the server accepts firmware payload %#", (p: any) => expect(Packet.strict().parse(p)).toEqual(p));
it("the C++ vectors match the shared JSON vectors", () => {
  const h = readFileSync("firmware/esp32-bin01/test/vectors.gen.h", "utf8"), v = JSON.parse(readFileSync("specs/sensor-filtering-test-vectors.json", "utf8"));
  const rows = [...h.matchAll(/^ {2}\{"([^"]+)", (true|false), \{([^}]+)\}, (true|false), ([^,]+), (true|false)\}/gm)];
  const num = (s: string) => (s === "NAN" ? null : parseFloat(s));
  expect(rows.map((r) => [r[1], r[2] === "true", r[3].split(", ").map(num), r[4] === "true"])).toEqual([...v.distance.map((t: any) => [t.name, false, t.samples, t.expect.ok]), ...v.weight.map((t: any) => [t.name, true, t.samples, t.expect.ok])]);
});
