// Static checks for workflow-templates/: every template parses, references
// real Actor IDs and input fields, and maps dataset fields that exist in the
// Actor's dataset schema (schemas/*.dataset_fields.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = path.join(ROOT, 'workflow-templates');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'actors/actors.config.json'), 'utf8'));
const bySlug = Object.fromEntries(config.actors.map((a) => [a.slug, a]));
const byId = Object.fromEntries(config.actors.map((a) => [a.actorId, a]));
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const inputSchema = (slug) => readJson(path.join(ROOT, 'schemas', `${slug}.input_schema.json`)).properties;
const datasetFields = (slug) => readJson(path.join(ROOT, 'schemas', `${slug}.dataset_fields.json`)).fields;
const list = (dir, suffix) =>
	fs
		.readdirSync(path.join(T, dir))
		.filter((f) => f.endsWith(suffix))
		.map((f) => path.join(T, dir, f));

// "a.b[0].c" -> checks "a" exists and, when the schema lists child keys, "b"/"c" too.
function assertPathExists(slug, fieldPath) {
	const fields = datasetFields(slug);
	const parts = fieldPath.replace(/\[\d+\]/g, '[]').split('.');
	const [head, ...rest] = parts;
	const topName = head.replace('[]', '');
	assert.ok(fields[topName], `${slug}: dataset has no field "${topName}" (path ${fieldPath})`);
	const meta = fields[topName];
	if (rest.length) {
		const child = rest[0].replace('[]', '');
		const known = head.endsWith('[]') ? meta.itemKeys : meta.keys;
		if (known) assert.ok(known.includes(child), `${slug}: ${topName} has no key "${child}" (path ${fieldPath})`);
	}
}

const COMMUNITY_TYPES = new Set();
for (const pkg of config.packages)
	for (const slug of pkg.actors) {
		const name = bySlug[slug].className.charAt(0).toLowerCase() + bySlug[slug].className.slice(1);
		COMMUNITY_TYPES.add(`${pkg.name}.${name}`);
		COMMUNITY_TYPES.add(`${pkg.name}.${name}Tool`);
	}
const COMMON_PARAMS = new Set(['maxTotalChargeUsd', 'additionalInput', 'rawInputJson', 'runOptions', 'toolDescription', 'descriptionType']);
const RUN_OPTIONS = new Set(['aiToolMaxRows', 'build', 'datasetLimit', 'flattenLeadFields', 'includeRunMeta', 'maxItems', 'maxWaitSecs', 'memoryMbytes', 'runMode', 'timeoutSecs']);

for (const file of list('n8n', '.json')) {
	test(`n8n: ${path.basename(file)} is a valid importable workflow`, () => {
		const wf = readJson(file);
		assert.ok(wf.name && Array.isArray(wf.nodes) && wf.connections, 'name, nodes, connections');
		const names = new Set();
		const ids = new Set();
		for (const n of wf.nodes) {
			assert.ok(n.name && n.type && n.typeVersion && Array.isArray(n.position), `node fields on ${n.name}`);
			assert.ok(!names.has(n.name), `duplicate node name ${n.name}`);
			assert.ok(!ids.has(n.id), `duplicate node id ${n.id}`);
			names.add(n.name);
			ids.add(n.id);
			assert.equal(n.credentials, undefined, `${n.name}: templates must not ship credential IDs`);
		}
		for (const [from, outputs] of Object.entries(wf.connections)) {
			assert.ok(names.has(from), `connection from unknown node ${from}`);
			for (const branches of Object.values(outputs))
				for (const branch of branches) for (const c of branch) assert.ok(names.has(c.node), `connection to unknown node ${c.node}`);
		}
		const connected = new Set(Object.keys(wf.connections));
		for (const outputs of Object.values(wf.connections))
			for (const branches of Object.values(outputs)) for (const branch of branches) for (const c of branch) connected.add(c.node);
		for (const n of wf.nodes) if (n.type !== 'n8n-nodes-base.stickyNote') assert.ok(connected.has(n.name), `${n.name} is not connected`);
		assert.ok(wf.nodes.some((n) => n.type === 'n8n-nodes-base.stickyNote'), 'has a setup sticky note');
		assert.ok(!JSON.stringify(wf).match(/apify_api_[A-Za-z0-9]{10,}|odk_[A-Za-z0-9]{10,}/), 'no tokens in template');

		for (const n of wf.nodes.filter((x) => x.type.startsWith('n8n-nodes-') && !x.type.startsWith('n8n-nodes-base.'))) {
			assert.ok(COMMUNITY_TYPES.has(n.type), `unknown community node type ${n.type}`);
			const className = n.type.split('.')[1].replace(/Tool$/, '');
			const actor = config.actors.find((a) => a.className.charAt(0).toLowerCase() + a.className.slice(1) === className);
			const schema = inputSchema(actor.slug);
			for (const key of Object.keys(n.parameters)) {
				if (COMMON_PARAMS.has(key)) continue;
				assert.ok(actor.primary.includes(key), `${n.name}: ${key} is not a top-level parameter of ${actor.slug}`);
			}
			for (const key of Object.keys(n.parameters.additionalInput || {})) assert.ok(schema[key], `${n.name}: additionalInput.${key} not in input schema`);
			for (const key of Object.keys(n.parameters.runOptions || {})) assert.ok(RUN_OPTIONS.has(key), `${n.name}: unknown run option ${key}`);
			assert.ok(n.parameters.maxTotalChargeUsd > 0, `${n.name}: sets a spend cap`);
			if (n.type.endsWith('Tool')) assert.ok(n.parameters.toolDescription, `${n.name}: tool description`);
		}
	});
}

test('n8n: HTTP template calls run-sync-get-dataset-items with maxTotalChargeUsd', () => {
	const wf = readJson(path.join(T, 'n8n/02-google-maps-http-request-no-community-node.json'));
	const http = wf.nodes.find((n) => n.type === 'n8n-nodes-base.httpRequest');
	const m = http.parameters.url.match(/acts\/([A-Za-z0-9]+)\/run-sync-get-dataset-items$/);
	assert.ok(m && byId[m[1]], 'URL uses a real Actor ID');
	const qs = Object.fromEntries(http.parameters.queryParameters.parameters.map((p) => [p.name, p.value]));
	assert.ok(qs.maxTotalChargeUsd, 'maxTotalChargeUsd query parameter');
	assert.ok(Number(qs.timeout) < 300, 'sync timeout below the 300 s API limit');
	const body = http.parameters.jsonBody;
	for (const key of body.match(/(\w+):/g).map((k) => k.slice(0, -1)).filter((k) => k !== 'JSON'))
		assert.ok(inputSchema(byId[m[1]].slug)[key], `body key ${key} is an Actor input`);
});

test('n8n: HTTP template flatten code turns nested lead blocks into columns', () => {
	const wf = readJson(path.join(T, 'n8n/02-google-maps-http-request-no-community-node.json'));
	const code = wf.nodes.find((n) => n.type === 'n8n-nodes-base.code').parameters.jsCode;
	const rows = [
		{
			name: 'Smile Dental',
			address: '1 Main St, Austin, TX 78701',
			addressParts: { street: '1 Main St', locality: 'Austin', region: 'TX', postalCode: '78701', full: '1 Main St, Austin, TX 78701' },
			phone: '+15125550100',
			phones: [{ value: '(512) 555-0100', e164: '+15125550100' }],
			emails: [],
			website: 'https://smile.example',
			web: { website: 'https://smile.example' },
			rating: 4.8,
			review_count: 120,
			google_maps_url: 'https://maps.google.com/?cid=1',
		},
		{ org: { name: 'Nested Only LLC' }, phones: [{ value: '555-0101' }], emails: [{ value: 'hi@nested.example' }], web: { website: 'https://nested.example' }, address: { locality: 'Dallas', region: 'TX' } },
	];
	const $input = { all: () => rows.map((json) => ({ json })) };
	const out = new Function('$input', code)($input);
	assert.deepEqual(
		[out[0].json.company, out[0].json.phone, out[0].json.website, out[0].json.city, out[0].json.postalCode, out[0].json.fullAddress],
		['Smile Dental', '+15125550100', 'https://smile.example', 'Austin', '78701', '1 Main St, Austin, TX 78701'],
	);
	assert.deepEqual(
		[out[1].json.company, out[1].json.phone, out[1].json.email, out[1].json.website, out[1].json.city],
		['Nested Only LLC', '555-0101', 'hi@nested.example', 'https://nested.example', 'Dallas'],
	);
});

const makeFiles = list('make', '.blueprint.json');
test('make: at least three blueprints', () => assert.ok(makeFiles.length >= 3));
for (const file of makeFiles) {
	test(`make: ${path.basename(file)} runs a real Actor, filters and routes to HubSpot, Slack, Sheets`, () => {
		const bp = readJson(file);
		assert.ok(bp.name && Array.isArray(bp.flow) && bp.metadata?.scenario);
		const [run, items, router] = bp.flow;
		assert.equal(run.module, 'apify:runActorNew');
		const actor = byId[run.mapper.actorId];
		assert.ok(actor, 'real Actor ID');
		assert.equal(run.mapper.runSync, true);
		assert.ok(run.mapper.maxTotalChargeUsd > 0, 'spend cap');
		const input = JSON.parse(run.mapper[`inputBody${actor.actorId}`]);
		const schema = inputSchema(actor.slug);
		for (const key of Object.keys(input)) assert.ok(schema[key], `input key ${key} not in ${actor.slug} schema`);
		assert.equal(items.module, 'apify:fetchDatasetItems');
		assert.equal(items.mapper.datasetId, '{{1.defaultDatasetId}}');
		assert.equal(router.module, 'builtin:BasicRouter');
		assert.equal(router.filter.conditions.length, 2, 'phone OR website');
		const targets = router.routes.map((r) => r.flow[0]);
		assert.equal(targets[0].mapper.url, 'https://api.hubapi.com/crm/v3/objects/companies');
		assert.equal(targets[1].module, 'slack:CreateMessage');
		assert.equal(targets[2].module, 'google-sheets:addRow');
		const ids = [run, items, router, ...targets].map((m) => m.id);
		assert.equal(new Set(ids).size, ids.length, 'unique module ids');
		const text = JSON.stringify(bp);
		const refs = [...text.matchAll(/\b2\.([A-Za-z_][A-Za-z0-9_]*(?:\[\d+\])?(?:\.[A-Za-z_][A-Za-z0-9_]*)?)/g)].map((x) => x[1].replace(/\[(\d+)\]/, (_, i) => `[${i - 1}]`));
		assert.ok(refs.length > 5);
		for (const ref of new Set(refs)) assertPathExists(actor.slug, ref);
		const tpl = targets[0].mapper.data.replace(/\{\{[^}]*\}\}/g, 'x');
		assert.doesNotThrow(() => JSON.parse(tpl), 'HubSpot body is JSON once mapped');
	});
}

const CLAY_REQUIRED = ['us-permits-licenses', 'thomasnet-com', 'kompass-com', 'globalsources-com', 'angi-com', 'google-maps-scraper', 'realtor-com'];
for (const slug of CLAY_REQUIRED) {
	test(`clay: ${slug} input keeps keys quoted, tokens unquoted, fields real`, () => {
		const meta = readJson(path.join(T, 'clay', `${slug}.clay.json`));
		const body = fs.readFileSync(path.join(T, 'clay', `${slug}.input.txt`), 'utf8');
		assert.equal(meta.inputJson, body);
		assert.equal(meta.actorId, bySlug[slug].actorId);
		const tokens = [...body.matchAll(/\{\{([^}]+)\}\}/g)].map((m) => m[1]);
		assert.ok(tokens.length >= 1, 'uses at least one column token');
		assert.ok(!/"\{\{/.test(body), 'tokens must not be wrapped in quotes');
		for (const t of tokens) assert.ok(meta.requiredColumns[t], `column ${t} documented`);
		for (const t of tokens) assert.ok(meta.conditionalRun.includes(`{{${t}}}`), `conditional run checks ${t}`);
		const parsed = JSON.parse(body.replace(/\{\{[^}]+\}\}/g, '"sample"'));
		const schema = inputSchema(slug);
		for (const key of Object.keys(parsed)) assert.ok(schema[key], `${key} not in ${slug} input schema`);
		for (const p of Object.values(meta.outputColumns)) assertPathExists(slug, p);
	});
}

test('readme snippets: one per Actor with markers and the hosted MCP URL', () => {
	const all = readJson(path.join(T, 'readme-snippet/snippets.json'));
	assert.deepEqual(Object.keys(all).sort(), Object.keys(bySlug).sort());
	for (const [slug, s] of Object.entries(all)) {
		assert.ok(s.startsWith('<!-- opendata-integrations:start -->'));
		assert.ok(s.trim().endsWith('<!-- opendata-integrations:end -->'));
		assert.ok(s.includes(`https://ai.opendata.best/s/${slug}/mcp`));
		assert.ok(s.includes(bySlug[slug].actorId) || s.includes(bySlug[slug].actorName));
	}
});
