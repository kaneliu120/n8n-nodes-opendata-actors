import {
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
import { CATALOG, type CatalogEntry } from './OpenDataCatalog.catalog';
import { properties } from './OpenDataCatalog.properties';

const APP_ID = "n8n-nodes-opendata-actors-app";

function parseJsonObject(ctx: IExecuteFunctions, itemIndex: number, label: string, raw: unknown): IDataObject {
	if (raw === undefined || raw === null || raw === '') return {};
	let value: unknown = raw;
	if (typeof raw === 'string') {
		try {
			value = raw.trim() ? JSON.parse(raw) : {};
		} catch (error) {
			throw new NodeOperationError(ctx.getNode(), `${label} is not valid JSON: ${(error as Error).message}`, { itemIndex });
		}
	}
	if (!value || typeof value !== 'object' || Array.isArray(value)) {
		throw new NodeOperationError(ctx.getNode(), `${label} must be a JSON object`, { itemIndex });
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

export class OpenDataCatalog implements INodeType {
	description: INodeTypeDescription = {
		displayName: "OpenData Actors Catalog (All 127 Extractors)",
		name: "openDataCatalog",
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["actor"]}}',
		description: "Run any of the 127 public OpenData Apify Actors (ecommerce, jobs, travel, real estate, food delivery, events, B2B leads) with a spend cap and AI-agent friendly output",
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
				throw new NodeOperationError(this.getNode(), `Unknown OpenData Actor "${slug}"`, { itemIndex });
			}
			const actorInput = parseJsonObject(this, itemIndex, 'Actor Input', this.getNodeParameter('actorInput', itemIndex, '{}'));
			const rawInput = parseJsonObject(this, itemIndex, 'Raw Actor Input', this.getNodeParameter('rawInputJson', itemIndex, '{}'));
			const rowLimit = this.getNodeParameter('rowLimit', itemIndex, 0) as number;
			const runtime: ActorRuntimeConfig = {
				actorId: entry.actorId,
				actorName: entry.actorName,
				storeUrl: `https://apify.com/${entry.actorName}`,
				appId: APP_ID,
				aiFields: entry.aiFields,
			};
			return await runActorWithInput.call(this, itemIndex, runtime, buildCatalogInput(entry, actorInput, rawInput, rowLimit));
		});
	}
}
