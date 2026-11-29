// Behaviour tests for the OpenData Actors Catalog node (built dist/ output).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const PKG = 'n8n-nodes-opendata-actors';
const DIST = path.join(ROOT, 'packages', PKG, 'dist/nodes/OpenDataCatalog');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'actors/catalog.json'), 'utf8'));
const bySlug = Object.fromEntries(catalog.actors.map((a) => [a.slug, a]));
const { OpenDataCatalog } = require(path.join(DIST, 'OpenDataCatalog.node.js'));

const SUCCEEDED = { data: { id: 'run1', actId: 'act1', status: 'SUCCEEDED', defaultDatasetId: 'ds1' } };

function makeCtx({ nodeType = `${PKG}.openDataCatalog`, params, responses, continueOnFail = false }) {
	const calls = [];
	const ctx = {
		getInputData: () => [{ json: {} }],
		getNode: () => ({ id: '1', name: 'Catalog', type: nodeType, typeVersion: 1, position: [0, 0], parameters: {} }),
		getNodeParameter: (name, _i, fallback) => {
			if (name in params) return params[name];
			if (fallback === undefined) throw new Error(`missing parameter ${name}`);
			return fallback;
		},
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequestWithAuthentication: async (credential, options) => {
				calls.push({ credential, ...options });
				return responses.shift();
			},
		},
	};
	return { ctx, calls };
}

test('catalog node: description lists all 127 Actors with per-Actor input defaults', () => {
	const d = new OpenDataCatalog().description;
	assert.equal(d.name, 'openDataCatalog');
	assert.match(d.displayName, /All 127 Extractors/);
	assert.equal(d.usableAsTool, true);
	assert.deepEqual(d.credentials.map((c) => c.name), ['apifyApi']);
	const actor = d.properties.find((p) => p.name === 'actor');
	assert.equal(actor.options.length, 127);
	const names = actor.options.map((o) => o.name);
	assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'en')), 'options sorted by name');
	assert.ok(actor.options.some((o) => o.value === actor.default));
	const inputs = d.properties.filter((p) => p.name === 'actorInput');
	assert.equal(inputs.length, 127);
	for (const p of inputs) {
		const [slug] = p.displayOptions.show.actor;
		const entry = bySlug[slug];
		const value = JSON.parse(p.default);
		for (const key of Object.keys(value)) assert.ok(entry.inputFieldNames.includes(key), `${slug}: ${key}`);
		assert.ok(p.description.includes(entry.rowLimitField));
	}
	for (const required of ['rowLimit', 'maxTotalChargeUsd', 'rawInputJson', 'runOptions']) assert.ok(d.properties.some((p) => p.name === required), required);
	assert.equal(d.properties.find((p) => p.name === 'maxTotalChargeUsd').default, 1);
	const codex = JSON.parse(fs.readFileSync(path.join(DIST, 'OpenDataCatalog.node.json'), 'utf8'));
	assert.equal(codex.node, `${PKG}.openDataCatalog`);
	assert.ok(fs.existsSync(path.join(DIST, 'logo.svg')));
	const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages', PKG, 'package.json'), 'utf8'));
	assert.ok(pkg.n8n.nodes.includes('dist/nodes/OpenDataCatalog/OpenDataCatalog.node.js'));
	assert.equal(pkg.n8n.nodes.length, 11);
	assert.equal(pkg.version, '0.1.0');
	assert.deepEqual(pkg.files, ['dist', '!dist/**/*.tsbuildinfo']);
	assert.deepEqual(pkg.n8n.credentials, ['dist/credentials/ApifyApi.credentials.js']);
	assert.equal(pkg.repository.url, 'git+https://github.com/kaneliu120/n8n-nodes-opendata-actors.git');
});

test('catalog node: row limit maps to maxResults, cap and JSON merge apply', async () => {
	const { ctx, calls } = makeCtx({
		params: {
			actor: 'booli-se',
			actorInput: '{"location": "Lund", "channel": "till-salu", "maxResults": 50}',
			rowLimit: 3,
			maxTotalChargeUsd: 0.5,
			rawInputJson: '{"channel": "slutpriser"}',
			runOptions: {},
		},
		responses: [SUCCEEDED, [{ address: 'Storgatan 1', price: 1 }]],
	});
	const [out] = await new OpenDataCatalog().execute.call(ctx);
	assert.equal(calls[0].url, 'https://api.apify.com/v2/acts/lentic_clockss~booli-scraper/runs');
	assert.equal(calls[0].qs.maxTotalChargeUsd, 0.5);
	assert.equal(calls[0].headers['x-apify-integration-app-id'], `${PKG}-app`);
	assert.deepEqual(calls[0].body, { location: 'Lund', channel: 'slutpriser', maxResults: 3 });
	assert.equal(calls[1].qs.limit, 1000);
	assert.equal(out.length, 1);
	assert.equal(out[0].json.address, 'Storgatan 1');
});

test('catalog node: maxItems Actors get maxItems, rowLimit 0 keeps input value, clamp to schema max', async () => {
	const e = catalog.actors.find((a) => a.rowLimitField === 'maxItems');
	const first = makeCtx({
		params: { actor: e.slug, actorInput: JSON.stringify({ [e.rowLimitField]: 7 }), rowLimit: 0, maxTotalChargeUsd: 1, rawInputJson: '{}', runOptions: {} },
		responses: [SUCCEEDED, []],
	});
	await new OpenDataCatalog().execute.call(first.ctx);
	assert.deepEqual(first.calls[0].body, { maxItems: 7 });
	const capped = catalog.actors.find((a) => a.rowLimitMax && a.rowLimitMax < 100000);
	const second = makeCtx({
		params: { actor: capped.slug, actorInput: '{}', rowLimit: capped.rowLimitMax + 50, maxTotalChargeUsd: 1, rawInputJson: '{}', runOptions: {} },
		responses: [SUCCEEDED, []],
	});
	await new OpenDataCatalog().execute.call(second.ctx);
	assert.equal(second.calls[0].body[capped.rowLimitField], capped.rowLimitMax);
});

test('catalog node: AI tool mode slims rows to 25 and sends the tool header', async () => {
	const e = bySlug['amazon-com'];
	const row = Object.fromEntries(e.outputFields.map((f) => [f, `value-${f}`]));
	row.raw = { big: true };
	row.unrelatedDebug = 'x';
	const { ctx, calls } = makeCtx({
		nodeType: `${PKG}.openDataCatalogTool`,
		params: { actor: 'amazon-com', actorInput: '{"keywords": ["usb hub"], "market": "US"}', rowLimit: 5, maxTotalChargeUsd: 1, rawInputJson: '{}', runOptions: {} },
		responses: [SUCCEEDED, [row]],
	});
	const [out] = await new OpenDataCatalog().execute.call(ctx);
	assert.equal(calls[0].headers['x-apify-integration-ai-tool'], 'true');
	assert.equal(calls[1].qs.limit, 25);
	assert.equal(out[0].json.raw, undefined);
	assert.equal(out[0].json.unrelatedDebug, undefined);
	assert.equal(out[0].json[e.outputFields[0]], `value-${e.outputFields[0]}`);
});

test('catalog node: unknown Actor and bad JSON fail clearly, continueOnFail returns error items', async () => {
	const bad = makeCtx({ params: { actor: 'nope', actorInput: '{}', rowLimit: 1, maxTotalChargeUsd: 1, rawInputJson: '{}', runOptions: {} }, responses: [] });
	await assert.rejects(() => new OpenDataCatalog().execute.call(bad.ctx), /Unknown OpenData Actor "nope"/);
	const json = makeCtx({
		params: { actor: 'booli-se', actorInput: '{oops', rowLimit: 1, maxTotalChargeUsd: 1, rawInputJson: '{}', runOptions: {} },
		responses: [],
		continueOnFail: true,
	});
	const [out] = await new OpenDataCatalog().execute.call(json.ctx);
	assert.match(out[0].json.error, /Actor Input is not valid JSON/);
	assert.equal(json.calls.length, 0);
});
