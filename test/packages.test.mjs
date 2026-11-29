// Node load and behaviour tests against the built dist/ output of every
// generated package. Run with `npm test` after `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'actors/actors.config.json'), 'utf8'));
const bySlug = Object.fromEntries(config.actors.map((a) => [a.slug, a]));

function loadNode(pkgName, className) {
	const file = path.join(ROOT, 'packages', pkgName, 'dist/nodes', className, `${className}.node.js`);
	const mod = require(file);
	return new mod[className]();
}

function makeCtx({ nodeType, params, responses, continueOnFail = false }) {
	const calls = [];
	const ctx = {
		getInputData: () => [{ json: {} }],
		getNode: () => ({ id: '1', name: 'Test', type: nodeType, typeVersion: 1, position: [0, 0], parameters: {} }),
		getNodeParameter: (name, _i, fallback) => (name in params ? params[name] : fallback),
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequestWithAuthentication: async (credential, options) => {
				calls.push({ credential, ...options });
				const next = responses.shift();
				if (next instanceof Error) throw next;
				return next;
			},
		},
	};
	return { ctx, calls };
}

const RUNNING = { data: { id: 'run1', actId: 'act1', status: 'RUNNING', defaultDatasetId: 'ds1' } };
const SUCCEEDED = {
	data: { id: 'run1', actId: 'act1', status: 'SUCCEEDED', defaultDatasetId: 'ds1', usageTotalUsd: 0.012 },
};
const THOMASNET_ROW = {
	rowType: 'supplier',
	name: 'Acme Precision Machining',
	website: 'https://acme.example',
	description: 'x'.repeat(600),
	phones: [{ value: '(555) 010-0100', e164: '+15550100100', type: null }],
	emails: [],
	address: { street: '1 Main St', locality: 'Dayton', region: 'OH', postalCode: '45402', country: 'US', full: '1 Main St, Dayton, OH 45402' },
	web: { website: 'https://acme.example', socials: ['https://linkedin.com/company/acme'] },
	org: { name: 'Acme Precision Machining', id: '123' },
	person: { name: 'Jane Doe', role: 'Owner' },
	geo: { lat: 39.76, lng: -84.19 },
	raw: { huge: true },
	quality: { missingFields: [] },
	leadAbsences: { emails: 'not_published' },
};

for (const pkg of config.packages) {
	for (const slug of pkg.actors) {
		const actor = bySlug[slug];
		test(`${pkg.name}: ${actor.className} loads with spend cap and tool support`, () => {
			const node = loadNode(pkg.name, actor.className);
			const d = node.description;
			assert.equal(d.name, actor.className.charAt(0).toLowerCase() + actor.className.slice(1));
			assert.equal(d.usableAsTool, true);
			assert.deepEqual(
				d.credentials.map((c) => c.name),
				['apifyApi'],
			);
			const names = d.properties.map((p) => p.name);
			for (const required of ['maxTotalChargeUsd', 'maxResults', 'additionalInput', 'rawInputJson', 'runOptions']) {
				assert.ok(names.includes(required), `${actor.className} missing ${required}`);
			}
			assert.ok(!JSON.stringify(d.properties).includes('workerBaseUrl'), 'internal workerBaseUrl must stay hidden');
			const runOptions = d.properties.find((p) => p.name === 'runOptions');
			assert.ok(runOptions.options.some((o) => o.name === 'maxItems'));
			assert.equal(typeof node.execute, 'function');
			const codex = JSON.parse(
				fs.readFileSync(
					path.join(ROOT, 'packages', pkg.name, 'dist/nodes', actor.className, `${actor.className}.node.json`),
					'utf8',
				),
			);
			assert.equal(codex.node, `${pkg.name}.${d.name}`);
			assert.ok(
				fs.existsSync(path.join(ROOT, 'packages', pkg.name, 'dist/nodes', actor.className, 'logo.svg')),
				'logo.svg copied to dist',
			);
			assert.deepEqual(d.icon, { light: 'file:logo.svg', dark: 'file:logo.dark.svg' });
		});
	}
	test(`${pkg.name}: credential builds Bearer auth`, () => {
		const { ApifyApi } = require(path.join(ROOT, 'packages', pkg.name, 'dist/credentials/ApifyApi.credentials.js'));
		const cred = new ApifyApi();
		assert.equal(cred.name, 'apifyApi');
		assert.equal(cred.authenticate.properties.headers.Authorization, '=Bearer {{$credentials.apiKey}}');
	});
}

const THOMAS_PKG = 'n8n-nodes-thomasnet-suppliers';
const thomasParams = (overrides = {}) => ({
	mode: 'supplier_search',
	query: 'cnc machining',
	searchQueries: 'cnc machining\nsheet metal',
	market: 'usa',
	state: '',
	maxResults: 3,
	enrichDetails: true,
	maxTotalChargeUsd: 0.5,
	additionalInput: { zip: '45402', includeStreet: true },
	rawInputJson: '{"maxPages": 2}',
	runOptions: {},
	...overrides,
});

test('run: passes maxTotalChargeUsd, maps inputs, long-polls, flattens lead fields', async () => {
	const node = loadNode(THOMAS_PKG, 'OpenDataThomasnetSuppliers');
	const { ctx, calls } = makeCtx({
		nodeType: `${THOMAS_PKG}.openDataThomasnetSuppliers`,
		params: thomasParams(),
		responses: [RUNNING, SUCCEEDED, [THOMASNET_ROW, { ...THOMASNET_ROW, name: 'Beta' }]],
	});
	const [out] = await node.execute.call(ctx);
	assert.equal(calls.length, 3);
	const [start, poll, items] = calls;
	assert.equal(start.credential, 'apifyApi');
	assert.equal(start.method, 'POST');
	assert.equal(start.url, 'https://api.apify.com/v2/acts/79EJaRtXa1gp87mD3/runs');
	assert.equal(start.qs.maxTotalChargeUsd, 0.5);
	assert.equal(start.qs.waitForFinish, 60);
	assert.equal(start.headers['x-apify-integration-platform'], 'n8n');
	assert.equal(start.headers['x-apify-integration-app-id'], `${THOMAS_PKG}-app`);
	assert.equal(start.headers['x-apify-integration-ai-tool'], undefined);
	assert.deepEqual(start.body, {
		mode: 'supplier_search',
		query: 'cnc machining',
		searchQueries: ['cnc machining', 'sheet metal'],
		market: 'usa',
		maxResults: 3,
		enrichDetails: true,
		includeStreet: true,
		zip: '45402',
		maxPages: 2,
	});
	assert.equal(poll.method, 'GET');
	assert.equal(poll.url, 'https://api.apify.com/v2/actor-runs/run1');
	assert.equal(poll.qs.waitForFinish, 60);
	assert.equal(items.url, 'https://api.apify.com/v2/datasets/ds1/items');
	assert.equal(items.qs.clean, true);
	assert.equal(items.qs.limit, 1000);
	assert.equal(out.length, 2);
	const row = out[0].json;
	assert.equal(row.leadCompany, 'Acme Precision Machining');
	assert.equal(row.leadPhone, '+15550100100');
	assert.equal(row.leadWebsite, 'https://acme.example');
	assert.equal(row.leadStreet, '1 Main St');
	assert.equal(row.leadCity, 'Dayton');
	assert.equal(row.leadRegion, 'OH');
	assert.equal(row.leadPostalCode, '45402');
	assert.equal(row.leadContactName, 'Jane Doe');
	assert.equal(row.leadLatitude, 39.76);
	assert.deepEqual(row.raw, { huge: true }, 'normal mode keeps the full row');
	assert.deepEqual(out[0].pairedItem, { item: 0 });
});

test('run: zero cap is not sent and run options map to query', async () => {
	const node = loadNode(THOMAS_PKG, 'OpenDataThomasnetSuppliers');
	const { ctx, calls } = makeCtx({
		nodeType: `${THOMAS_PKG}.openDataThomasnetSuppliers`,
		params: thomasParams({
			maxTotalChargeUsd: 0,
			runOptions: { maxItems: 20, memoryMbytes: 512, timeoutSecs: 300, build: 'latest', datasetLimit: 5 },
		}),
		responses: [SUCCEEDED, []],
	});
	const [out] = await node.execute.call(ctx);
	assert.equal(calls[0].qs.maxTotalChargeUsd, undefined);
	assert.equal(calls[0].qs.maxItems, 20);
	assert.equal(calls[0].qs.memory, 512);
	assert.equal(calls[0].qs.timeout, 300);
	assert.equal(calls[0].qs.build, 'latest');
	assert.equal(calls[1].qs.limit, 5, 'already finished run skips polling');
	assert.equal(out.length, 0);
});

test('AI tool: slim rows, tool header, capped row count', async () => {
	const node = loadNode(THOMAS_PKG, 'OpenDataThomasnetSuppliers');
	const { ctx, calls } = makeCtx({
		nodeType: `${THOMAS_PKG}.openDataThomasnetSuppliersTool`,
		params: thomasParams(),
		responses: [SUCCEEDED, [THOMASNET_ROW]],
	});
	const [out] = await node.execute.call(ctx);
	assert.equal(calls[0].headers['x-apify-integration-ai-tool'], 'true');
	assert.equal(calls[1].qs.limit, 25);
	const row = out[0].json;
	for (const dropped of ['raw', 'quality', 'leadAbsences', 'phones', 'address', 'org', 'geo']) {
		assert.equal(row[dropped], undefined, `${dropped} should be dropped for AI tools`);
	}
	assert.equal(row.leadPhone, '+15550100100');
	assert.equal(row.leadWebsite, 'https://acme.example');
	assert.equal(row.website, undefined, 'value already sent as leadWebsite is not repeated');
	assert.equal(row.name, undefined, 'value already sent as leadCompany is not repeated');
	assert.equal(row.leadAddress, '1 Main St, Dayton, OH 45402');
	assert.equal(row.leadCity, undefined, 'city is folded into leadAddress for AI tools');
	assert.ok(row.description.length <= 281, 'long text is trimmed');
	const before = JSON.stringify(THOMASNET_ROW).length;
	const after = JSON.stringify(row).length;
	assert.ok(after < before * 0.6, `slim row ${after} chars vs full ${before}`);
});

test('AI tool: empty dataset returns an explanatory item', async () => {
	const node = loadNode(THOMAS_PKG, 'OpenDataThomasnetSuppliers');
	const { ctx } = makeCtx({
		nodeType: `${THOMAS_PKG}.openDataThomasnetSuppliersTool`,
		params: thomasParams(),
		responses: [SUCCEEDED, []],
	});
	const [out] = await node.execute.call(ctx);
	assert.equal(out.length, 1);
	assert.equal(out[0].json.runId, 'run1');
});

test('failed run throws, continueOnFail returns an error item', async () => {
	const node = loadNode(THOMAS_PKG, 'OpenDataThomasnetSuppliers');
	const failed = { data: { ...SUCCEEDED.data, status: 'FAILED', statusMessage: 'boom' } };
	const first = makeCtx({ nodeType: `${THOMAS_PKG}.openDataThomasnetSuppliers`, params: thomasParams(), responses: [failed] });
	await assert.rejects(() => node.execute.call(first.ctx), /FAILED: boom/);
	const second = makeCtx({
		nodeType: `${THOMAS_PKG}.openDataThomasnetSuppliers`,
		params: thomasParams(),
		responses: [failed],
		continueOnFail: true,
	});
	const [out] = await node.execute.call(second.ctx);
	assert.match(out[0].json.error, /FAILED/);
});

test('start-only mode returns the run without waiting', async () => {
	const node = loadNode(THOMAS_PKG, 'OpenDataThomasnetSuppliers');
	const { ctx, calls } = makeCtx({
		nodeType: `${THOMAS_PKG}.openDataThomasnetSuppliers`,
		params: thomasParams({ runOptions: { runMode: 'start' } }),
		responses: [RUNNING],
	});
	const [out] = await node.execute.call(ctx);
	assert.equal(calls.length, 1);
	assert.equal(calls[0].qs.waitForFinish, 0);
	assert.equal(out[0].json.runId, 'run1');
	assert.equal(out[0].json.consoleUrl, 'https://console.apify.com/actors/act1/runs/run1');
});

test('permits: comma inside a city stays one value; string phone lists flatten', async () => {
	const pkg = 'n8n-nodes-us-permits-licenses';
	const node = loadNode(pkg, 'OpenDataUsPermitsLicenses');
	const row = {
		rowType: 'permit',
		permitType: 'electrical',
		phones: ['+17373339955'],
		emails: [],
		web: [],
		org: { name: 'Happy Watts Electric LLC', role: 'contractor' },
		contractor: { name: 'Happy Watts Electric LLC', phone: '+17373339955' },
		address: { street: '4800 SAGE HEN DR', locality: 'AUSTIN', region: 'TX', postalCode: '78727', country: 'US', full: '4800 SAGE HEN DR, AUSTIN, TX 78727' },
		geo: { lat: 30.42, lng: -97.73 },
	};
	const { ctx, calls } = makeCtx({
		nodeType: `${pkg}.openDataUsPermitsLicenses`,
		params: {
			zipCodes: '',
			cities: 'Austin, TX\nDallas, TX',
			states: '',
			recordTypes: ['building_permit'],
			permitTypes: [],
			keyword: '',
			dateFrom: '',
			maxResults: 5,
			maxTotalChargeUsd: 0.25,
			additionalInput: {},
			rawInputJson: '{}',
			runOptions: {},
		},
		responses: [SUCCEEDED, [row]],
	});
	const [out] = await node.execute.call(ctx);
	assert.deepEqual(calls[0].body, { cities: ['Austin, TX', 'Dallas, TX'], recordTypes: ['building_permit'], maxResults: 5 });
	assert.equal(calls[0].url, 'https://api.apify.com/v2/acts/pzDiS3aeD07UByLNr/runs');
	assert.equal(out[0].json.leadPhone, '+17373339955');
	assert.equal(out[0].json.leadCompany, 'Happy Watts Electric LLC');
	assert.equal(out[0].json.leadPostalCode, '78727');
});

test('google maps: string address and flat phone map to lead columns', async () => {
	const pkg = 'n8n-nodes-google-maps-leads-opendata';
	const node = loadNode(pkg, 'OpenDataGoogleMapsLeads');
	const row = {
		rowType: 'place',
		name: 'Smile Chicago Dental',
		address: '123 N Wacker Dr, Chicago, IL 60606',
		phone: '+13125550142',
		phones: [{ value: '(312) 555-0142', e164: '+13125550142', type: 'unknown' }],
		website: 'https://smilecds.example',
		web: { website: 'https://smilecds.example', socials: [] },
		addressParts: { city: 'Chicago' },
		latitude: 41.886,
		longitude: -87.637,
	};
	const { ctx, calls } = makeCtx({
		nodeType: `${pkg}.openDataGoogleMapsLeads`,
		params: {
			searchQuery: 'dentist in Chicago',
			maxResults: 3,
			includeReviews: false,
			maxReviewsPerPlace: 0,
			language: 'en',
			maxTotalChargeUsd: 0.1,
			additionalInput: {},
			rawInputJson: '{}',
			runOptions: {},
		},
		responses: [SUCCEEDED, [row]],
	});
	const [out] = await node.execute.call(ctx);
	assert.equal(calls[0].url, 'https://api.apify.com/v2/acts/9125WLgSklmrpXf7H/runs');
	assert.deepEqual(calls[0].body, {
		searchQuery: 'dentist in Chicago',
		maxResults: 3,
		includeReviews: false,
		maxReviewsPerPlace: 0,
		language: 'en',
	});
	assert.equal(out[0].json.leadAddress, '123 N Wacker Dr, Chicago, IL 60606');
	assert.equal(out[0].json.leadPhone, '+13125550142');
	assert.equal(out[0].json.leadLongitude, -87.637);
});
