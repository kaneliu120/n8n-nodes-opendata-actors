import { NodeConnectionTypes, type IExecuteFunctions, type INodeExecutionData, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { executeActorNode } from '../shared/runActor';
import { ACTOR, INPUT_SPEC, properties } from './OpenDataEuropagesCompanies.properties';

export class OpenDataEuropagesCompanies implements INodeType {
	description: INodeTypeDescription = {
		displayName: "Europages Companies (OpenData)",
		name: "openDataEuropagesCompanies",
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: 'Run Actor',
		description: "Extract Europages B2B suppliers, products and public contact details across 26 European market sites",
		defaults: {
			name: "Europages Companies (OpenData)",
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
