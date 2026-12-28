# 10. Run and deploy

## Run on a computer

Needs Node.js 20.12 or later. It does not need PostgreSQL, Docker or any key.

```bash
npm ci
npm run dev
```

- Dashboard: http://localhost:5173. Driver app: http://localhost:5173/driver.
- The first start creates `.env` with new secrets and a private PostgreSQL in `.data/`. Git ignores both. The PINs are in the comments at the top of `.env`.
- To use your own database, set `DATABASE_URL`.

| Command | Does |
| :-- | :-- |
| `npm test` | all tests, against a temporary real PostgreSQL |
| `npm run typecheck` and `npm run build` | type check, production build |
| `npm run dev -- --production` | runs the production build on port 3000 with the private database. Build first |
| `npm run check:dev` | with `npm run dev` running: checks login, roles, telemetry and live updates. It adds one test reading to BIN-01 and replans the routes |
| `npm run firmware:test` | firmware logic tests. Needs Docker |
| `npm run secrets:generate` | prints a new set of secrets |

## Deploy on Replit

`.replit` holds the run, build and deployment settings. Public port 80 goes to 5173: the Vite server in development, the built app when published. In the workspace, **Run** works straight away: missing development secrets are created in `.env`.

1. **Import from GitHub**, then check out the branch you want.
2. **Database:** add PostgreSQL. Replit sets `DATABASE_URL`.
3. **Secrets:** run `npm run secrets:generate` in the Shell. Copy each value into Secrets, and give the PINs to the right people. Do not commit or share the output.

   | Name | Required |
   | :-- | :-- |
   | `DATABASE_URL` | yes, set by Replit |
   | `SESSION_SECRET` | yes. Replit sets one in the workspace. Check that the deployment has one too |
   | `DEVICE_KEY_SALT` | yes. The app refuses to start without it |
   | `ADMIN_PIN_HASH`, `DRIVER_PIN_HASH` | yes. Without one, that role cannot log in |
   | `DEVICE_BIN01_KEY_HASH` | for the ESP32. Without it, telemetry gets 401 |
   | `ORS_API_KEY` | no. Without it, routing uses the cached road data |
   | `SIMULATOR_ENABLED` | no, default `true` |

4. **Publish as a Reserved VM.** This costs money every month, about 15 USD when `docs/01` was written. Autoscale sleeps and breaks live updates and the ESP32.
5. Check the **deployment** secrets again. Changing the deployment type can clear them.
6. Do not turn on Replit's password protection. It blocks the ESP32.

Tables and demo data are created on start. Restarting never adds duplicates or removes data.

### Check the published address

- `/healthz` returns `{"ok":true}`.
- `/` and `/driver` open, and the header says **Live updates**.
- Log in. In the browser tools, `waffirha_session` must be `HttpOnly`, `Secure` and `SameSite=Lax`.
- Test login in a full browser tab. The preview inside the Replit editor is a frame, and browsers do not send this cookie there.
- If login returns `CSRF_REJECTED`, set `PUBLIC_ORIGIN` to the exact public address.

## Back up and restore

```bash
pg_dump "$DATABASE_URL" --format=custom --no-owner --file=waffirha.dump
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" waffirha.dump
```

`pg_restore --clean` **replaces the current data**. Test it on an empty database first. Store backups outside the repository. Telemetry older than 30 days is deleted automatically.

## If something breaks

| Problem | Action |
| :-- | :-- |
| Bad release | roll back in Replit, or `git revert` and publish again |
| BIN-01 offline | the other 17 containers keep working. For a demo, turn on Replay. It is always labelled |
| Routing service down | nothing to do. It switches to cached roads within 3 seconds |
| Leaked device key | generate a new key and update `DEVICE_BIN01_KEY_HASH`. **The old key still works for 24 hours.** To block it now, run `UPDATE devices SET previous_key_hash = NULL` |
| Leaked PIN | update its hash, restart, then run `UPDATE sessions SET revoked_at = now() WHERE revoked_at IS NULL` |
| Map images missing | pins, roads and lists keep working. OpenStreetMap's public tiles are for light use. A real rollout needs a paid or self-hosted tile service |
