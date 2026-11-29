import { NodeConnectionTypes, type IExecuteFunctions, type INodeExecutionData, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { executeActorNode } from '../shared/runActor';
import { ACTOR, INPUT_SPEC, properties } from './OpenDataGoogleMapsLeads.properties';

export class OpenDataGoogleMapsLeads implements INodeType {
	description: INodeTypeDescription = {
		displayName: "Google Maps Leads (OpenData)",
		name: "openDataGoogleMapsLeads",
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: 'Run Actor',
		description: "Collect US Google Maps businesses with phone, website, address, rating and optional reviews as separate rows",
		defaults: {
			name: "Google Maps Leads (OpenData)",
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
