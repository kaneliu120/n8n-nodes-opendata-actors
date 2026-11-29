import {
	NodeApiError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestMethods,
	type IHttpRequestOptions,
	type JsonObject,
} from 'n8n-workflow';

export const APIFY_API_BASE = 'https://api.apify.com';

export interface ActorRuntimeConfig {
	actorId: string;
	actorName: string;
	storeUrl: string;
	appId: string;
	aiFields: string[];
}

/**
 * n8n registers every `usableAsTool` node a second time with a `Tool` suffix
 * (`<package>.<nodeName>Tool`) when it is attached to an AI Agent.
 */
export function isUsedAsAiTool(nodeType: string): boolean {
	const last = nodeType.split('.').pop() ?? '';
	return last.endsWith('Tool');
}

export async function apifyRequest(
	this: IExecuteFunctions,
	actor: ActorRuntimeConfig,
	method: IHttpRequestMethods,
	path: string,
	qs: IDataObject = {},
	body?: IDataObject,
): Promise<IDataObject | IDataObject[]> {
	const headers: IDataObject = {
		'x-apify-integration-platform': 'n8n',
		'x-apify-integration-app-id': actor.appId,
	};
	if (isUsedAsAiTool(this.getNode().type)) {
		headers['x-apify-integration-ai-tool'] = 'true';
	}
	const options: IHttpRequestOptions = {
		method,
		url: `${APIFY_API_BASE}${path}`,
		qs,
		headers,
		json: true,
	};
	if (body !== undefined && method !== 'GET') {
		options.body = body;
	}
	try {
		return await this.helpers.httpRequestWithAuthentication.call(this, 'apifyApi', options);
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

const MAX_TEXT = 280;
const MAX_LIST = 5;
const DROP_ALWAYS = new Set(['raw', 'quality', 'leadAbsences', 'leadReveal', 'leadSource', 'addressCheck', 'geoFill', 'sourceDataset', 'matchedBy']);

function compactValue(value: unknown): unknown {
	if (value === null || value === undefined) return undefined;
	if (typeof value === 'string') {
		const text = value.trim();
		if (!text) return undefined;
		return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
	}
	if (typeof value === 'number' || typeof value === 'boolean') return value;
	if (Array.isArray(value)) {
		const list = value
			.slice(0, MAX_LIST)
			.map((entry) => {
				if (entry && typeof entry === 'object') {
					const obj = entry as IDataObject;
					return (obj.value ?? obj.name ?? obj.title ?? obj.text ?? obj.full) as unknown;
				}
				return entry;
			})
			.map(compactValue)
			.filter((entry) => entry !== undefined);
		return list.length ? list : undefined;
	}
	if (typeof value === 'object') {
		const obj = value as IDataObject;
		return compactValue(obj.full ?? obj.name ?? obj.value);
	}
	return undefined;
}

const AI_LEAD_FIELDS = ['leadCompany', 'leadPhone', 'leadEmail', 'leadWebsite', 'leadAddress', 'leadContactName', 'leadContactRole'];
const AI_LEAD_LOCATION_FALLBACK = ['leadCity', 'leadRegion', 'leadPostalCode', 'leadCountry'];

/**
 * Shrinks a dataset row before it reaches an AI Agent: keeps the core lead
 * columns plus the Actor's business fields, drops debug blocks, empty values,
 * values already present under another key and long text, so the model spends
 * tokens on facts, not payload.
 */
export function slimForAiTool(row: IDataObject, aiFields: string[]): IDataObject {
	const slim: IDataObject = {};
	const seen = new Set<string>();
	const keys = [...AI_LEAD_FIELDS, ...(row.leadAddress ? [] : AI_LEAD_LOCATION_FALLBACK), ...aiFields];
	for (const key of keys) {
		if (DROP_ALWAYS.has(key) || key in slim) continue;
		const value = compactValue(row[key]);
		if (value === undefined) continue;
		const fingerprint = typeof value === 'string' ? value.toLowerCase() : '';
		if (fingerprint && seen.has(fingerprint)) continue;
		if (fingerprint) seen.add(fingerprint);
		slim[key] = value as IDataObject[keyof IDataObject];
	}
	return slim;
}
