// Modeled Amman activity curves. Hours are local time (UTC+3). Friday and Saturday are the weekend.
export type Profile = "BUSINESS" | "CAMPUS" | "CAFETERIA" | "MALL" | "STREET";
export function activity(p: Profile, at: Date): number {
  const local = new Date(at.getTime() + 3 * 3_600_000), h = local.getUTCHours(), d = local.getUTCDay();
  const weekend = d === 5 || d === 6;
  const between = (a: number, b: number) => h >= a && h < b;
  switch (p) {
    case "BUSINESS": return weekend ? 0.15 : between(9, 17) ? 1.6 : between(7, 20) ? 0.8 : 0.1;
    case "CAMPUS": return weekend ? 0.1 : between(8, 16) ? 1.7 : between(16, 20) ? 0.6 : 0.1;
    case "CAFETERIA": return weekend ? 0.1 : between(12, 15) ? 2.2 : between(8, 12) ? 1 : between(15, 19) ? 0.6 : 0.1;
    case "MALL": return between(17, 23) ? (weekend ? 2.2 : 1.8) : between(10, 17) ? (weekend ? 1.5 : 1) : 0.2;
    case "STREET": return between(18, 24) ? 1.5 : between(9, 18) ? 1.2 : 0.3;
  }
}
