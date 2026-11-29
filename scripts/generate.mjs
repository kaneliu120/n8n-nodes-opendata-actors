#!/usr/bin/env node
// Generates every n8n community node package under packages/ from
// actors/actors.config.json, the Actor input schemas in schemas/ and the
// shared runtime in core/. Re-run after an Actor input schema changes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_URL = 'https://github.com/kaneliu120/n8n-nodes-opendata-actors';
const VERSION = process.env.PKG_VERSION || '0.1.0';
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'actors/actors.config.json'), 'utf8'));
const actorsBySlug = Object.fromEntries(config.actors.map((a) => [a.slug, a]));
const hiddenEverywhere = new Set(config.hiddenEverywhere);

const write = (file, content) => {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, content);
};

function cleanDescription(text, fallback) {
	let out = String(text || fallback || '')
		.replace(/<[^>]+>/g, '')
		.replace(/\s+/g, ' ')
		.trim();
	if (out.length > 400) out = `${out.slice(0, 397).replace(/\s+\S*$/, '')}...`;
	return out;
}

function enumOptions(values, titles) {
	return values.map((value, index) => ({
		name: String(titles?.[index] || (value === '' ? 'Any' : value)),
		value,
	}));
}

// Port of convertApifyToN8n from apify/n8n-nodes-apify-template
// (scripts/actorSchemaConverter.ts), adapted so list inputs stay plain text
// that AI Agents can fill with $fromAI.
function toProperty(key, field, paramName, actor, location) {
	const primary = location === 'top';
	const override = actor.defaults?.[key];
	const base = {
		displayName: field.title || key,
		name: paramName,
		description: cleanDescription(field.description, field.title || key),
	};
	const hasSchemaDefault = field.default !== undefined;
	let kind;
	let prop;
	const enumValues = field.enum || field.items?.enum;
	switch (field.type) {
		case 'string': {
			if (Array.isArray(field.enum) && field.enum.length) {
				kind = 'options';
				const preferred = override ?? field.default ?? (primary ? field.prefill : undefined);
				prop = {
					...base,
					type: 'options',
					options: enumOptions(field.enum, field.enumTitles),
					default: field.enum.includes(preferred) ? preferred : field.enum[0],
				};
			} else {
				kind = 'string';
				prop = {
					...base,
					type: 'string',
					default: String(override ?? field.default ?? (primary ? field.prefill ?? '' : '')),
				};
				if (field.prefill && !prop.default) prop.placeholder = String(field.prefill);
				if (field.editor === 'datepicker') prop.placeholder = 'YYYY-MM-DD';
				if (field.editor === 'textarea') prop.typeOptions = { rows: 4 };
			}
			break;
		}
		case 'integer':
		case 'number': {
			kind = 'number';
			const typeOptions = {};
			if (field.minimum !== undefined) typeOptions.minValue = field.minimum;
			if (field.maximum !== undefined) typeOptions.maxValue = field.maximum;
			if (field.type === 'number') typeOptions.numberPrecision = 2;
			prop = {
				...base,
				type: 'number',
				default: Number(override ?? field.default ?? (primary ? field.prefill ?? 0 : 0)),
				...(Object.keys(typeOptions).length ? { typeOptions } : {}),
			};
			break;
		}
		case 'boolean': {
			kind = 'boolean';
			prop = { ...base, type: 'boolean', default: Boolean(override ?? field.default ?? field.prefill ?? false) };
			break;
		}
		case 'array': {
			if (Array.isArray(enumValues) && enumValues.length) {
				kind = 'multi';
				prop = {
					...base,
					type: 'multiOptions',
					options: enumOptions(enumValues, field.items?.enumTitles || field.enumTitles),
					default: Array.isArray(field.default) ? field.default.filter((v) => enumValues.includes(v)) : [],
				};
			} else if (field.editor === 'json') {
				kind = 'list';
				prop = { ...base, type: 'string', default: '', placeholder: '["https://..."]' };
				prop.description = `${prop.description} JSON array, or one value per line.`.trim();
			} else {
				kind = 'list';
				const seed = override ?? field.default ?? (primary ? field.prefill : undefined);
				prop = {
					...base,
					type: 'string',
					default: Array.isArray(seed) ? seed.join('\n') : '',
					typeOptions: { rows: 2 },
				};
				prop.description = `${prop.description} One value per line (or separate with semicolons).`.trim();
			}
			break;
		}
		case 'object': {
			kind = 'json';
			prop = { ...base, type: 'json', default: JSON.stringify(field.default ?? {}) };
			break;
		}
		default:
			return null;
	}
	return { prop, spec: { key, param: paramName, kind, location, hasSchemaDefault } };
}

function buildNodeProperties(actor) {
	const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas', `${actor.slug}.input_schema.json`), 'utf8'));
	const props = schema.properties || {};
	const hidden = new Set([...hiddenEverywhere, ...(actor.hidden || [])]);
	const top = [];
	const additional = [];
	const specs = [];
	for (const key of actor.primary) {
		if (!props[key]) throw new Error(`${actor.slug}: primary field ${key} missing from input schema`);
		const result = toProperty(key, props[key], key, actor, 'top');
		top.push(result.prop);
		specs.push(result.spec);
	}
	for (const [key, field] of Object.entries(props)) {
		if (actor.primary.includes(key) || hidden.has(key)) continue;
		const result = toProperty(key, field, key, actor, 'additional');
		if (!result) continue;
		additional.push(result.prop);
		specs.push(result.spec);
	}
	additional.sort((a, b) => a.displayName.localeCompare(b.displayName));
	return { top, additional, specs };
}

function svgLogo(color, ring = 'none') {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="14" fill="${color}" stroke="${ring}" stroke-width="2"/><g fill="none" stroke="#fff" stroke-width="4"><ellipse cx="32" cy="18" rx="16" ry="6"/><path d="M16 18v12c0 3.3 7.2 6 16 6s16-2.7 16-6V18"/><path d="M16 30v12c0 3.3 7.2 6 16 6s16-2.7 16-6V30"/></g><circle cx="48" cy="48" r="9" fill="#fff"/><path d="M44 48l3 3 5-6" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`;
}

const camel = (name) => name.charAt(0).toLowerCase() + name.slice(1);
const tsJson = (value) => JSON.stringify(value, null, '\t').replace(/\n/g, '\n');

function nodeFiles(pkg, actor) {
	const { top, additional, specs } = buildNodeProperties(actor);
	const dir = `nodes/${actor.className}`;
	const storeUrl = `https://apify.com/${config.publisher}/${actor.actorName}`;
	const runtime = {
		actorId: actor.actorId,
		actorName: `${config.publisher}/${actor.actorName}`,
		storeUrl,
		appId: `${pkg.name}-app`,
		aiFields: actor.aiFields,
	};
	const additionalProp = {
		displayName: 'Additional Actor Input',
		name: 'additionalInput',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		options: additional,
	};
	const notice = {
		displayName: `Runs the Apify Actor <a href="${storeUrl}" target="_blank">${config.publisher}/${actor.actorName}</a> with your own Apify token. You pay Apify per delivered row; Max Total Charge caps each run.`,
		name: 'notice',
		type: 'notice',
		default: '',
	};
	const properties = `import type { INodeProperties } from 'n8n-workflow';
import type { ActorRuntimeConfig } from '../shared/genericFunctions';
import type { InputSpec } from '../shared/inputBuilder';
import { maxTotalChargeProperty, rawInputJsonProperty, runOptionsProperty } from '../shared/commonProperties';

// Generated by scripts/generate.mjs from schemas/${actor.slug}.input_schema.json. Do not edit by hand.
export const ACTOR: ActorRuntimeConfig = ${tsJson(runtime)};

export const INPUT_SPEC: InputSpec[] = ${tsJson(specs)};

const actorProperties: INodeProperties[] = ${tsJson([notice, ...top])};

const additionalInputProperty: INodeProperties = ${tsJson(additionalProp)};

export const properties: INodeProperties[] = [
	...actorProperties,
	maxTotalChargeProperty,
	additionalInputProperty,
	rawInputJsonProperty,
	runOptionsProperty,
];
`;
	const node = `import { NodeConnectionTypes, type IExecuteFunctions, type INodeExecutionData, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { executeActorNode } from '../shared/runActor';
import { ACTOR, INPUT_SPEC, properties } from './${actor.className}.properties';

export class ${actor.className} implements INodeType {
	description: INodeTypeDescription = {
		displayName: ${JSON.stringify(actor.displayName)},
		name: ${JSON.stringify(camel(actor.className))},
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: 'Run Actor',
		description: ${JSON.stringify(actor.description)},
		defaults: {
			name: ${JSON.stringify(actor.displayName)},
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'apifyApi',
				required: true,
			},
		],
		properties,
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		return await executeActorNode.call(this, ACTOR, INPUT_SPEC);
	}
}
`;
	const codex = {
		node: `${pkg.name}.${camel(actor.className)}`,
		nodeVersion: '1.0',
		codexVersion: '1.0',
		categories: ['Sales', 'Marketing & Content', 'Data & Storage'],
		resources: {
			credentialDocumentation: [{ url: 'https://docs.apify.com/platform/integrations/api#api-token' }],
			primaryDocumentation: [{ url: storeUrl }],
		},
		alias: ['apify', 'opendata', ...actor.alias],
	};
	return {
		[`${dir}/${actor.className}.node.ts`]: node,
		[`${dir}/${actor.className}.properties.ts`]: properties,
		[`${dir}/${actor.className}.node.json`]: `${JSON.stringify(codex, null, '\t')}\n`,
		[`${dir}/logo.svg`]: svgLogo(actor.color),
		[`${dir}/logo.dark.svg`]: svgLogo(actor.color, '#F9FAFB'),
	};
}

// ---------------------------------------------------------------------------
// Catalog node: one node that runs any public Actor listed in
// actors/catalog.json (built by scripts/build-catalog.py from the site repos).
// ---------------------------------------------------------------------------
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'actors/catalog.json'), 'utf8'));
const CATALOG_CLASS = 'OpenDataCatalog';
const CATALOG_DISPLAY = `OpenData Actors Catalog (All ${catalog.count} Extractors)`;

function catalogInputDefault(entry) {
	const input = { ...entry.exampleInput };
	delete input[entry.rowLimitField];
	return JSON.stringify(input, null, 2);
}

function catalogInputDescription(entry) {
	const fields = entry.mainInputs.map((f) => `${f.name}${f.required ? ' (required)' : ''}`).join(', ');
	const max = entry.rowLimitMax ? `, max ${entry.rowLimitMax}` : '';
	return cleanDescription(
		`Input for ${config.publisher}/${entry.actorName} as JSON. Main fields: ${fields || 'see the input schema'}. Row limit field: ${entry.rowLimitField}${max}, set by Rows per Input. Full input schema: https://apify.com/${config.publisher}/${entry.actorName}/input-schema`,
	);
}

function catalogNodeFiles(pkg) {
	const dir = `nodes/${CATALOG_CLASS}`;
	const entries = [...catalog.actors];
	const runtime = Object.fromEntries(
		entries.map((e) => [
			e.slug,
			{
				actorId: e.actorId,
				actorName: `${config.publisher}/${e.actorName}`,
				title: e.title,
				category: e.category,
				rowLimitField: e.rowLimitField,
				rowLimitMax: e.rowLimitMax ?? null,
				inputFields: e.inputFieldNames,
				aiFields: e.outputFields,
			},
		]),
	);
	const options = entries
		.map((e) => ({ name: e.title, value: e.slug, description: `${e.category}: ${config.publisher}/${e.actorName}` }))
		.sort((a, b) => a.name.localeCompare(b.name, 'en'));
	const defaultSlug = runtime['google-maps-scraper'] ? 'google-maps-scraper' : options[0].value;
	const actorProp = {
		displayName: 'Actor',
		name: 'actor',
		type: 'options',
		options,
		default: defaultSlug,
		required: true,
		description: `Which of the ${entries.length} public OpenData Actors to run`,
	};
	const inputProps = entries.map((e) => ({
		displayName: 'Actor Input (JSON)',
		name: 'actorInput',
		type: 'json',
		default: catalogInputDefault(e),
		displayOptions: { show: { actor: [e.slug] } },
		description: catalogInputDescription(e),
	}));
	const rowLimitProp = {
		displayName: 'Rows per Input',
		name: 'rowLimit',
		type: 'number',
		default: 10,
		typeOptions: { minValue: 0 },
		description:
			"Sent as the selected Actor's own row-limit field (maxResults, maxItems or limit). Each delivered row is billed, so keep it small for tests. Use 0 to keep the value from Actor Input.",
	};
	const notice = {
		displayName: `Runs any of the ${entries.length} public OpenData Actors on Apify with your own Apify token. Pick the Actor, edit its JSON input, and Max Total Charge caps the cost of each run.`,
		name: 'notice',
		type: 'notice',
		default: '',
	};
	const catalogTs = `// Generated by scripts/generate.mjs from actors/catalog.json. Do not edit by hand.
export interface CatalogEntry {
	actorId: string;
	actorName: string;
	title: string;
	category: string;
	rowLimitField: string;
	rowLimitMax: number | null;
	inputFields: string[];
	aiFields: string[];
}

export const CATALOG: Record<string, CatalogEntry> = ${tsJson(runtime)};
`;
	const propertiesTs = `import type { INodeProperties } from 'n8n-workflow';
import { maxTotalChargeProperty, rawInputJsonProperty, runOptionsProperty } from '../shared/commonProperties';

// Generated by scripts/generate.mjs from actors/catalog.json. Do not edit by hand.
const catalogProperties: INodeProperties[] = ${tsJson([notice, actorProp, ...inputProps, rowLimitProp])};

export const properties: INodeProperties[] = [
	...catalogProperties,
	maxTotalChargeProperty,
	rawInputJsonProperty,
	runOptionsProperty,
];
`;
	const nodeTs = `import {
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';
import type { ActorRuntimeConfig } from '../shared/genericFunctions';
import { executeForEachItem, runActorWithInput } from '../shared/runActor';
import { CATALOG, type CatalogEntry } from './${CATALOG_CLASS}.catalog';
import { properties } from './${CATALOG_CLASS}.properties';

const APP_ID = ${JSON.stringify(`${pkg.name}-app`)};

function parseJsonObject(ctx: IExecuteFunctions, itemIndex: number, label: string, raw: unknown): IDataObject {
	if (raw === undefined || raw === null || raw === '') return {};
	let value: unknown = raw;
	if (typeof raw === 'string') {
		try {
			value = raw.trim() ? JSON.parse(raw) : {};
		} catch (error) {
			throw new NodeOperationError(ctx.getNode(), \`\${label} is not valid JSON: \${(error as Error).message}\`, { itemIndex });
		}
	}
	if (!value || typeof value !== 'object' || Array.isArray(value)) {
		throw new NodeOperationError(ctx.getNode(), \`\${label} must be a JSON object\`, { itemIndex });
	}
	return { ...(value as IDataObject) };
}

export function buildCatalogInput(
	entry: CatalogEntry,
	actorInput: IDataObject,
	rawInput: IDataObject,
	rowLimit: number,
): IDataObject {
	const input: IDataObject = { ...actorInput, ...rawInput };
	if (typeof rowLimit === 'number' && rowLimit > 0) {
		input[entry.rowLimitField] = entry.rowLimitMax ? Math.min(rowLimit, entry.rowLimitMax) : rowLimit;
	}
	return input;
}

export class ${CATALOG_CLASS} implements INodeType {
	description: INodeTypeDescription = {
		displayName: ${JSON.stringify(CATALOG_DISPLAY)},
		name: ${JSON.stringify(camel(CATALOG_CLASS))},
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["actor"]}}',
		description: ${JSON.stringify(`Run any of the ${entries.length} public OpenData Apify Actors (ecommerce, jobs, travel, real estate, food delivery, events, B2B leads) with a spend cap and AI-agent friendly output`)},
		defaults: {
			name: 'OpenData Actors Catalog',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'apifyApi',
				required: true,
			},
		],
		properties,
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		return await executeForEachItem.call(this, async (itemIndex) => {
			const slug = this.getNodeParameter('actor', itemIndex) as string;
			const entry = CATALOG[slug];
			if (!entry) {
				throw new NodeOperationError(this.getNode(), \`Unknown OpenData Actor "\${slug}"\`, { itemIndex });
			}
			const actorInput = parseJsonObject(this, itemIndex, 'Actor Input', this.getNodeParameter('actorInput', itemIndex, '{}'));
			const rawInput = parseJsonObject(this, itemIndex, 'Raw Actor Input', this.getNodeParameter('rawInputJson', itemIndex, '{}'));
			const rowLimit = this.getNodeParameter('rowLimit', itemIndex, 0) as number;
			const runtime: ActorRuntimeConfig = {
				actorId: entry.actorId,
				actorName: entry.actorName,
				storeUrl: \`https://apify.com/\${entry.actorName}\`,
				appId: APP_ID,
				aiFields: entry.aiFields,
			};
			return await runActorWithInput.call(this, itemIndex, runtime, buildCatalogInput(entry, actorInput, rawInput, rowLimit));
		});
	}
}
`;
	const codex = {
		node: `${pkg.name}.${camel(CATALOG_CLASS)}`,
		nodeVersion: '1.0',
		codexVersion: '1.0',
		categories: ['Sales', 'Marketing & Content', 'Data & Storage'],
		resources: {
			credentialDocumentation: [{ url: 'https://docs.apify.com/platform/integrations/api#api-token' }],
			primaryDocumentation: [{ url: `${REPO_URL}/tree/main/packages/${pkg.name}#readme` }],
		},
		alias: ['apify', 'opendata', 'web scraping', 'ecommerce data', 'job listings', 'real estate listings', 'travel prices', 'lead generation'],
	};
	return {
		[`${dir}/${CATALOG_CLASS}.node.ts`]: nodeTs,
		[`${dir}/${CATALOG_CLASS}.properties.ts`]: propertiesTs,
		[`${dir}/${CATALOG_CLASS}.catalog.ts`]: catalogTs,
		[`${dir}/${CATALOG_CLASS}.node.json`]: `${JSON.stringify(codex, null, '\t')}\n`,
		[`${dir}/logo.svg`]: svgLogo('#7C3AED'),
		[`${dir}/logo.dark.svg`]: svgLogo('#7C3AED', '#F9FAFB'),
	};
}

function catalogReadmeSection() {
	const byCategory = {};
	for (const e of catalog.actors) (byCategory[e.category] ||= []).push(e);
	const rows = Object.keys(byCategory)
		.sort()
		.map(
			(cat) =>
				`| ${cat} | ${byCategory[cat]
					.sort((a, b) => a.title.localeCompare(b.title, 'en'))
					.map((e) => `[${e.actorName}](https://apify.com/${config.publisher}/${e.actorName})`)
					.join(', ')} |`,
		)
		.join('\n');
	return `## ${CATALOG_DISPLAY}

One node for every public OpenData Actor. Pick the Actor from the dropdown, edit the prefilled **Actor Input (JSON)** (it shows the main input fields of that Actor), and set **Rows per Input**. The node writes that number into the Actor's own row-limit field (\`maxResults\`, \`maxItems\` or \`limit\`), sends **Max Total Charge (USD)** (default 1.00) as \`maxTotalChargeUsd\`, merges **Raw Actor Input (JSON)** on top, and adds the flat \`lead*\` columns. As an AI Agent tool it returns at most 25 slim rows.

| Category | Actors |
|---|---|
${rows}

`;
}
function packageReadme(pkg, actors) {
	const rows = actors
		.map(
			(a) =>
				`| ${a.displayName} | [${config.publisher}/${a.actorName}](https://apify.com/${config.publisher}/${a.actorName}) | \`${a.actorId}\` | [MCP](https://ai.opendata.best/s/${a.slug}) |`,
		)
		.join('\n');
	return `# ${pkg.name}

${pkg.description}.

Built from the official [apify/n8n-nodes-apify-template](https://github.com/apify/n8n-nodes-apify-template) and maintained in [${REPO_URL.replace('https://github.com/', '')}](${REPO_URL}).

${pkg.catalog ? catalogReadmeSection() : ''}## Nodes

| Node | Apify Actor | Actor ID | Hosted MCP |
|---|---|---|---|
${rows}

## Install

n8n → **Settings → Community Nodes → Install** → \`${pkg.name}\`.

Self-hosted with npm: \`npm install ${pkg.name}\` in \`~/.n8n/nodes\`, then restart n8n.

## Credentials

Create an **Apify API** credential with your own token from [Apify Console → Settings → Integrations](https://console.apify.com/settings/integrations). Runs are billed to your Apify account at the Actor's pay-per-row price.

## Cost control

- **Max Total Charge (USD)** (default 1.00) is sent to Apify as \`maxTotalChargeUsd\`. The run stops adding paid rows at the cap. Set 0 to use your account default.
- **maxResults** is the per-input row limit inside the Actor (one row = one billed entity).
- **Run Options → Max Items** sends a run-level \`maxItems\` cap.

## Flat lead columns

By default every row also gets flat columns, so Clay, Make, HubSpot and Google Sheets can map them without formulas:

\`leadCompany, leadPhone, leadEmail, leadWebsite, leadStreet, leadCity, leadRegion, leadPostalCode, leadCountry, leadAddress, leadContactName, leadContactRole, leadSocials, leadLatitude, leadLongitude\`

Only values the source publishes are filled. Missing values stay absent; they are never guessed.

## Use as an AI Agent tool

All nodes set \`usableAsTool: true\`. Attached to an n8n AI Agent, the node returns at most **Run Options → AI Tool Max Rows** rows (default 25), keeps only the flat lead columns plus each Actor's business fields, trims long text and drops debug blocks (\`raw\`, \`quality\`, \`leadAbsences\` …) to save model tokens.

## No-code alternative: OpenData Best MCP

Prefer MCP? Point any MCP client (n8n MCP Client Tool, Claude, Gemini, ChatGPT) at \`https://ai.opendata.best/mcp\` for every dataset, or \`https://ai.opendata.best/s/<slug>/mcp\` for one. Same data, no Apify account needed.

## Links

- CSV datasets: https://shop.opendata.best
- All Actors: https://apify.com/${config.publisher}
- Workflow templates (n8n, Make, Clay): ${REPO_URL}/tree/main/workflow-templates

## License

MIT
`;
}

function generatePackage(pkg) {
	const actors = pkg.actors.map((slug) => {
		const actor = actorsBySlug[slug];
		if (!actor) throw new Error(`unknown actor ${slug}`);
		return actor;
	});
	const out = path.join(ROOT, 'packages', pkg.name);
	fs.rmSync(path.join(out, 'nodes'), { recursive: true, force: true });
	fs.rmSync(path.join(out, 'credentials'), { recursive: true, force: true });
	const files = {};
	for (const name of fs.readdirSync(path.join(ROOT, 'core/shared'))) {
		files[`nodes/shared/${name}`] = fs.readFileSync(path.join(ROOT, 'core/shared', name), 'utf8');
	}
	files['credentials/ApifyApi.credentials.ts'] = fs.readFileSync(
		path.join(ROOT, 'core/credentials/ApifyApi.credentials.ts'),
		'utf8',
	);
	files['icons/opendata.svg'] = svgLogo('#111827');
	files['icons/opendata.dark.svg'] = svgLogo('#111827', '#F9FAFB');
	for (const actor of actors) Object.assign(files, nodeFiles(pkg, actor));
	if (pkg.catalog) Object.assign(files, catalogNodeFiles(pkg));

	const packageJson = {
		name: pkg.name,
		version: VERSION,
		description: pkg.description,
		keywords: ['n8n-community-node-package', 'n8n-nodes', 'n8n', 'apify', 'opendata', ...pkg.keywords],
		license: 'MIT',
		homepage: `${REPO_URL}/tree/main/packages/${pkg.name}#readme`,
		author: { name: 'OpenData Best', email: 'kaneliu10@gmail.com' },
		repository: { type: 'git', url: `git+${REPO_URL}.git`, directory: `packages/${pkg.name}` },
		bugs: { url: `${REPO_URL}/issues` },
		engines: { node: '>=20.15' },
		scripts: {
			build: 'n8n-node build',
			dev: 'n8n-node dev',
			lint: 'n8n-node lint',
			'lint:fix': 'n8n-node lint --fix',
			prepublishOnly: 'n8n-node prerelease',
		},
		files: ['dist', '!dist/**/*.tsbuildinfo'],
		n8n: {
			n8nNodesApiVersion: 1,
			strict: true,
			credentials: ['dist/credentials/ApifyApi.credentials.js'],
			nodes: [
				...(pkg.catalog ? [`dist/nodes/${CATALOG_CLASS}/${CATALOG_CLASS}.node.js`] : []),
				...actors.map((a) => `dist/nodes/${a.className}/${a.className}.node.js`),
			],
		},
		devDependencies: {
			'@n8n/node-cli': '*',
			eslint: '9.32.0',
			prettier: '3.6.2',
			typescript: '5.9.2',
		},
		peerDependencies: { 'n8n-workflow': '*' },
	};
	files['package.json'] = `${JSON.stringify(packageJson, null, '\t')}\n`;
	files['tsconfig.json'] = fs.readFileSync(path.join(ROOT, 'core/tsconfig.json'), 'utf8');
	files['eslint.config.mjs'] = fs.readFileSync(path.join(ROOT, 'core/eslint.config.mjs'), 'utf8');
	files['README.md'] = packageReadme(pkg, actors);
	files['LICENSE.md'] = fs.readFileSync(path.join(ROOT, 'LICENSE.md'), 'utf8');
	for (const [rel, content] of Object.entries(files)) write(path.join(out, rel), content);
	return Object.keys(files).length;
}

for (const pkg of config.packages) {
	const count = generatePackage(pkg);
	console.log(`generated ${pkg.name} (${count} files)`);
}
