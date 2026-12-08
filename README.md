# OpenData Shop × n8n, Clay and Make

[![GitHub Wiki](https://img.shields.io/badge/docs-GitHub%20Wiki-0969da)](https://github.com/kaneliu120/n8n-nodes-opendata-actors/wiki) [![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/kaneliu120/n8n-nodes-opendata-actors)

**All Actors and Workers on every channel:** [docs/ACTORS_AND_CHANNELS.md](docs/ACTORS_AND_CHANNELS.md) · [Apify Store](https://apify.com/lentic_clockss) · [API.market store](https://api.market/store/opendata-best) · [Actor wiki directory](https://kaneliu120.github.io/wiki/apify-actors/)

n8n community nodes and ready-to-import workflow templates for 127 public [OpenData Shop](https://shop.opendata.best) Apify Actors (the catalog below is a snapshot; the [Apify Store](https://apify.com/lentic_clockss) lists the current set) (ecommerce, jobs, travel, real estate, food delivery, events, social, B2B leads). One **OpenData Actors Catalog** node runs any of them; 10 dedicated nodes cover the main lead sources (US building permits, Thomasnet, Kompass, Global Sources, Google Maps, Angi, IndiaMART, Europages, Realtor.com listings and agents).

| What | Where |
|---|---|
| n8n community node packages (4) | [`packages/`](packages) (generated from `actors/`, `schemas/`, `core/`) |
| Catalog of 127 public Actors, snapshot (Actor ID, main inputs, row-limit field, example input, output fields) | [`actors/catalog.json`](actors/catalog.json), built by [`scripts/build-catalog.py`](scripts/build-catalog.py) |
| n8n workflows: one per Actor (`<slug>.workflow.json`) plus community node, plain HTTP Request and AI Agent + MCP examples | [`workflow-templates/n8n`](workflow-templates/n8n) |
| Make.com blueprints: one per Actor (`<slug>.blueprint.json`) plus 4 HubSpot/Slack/Sheets flows | [`workflow-templates/make`](workflow-templates/make) |
| Clay "Run Apify Actor" input JSON for every Actor + GTM SOP | [`workflow-templates/clay`](workflow-templates/clay) |
| README "Integrations" block for every Actor + batch injector | [`workflow-templates/readme-snippet`](workflow-templates/readme-snippet), [`scripts/inject-readme-snippet.py`](scripts/inject-readme-snippet.py) |
| Output field audit (what is flat, what is nested) | [`docs/field-flatness-audit.md`](docs/field-flatness-audit.md) |
| Launch kit (npm, forum post, template submission, Apify email) | [`docs/`](docs) |

## Packages

| npm package | Nodes |
|---|---|
| `n8n-nodes-opendata-actors` | OpenData Actors Catalog (All 127 Extractors) + the 10 dedicated nodes |
| `n8n-nodes-us-permits-licenses` | US Building Permits & Licenses |
| `n8n-nodes-thomasnet-suppliers` | Thomasnet Suppliers |
| `n8n-nodes-google-maps-leads-opendata` | Google Maps Leads |

Every node:

- runs the Actor with **your own Apify token** (`apifyApi` credential, Bearer auth);
- sends **Max Total Charge (USD)** as Apify's `maxTotalChargeUsd` (default $1) so one run can never cost more than you set;
- shows the Actor's main inputs as normal fields, everything else under *Additional Actor Input*, plus a raw JSON override (the catalog node shows a prefilled JSON input per Actor and a *Rows per Input* field that maps to the Actor's own `maxResults`, `maxItems` or `limit`);
- adds flat `leadCompany`, `leadPhone`, `leadEmail`, `leadWebsite`, `leadCity`, `leadRegion`, `leadPostalCode` … columns for CRMs and sheets;
- is `usableAsTool`: under an n8n AI Agent it returns at most 25 slim rows (debug blocks dropped, long text trimmed) to save tokens.

## Develop

`packages/` and `workflow-templates/` are generated and committed so they can be reviewed on GitHub. Do not edit them by hand: `actors/actors.config.json`, `schemas/`, `core/` and the two generator scripts are the source, and CI fails if the committed output drifts.

```bash
npm install
npm run generate            # packages/ from actors + schemas + core
npm run generate:templates  # workflow-templates/ (committed)
npm run build && npm run lint && npm test
npm run pack:dry
```

After an Actor's input schema changes, copy the new `input_schema.json` into `schemas/<slug>.input_schema.json` and re-run both generators. For the catalog, re-run `FLEET_MANIFEST=<fleet-multichannel-manifest.json> python3 scripts/build-catalog.py` on a machine with the site repos, then both generators.

`scripts/verify-loader.cjs` loads the built packages with n8n's own `PackageDirectoryLoader` (needs `n8n-core` installed next to it) to prove n8n can discover every node and credential.

## Release

See [`docs/npm-publish.md`](docs/npm-publish.md). Releases go through the GitHub Actions workflow with npm provenance, which n8n requires for verified community nodes.

## License

MIT
