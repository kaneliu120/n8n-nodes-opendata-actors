# n8n-nodes-opendata-actors

n8n nodes for all 127 public OpenData Best Apify Actors: one catalog node for ecommerce, jobs, travel, real estate, food delivery, events and B2B data, plus 10 dedicated lead nodes (US permits, Thomasnet, Kompass, Global Sources, Google Maps, Angi, IndiaMART, Europages, Realtor.com), with spend caps and AI-agent friendly output.

Built from the official [apify/n8n-nodes-apify-template](https://github.com/apify/n8n-nodes-apify-template) and maintained in [kaneliu120/n8n-nodes-opendata-actors](https://github.com/kaneliu120/n8n-nodes-opendata-actors).

## OpenData Actors Catalog (All 127 Extractors)

One node for every public OpenData Actor. Pick the Actor from the dropdown, edit the prefilled **Actor Input (JSON)** (it shows the main input fields of that Actor), and set **Rows per Input**. The node writes that number into the Actor's own row-limit field (`maxResults`, `maxItems` or `limit`), sends **Max Total Charge (USD)** (default 1.00) as `maxTotalChargeUsd`, merges **Raw Actor Input (JSON)** on top, and adds the flat `lead*` columns. As an AI Agent tool it returns at most 25 slim rows.

| Category | Actors |
|---|---|
| Artificial Intelligence/Machine Learning | [huggingface-scraper](https://apify.com/lentic_clockss/huggingface-scraper) |
| Business | [allovoisins-scraper](https://apify.com/lentic_clockss/allovoisins-scraper), [angi-scraper](https://apify.com/lentic_clockss/angi-scraper), [care-scraper](https://apify.com/lentic_clockss/care-scraper), [email-risk-validator](https://apify.com/lentic_clockss/email-risk-validator), [europages-scraper](https://apify.com/lentic_clockss/europages-scraper), [facebook-ad-library-scraper](https://apify.com/lentic_clockss/facebook-ad-library-scraper), [fiverr-programming-tech-gigs-scraper](https://apify.com/lentic_clockss/fiverr-programming-tech-gigs-scraper), [google-ads-transparency-center-vn](https://apify.com/lentic_clockss/google-ads-transparency-center-vn), [homestars-scraper](https://apify.com/lentic_clockss/homestars-scraper), [indiamart-scraper](https://apify.com/lentic_clockss/indiamart-scraper), [ipros-scraper](https://apify.com/lentic_clockss/ipros-scraper), [jiffy-ondemand-scraper](https://apify.com/lentic_clockss/jiffy-ondemand-scraper), [kompass-scraper](https://apify.com/lentic_clockss/kompass-scraper), [phone-number-intelligence](https://apify.com/lentic_clockss/phone-number-intelligence), [realtor-com-agents-scraper](https://apify.com/lentic_clockss/realtor-com-agents-scraper), [taskrabbit-scraper](https://apify.com/lentic_clockss/taskrabbit-scraper), [thomasnet-scraper](https://apify.com/lentic_clockss/thomasnet-scraper), [tiktok-ads-top-ads-actor](https://apify.com/lentic_clockss/tiktok-ads-top-ads-actor), [xometry-scraper](https://apify.com/lentic_clockss/xometry-scraper), [yelp-scraper](https://apify.com/lentic_clockss/yelp-scraper) |
| Data | [ninetynine-co-sg-scraper](https://apify.com/lentic_clockss/ninetynine-co-sg-scraper), [apartments-com-rental-scraper](https://apify.com/lentic_clockss/apartments-com-rental-scraper), [apple-app-store-scraper](https://apify.com/lentic_clockss/apple-app-store-scraper), [bayut-uae-scraper](https://apify.com/lentic_clockss/bayut-uae-scraper), [booli-scraper](https://apify.com/lentic_clockss/booli-scraper), [daft-property-scraper](https://apify.com/lentic_clockss/daft-property-scraper), [dot-property-th-scraper](https://apify.com/lentic_clockss/dot-property-th-scraper), [finn-scraper](https://apify.com/lentic_clockss/finn-scraper), [funda-scraper](https://apify.com/lentic_clockss/funda-scraper), [google-play-scraper](https://apify.com/lentic_clockss/google-play-scraper), [hepsiemlak-scraper](https://apify.com/lentic_clockss/hepsiemlak-scraper), [idealista-scraper](https://apify.com/lentic_clockss/idealista-scraper), [immobiliare-property-scraper](https://apify.com/lentic_clockss/immobiliare-property-scraper), [immobilienscout24-scraper](https://apify.com/lentic_clockss/immobilienscout24-scraper), [metrocuadrado-scraper](https://apify.com/lentic_clockss/metrocuadrado-scraper), [naver-land-scraper](https://apify.com/lentic_clockss/naver-land-scraper), [opensooq-real-estate-scraper](https://apify.com/lentic_clockss/opensooq-real-estate-scraper), [otodom-scraper](https://apify.com/lentic_clockss/otodom-scraper), [properati-scraper](https://apify.com/lentic_clockss/properati-scraper), [property-finder-uae-scraper](https://apify.com/lentic_clockss/property-finder-uae-scraper), [propertyguru-sg-scraper](https://apify.com/lentic_clockss/propertyguru-sg-scraper), [realestate-com-au-scraper](https://apify.com/lentic_clockss/realestate-com-au-scraper), [realtor-ca-scraper](https://apify.com/lentic_clockss/realtor-ca-scraper), [realtor-com-scraper](https://apify.com/lentic_clockss/realtor-com-scraper), [rightmove-property-scraper](https://apify.com/lentic_clockss/rightmove-property-scraper), [seloger-property-scraper](https://apify.com/lentic_clockss/seloger-property-scraper), [suumo-property-scraper](https://apify.com/lentic_clockss/suumo-property-scraper), [us-permits-licenses-scraper](https://apify.com/lentic_clockss/us-permits-licenses-scraper), [zillow-group-scraper](https://apify.com/lentic_clockss/zillow-group-scraper), [zoopla-scraper](https://apify.com/lentic_clockss/zoopla-scraper), [us-real-estate-scraper](https://apify.com/lentic_clockss/us-real-estate-scraper) |
| Entertainment | [douban-scraper](https://apify.com/lentic_clockss/douban-scraper) |
| Events | [axs-scraper](https://apify.com/lentic_clockss/axs-scraper), [eventbrite-scraper](https://apify.com/lentic_clockss/eventbrite-scraper), [eventim-scraper](https://apify.com/lentic_clockss/eventim-scraper), [seatgeek-scraper](https://apify.com/lentic_clockss/seatgeek-scraper), [stubhub-scraper](https://apify.com/lentic_clockss/stubhub-scraper), [ticketmaster-scraper](https://apify.com/lentic_clockss/ticketmaster-scraper) |
| Finance | [polymarket-scraper](https://apify.com/lentic_clockss/polymarket-scraper) |
| Food | [deliveroo-scraper](https://apify.com/lentic_clockss/deliveroo-scraper), [doordash-scraper](https://apify.com/lentic_clockss/doordash-scraper), [foodora-scraper](https://apify.com/lentic_clockss/foodora-scraper), [foodpanda-scraper](https://apify.com/lentic_clockss/foodpanda-scraper), [grab-scraper](https://apify.com/lentic_clockss/grab-scraper), [ifood-scraper](https://apify.com/lentic_clockss/ifood-scraper), [instacart-scraper](https://apify.com/lentic_clockss/instacart-scraper), [pedidosya-scraper](https://apify.com/lentic_clockss/pedidosya-scraper), [rappi-scraper](https://apify.com/lentic_clockss/rappi-scraper), [talabat-scraper](https://apify.com/lentic_clockss/talabat-scraper), [ubereats-scraper](https://apify.com/lentic_clockss/ubereats-scraper), [wolt-scraper](https://apify.com/lentic_clockss/wolt-scraper) |
| Jobs | [bayt-scraper](https://apify.com/lentic_clockss/bayt-scraper), [freelancer-scraper](https://apify.com/lentic_clockss/freelancer-scraper), [glassdoor-scraper](https://apify.com/lentic_clockss/glassdoor-scraper), [indeed-jobs-scraper](https://apify.com/lentic_clockss/indeed-jobs-scraper), [linkedin-jobs-scraper](https://apify.com/lentic_clockss/linkedin-jobs-scraper), [seek-scraper](https://apify.com/lentic_clockss/seek-scraper), [upwork-jobs-scraper](https://apify.com/lentic_clockss/upwork-jobs-scraper) |
| Mapping | [google-maps-scraper](https://apify.com/lentic_clockss/google-maps-scraper) |
| Movies | [imdb-scraper](https://apify.com/lentic_clockss/imdb-scraper) |
| News, Media | [hacker-news-scraper](https://apify.com/lentic_clockss/hacker-news-scraper) |
| Real Estate | [craigslist-housing-scraper](https://apify.com/lentic_clockss/craigslist-housing-scraper), [zonaprop-scraper](https://apify.com/lentic_clockss/zonaprop-scraper) |
| Social | [nextdoor-scraper](https://apify.com/lentic_clockss/nextdoor-scraper), [reddit-scraper](https://apify.com/lentic_clockss/reddit-scraper), [telegram-channel-scraper](https://apify.com/lentic_clockss/telegram-channel-scraper), [tiktok-scraper](https://apify.com/lentic_clockss/tiktok-scraper), [youtube-research-scraper](https://apify.com/lentic_clockss/youtube-research-scraper), [youtube-shorts-scraper](https://apify.com/lentic_clockss/youtube-shorts-scraper) |
| Tools | [github-scraper](https://apify.com/lentic_clockss/github-scraper), [stealth-web-scraper](https://apify.com/lentic_clockss/stealth-web-scraper) |
| Travel | [agoda-scraper](https://apify.com/lentic_clockss/agoda-scraper), [airbnb-listings-scraper](https://apify.com/lentic_clockss/airbnb-listings-scraper), [booking-hotels-scraper](https://apify.com/lentic_clockss/booking-hotels-scraper), [despegar-scraper](https://apify.com/lentic_clockss/despegar-scraper), [expedia-scraper](https://apify.com/lentic_clockss/expedia-scraper), [skyscanner-scraper](https://apify.com/lentic_clockss/skyscanner-scraper), [traveloka-scraper](https://apify.com/lentic_clockss/traveloka-scraper), [travelstart-scraper](https://apify.com/lentic_clockss/travelstart-scraper), [trip-com-scraper](https://apify.com/lentic_clockss/trip-com-scraper), [tripadvisor-scraper](https://apify.com/lentic_clockss/tripadvisor-scraper) |
| eCommerce | [1688-global-scraper](https://apify.com/lentic_clockss/1688-global-scraper), [allegro-scraper](https://apify.com/lentic_clockss/allegro-scraper), [amazon-search-results-collector](https://apify.com/lentic_clockss/amazon-search-results-collector), [asos-scraper](https://apify.com/lentic_clockss/asos-scraper), [cdiscount-scraper](https://apify.com/lentic_clockss/cdiscount-scraper), [costco-scraper](https://apify.com/lentic_clockss/costco-scraper), [coupang-scraper](https://apify.com/lentic_clockss/coupang-scraper), [dhgate-scraper](https://apify.com/lentic_clockss/dhgate-scraper), [ecommerce-scraper](https://apify.com/lentic_clockss/ecommerce-scraper), [etsy-scraper](https://apify.com/lentic_clockss/etsy-scraper), [faire-scraper](https://apify.com/lentic_clockss/faire-scraper), [globalsources-scraper](https://apify.com/lentic_clockss/globalsources-scraper), [lazada-ph-search-results-collector](https://apify.com/lentic_clockss/lazada-ph-search-results-collector), [mercadolibre-scraper](https://apify.com/lentic_clockss/mercadolibre-scraper), [mercari-scraper](https://apify.com/lentic_clockss/mercari-scraper), [monotaro-scraper](https://apify.com/lentic_clockss/monotaro-scraper), [olx-br-scraper](https://apify.com/lentic_clockss/olx-br-scraper), [rakuten-scraper](https://apify.com/lentic_clockss/rakuten-scraper), [shein-scraper](https://apify.com/lentic_clockss/shein-scraper), [shopee-search-scraper](https://apify.com/lentic_clockss/shopee-search-scraper), [target-scraper](https://apify.com/lentic_clockss/target-scraper), [temu-scraper](https://apify.com/lentic_clockss/temu-scraper), [tiktok-shop-scraper](https://apify.com/lentic_clockss/tiktok-shop-scraper), [walmart-scraper](https://apify.com/lentic_clockss/walmart-scraper), [watsons-scraper](https://apify.com/lentic_clockss/watsons-scraper) |

## Nodes

| Node | Apify Actor | Actor ID | Hosted MCP |
|---|---|---|---|
| US Building Permits & Licenses (OpenData) | [lentic_clockss/us-permits-licenses-scraper](https://apify.com/lentic_clockss/us-permits-licenses-scraper) | `pzDiS3aeD07UByLNr` | [MCP](https://ai.opendata.best/s/us-permits-licenses) |
| Thomasnet Suppliers (OpenData) | [lentic_clockss/thomasnet-scraper](https://apify.com/lentic_clockss/thomasnet-scraper) | `79EJaRtXa1gp87mD3` | [MCP](https://ai.opendata.best/s/thomasnet-com) |
| Kompass Companies (OpenData) | [lentic_clockss/kompass-scraper](https://apify.com/lentic_clockss/kompass-scraper) | `kPnv0ljmM0k5TWQEZ` | [MCP](https://ai.opendata.best/s/kompass-com) |
| Global Sources Suppliers (OpenData) | [lentic_clockss/globalsources-scraper](https://apify.com/lentic_clockss/globalsources-scraper) | `TaSt5beTMB7zLRefl` | [MCP](https://ai.opendata.best/s/globalsources-com) |
| Google Maps Leads (OpenData) | [lentic_clockss/google-maps-scraper](https://apify.com/lentic_clockss/google-maps-scraper) | `9125WLgSklmrpXf7H` | [MCP](https://ai.opendata.best/s/google-maps-scraper) |
| Angi Contractors (OpenData) | [lentic_clockss/angi-scraper](https://apify.com/lentic_clockss/angi-scraper) | `41kad1LRaygrFzyQD` | [MCP](https://ai.opendata.best/s/angi-com) |
| IndiaMART Suppliers (OpenData) | [lentic_clockss/indiamart-scraper](https://apify.com/lentic_clockss/indiamart-scraper) | `OJ6q5ycc54Lo7EkXZ` | [MCP](https://ai.opendata.best/s/indiamart-com) |
| Europages Companies (OpenData) | [lentic_clockss/europages-scraper](https://apify.com/lentic_clockss/europages-scraper) | `kwuBYdnqwEjdPE4LG` | [MCP](https://ai.opendata.best/s/europages-com) |
| Realtor.com Listings (OpenData) | [lentic_clockss/realtor-com-scraper](https://apify.com/lentic_clockss/realtor-com-scraper) | `sHnBuiJqdMAuJaKBA` | [MCP](https://ai.opendata.best/s/realtor-com) |
| Realtor.com Agents (OpenData) | [lentic_clockss/realtor-com-agents-scraper](https://apify.com/lentic_clockss/realtor-com-agents-scraper) | `COl3n39gGUFZ52Whc` | [MCP](https://ai.opendata.best/s/realtor-com-agents) |

## Install

n8n → **Settings → Community Nodes → Install** → `n8n-nodes-opendata-actors`.

Self-hosted with npm: `npm install n8n-nodes-opendata-actors` in `~/.n8n/nodes`, then restart n8n.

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

## No-code alternative: OpenData Best MCP

Prefer MCP? Point any MCP client (n8n MCP Client Tool, Claude, Gemini, ChatGPT) at `https://ai.opendata.best/mcp` for every dataset, or `https://ai.opendata.best/s/<slug>/mcp` for one. Same data, no Apify account needed.

## Links

- CSV datasets: https://shop.opendata.best
- All Actors: https://apify.com/lentic_clockss
- Workflow templates (n8n, Make, Clay): https://github.com/kaneliu120/n8n-nodes-opendata-actors/tree/main/workflow-templates

## License

MIT
