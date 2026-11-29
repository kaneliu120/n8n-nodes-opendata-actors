# n8n workflow template submission pack

Where: <https://creators.n8n.io> (creator account, then **Submit template**). New creators can have one template under review at a time; after three approvals the account becomes a verified creator.

## Order

1. **Submit `02-google-maps-http-request-no-community-node.json` first.** It uses only built-in nodes, so it can be accepted before our community node is verified.
2. Submit `01-weekly-prospecting-community-node.json` and `03-ai-agent-lead-scoring-tools-mcp.json` after `n8n-nodes-opendata-actors` is published with provenance and verified. The guidelines ask to name the community node package, the tested version and link its install instructions; the sticky notes already name the package.

## Before submitting (must be done in a real n8n instance)

These templates were generated and statically checked (node names, connections, Actor IDs and input fields against the Actor schemas), but **not yet imported or run in n8n**. The guidelines say not to claim compatibility you haven't checked, so:

- [ ] Import the JSON into n8n, connect credentials, run once with `maxResults` 3 and confirm rows reach the sheet.
- [ ] Write down the n8n version used and add it to the description.
- [ ] Remove any credential IDs n8n added on export (the generated files have none).
- [ ] Keep the sticky notes in sync with what you actually tested; take one screenshot of the canvas.

## Template 02

**Title:** Collect Google Maps leads with Apify's HTTP API and save them to Google Sheets

**Categories:** Lead Generation, Sales, Data scraping

**Description:**

> Every weekday this workflow searches Google Maps for a business type in a US city (for example "plumbers in Austin, TX"), keeps the businesses that publish a phone or website, and writes them to Google Sheets without duplicates.
>
> It calls the public OpenData Google Maps Actor on Apify with the built-in HTTP Request node, so no community node is needed. The `maxTotalChargeUsd` query parameter caps what one run can cost, and a Code node flattens the nested phone, address and website fields into sheet columns.
>
> **Setup (5 minutes)**
> 1. Create a Header Auth credential: name `Authorization`, value `Bearer <your Apify token>`.
> 2. Change the query, row count and spend cap in **Search settings**.
> 3. Pick your Google Sheet; the columns are listed in the sticky note.
>
> **Cost:** about $0.0018 per business returned, capped by `maxTotalChargeUsd` (default $0.50 per run).
>
> **Tested on:** n8n `<version>`.

## Template 01

**Title:** Weekly B2B supplier prospecting from Thomasnet to Google Sheets and Slack

**Categories:** Lead Generation, Sales

**Description:** Every Monday, find US industrial suppliers on Thomasnet for your keywords and state, keep the ones with a phone or website, upsert them into Google Sheets by website and post a summary to Slack. Uses the community node `n8n-nodes-opendata-actors` (version `<x.y.z>`, install: Settings → Community Nodes). Each run is capped at $2 with Max Total Charge.

## Template 03

**Title:** Score B2B leads with an AI Agent using Thomasnet, Google Maps and an MCP data server

**Categories:** AI, Lead Generation

**Description:** Ask in chat for companies that match your ideal customer profile. The AI Agent searches Thomasnet and Google Maps through the OpenData community nodes (used as tools, max 15 slim rows per call, spend-capped) and any other dataset through the OpenData MCP server, then returns a scored table (0–100) with the reason for each score. Contact details are never invented.
