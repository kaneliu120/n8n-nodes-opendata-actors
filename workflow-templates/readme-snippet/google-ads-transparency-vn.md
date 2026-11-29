### Integrations

- **n8n:** install the community package `n8n-nodes-opendata-actors`, add the **OpenData Actors Catalog** node and choose `lentic_clockss/google-ads-transparency-center-vn`. Fill `targets` in the input JSON, set **Rows per Input** (sent as `maxResults`) and keep `maxTotalChargeUsd` at `1` for a capped first run. The node also works as an AI Agent tool and returns compact rows.
- **Clay:** add a **Run Apify Actor** column, pick `lentic_clockss/google-ads-transparency-center-vn` and map a table column into the input, for example `{"targets": [{"searchMode": "domain", "searchValue": {{Search Value}}}], "maxResults": 5}`. Keep keys quoted and leave the column token unquoted.
- **Make:** add the Apify module **Run an Actor** for `lentic_clockss/google-ads-transparency-center-vn` with synchronous mode and `maxTotalChargeUsd`, then **Get Dataset Items** with the run's default dataset ID.
- **Templates:** importable n8n, Clay and Make files for this Actor are in the [n8n-nodes-opendata-actors repository](https://github.com/kaneliu120/n8n-nodes-opendata-actors). Schedules, webhooks, Google Sheets, Slack and Zapier are on the **Integrations** tab.
