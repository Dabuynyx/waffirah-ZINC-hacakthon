#!/usr/bin/env node
// Zero-dependency stdio MCP server for WAFFIRHA.
// Set WAFFIRHA_API_URL (default: http://localhost:3000). Set WAFFIRHA_ADMIN_PIN only if optimize_route is needed.

import readline from "node:readline";

const API_URL = (process.env.WAFFIRHA_API_URL || "http://localhost:3000").replace(/\/$/, "");
const ADMIN_ID = process.env.WAFFIRHA_ADMIN_ID || "ADMIN-01";
const ADMIN_PIN = process.env.WAFFIRHA_ADMIN_PIN || "";

const TOOLS = [
  {
    name: "list_bins",
    description: "List WAFFIRHA bins with live/simulated provenance, fill %, weight, and status.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["all", "overflow", "due", "ok"],
          description: "Optional status filter.",
        },
      },
    },
  },
  {
    name: "get_bin",
    description: "Get latest telemetry and ETA_full forecast for a single bin (e.g. BIN-01).",
    inputSchema: {
      type: "object",
      properties: {
        bin_id: { type: "string", description: "Bin identifier, e.g. BIN-01." },
      },
      required: ["bin_id"],
    },
  },
  {
    name: "optimize_route",
    description: "Plan routes for every bin that needs collection. Replaces the active routes. Needs WAFFIRHA_ADMIN_PIN.",
    inputSchema: { type: "object", properties: {} },
  },
];

// The API uses a login cookie and a same-origin check, so this client logs in like a browser does.
let cookie = "";
async function apiRequest(path, body) {
  const headers = { "Content-Type": "application/json" };
  if (body) Object.assign(headers, { Origin: new URL(API_URL).origin, "X-Requested-With": "Waffirha" });
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${API_URL}/api/v1${path}`, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} ${res.statusText}: ${text}`), { status: res.status });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  return text;
}
async function login() {
  if (!ADMIN_PIN) throw new Error("optimize_route needs WAFFIRHA_ADMIN_PIN");
  cookie = "";
  await apiRequest("/auth/session", { actor_id: ADMIN_ID, pin: ADMIN_PIN });
}

async function callTool(name, args = {}) {
  if (name === "list_bins") {
    const all = JSON.parse(await apiRequest("/containers")).containers;
    const keep = { overflow: (c) => c.condition_state === "POSSIBLE_OVERFLOW", due: (c) => c.collection_required, ok: (c) => !c.collection_required }[args.status] ?? (() => true);
    return JSON.stringify({ containers: all.filter(keep) });
  }
  if (name === "get_bin") {
    if (!args.bin_id) throw new Error("bin_id is required");
    return await apiRequest(`/containers/${encodeURIComponent(args.bin_id)}`);
  }
  if (name === "optimize_route") {
    if (!cookie) await login();
    try { return await apiRequest("/routes/optimize", {}); }
    catch (err) { if (err.status !== 401) throw err; await login(); return await apiRequest("/routes/optimize", {}); }
  }
  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

async function handle(msg) {
  if (msg.id === undefined) return; // Notification

  try {
    if (msg.method === "initialize") {
      return send({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion: msg.params?.protocolVersion || "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "waffirha-mcp", version: "1.0.0" },
        },
      });
    }
    if (msg.method === "tools/list") {
      return send({ jsonrpc: "2.0", id: msg.id, result: { tools: TOOLS } });
    }
    if (msg.method === "tools/call") {
      const { name, arguments: args } = msg.params || {};
      const text = await callTool(name, args);
      return send({
        jsonrpc: "2.0",
        id: msg.id,
        result: { content: [{ type: "text", text }] },
      });
    }
    send({
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32601, message: `Method not found: ${msg.method}` },
    });
  } catch (err) {
    if (msg.method === "tools/call") {
      return send({
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          isError: true,
          content: [{ type: "text", text: String(err.message || err) }],
        },
      });
    }
    send({
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32603, message: String(err.message || err) },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handle(JSON.parse(trimmed));
  } catch (err) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: String(err.message || err) } });
  }
});
