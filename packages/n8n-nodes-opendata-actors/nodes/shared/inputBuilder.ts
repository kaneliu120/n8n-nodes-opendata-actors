import { NodeOperationError, type IDataObject, type IExecuteFunctions } from 'n8n-workflow';

export type InputKind = 'string' | 'options' | 'number' | 'boolean' | 'list' | 'multi' | 'json';

export interface InputSpec {
	key: string;
	param: string;
	kind: InputKind;
	location: 'top' | 'additional';
	hasSchemaDefault: boolean;
}

function splitList(value: string): string[] {
	const trimmed = value.trim();
	if (trimmed.startsWith('[')) {
		try {
			const parsed = JSON.parse(trimmed);
			if (Array.isArray(parsed)) return parsed.map((entry) => String(entry).trim()).filter(Boolean);
		} catch {
			// fall through to line splitting
		}
	}
	// Commas are not separators: values such as "Austin, TX" contain them.
	return trimmed
		.split(/[\n;]+/)
		.map((entry) => entry.trim())
		.filter(Boolean);
}

function coerce(spec: InputSpec, raw: unknown): unknown {
	if (raw === undefined || raw === null) return undefined;
	switch (spec.kind) {
		case 'string':
		case 'options': {
			const value = String(raw).trim();
			return value === '' ? undefined : value;
		}
		case 'number': {
			const value = typeof raw === 'string' ? Number(raw) : raw;
			if (typeof value !== 'number' || Number.isNaN(value)) return undefined;
			if (value === 0 && !spec.hasSchemaDefault) return undefined;
			return value;
		}
		case 'boolean':
			return typeof raw === 'boolean' ? raw : String(raw).toLowerCase() === 'true';
		case 'list': {
			const list = Array.isArray(raw) ? raw.map((entry) => String(entry).trim()).filter(Boolean) : splitList(String(raw));
			return list.length ? list : undefined;
		}
		case 'multi': {
			const list = Array.isArray(raw) ? raw : splitList(String(raw));
			return list.length ? list : undefined;
		}
		case 'json': {
			const parsed = typeof raw === 'string' ? (raw.trim() ? JSON.parse(raw) : undefined) : raw;
			if (!parsed || typeof parsed !== 'object' || !Object.keys(parsed as object).length) return undefined;
			return parsed;
		}
	}
	return undefined;
}

export function buildActorInput(ctx: IExecuteFunctions, itemIndex: number, specs: InputSpec[]): IDataObject {
	const input: IDataObject = {};
	const additional = ctx.getNodeParameter('additionalInput', itemIndex, {}) as IDataObject;
	for (const spec of specs) {
		let raw: unknown;
		if (spec.location === 'top') {
			raw = ctx.getNodeParameter(spec.param, itemIndex, undefined);
		} else {
			if (!(spec.param in additional)) continue;
			raw = additional[spec.param];
		}
		let value: unknown;
		try {
			value = coerce(spec, raw);
		} catch (error) {
			throw new NodeOperationError(ctx.getNode(), `Invalid value for "${spec.key}": ${(error as Error).message}`, {
				itemIndex,
			});
		}
		if (value !== undefined) input[spec.key] = value as IDataObject[keyof IDataObject];
	}

	const rawJson = ctx.getNodeParameter('rawInputJson', itemIndex, '{}') as string | IDataObject;
	let extra: unknown = rawJson;
	if (typeof rawJson === 'string') {
		try {
			extra = rawJson.trim() ? JSON.parse(rawJson) : {};
		} catch (error) {
			throw new NodeOperationError(ctx.getNode(), `Raw Actor Input is not valid JSON: ${(error as Error).message}`, {
				itemIndex,
			});
		}
	}
	if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
		Object.assign(input, extra as IDataObject);
	}
	return input;
}
