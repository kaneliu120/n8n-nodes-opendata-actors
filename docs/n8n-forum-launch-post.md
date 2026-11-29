# n8n community forum launch post

Category: **Built with n8n** (community node announcements). Post only after the packages are on npm and you have run each node once in a real n8n instance; replace the version line with the one you tested.

---

**Title:** New community nodes: B2B leads from Thomasnet, Kompass, Google Maps, US building permits and 6 more, with a hard spend cap

Hi everyone,

I maintain a set of public Apify Actors for B2B and local lead data, and I've wrapped ten of them as n8n community nodes:

- **n8n-nodes-opendata-actors**: all ten in one package (US building permits & licenses, Thomasnet, Kompass, Global Sources, Google Maps, Angi, IndiaMART, Europages, Realtor.com listings, Realtor.com agents)
- Single-node packages if you only need one: **n8n-nodes-us-permits-licenses**, **n8n-nodes-thomasnet-suppliers**, **n8n-nodes-google-maps-leads-opendata**

What's different from calling the generic Apify node:

1. **Spend cap on every run.** *Max Total Charge (USD)* is sent as Apify's `maxTotalChargeUsd` (default $1). The Actor stops adding paid rows at the cap.
2. **Real fields, not a JSON box.** Each node shows that Actor's inputs (ZIP codes, permit types, Thomasnet state, Kompass country…) as normal n8n fields.
3. **Flat lead columns.** Every row also gets `leadCompany`, `leadPhone`, `leadEmail`, `leadWebsite`, `leadCity`, `leadRegion`, `leadPostalCode`, so Google Sheets / HubSpot mapping is drag-and-drop.
4. **AI Agent ready.** All nodes are `usableAsTool`. As a tool, a node returns at most 25 slim rows (debug blocks dropped, long text trimmed) so your agent doesn't burn tokens.

Three workflow templates are in the repo:

- Weekly prospecting: Thomasnet → filter has phone/website → Google Sheets upsert → Slack summary
- No community nodes allowed (n8n Cloud without verified nodes): Google Maps via the built-in **HTTP Request** node and `run-sync-get-dataset-items?maxTotalChargeUsd=…`
- AI Agent lead scoring with the nodes as tools plus our hosted MCP server

You bring your own Apify token; runs are billed by Apify per delivered row (for example $0.003 per Thomasnet supplier). Missing phones or emails stay empty, never guessed.

Repo, templates and docs: https://github.com/kaneliu120/n8n-nodes-opendata-actors
Tested on n8n `<version>` (self-hosted).

Feedback welcome, especially which other sources you'd want as nodes.

---

## 中文说明（发帖人参考，不发到论坛）

- 帖子分类选 Built with n8n。必须先在 npm 发布、并在真实 n8n 实例里每个节点跑过一次（maxResults 3），把 `<version>` 换成实测的 n8n 版本再发。n8n 模板与论坛规则不允许宣称没验证过的兼容性。
- 卖点四条：每次运行硬性花费上限（maxTotalChargeUsd）、按 Actor 定制的输入字段、扁平 lead 列、AI Agent 工具模式省 token。
- 和官方 Apify 节点的区别：官方节点也支持 maxTotalChargeUsd，但输入是通用 JSON、输出是原始嵌套结构；我们是逐 Actor 预配好的字段 + 扁平列 + AI 瘦身。帖子里不要贬低官方节点。
