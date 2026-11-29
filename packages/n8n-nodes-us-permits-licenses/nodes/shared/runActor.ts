import {
	NodeApiError,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
} from 'n8n-workflow';
import { apifyRequest, isUsedAsAiTool, slimForAiTool, type ActorRuntimeConfig } from './genericFunctions';
import { buildActorInput, type InputSpec } from './inputBuilder';
import { flattenLead } from './leadFields';

const TERMINAL = new Set(['SUCCEEDED', 'FAILED', 'TIMED-OUT', 'ABORTED']);
// Apify caps a single waitForFinish long-poll at 60 seconds.
const LONG_POLL_SECS = 60;

interface RunOptions {
	maxItems?: number;
	memoryMbytes?: number;
	timeoutSecs?: number;
	build?: string;
	runMode?: 'wait' | 'start';
	maxWaitSecs?: number;
	datasetLimit?: number;
	flattenLeadFields?: boolean;
	includeRunMeta?: boolean;
	aiToolMaxRows?: number;
}

export function buildRunQuery(maxTotalChargeUsd: number | undefined, options: RunOptions): IDataObject {
	const qs: IDataObject = { waitForFinish: options.runMode === 'start' ? 0 : LONG_POLL_SECS };
	if (typeof maxTotalChargeUsd === 'number' && maxTotalChargeUsd > 0) qs.maxTotalChargeUsd = maxTotalChargeUsd;
	if (options.maxItems && options.maxItems > 0) qs.maxItems = options.maxItems;
	if (options.memoryMbytes && options.memoryMbytes > 0) qs.memory = options.memoryMbytes;
	if (options.timeoutSecs && options.timeoutSecs > 0) qs.timeout = options.timeoutSecs;
	if (options.build && options.build.trim()) qs.build = options.build.trim();
	return qs;
}

function runSummary(run: IDataObject): IDataObject {
	return {
		runId: run.id,
		status: run.status,
		statusMessage: run.statusMessage,
		defaultDatasetId: run.defaultDatasetId,
		usageTotalUsd: run.usageTotalUsd,
		chargedEventCounts: run.chargedEventCounts,
		consoleUrl: run.actId && run.id ? `https://console.apify.com/actors/${run.actId}/runs/${run.id}` : undefined,
	};
}

export async function runActorForItem(
	this: IExecuteFunctions,
	itemIndex: number,
	actor: ActorRuntimeConfig,
	specs: InputSpec[],
): Promise<INodeExecutionData[]> {
	const input = buildActorInput(this, itemIndex, specs);
	return await runActorWithInput.call(this, itemIndex, actor, input);
}

export async function runActorWithInput(
	this: IExecuteFunctions,
	itemIndex: number,
	actor: ActorRuntimeConfig,
	input: IDataObject,
): Promise<INodeExecutionData[]> {
	const maxTotalChargeUsd = this.getNodeParameter('maxTotalChargeUsd', itemIndex, 0) as number;
	const options = this.getNodeParameter('runOptions', itemIndex, {}) as RunOptions;
	const asTool = isUsedAsAiTool(this.getNode().type);

	const started = await apifyRequest.call(
		this,
		actor,
		'POST',
		`/v2/acts/${actor.actorId}/runs`,
		buildRunQuery(maxTotalChargeUsd, options),
		input,
	);
	let run = ((started as IDataObject)?.data ?? {}) as IDataObject;
	if (!run.id) {
		throw new NodeOperationError(this.getNode(), 'Apify did not return a run ID', { itemIndex });
	}
	if (options.runMode === 'start') {
		return [{ json: runSummary(run), pairedItem: { item: itemIndex } }];
	}

	const maxWaitMs = Math.max(LONG_POLL_SECS, options.maxWaitSecs ?? 900) * 1000;
	const startedAt = Date.now();
	while (!TERMINAL.has(String(run.status))) {
		if (Date.now() - startedAt > maxWaitMs) {
			throw new NodeOperationError(
				this.getNode(),
				`Run ${run.id} is still ${run.status} after ${Math.round(maxWaitMs / 1000)}s`,
				{ itemIndex, description: 'Raise "Max Wait (Seconds)" or use "Start Run Only" with a webhook.' },
			);
		}
		const polled = await apifyRequest.call(this, actor, 'GET', `/v2/actor-runs/${run.id}`, {
			waitForFinish: LONG_POLL_SECS,
		});
		run = ((polled as IDataObject)?.data ?? run) as IDataObject;
	}

	if (run.status !== 'SUCCEEDED') {
		throw new NodeOperationError(
			this.getNode(),
			`Run ${run.id} finished with status ${run.status}${run.statusMessage ? `: ${run.statusMessage}` : ''}`,
			{ itemIndex, description: String(runSummary(run).consoleUrl ?? '') },
		);
	}

	const limit = asTool ? Math.max(1, options.aiToolMaxRows ?? 25) : Math.max(1, options.datasetLimit ?? 1000);
	const rows = (await apifyRequest.call(this, actor, 'GET', `/v2/datasets/${run.defaultDatasetId}/items`, {
		clean: true,
		format: 'json',
		limit,
	})) as IDataObject[];

	const flatten = options.flattenLeadFields !== false;
	const meta = options.includeRunMeta ? runSummary(run) : undefined;
	const out: INodeExecutionData[] = (Array.isArray(rows) ? rows : []).map((row) => {
		let json: IDataObject = flatten || asTool ? { ...flattenLead(row), ...row } : { ...row };
		if (asTool) json = slimForAiTool(json, actor.aiFields);
		if (meta) json._run = meta;
		return { json, pairedItem: { item: itemIndex } };
	});

	if (asTool && out.length === 0) {
		return [
			{
				json: { message: 'The Actor finished but returned no rows for this input.', runId: run.id },
				pairedItem: { item: itemIndex },
			},
		];
	}
	return out;
}

export async function executeActorNode(
	this: IExecuteFunctions,
	actor: ActorRuntimeConfig,
	specs: InputSpec[],
): Promise<INodeExecutionData[][]> {
	return await executeForEachItem.call(this, async (i) => await runActorForItem.call(this, i, actor, specs));
}

export async function executeForEachItem(
	this: IExecuteFunctions,
	runItem: (itemIndex: number) => Promise<INodeExecutionData[]>,
): Promise<INodeExecutionData[][]> {
	const items = this.getInputData();
	const returnData: INodeExecutionData[] = [];
	for (let i = 0; i < items.length; i++) {
		try {
			returnData.push(...(await runItem(i)));
		} catch (error) {
			if (this.continueOnFail()) {
				returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
				continue;
			}
			throw error instanceof NodeApiError
				? error
				: new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
		}
	}
	return [returnData];
}
