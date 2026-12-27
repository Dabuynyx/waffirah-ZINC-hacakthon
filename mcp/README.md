# WAFFIRHA MCP Server

Zero-dependency stdio MCP server for connecting Gemini (or any MCP client) to the WAFFIRHA API.

## Tools

- `list_bins` — `GET /api/v1/bins` (optional `status`: `all` | `overflow` | `due` | `ok`)
- `get_bin` — `GET /api/v1/bins/:id` (`bin_id`, e.g. `BIN-01`)
- `optimize_route` — `POST /api/v1/routes/optimize` (optional `waste_stream`)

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
        "WAFFIRHA_API_KEY": ""
      }
    }
  }
}
```
