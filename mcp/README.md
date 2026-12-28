# WAFFIRHA MCP Server

Zero-dependency stdio MCP server for connecting Gemini (or any MCP client) to the WAFFIRHA API.

## Tools

- `list_bins`: `GET /api/v1/containers` (optional `status`: `all`, `overflow`, `due`, `ok`, filtered here)
- `get_bin`: `GET /api/v1/containers/:id` (`bin_id`, for example `BIN-01`)
- `optimize_route`: logs in, then `POST /api/v1/routes/optimize`. **It replaces the active routes.**

Reading needs no login. Leave `WAFFIRHA_ADMIN_PIN` empty to keep the server read-only.

## Config

Add to your MCP config (e.g. Antigravity / Gemini CLI):

```json
{
  "mcpServers": {
    "waffirha": {
      "command": "node",
      "args": ["/absolute/path/to/mcp/server.mjs"],
      "env": {
        "WAFFIRHA_API_URL": "http://localhost:3000",
        "WAFFIRHA_ADMIN_PIN": ""
      }
    }
  }
}
```
