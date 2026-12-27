#!/usr/bin/env node
// Zero-dependency stdio MCP server for WAFFIRHA.
// Set WAFFIRHA_API_URL (default: http://localhost:3000) and optional WAFFIRHA_API_KEY.

import readline from "node:readline";

const API_URL = (process.env.WAFFIRHA_API_URL || "http://localhost:3000").replace(/\/$/, "");
const API_KEY = process.env.WAFFIRHA_API_KEY || "";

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
    description: "Trigger CVRP-S route optimization for eligible bins.",
    inputSchema: {
      type: "object",
      properties: {
        waste_stream: {
          type: "string",
          description: "Optional waste stream filter (e.g. general, recyclables, organics).",
        },
      },
    },
  },
];

async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (API_KEY) headers["Authorization"] = `Bearer ${API_KEY}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}: ${text}`);
  return text;
}

async function callTool(name, args = {}) {
  if (name === "list_bins") {
    const query = args.status && args.status !== "all" ? `?status=${encodeURIComponent(args.status)}` : "";
    return await apiRequest(`/api/v1/bins${query}`);
  }
  if (name === "get_bin") {
    if (!args.bin_id) throw new Error("bin_id is required");
    return await apiRequest(`/api/v1/bins/${encodeURIComponent(args.bin_id)}`);
  }
  if (name === "optimize_route") {
    const body = args.waste_stream ? { waste_stream: args.waste_stream } : {};
    return await apiRequest("/api/v1/routes/optimize", {
      method: "POST",
      body: JSON.stringify(body),
    });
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
          serverInfo: { name: "waffirha-mcp", version: "0.1.0" },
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
