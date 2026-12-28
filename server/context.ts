import type { Config } from "./config";
import type { Db } from "./db";
import type { Bus } from "./events/bus";
export interface Ctx { cfg: Config; db: Db; bus: Bus; now(): number; needsRoute(): void }
export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown, public retryAfter?: number) { super(message); }
}
