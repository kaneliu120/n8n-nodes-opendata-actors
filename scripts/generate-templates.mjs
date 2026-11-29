#!/usr/bin/env node
// Generates workflow-templates/ (n8n workflows, Make blueprints, Clay inputs,
// README snippets) from actors/actors.config.json and actors/catalog.json. Re-run after changing an
// Actor ID, a template spec below or an Actor input/dataset schema.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'workflow-templates');
const REPO_URL = 'https://github.com/kaneliu120/n8n-nodes-opendata-actors';
const RAW_URL = 'https://raw.githubusercontent.com/kaneliu120/n8n-nodes-opendata-actors/main';
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'actors/actors.config.json'), 'utf8'));
const actors = Object.fromEntries(config.actors.map((a) => [a.slug, a]));
const BUNDLE = 'n8n-nodes-opendata-actors';
const camel = (name) => name.charAt(0).toLowerCase() + name.slice(1);
const nodeType = (slug, pkg = BUNDLE) => `${pkg}.${camel(actors[slug].className)}`;
const storeUrl = (slug) => `https://apify.com/${config.publisher}/${actors[slug].actorName}`;

const uuid = (seed) => {
	const h = crypto.createHash('sha1').update(seed).digest('hex');
	return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

const written = [];
const write = (rel, content) => {
	const file = path.join(OUT, rel);
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
	written.push(rel);
};

// ---------------------------------------------------------------------------
// Per-Actor template specs. Field paths are relative to one dataset row and
// were checked against each Actor's dataset schema (schemas/*.dataset_fields.json).
// Clay paths use 0-based arrays; Make paths use Make's 1-based arrays.
// ---------------------------------------------------------------------------
const CLAY = {
	'us-permits-licenses': {
		title: 'US building permits by ZIP code (roofing / solar / HVAC contractor leads)',
		columns: { 'ZIP Code': 'Text column, 5-digit US ZIP such as 78701' },
		input: [
			'{',
			'  "zipCodes": [{{ZIP Code}}],',
			'  "recordTypes": ["building_permit"],',
			'  "permitTypes": ["roofing", "solar", "hvac"],',
			'  "sortBy": "newest",',
			'  "maxResults": 10',
			'}',
		],
		conditionalRun: '{{ZIP Code}} && String({{ZIP Code}}).trim().length === 5',
		outputs: {
			'Permit ID': 'permitId',
			'Permit Type': 'permitType',
			'Issue Date': 'issueDate',
			'Estimated Cost': 'estimatedCost',
			'Work Description': 'description',
			'Site Address': 'address.full',
			'Contractor Name': 'contractor.name',
			'Contractor Phone': 'contractor.phone',
			'Contractor License': 'contractor.license',
			'Holder Name': 'holderName',
			'Phone': 'phones[0]',
			'Source URL': 'sourceUrl',
		},
		companyDomainFrom: 'Contractor Name (no domain on most permits: use Clay "Find Company Domain" first)',
	},
	'thomasnet-com': {
		title: 'Thomasnet industrial suppliers by product keyword and state',
		columns: { 'Product Keyword': 'Text, such as cnc machining', State: 'Text, US state or Canadian province code such as OH' },
		input: [
			'{',
			'  "mode": "supplier_search",',
			'  "query": {{Product Keyword}},',
			'  "market": "usa",',
			'  "state": {{State}},',
			'  "maxResults": 10,',
			'  "enrichDetails": true,',
			'  "redactPhones": false',
			'}',
		],
		conditionalRun: '{{Product Keyword}} && {{State}}',
		outputs: {
			'Company Name': 'name',
			Website: 'website',
			Phone: 'primaryPhone',
			'Phone (E.164)': 'phones[0].e164',
			City: 'city',
			State: 'state',
			ZIP: 'zip',
			'Annual Sales': 'annualSales',
			Employees: 'numberEmployees',
			'Year Founded': 'yearFounded',
			'Thomasnet Profile': 'profileUrl',
			'Full Address': 'address.full',
		},
		companyDomainFrom: 'Website',
	},
	'kompass-com': {
		title: 'Kompass companies by country and activity keyword',
		columns: { 'Country Code': 'Text, lower-case Kompass country such as fr, de, gb', 'Activity Keyword': 'Text, such as machinery' },
		input: [
			'{',
			'  "mode": "company_search",',
			'  "country": {{Country Code}},',
			'  "query": {{Activity Keyword}},',
			'  "maxResults": 10,',
			'  "enrichDetails": true',
			'}',
		],
		conditionalRun: '{{Country Code}} && {{Activity Keyword}}',
		outputs: {
			'Company Name': 'companyName',
			Website: 'website',
			Phone: 'phone',
			Email: 'email',
			Street: 'streetAddress',
			City: 'city',
			'Postal Code': 'postalCode',
			Country: 'country',
			Employees: 'employees',
			Turnover: 'turnover',
			'NACE Codes': 'naceCodes',
			'Kompass URL': 'url',
		},
		companyDomainFrom: 'Website',
	},
	'globalsources-com': {
		title: 'Global Sources suppliers by product keyword and supplier country',
		columns: { 'Product Keyword': 'Text, such as stainless steel pipe', 'Supplier Country': 'Text, such as CN, HK, TW, VN, IN' },
		input: [
			'{',
			'  "mode": "supplier_search",',
			'  "query": {{Product Keyword}},',
			'  "supplierCountry": {{Supplier Country}},',
			'  "maxResults": 10,',
			'  "enrichDetails": true',
			'}',
		],
		conditionalRun: '{{Product Keyword}} && {{Supplier Country}}',
		outputs: {
			'Supplier Name': 'supplierName',
			'Company Name': 'companyName',
			Website: 'website',
			Phone: 'phone',
			Email: 'email',
			City: 'city',
			Country: 'country',
			'Main Products': 'mainProducts',
			'Years In Business': 'yearInBusiness',
			Employees: 'employeeCount',
			'Global Sources URL': 'url',
		},
		companyDomainFrom: 'Website',
	},
	'angi-com': {
		title: 'Angi home-service contractors by trade and ZIP code',
		columns: { 'Service Category': 'Text, Angi trade slug such as hvac, roofing, plumbing', 'ZIP Code': 'Text, 5-digit US ZIP' },
		input: [
			'{',
			'  "searchType": "search",',
			'  "category": {{Service Category}},',
			'  "postalCode": {{ZIP Code}},',
			'  "market": "us",',
			'  "maxResults": 10',
			'}',
		],
		conditionalRun: '{{Service Category}} && String({{ZIP Code}}).trim().length === 5',
		outputs: {
			'Business Name': 'name',
			Rating: 'rating',
			'Review Count': 'reviewCount',
			City: 'city',
			State: 'state',
			'Full Address': 'address.full',
			Phone: 'phones[0].value',
			Website: 'web.website',
			'Angi URL': 'url',
		},
		companyDomainFrom: 'Website (often empty on Angi: use Clay "Find Company Domain" with Business Name + City)',
	},
	'google-maps-scraper': {
		title: 'Google Maps local businesses by search query (US)',
		columns: { 'Search Query': 'Formula or text column, for example {{Category}} + " in " + {{City}}' },
		input: ['{', '  "searchQuery": {{Search Query}},', '  "maxResults": 10,', '  "includeReviews": false,', '  "language": "en"', '}'],
		conditionalRun: '{{Search Query}} && {{Search Query}}.length > 3',
		outputs: {
			'Business Name': 'name',
			Category: 'category',
			Phone: 'phone',
			Website: 'website',
			'Full Address': 'address',
			City: 'addressParts.locality',
			State: 'addressParts.region',
			ZIP: 'addressParts.postalCode',
			Rating: 'rating',
			'Review Count': 'review_count',
			'Google Maps URL': 'google_maps_url',
		},
		companyDomainFrom: 'Website',
	},
	'realtor-com': {
		title: 'Realtor.com listings by city or ZIP (listing agent contacts)',
		columns: { 'City or ZIP': 'Text, such as Austin, TX or 78701' },
		input: ['{', '  "location": {{City or ZIP}},', '  "listingType": "sale",', '  "maxResults": 10,', '  "enrichDetails": true', '}'],
		conditionalRun: '{{City or ZIP}} && {{City or ZIP}}.length >= 5',
		outputs: {
			Street: 'street',
			City: 'city',
			State: 'state',
			ZIP: 'zipCode',
			'List Price': 'listPrice',
			Beds: 'beds',
			Baths: 'baths',
			Sqft: 'sqft',
			Status: 'status',
			'Days On Market': 'daysOnMls',
			'Agent Name': 'person.name',
			'Agent Phone': 'phones[0].value',
			'Listing URL': 'listingUrl',
		},
		companyDomainFrom: 'none (person-level lead: use Agent Name + City in the waterfall)',
	},
};

// Make: value expressions per Actor, module 2 is "Get Dataset Items".
const MAKE = {
	'thomasnet-com': {
		file: 'thomasnet-suppliers-to-hubspot-slack-sheets',
		input: { mode: 'supplier_search', query: 'cnc machining', market: 'usa', state: 'OH', maxResults: 25, enrichDetails: true, redactPhones: false },
		maxTotalChargeUsd: 2,
		map: {
			company: '{{2.name}}',
			phone: '{{ifempty(2.primaryPhone; 2.phones[1].e164)}}',
			email: '',
			website: '{{2.website}}',
			city: '{{2.city}}',
			region: '{{2.state}}',
			postalCode: '{{2.zip}}',
			country: 'US',
			detail: 'Sales {{2.annualSales}} / employees {{2.numberEmployees}}',
			url: '{{2.profileUrl}}',
		},
	},
	'google-maps-scraper': {
		file: 'google-maps-leads-to-hubspot-slack-sheets',
		input: { searchQuery: 'plumbers in Austin, TX', maxResults: 25, includeReviews: false, language: 'en' },
		maxTotalChargeUsd: 1,
		map: {
			company: '{{2.name}}',
			phone: '{{2.phone}}',
			email: '',
			website: '{{2.website}}',
			city: '{{2.addressParts.locality}}',
			region: '{{2.addressParts.region}}',
			postalCode: '{{2.addressParts.postalCode}}',
			country: 'US',
			detail: '{{2.category}} / rating {{2.rating}} ({{2.review_count}} reviews)',
			url: '{{2.google_maps_url}}',
		},
	},
	'kompass-com': {
		file: 'kompass-companies-to-hubspot-slack-sheets',
		input: { mode: 'company_search', country: 'de', query: 'machinery', maxResults: 25, enrichDetails: true },
		maxTotalChargeUsd: 2,
		map: {
			company: '{{ifempty(2.companyName; 2.name)}}',
			phone: '{{2.phone}}',
			email: '{{2.email}}',
			website: '{{2.website}}',
			city: '{{2.city}}',
			region: '',
			postalCode: '{{2.postalCode}}',
			country: '{{2.country}}',
			detail: 'Employees {{2.employees}} / turnover {{2.turnover}}',
			url: '{{2.url}}',
		},
	},
	'us-permits-licenses': {
		file: 'us-permits-contractors-to-hubspot-slack-sheets',
		input: { zipCodes: ['78701', '78702'], recordTypes: ['building_permit'], permitTypes: ['roofing', 'solar'], sortBy: 'newest', maxResults: 25 },
		maxTotalChargeUsd: 1,
		map: {
			company: '{{ifempty(2.contractor.name; 2.holderName)}}',
			phone: '{{ifempty(2.contractor.phone; 2.phones[1])}}',
			email: '{{2.contractor.email}}',
			website: '{{2.web[1]}}',
			city: '{{2.address.locality}}',
			region: '{{2.address.region}}',
			postalCode: '{{2.address.postalCode}}',
			country: 'US',
			detail: '{{2.permitType}} permit {{2.permitId}} / est. cost {{2.estimatedCost}} / {{2.address.full}}',
			url: '{{2.sourceUrl}}',
		},
	},
};

// ---------------------------------------------------------------------------
// Clay
// ---------------------------------------------------------------------------
function clayFiles() {
	for (const [slug, spec] of Object.entries(CLAY)) {
		const a = actors[slug];
		const body = `${spec.input.join('\n')}\n`;
		write(`clay/${slug}.input.txt`, body);
		write(`clay/${slug}.clay.json`, {
			title: spec.title,
			clayEnrichment: 'Apify → Run Apify Actor',
			actor: `${config.publisher}/${a.actorName}`,
			actorId: a.actorId,
			storeUrl: storeUrl(slug),
			inputJsonFile: `${slug}.input.txt`,
			inputJson: body,
			tokenRule: 'JSON keys stay in double quotes; {{Column Name}} tokens are NOT quoted. Clay inserts each cell as a JSON value.',
			requiredColumns: spec.columns,
			conditionalRun: spec.conditionalRun,
			autoUpdate: 'Off until the first 5 test rows look right',
			outputColumns: spec.outputs,
			waterfallKey: spec.companyDomainFrom,
			mcpAlternative: `https://ai.opendata.best/s/${slug}/mcp`,
		});
	}
}

// ---------------------------------------------------------------------------
// Make
// ---------------------------------------------------------------------------
const makeMeta = (x, y, extra = {}) => ({ designer: { x, y }, ...extra });
function makeBlueprint(slug, spec) {
	const a = actors[slug];
	const m = spec.map;
	const hubspotBody = JSON.stringify(
		{
			properties: {
				name: m.company,
				phone: m.phone,
				// HubSpot derives the company domain from website; string functions inside a
				// raw JSON body would need escaped quotes, so the URL is passed as-is.
				website: m.website,
				city: m.city,
				state: m.region,
				zip: m.postalCode,
				country: m.country,
				description: `${m.detail} | Source: ${m.url}`,
			},
		},
		null,
		2,
	);
	const hasFilterA = m.phone;
	const hasFilterB = m.website || m.email;
	const flow = [
		{
			id: 1,
			module: 'apify:runActorNew',
			version: 1,
			parameters: { __IMTCONN__: null },
			mapper: {
				actor_search_type: 'store',
				actorId: a.actorId,
				runSync: true,
				[`inputBody${a.actorId}`]: JSON.stringify(spec.input, null, 2),
				maxTotalChargeUsd: spec.maxTotalChargeUsd,
				timeout: 900,
			},
			metadata: makeMeta(0, 0, {
				restore: { expect: { actorId: { mode: 'chose', label: `${a.displayName} (${config.publisher}/${a.actorName})` }, actor_search_type: { label: 'Apify Store' } } },
			}),
		},
		{
			id: 2,
			module: 'apify:fetchDatasetItems',
			version: 1,
			parameters: { __IMTCONN__: null },
			mapper: { datasetId: '{{1.defaultDatasetId}}', type: 'clean', format: 'json', limit: '100' },
			metadata: makeMeta(300, 0, { restore: { expect: { type: { mode: 'chose', label: 'Clean' }, format: { mode: 'chose', label: 'JSON' } } } }),
		},
		{
			id: 3,
			module: 'builtin:BasicRouter',
			version: 1,
			filter: {
				name: 'Has phone or website',
				conditions: [[{ a: hasFilterA, o: 'exist' }], [{ a: hasFilterB, o: 'exist' }]],
			},
			mapper: null,
			metadata: makeMeta(600, 0),
			routes: [
				{
					flow: [
						{
							id: 4,
							module: 'http:ActionSendData',
							version: 3,
							parameters: { handleErrors: true },
							mapper: {
								url: 'https://api.hubapi.com/crm/v3/objects/companies',
								method: 'post',
								headers: [{ name: 'Authorization', value: 'Bearer PASTE_HUBSPOT_PRIVATE_APP_TOKEN' }],
								qs: [],
								bodyType: 'raw',
								contentType: 'application/json',
								data: hubspotBody,
								parseResponse: true,
							},
							metadata: makeMeta(900, -200, { designer: { x: 900, y: -200, name: 'HubSpot: create company' } }),
						},
					],
				},
				{
					flow: [
						{
							id: 5,
							module: 'slack:CreateMessage',
							version: 4,
							parameters: { __IMTCONN__: null },
							mapper: {
								channel: 'PASTE_SLACK_CHANNEL_ID',
								text: `New ${a.displayName} lead: *${m.company}* ${m.phone} ${m.website}\n${m.detail}\n${m.url}`,
							},
							metadata: makeMeta(900, 0),
						},
					],
				},
				{
					flow: [
						{
							id: 6,
							module: 'google-sheets:addRow',
							version: 2,
							parameters: { __IMTCONN__: null },
							mapper: {
								from: 'drive',
								mode: 'select',
								spreadsheetId: 'PASTE_SPREADSHEET_ID',
								sheetId: 'Leads',
								includesHeaders: true,
								insertDataOption: 'INSERT_ROWS',
								valueInputOption: 'USER_ENTERED',
								values: {
									0: m.company,
									1: m.phone,
									2: m.email,
									3: m.website,
									4: m.city,
									5: m.region,
									6: m.postalCode,
									7: m.country,
									8: m.detail,
									9: m.url,
									10: slug,
									11: '{{formatDate(now; YYYY-MM-DD)}}',
								},
							},
							metadata: makeMeta(900, 200),
						},
					],
				},
			],
		},
	];
	return {
		name: `OpenData ${a.displayName.replace(' (OpenData)', '')} → HubSpot + Slack + Google Sheets`,
		flow,
		metadata: {
			instant: false,
			version: 1,
			scenario: {
				roundtrips: 1,
				maxErrors: 3,
				autoCommit: true,
				autoCommitTriggerLast: true,
				sequential: false,
				confidential: false,
				dataloss: false,
				dlq: false,
				freshVariables: false,
			},
			designer: { orphans: [] },
		},
	};
}

function makeFiles() {
	for (const [slug, spec] of Object.entries(MAKE)) write(`make/${spec.file}.blueprint.json`, makeBlueprint(slug, spec));
}

// ---------------------------------------------------------------------------
// n8n
// ---------------------------------------------------------------------------
const sticky = (name, content, position, width = 420, height = 300, color = 5) => ({
	parameters: { content, height, width, color },
	id: uuid(`sticky-${name}-${content.slice(0, 40)}`),
	name,
	type: 'n8n-nodes-base.stickyNote',
	typeVersion: 1,
	position,
});
const node = (wf, name, type, typeVersion, position, parameters, extra = {}) => ({
	parameters,
	id: uuid(`${wf}-${name}`),
	name,
	type,
	typeVersion,
	position,
	...extra,
});
const main = (...targets) => ({ main: [targets.map((t) => ({ node: t, type: 'main', index: 0 }))] });
const ai = (kind, target) => ({ [kind]: [[{ node: target, type: kind, index: 0 }]] });
const notEmpty = (id, leftValue) => ({
	id: uuid(id),
	leftValue,
	rightValue: '',
	operator: { type: 'string', operation: 'notEmpty', singleValue: true },
});
const filterParams = (wf, left) => ({
	conditions: {
		options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' },
		conditions: left.map((l, i) => notEmpty(`${wf}-filter-${i}`, l)),
		combinator: 'or',
	},
	options: {},
});
const sheetColumns = (cols, matching = []) => ({
	mappingMode: 'defineBelow',
	value: Object.fromEntries(cols.map(([k, v]) => [k, v])),
	matchingColumns: matching,
	schema: cols.map(([k]) => ({
		id: k,
		displayName: k,
		required: false,
		defaultMatch: false,
		display: true,
		type: 'string',
		canBeUsedToMatch: true,
	})),
});
const LEAD_COLUMNS = [
	['company', '={{ $json.leadCompany }}'],
	['phone', '={{ $json.leadPhone }}'],
	['email', '={{ $json.leadEmail }}'],
	['website', '={{ $json.leadWebsite }}'],
	['street', '={{ $json.leadStreet }}'],
	['city', '={{ $json.leadCity }}'],
	['region', '={{ $json.leadRegion }}'],
	['postalCode', '={{ $json.leadPostalCode }}'],
	['country', '={{ $json.leadCountry }}'],
];
const wfSettings = { executionOrder: 'v1' };

function workflowWeekly() {
	const wf = 'weekly';
	const nodes = [
		sticky(
			'Setup',
			'## Weekly B2B prospecting (community node)\n\n1. Install the community node **n8n-nodes-opendata-actors** (Settings → Community Nodes).\n2. Add an **Apify API** credential with your own token.\n3. Point **Save to Google Sheets** at a sheet with the columns company, phone, email, website, street, city, region, postalCode, country, annualSales, employees, profileUrl, source, firstSeen.\n4. Pick a Slack channel.\n\n**Cost:** Max Total Charge caps each run at $2. maxResults 25 rows per keyword. The Actor charges per delivered row.\n\nRows are upserted on **website**, so suppliers found again next week update instead of duplicating.',
			[-260, -340],
			460,
			380,
		),
		node(wf, 'Every Monday 08:00', 'n8n-nodes-base.scheduleTrigger', 1.2, [0, 0], {
			rule: { interval: [{ field: 'weeks', triggerAtDay: [1], triggerAtHour: 8 }] },
		}),
		node(wf, 'Find Thomasnet suppliers', nodeType('thomasnet-com'), 1, [240, 0], {
			mode: 'supplier_search',
			query: 'cnc machining',
			searchQueries: 'precision machining\nsheet metal fabrication',
			market: 'usa',
			state: 'OH',
			maxResults: 25,
			enrichDetails: true,
			maxTotalChargeUsd: 2,
			additionalInput: { redactPhones: false },
			runOptions: { flattenLeadFields: true, datasetLimit: 300 },
		}),
		node(wf, 'Has phone or website', 'n8n-nodes-base.filter', 2, [480, 0], filterParams(wf, ['={{ $json.leadPhone }}', '={{ $json.leadWebsite }}'])),
		node(wf, 'Save to Google Sheets', 'n8n-nodes-base.googleSheets', 4.5, [720, 0], {
			operation: 'appendOrUpdate',
			documentId: { __rl: true, value: '', mode: 'url' },
			sheetName: { __rl: true, value: 'Leads', mode: 'name' },
			columns: sheetColumns(
				[
					...LEAD_COLUMNS,
					['annualSales', '={{ $json.annualSales }}'],
					['employees', '={{ $json.numberEmployees }}'],
					['profileUrl', '={{ $json.profileUrl }}'],
					['source', 'thomasnet-com'],
					['firstSeen', "={{ $now.toFormat('yyyy-MM-dd') }}"],
				],
				['website'],
			),
			options: {},
		}),
		node(
			wf,
			'Post summary to Slack',
			'n8n-nodes-base.slack',
			2.2,
			[960, 0],
			{
				select: 'channel',
				channelId: { __rl: true, value: '#leads', mode: 'name' },
				text: "=Weekly Thomasnet run: {{ $('Has phone or website').all().length }} suppliers with a phone or website saved to Google Sheets ({{ $('Find Thomasnet suppliers').all().length }} rows returned).",
				otherOptions: {},
			},
			{ executeOnce: true },
		),
	];
	return {
		name: 'Weekly B2B prospecting: Thomasnet suppliers → Google Sheets + Slack (OpenData community node)',
		nodes,
		connections: {
			'Every Monday 08:00': main('Find Thomasnet suppliers'),
			'Find Thomasnet suppliers': main('Has phone or website'),
			'Has phone or website': main('Save to Google Sheets'),
			'Save to Google Sheets': main('Post summary to Slack'),
		},
		pinData: {},
		settings: wfSettings,
		meta: { templateCredsSetupCompleted: false },
		tags: [],
	};
}

const FLATTEN_JS = `// Turns the Actor's nested lead block (phones[], emails[], address{}, web{}, person{})
// into flat columns. Values the source does not publish stay empty.
const first = (v) => (Array.isArray(v) ? v.find((x) => x !== null && x !== undefined && x !== '') : v);
const val = (x) => (x && typeof x === 'object' ? x.e164 || x.value || x.url || x.email || '' : x || '');
return $input.all().map(({ json: r }) => {
  const addr = r.addressParts || (r.address && typeof r.address === 'object' ? r.address : {});
  const web = r.web && !Array.isArray(r.web) ? r.web : {};
  return {
    json: {
      company: r.name || r.companyName || (r.org && r.org.name) || '',
      phone: r.phone || val(first(r.phones)),
      email: r.email || val(first(r.emails)),
      website: r.website || web.website || val(first(r.web)),
      street: addr.street || '',
      city: addr.locality || r.city || '',
      region: addr.region || r.state || '',
      postalCode: addr.postalCode || r.zipCode || '',
      fullAddress: addr.full || (typeof r.address === 'string' ? r.address : ''),
      category: r.category || '',
      rating: r.rating ?? '',
      reviews: r.review_count ?? r.reviewCount ?? '',
      mapsUrl: r.google_maps_url || r.url || '',
    },
  };
});`;

function workflowHttp() {
	const wf = 'http';
	const gm = actors['google-maps-scraper'];
	const nodes = [
		sticky(
			'Setup',
			`## No community node needed\n\nCalls the Apify API directly with the built-in **HTTP Request** node, so it also works on n8n Cloud plans that block community nodes.\n\n1. Create a **Header Auth** credential: Name \`Authorization\`, Value \`Bearer <your Apify token>\`.\n2. Edit **Search settings** (query, rows, spend cap).\n3. Point **Append to Google Sheets** at your sheet.\n\nEndpoint: \`POST /v2/acts/${gm.actorId}/run-sync-get-dataset-items?maxTotalChargeUsd=…\`\n\n**Limits:** the synchronous endpoint waits up to 300 s. Keep maxResults small (≤ 50) or switch to the community node, which polls longer. \`maxTotalChargeUsd\` caps the run cost in USD.`,
			[-260, -380],
			480,
			420,
		),
		node(wf, 'Every weekday 07:00', 'n8n-nodes-base.scheduleTrigger', 1.2, [0, 0], {
			rule: { interval: [{ field: 'weeks', triggerAtDay: [1, 2, 3, 4, 5], triggerAtHour: 7 }] },
		}),
		node(wf, 'Search settings', 'n8n-nodes-base.set', 3.4, [220, 0], {
			assignments: {
				assignments: [
					{ id: uuid('http-a1'), name: 'searchQuery', value: 'plumbers in Austin, TX', type: 'string' },
					{ id: uuid('http-a2'), name: 'maxResults', value: 20, type: 'number' },
					{ id: uuid('http-a3'), name: 'maxTotalChargeUsd', value: 0.5, type: 'number' },
				],
			},
			options: {},
		}),
		node(wf, 'Run Google Maps Actor (sync)', 'n8n-nodes-base.httpRequest', 4.2, [440, 0], {
			method: 'POST',
			url: `https://api.apify.com/v2/acts/${gm.actorId}/run-sync-get-dataset-items`,
			authentication: 'genericCredentialType',
			genericAuthType: 'httpHeaderAuth',
			sendQuery: true,
			queryParameters: {
				parameters: [
					{ name: 'maxTotalChargeUsd', value: '={{ $json.maxTotalChargeUsd }}' },
					{ name: 'maxItems', value: '={{ $json.maxResults }}' },
					{ name: 'timeout', value: '280' },
					{ name: 'format', value: 'json' },
					{ name: 'clean', value: 'true' },
				],
			},
			sendBody: true,
			specifyBody: 'json',
			jsonBody: "={{ JSON.stringify({ searchQuery: $json.searchQuery, maxResults: $json.maxResults, includeReviews: false, language: 'en' }) }}",
			options: { timeout: 300000 },
		}),
		node(wf, 'Flatten lead fields', 'n8n-nodes-base.code', 2, [660, 0], { jsCode: FLATTEN_JS }),
		node(wf, 'Has phone or website', 'n8n-nodes-base.filter', 2, [880, 0], filterParams(wf, ['={{ $json.phone }}', '={{ $json.website }}'])),
		node(wf, 'Append to Google Sheets', 'n8n-nodes-base.googleSheets', 4.5, [1100, 0], {
			operation: 'appendOrUpdate',
			documentId: { __rl: true, value: '', mode: 'url' },
			sheetName: { __rl: true, value: 'Local leads', mode: 'name' },
			columns: sheetColumns(
				['company', 'phone', 'email', 'website', 'street', 'city', 'region', 'postalCode', 'fullAddress', 'category', 'rating', 'reviews', 'mapsUrl'].map((k) => [k, `={{ $json.${k} }}`]),
				['mapsUrl'],
			),
			options: {},
		}),
	];
	return {
		name: 'Google Maps leads via Apify HTTP API (no community node) → Google Sheets',
		nodes,
		connections: {
			'Every weekday 07:00': main('Search settings'),
			'Search settings': main('Run Google Maps Actor (sync)'),
			'Run Google Maps Actor (sync)': main('Flatten lead fields'),
			'Flatten lead fields': main('Has phone or website'),
			'Has phone or website': main('Append to Google Sheets'),
		},
		pinData: {},
		settings: wfSettings,
		meta: { templateCredsSetupCompleted: false },
		tags: [],
	};
}

function workflowAgent() {
	const wf = 'agent';
	const systemMessage = [
		'You are a B2B lead research assistant.',
		'Use the Thomasnet tool for US/Canadian industrial suppliers and the Google Maps tool for local businesses.',
		'Use the OpenData MCP tools for any other dataset (permits, Kompass, Europages, IndiaMART, Realtor.com).',
		'Keep searches small: at most 10 rows per tool call unless the user asks for more.',
		'Score every company 0-100 for fit with the user\'s ideal customer profile: +30 has a direct phone, +20 has a website, +20 matches the requested industry, +15 matches the requested location, +15 shows size or revenue in range.',
		'Return a Markdown table: Company | Website | Phone | City | Score | Why. Never invent contact details; leave a cell empty if the tool returned nothing.',
	].join('\n');
	const nodes = [
		sticky(
			'Setup',
			'## AI Agent lead scoring with tools\n\nAsk in chat, for example: *"Find 10 CNC machining suppliers in Ohio with 50-200 employees and score them for a CAM software ICP."*\n\nTools:\n- **Thomasnet suppliers** and **Google Maps leads**: community node n8n-nodes-opendata-actors used as AI tools (needs an Apify API credential). As tools they return at most 15 slim rows to save tokens, and Max Total Charge caps each call.\n- **OpenData MCP**: MCP Client Tool pointed at https://ai.opendata.best/mcp (Bearer credential with your odk_ key). Covers every OpenData dataset without an Apify account.\n\nDelete whichever side you do not use.',
			[-300, -420],
			520,
			400,
		),
		node(wf, 'When chat message received', '@n8n/n8n-nodes-langchain.chatTrigger', 1.1, [0, 0], { options: {} }, { webhookId: uuid('agent-webhook') }),
		node(wf, 'Lead scoring agent', '@n8n/n8n-nodes-langchain.agent', 2.2, [260, 0], { options: { systemMessage } }),
		node(wf, 'OpenAI Chat Model', '@n8n/n8n-nodes-langchain.lmChatOpenAi', 1.2, [60, 240], {
			model: { __rl: true, mode: 'list', value: 'gpt-4.1-mini' },
			options: { temperature: 0.2 },
		}),
		node(wf, 'Chat memory', '@n8n/n8n-nodes-langchain.memoryBufferWindow', 1.3, [200, 240], { contextWindowLength: 8 }),
		node(wf, 'Thomasnet suppliers', `${nodeType('thomasnet-com')}Tool`, 1, [340, 240], {
			toolDescription: 'Search US and Canadian industrial suppliers on Thomasnet. Returns company name, website, phone, city, state, annual sales and employee count.',
			mode: 'supplier_search',
			query: "={{ $fromAI('query', 'Product or capability to search, e.g. cnc machining', 'string') }}",
			market: 'usa',
			state: "={{ $fromAI('state', 'Two-letter US state or Canadian province code, empty for all', 'string') }}",
			maxResults: 10,
			enrichDetails: true,
			maxTotalChargeUsd: 1,
			additionalInput: { redactPhones: false },
			runOptions: { aiToolMaxRows: 15 },
		}),
		node(wf, 'Google Maps leads', `${nodeType('google-maps-scraper')}Tool`, 1, [480, 240], {
			toolDescription: 'Find US local businesses on Google Maps. Input is one search like "roofers in Denver, CO". Returns name, phone, website, address and rating.',
			searchQuery: "={{ $fromAI('searchQuery', 'Google Maps search, business type plus US city and state', 'string') }}",
			maxResults: 10,
			includeReviews: false,
			language: 'en',
			maxTotalChargeUsd: 0.5,
			runOptions: { aiToolMaxRows: 15 },
		}),
		node(wf, 'OpenData MCP', '@n8n/n8n-nodes-langchain.mcpClientTool', 1.2, [620, 240], {
			endpointUrl: 'https://ai.opendata.best/mcp',
			serverTransport: 'httpStreamable',
			authentication: 'bearerAuth',
			include: 'all',
			options: {},
		}),
	];
	return {
		name: 'AI Agent B2B lead scoring with OpenData tools (community node + MCP)',
		nodes,
		connections: {
			'When chat message received': main('Lead scoring agent'),
			'OpenAI Chat Model': ai('ai_languageModel', 'Lead scoring agent'),
			'Chat memory': ai('ai_memory', 'Lead scoring agent'),
			'Thomasnet suppliers': ai('ai_tool', 'Lead scoring agent'),
			'Google Maps leads': ai('ai_tool', 'Lead scoring agent'),
			'OpenData MCP': ai('ai_tool', 'Lead scoring agent'),
		},
		pinData: {},
		settings: wfSettings,
		meta: { templateCredsSetupCompleted: false },
		tags: [],
	};
}

function n8nFiles() {
	write('n8n/01-weekly-prospecting-community-node.json', workflowWeekly());
	write('n8n/02-google-maps-http-request-no-community-node.json', workflowHttp());
	write('n8n/03-ai-agent-lead-scoring-tools-mcp.json', workflowAgent());
}

// ---------------------------------------------------------------------------
// Per-Actor templates for every public Actor in actors/catalog.json: Clay
// input, Make blueprint, n8n workflow (catalog node) and the README
// "Integrations" snippet. Curated Clay specs above win for their slugs.
// ---------------------------------------------------------------------------
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'actors/catalog.json'), 'utf8'));
const CATALOG_TYPE = `${BUNDLE}.openDataCatalog`;
const TOKEN = '__CLAY_TOKEN__';
const titleCase = (key) =>
	key
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.replace(/[_-]+/g, ' ')
		.replace(/\b\w/g, (c) => c.toUpperCase());
const actorPath = (e) => `${config.publisher}/${e.actorName}`;

function catalogInput(e, rows) {
	const input = { ...e.exampleInput };
	input[e.rowLimitField] = rows;
	return input;
}

// Clay body: example input with the token field mapped to a table column.
function clayBody(e, rows, { compact = false } = {}) {
	const t = e.clayToken;
	const input = compact ? { [t.field]: e.exampleInput[t.field] } : catalogInput(e, rows);
	if (compact) input[e.rowLimitField] = rows;
	if (t.shape === 'string') input[t.field] = TOKEN;
	else if (t.shape === 'array') input[t.field] = [TOKEN];
	else if (t.shape === 'urlObjects') input[t.field] = [{ ...input[t.field][0], url: TOKEN }];
	else if (t.shape === 'objectKey') input[t.field] = [{ ...input[t.field][0], [t.subKey]: TOKEN }];
	const text = compact ? JSON.stringify(input).replace(/,"/g, ', "').replace(/":/g, '": ') : JSON.stringify(input, null, 2);
	return text.replace(`"${TOKEN}"`, `{{${t.column}}}`);
}

function tokenExample(e) {
	const t = e.clayToken;
	const v = e.exampleInput[t.field];
	if (t.shape === 'string') return v;
	if (t.shape === 'array') return v[0];
	if (t.shape === 'urlObjects') return v[0].url;
	return v[0][t.subKey];
}

function catalogClayFiles() {
	for (const e of catalog.actors) {
		if (CLAY[e.slug]) continue;
		const col = e.clayToken.column;
		const body = `${clayBody(e, 10)}\n`;
		write(`clay/${e.slug}.input.txt`, body);
		write(`clay/${e.slug}.clay.json`, {
			title: `${e.datasetTitle} (one Clay row = one ${e.clayToken.field} value)`,
			clayEnrichment: 'Apify → Run Apify Actor',
			actor: actorPath(e),
			actorId: e.actorId,
			storeUrl: `https://apify.com/${actorPath(e)}`,
			inputJsonFile: `${e.slug}.input.txt`,
			inputJson: body,
			tokenRule: 'JSON keys stay in double quotes; {{Column Name}} tokens are NOT quoted. Clay inserts each cell as a JSON value.',
			requiredColumns: { [col]: `Text column with one ${e.clayToken.field} value, for example ${JSON.stringify(tokenExample(e))}` },
			conditionalRun: `{{${col}}}`,
			autoUpdate: 'Off until the first 5 test rows look right',
			outputColumns: Object.fromEntries(e.outputFields.map((f) => [titleCase(f), f])),
			rowLimit: `${e.rowLimitField} = 10 rows per Clay row; each delivered row is billed`,
		});
	}
}

function catalogMakeBlueprint(e) {
	const input = catalogInput(e, 10);
	const values = Object.fromEntries(e.outputFields.map((f, i) => [i, `{{2.${f}}}`]));
	values[e.outputFields.length] = e.slug;
	values[e.outputFields.length + 1] = '{{formatDate(now; YYYY-MM-DD)}}';
	return {
		name: `OpenData ${e.title} → Google Sheets`,
		flow: [
			{
				id: 1,
				module: 'apify:runActorNew',
				version: 1,
				parameters: { __IMTCONN__: null },
				mapper: {
					actor_search_type: 'store',
					actorId: e.actorId,
					runSync: true,
					[`inputBody${e.actorId}`]: JSON.stringify(input, null, 2),
					maxTotalChargeUsd: 1,
					timeout: 900,
				},
				metadata: makeMeta(0, 0, {
					restore: { expect: { actorId: { mode: 'chose', label: `${e.title} (${actorPath(e)})` }, actor_search_type: { label: 'Apify Store' } } },
				}),
			},
			{
				id: 2,
				module: 'apify:fetchDatasetItems',
				version: 1,
				parameters: { __IMTCONN__: null },
				mapper: { datasetId: '{{1.defaultDatasetId}}', type: 'clean', format: 'json', limit: '100' },
				metadata: makeMeta(300, 0, { restore: { expect: { type: { mode: 'chose', label: 'Clean' }, format: { mode: 'chose', label: 'JSON' } } } }),
			},
			{
				id: 3,
				module: 'google-sheets:addRow',
				version: 2,
				parameters: { __IMTCONN__: null },
				mapper: {
					from: 'drive',
					mode: 'select',
					spreadsheetId: 'PASTE_SPREADSHEET_ID',
					sheetId: e.slug.slice(0, 30),
					includesHeaders: true,
					insertDataOption: 'INSERT_ROWS',
					valueInputOption: 'USER_ENTERED',
					values,
				},
				metadata: makeMeta(600, 0),
			},
		],
		metadata: {
			instant: false,
			version: 1,
			scenario: {
				roundtrips: 1,
				maxErrors: 3,
				autoCommit: true,
				autoCommitTriggerLast: true,
				sequential: false,
				confidential: false,
				dataloss: false,
				dlq: false,
				freshVariables: false,
			},
			designer: { orphans: [] },
		},
	};
}

function catalogMakeFiles() {
	for (const e of catalog.actors) write(`make/${e.slug}.blueprint.json`, catalogMakeBlueprint(e));
}

function catalogWorkflow(e) {
	const wf = `catalog-${e.slug}`;
	const input = { ...e.exampleInput };
	delete input[e.rowLimitField];
	const runName = `Run ${e.actorName}`;
	const sheetCols = [...e.outputFields.map((f) => [f, `={{ typeof $json.${f} === 'object' ? JSON.stringify($json.${f}) : $json.${f} }}`]), ['source', e.slug], ['collectedOn', "={{ $now.toFormat('yyyy-MM-dd') }}"]];
	const nodes = [
		sticky(
			'Setup',
			`## ${e.title}\n\n1. Install the community node **n8n-nodes-opendata-actors** (Settings → Community Nodes).\n2. Add an **Apify API** credential with your own token.\n3. Edit **Actor Input (JSON)** in **${runName}**. Main fields: ${e.mainInputs.map((f) => `\`${f.name}\``).join(', ') || 'see the input schema'}.\n4. Point **Save to Google Sheets** at a sheet with the columns ${sheetCols.map(([k]) => k).join(', ')}.\n\n**Cost:** Rows per Input = 10 (sent as \`${e.rowLimitField}\`), Max Total Charge = $1 (\`maxTotalChargeUsd\`). The Actor charges per delivered row.\n\nActor: https://apify.com/${actorPath(e)}`,
			[-260, -380],
			480,
			400,
		),
		node(wf, 'Run manually', 'n8n-nodes-base.manualTrigger', 1, [0, 0], {}),
		node(wf, runName, CATALOG_TYPE, 1, [240, 0], {
			actor: e.slug,
			actorInput: JSON.stringify(input, null, 2),
			rowLimit: 10,
			maxTotalChargeUsd: 1,
			runOptions: { flattenLeadFields: true, datasetLimit: 500 },
		}),
		node(wf, 'Save to Google Sheets', 'n8n-nodes-base.googleSheets', 4.5, [480, 0], {
			operation: 'append',
			documentId: { __rl: true, value: '', mode: 'url' },
			sheetName: { __rl: true, value: e.slug.slice(0, 30), mode: 'name' },
			columns: sheetColumns(sheetCols),
			options: {},
		}),
	];
	return {
		name: `${e.title} → Google Sheets (OpenData catalog node)`,
		nodes,
		connections: {
			'Run manually': main(runName),
			[runName]: main('Save to Google Sheets'),
		},
		pinData: {},
		settings: wfSettings,
		meta: { templateCredsSetupCompleted: false },
		tags: [],
	};
}

function catalogN8nFiles() {
	for (const e of catalog.actors) write(`n8n/${e.slug}.workflow.json`, catalogWorkflow(e));
}

// README "### Integrations" subsection for the Actor's own README. Must pass
// worker-shared readme_lint: no H1/H2, no banned infrastructure words, no
// exclamation marks, and only this Actor's lentic_clockss/<name> reference.
function integrationsSnippet(e, variant) {
	const ap = `\`${actorPath(e)}\``;
	const main = [e.clayToken.field, ...e.mainInputs.map((f) => f.name)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 2);
	const fieldText = main.map((f) => `\`${f}\``).join(' and ');
	const clay = `\`${clayBody(e, 5, { compact: true })}\``;
	if (variant === 'block' || variant === 'bare') {
		// Fenced blocks do not count toward the README prose word budget.
		const input = { ...e.exampleInput };
		delete input[e.rowLimitField];
		const bare = variant === 'bare';
		return [
			'### Integrations',
			'',
			...(bare ? [] : ['n8n, Clay and Make setups for this Actor:', '']),
			'```text',
			`n8n:  package n8n-nodes-opendata-actors, node "OpenData Actors Catalog", Actor ${actorPath(e)}`,
			`      input ${JSON.stringify(input).replace(/,"/g, ', "').replace(/":/g, '": ')}`,
			`      Rows per Input -> ${e.rowLimitField}, maxTotalChargeUsd 1`,
			`Clay: Run Apify Actor -> ${actorPath(e)} -> ${clayBody(e, 5, { compact: true })}`,
			'Make: Run an Actor (synchronous, maxTotalChargeUsd 1) -> Get Dataset Items (defaultDatasetId)',
			...(bare ? [`Templates: ${REPO_URL}`] : []),
			'```',
			'',
			...(bare ? [] : [`[Templates for n8n, Clay and Make](${REPO_URL}).`, '']),
		].join('\n');
	}
	if (variant === 'compact') {
		return [
			'### Integrations',
			'',
			`- **n8n:** the **OpenData Actors Catalog** node in \`n8n-nodes-opendata-actors\` runs ${ap} with ${fieldText}, \`${e.rowLimitField}\` and \`maxTotalChargeUsd\`.`,
			`- **Clay:** **Run Apify Actor** with ${clay}.`,
			'- **Make:** **Run an Actor**, then **Get Dataset Items**.',
			`- [Templates](${REPO_URL}) for n8n, Clay and Make.`,
			'',
		].join('\n');
	}
	return [
		'### Integrations',
		'',
		`- **n8n:** install the community package \`n8n-nodes-opendata-actors\`, add the **OpenData Actors Catalog** node and choose ${ap}. Fill ${fieldText} in the input JSON, set **Rows per Input** (sent as \`${e.rowLimitField}\`) and keep \`maxTotalChargeUsd\` at \`1\` for a capped first run. The node also works as an AI Agent tool and returns compact rows.`,
		`- **Clay:** add a **Run Apify Actor** column, pick ${ap} and map a table column into the input, for example ${clay}. Keep keys quoted and leave the column token unquoted.`,
		`- **Make:** add the Apify module **Run an Actor** for ${ap} with synchronous mode and \`maxTotalChargeUsd\`, then **Get Dataset Items** with the run's default dataset ID.`,
		`- **Templates:** importable n8n, Clay and Make files for this Actor are in the [n8n-nodes-opendata-actors repository](${REPO_URL}). Schedules, webhooks, Google Sheets, Slack and Zapier are on the **Integrations** tab.`,
		'',
	].join('\n');
}

function catalogSnippetFiles() {
	const all = {};
	for (const e of catalog.actors) {
		const full = integrationsSnippet(e, 'full');
		all[e.slug] = { actor: actorPath(e), actorName: e.actorName, full, compact: integrationsSnippet(e, 'compact'), block: integrationsSnippet(e, 'block'), bare: integrationsSnippet(e, 'bare') };
		write(`readme-snippet/${e.slug}.md`, full);
	}
	write('readme-snippet/snippets.json', all);
}
// Templates are regenerated from scratch so removed Actors leave no stale files.
for (const dir of ['clay', 'make', 'n8n', 'readme-snippet']) {
	const abs = path.join(OUT, dir);
	if (!fs.existsSync(abs)) continue;
	for (const name of fs.readdirSync(abs)) if (/\.(json|txt)$/.test(name) || (dir === 'readme-snippet' && name.endsWith('.md'))) fs.rmSync(path.join(abs, name));
}
clayFiles();
catalogClayFiles();
makeFiles();
catalogMakeFiles();
n8nFiles();
catalogN8nFiles();
catalogSnippetFiles();
console.log(`wrote ${written.length} files under workflow-templates/`);
