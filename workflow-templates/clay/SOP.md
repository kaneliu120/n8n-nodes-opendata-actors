# Clay SOP: OpenData Actor → email waterfall → lemlist / HubSpot

This is the playbook for turning one OpenData Actor run into a sequenced outbound list inside Clay. It works the same for all seven templates in this folder.

## 0. One-time setup

1. Clay → **Settings → Connections → Add connection → Apify**, paste your Apify API token ([Console → Settings → Integrations](https://console.apify.com/settings/integrations)). Runs are billed to your Apify account at the Actor's per-row price.
2. Connect the enrichment providers you will use in the waterfall (FullEnrich, Enrow, or Clay's built-in waterfall) and the destination (lemlist and/or HubSpot).

## 1. Seed table

Create a table with only the input columns the template needs, for example for Thomasnet:

| Product Keyword | State |
|---|---|
| cnc machining | OH |
| injection molding | MI |

Use **Text** column types. A ZIP stored as a number loses leading zeros and is sent as a number.

## 2. Run Apify Actor

1. **Add enrichment → Apify → Run Apify Actor**.
2. Actor: pick the Actor from `<slug>.clay.json` (`actor` / `actorId`).
3. Input: paste `<slug>.input.txt`.
   - Keys stay in double quotes.
   - `{{Column Name}}` tokens are **not** quoted; Clay inserts the cell as a JSON value.
   - Keep `maxResults` at 10 while testing. It is the row limit per input, and one row is one billed result.
4. **Conditional Run**: paste `conditionalRun` from the meta file, for example `{{Product Keyword}} && {{State}}`. Rows with an empty input then never start a paid run.
5. Turn **Auto-update off**, run 5 rows, check the output, then turn it on.

## 3. Turn the output into columns

Open the output cell and add the fields listed under `outputColumns` as columns. Paths are relative to one dataset row and use 0-based arrays:

| Want | Path (most Actors) | Exceptions |
|---|---|---|
| Phone (E.164) | `phones[0].e164` | Realtor.com: `phones[0].value`; US permits: `phones[0]` (plain string) or `contractor.phone`; Thomasnet also has flat `primaryPhone` |
| Email | `emails[0].value` | Kompass, Global Sources, IndiaMART, Europages also have flat `email` |
| Website | `web.website` | flat `website` on Thomasnet, Kompass, Global Sources, Google Maps, IndiaMART, Europages, Realtor agents |
| City / State / ZIP | `address.locality`, `address.region`, `address.postalCode` | Google Maps: `addressParts.*` (its `address` is a string) |
| Contact | `person.name`, `person.role` | |

If a run returns several rows, Clay shows them as a list in the output cell. Send that list to a second table (Clay's **Write to Table**) so each company gets its own row before you enrich it.

Missing values are left empty on purpose: the Actors never guess a phone or email. `leadAbsences` in the raw output says why a contact is missing.

## 4. Email waterfall

1. **Domain**: use the Website column. Where it is empty (Angi, permits, Realtor listings), add Clay's **Find Company Domain** from Company Name + City first.
2. **Decision maker**: Clay **Find People at Company** (title filter such as Owner, Operations, Purchasing), or `person.name` when the Actor returned one (Realtor agents, some Kompass/Europages rows).
3. **Waterfall**: FullEnrich first (aggregates many providers), then Enrow as fallback on rows where FullEnrich found nothing. Set each step's Conditional Run to `!{{Work Email}}` so you only pay once per row.
4. **Validate**: keep only `valid` / `catch-all accepted` results before sending.

## 5. Send

- **lemlist**: **Add lead to campaign** with Email, First Name, Company, plus custom variables such as `{{City}}`, `{{Annual Sales}}`, `{{Permit Type}}` for personalised openers.
- **HubSpot**: **Create or update company** (domain as the key) and **Create or update contact**, then associate them. Write `source = opendata-<slug>` so you can report on the channel.

## 6. Cost guardrails

- Conditional Run on every paid step.
- `maxResults` 10–25 per input row; raise it only after the first batch looks right.
- Prices are per delivered row on each Actor's Apify Store page (for example Thomasnet, Kompass, Global Sources: $0.003 per row; Google Maps $0.0018; US permits $0.002 at the time of writing).

## No Apify account?

Every dataset is also on the OpenData MCP server (`https://ai.opendata.best/s/<slug>/mcp`) and as CSV samples at [shop.opendata.best](https://shop.opendata.best).
