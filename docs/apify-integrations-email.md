# Email draft to Apify integrations team

Send from the Apify account owner's address after the packages are on npm (replace the npm links if names change).

```email
To: integrations@apify.com
Subject: n8n community nodes for 10 public Actors (lentic_clockss) – request for listing / feedback

Hi Apify integrations team,

I publish public Actors on the Apify Store as lentic_clockss (OpenData Best). I've built n8n community nodes on top of your official apify/n8n-nodes-apify-template for ten of them:

- n8n-nodes-opendata-actors (all ten: US building permits & licenses, Thomasnet, Kompass, Global Sources, Google Maps, Angi, IndiaMART, Europages, Realtor.com listings and agents)
- n8n-nodes-us-permits-licenses, n8n-nodes-thomasnet-suppliers, n8n-nodes-google-maps-leads-opendata (single-Actor packages)

Source and templates: https://github.com/kaneliu120/n8n-nodes-opendata-actors

How they use the platform:
- Runs start with POST /v2/acts/{actorId}/runs using the user's own token, always with maxTotalChargeUsd (default $1) and optional maxItems, then long-poll with waitForFinish and read the default dataset with clean=true.
- Requests send the x-apify-integration-platform: n8n, x-apify-integration-app-id and (when used by an AI Agent) x-apify-integration-ai-tool headers, as in your template.
- Nodes are usableAsTool; in tool mode they return a capped, slimmed row set.

The repo also has Make blueprints (Run an Actor → Get Dataset Items → HubSpot / Slack / Google Sheets) and Clay "Run Apify Actor" input JSON for seven of the Actors.

Three questions:
1. Can these be listed on the Actors' Integrations tabs or in the Apify integrations docs next to the official n8n node?
2. Is the integration header usage correct for attributing runs to n8n, or should we use different app IDs?
3. Are you open to a joint template or blog post on spend-capped lead generation in n8n?

Thanks,
Kane Liu
OpenData Best – https://apify.com/lentic_clockss
```
