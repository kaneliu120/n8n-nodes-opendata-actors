import { NodeConnectionTypes, type IExecuteFunctions, type INodeExecutionData, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { executeActorNode } from '../shared/runActor';
import { ACTOR, INPUT_SPEC, properties } from './OpenDataIndiaMartSuppliers.properties';

export class OpenDataIndiaMartSuppliers implements INodeType {
	description: INodeTypeDescription = {
		displayName: "IndiaMART Suppliers (OpenData)",
		name: "openDataIndiaMartSuppliers",
		icon: { light: 'file:logo.svg', dark: 'file:logo.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: 'Run Actor',
		description: "Extract IndiaMART products, Indian supplier profiles, public phones, prices, GST status and categories",
		defaults: {
			name: "IndiaMART Suppliers (OpenData)",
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
