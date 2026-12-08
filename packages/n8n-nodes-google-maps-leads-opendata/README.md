# n8n-nodes-google-maps-leads-opendata

n8n node for US Google Maps business leads with phone, website, rating and optional reviews (Apify Actor by OpenData Shop).

Built from the official [apify/n8n-nodes-apify-template](https://github.com/apify/n8n-nodes-apify-template) and maintained in [kaneliu120/n8n-nodes-opendata-actors](https://github.com/kaneliu120/n8n-nodes-opendata-actors).

## Nodes

| Node | Apify Actor | Actor ID | Hosted MCP |
|---|---|---|---|
| Google Maps Leads (OpenData) | [lentic_clockss/google-maps-scraper](https://apify.com/lentic_clockss/google-maps-scraper) | `9125WLgSklmrpXf7H` | [MCP](https://ai.opendata.best/s/google-maps-scraper) |

## Install

n8n → **Settings → Community Nodes → Install** → `n8n-nodes-google-maps-leads-opendata`.

Self-hosted with npm: `npm install n8n-nodes-google-maps-leads-opendata` in `~/.n8n/nodes`, then restart n8n.

## Credentials

Create an **Apify API** credential with your own token from [Apify Console → Settings → Integrations](https://console.apify.com/settings/integrations). Runs are billed to your Apify account at the Actor's pay-per-row price.

## Cost control

- **Max Total Charge (USD)** (default 1.00) is sent to Apify as `maxTotalChargeUsd`. The run stops adding paid rows at the cap. Set 0 to use your account default.
- **maxResults** is the per-input row limit inside the Actor (one row = one billed entity).
- **Run Options → Max Items** sends a run-level `maxItems` cap.

## Flat lead columns

By default every row also gets flat columns, so Clay, Make, HubSpot and Google Sheets can map them without formulas:

`leadCompany, leadPhone, leadEmail, leadWebsite, leadStreet, leadCity, leadRegion, leadPostalCode, leadCountry, leadAddress, leadContactName, leadContactRole, leadSocials, leadLatitude, leadLongitude`

Only values the source publishes are filled. Missing values stay absent; they are never guessed.

## Use as an AI Agent tool

All nodes set `usableAsTool: true`. Attached to an n8n AI Agent, the node returns at most **Run Options → AI Tool Max Rows** rows (default 25), keeps only the flat lead columns plus each Actor's business fields, trims long text and drops debug blocks (`raw`, `quality`, `leadAbsences` …) to save model tokens.

## No-code alternative: OpenData Shop MCP

Prefer MCP? Point any MCP client (n8n MCP Client Tool, Claude, Gemini, ChatGPT) at `https://ai.opendata.best/mcp` for every dataset, or `https://ai.opendata.best/s/<slug>/mcp` for one. Same data, no Apify account needed.

## Links

- CSV datasets: https://shop.opendata.best
- All Actors: https://apify.com/lentic_clockss
- Workflow templates (n8n, Make, Clay): https://github.com/kaneliu120/n8n-nodes-opendata-actors/tree/main/workflow-templates

## License

MIT
