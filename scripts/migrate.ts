import { createPool, migrate } from "../server/db";
import { seed } from "../server/db/seed";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const db = createPool(process.env.DATABASE_URL);
await migrate(db);
if (process.argv.includes("--seed")) await seed(db, process.env.DEVICE_BIN01_KEY_HASH || null);
await db.end();
