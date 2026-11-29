import { NodeConnectionTypes, type IExecuteFunctions, type INodeExecutionData, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { executeActorNode } from '../shared/runActor';
import { ACTOR, INPUT_SPEC, properties } from './OpenDataKompassCompanies.properties';

export class OpenDataKompassCompanies implements INodeType {
	description: INodeTypeDescription = {
		displayName: "Kompass Companies (OpenData)",
		name: "openDataKompassCompanies",
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: 'Run Actor',
		description: "Search Kompass B2B company and product listings in 70 countries with contacts, address, size and activity codes",
		defaults: {
			name: "Kompass Companies (OpenData)",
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
