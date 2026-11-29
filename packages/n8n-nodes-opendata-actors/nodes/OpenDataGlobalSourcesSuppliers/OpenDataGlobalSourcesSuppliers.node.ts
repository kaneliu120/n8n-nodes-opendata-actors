import { NodeConnectionTypes, type IExecuteFunctions, type INodeExecutionData, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { executeActorNode } from '../shared/runActor';
import { ACTOR, INPUT_SPEC, properties } from './OpenDataGlobalSourcesSuppliers.properties';

export class OpenDataGlobalSourcesSuppliers implements INodeType {
	description: INodeTypeDescription = {
		displayName: "Global Sources Suppliers (OpenData)",
		name: "openDataGlobalSourcesSuppliers",
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: 'Run Actor',
		description: "Extract Global Sources products, prices, minimum order quantities and supplier profiles with public contacts",
		defaults: {
			name: "Global Sources Suppliers (OpenData)",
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
