<!-- opendata-integrations:start -->
## Use it in n8n, Clay, Make, MCP or as a CSV

- **n8n**: install the community node `n8n-nodes-us-permits-licenses` (Settings → Community Nodes) and add an Apify API credential. The node sets `maxTotalChargeUsd` for you and works as an AI Agent tool. No community nodes allowed? Use the [HTTP Request template](https://github.com/kaneliu120/n8n-nodes-opendata-actors/blob/main/workflow-templates/n8n/02-google-maps-http-request-no-community-node.json) with Actor ID `pzDiS3aeD07UByLNr`.
- **Clay**: add **Run Apify Actor**, pick `lentic_clockss/us-permits-licenses-scraper` and paste [this Input JSON](https://github.com/kaneliu120/n8n-nodes-opendata-actors/blob/main/workflow-templates/clay/us-permits-licenses.input.txt). Keys stay quoted; `{{Column}}` tokens stay unquoted.
- **Make**: import [this blueprint](https://github.com/kaneliu120/n8n-nodes-opendata-actors/blob/main/workflow-templates/make/us-permits-contractors-to-hubspot-slack-sheets.blueprint.json) (Run an Actor → Get Dataset Items → HubSpot, Slack, Google Sheets).
- **MCP** (Claude, Cursor, ChatGPT, n8n MCP Client): `https://ai.opendata.best/s/us-permits-licenses/mcp`, no Apify account needed.
- **CSV**: ready-made sample datasets at [shop.opendata.best](https://shop.opendata.best).

Flat columns for CRMs and sheets: `phones[0].e164` (or `.value`), `emails[0].value`, `web.website`, `address.locality`, `address.region`, `address.postalCode`, `person.name`.
<!-- opendata-integrations:end -->
