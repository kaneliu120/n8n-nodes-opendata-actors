import type { INodeProperties } from 'n8n-workflow';

export const maxTotalChargeProperty: INodeProperties = {
	displayName: 'Max Total Charge (USD)',
	name: 'maxTotalChargeUsd',
	type: 'number',
	default: 1,
	typeOptions: { minValue: 0, numberPrecision: 2 },
	description:
		'Spending cap for one run, sent to Apify as maxTotalChargeUsd. The Actor stops adding paid rows once the cap is reached. Use 0 to fall back to your Apify account default.',
};

export const rawInputJsonProperty: INodeProperties = {
	displayName: 'Raw Actor Input (JSON)',
	name: 'rawInputJson',
	type: 'json',
	default: '{}',
	description: 'Any other Actor input fields as JSON. Keys here override the fields above.',
};

export const runOptionsProperty: INodeProperties = {
	displayName: 'Run Options',
	name: 'runOptions',
	type: 'collection',
	placeholder: 'Add Option',
	default: {},
	options: [
		{
			displayName: 'AI Tool Max Rows',
			name: 'aiToolMaxRows',
			type: 'number',
			default: 25,
			typeOptions: { minValue: 1 },
			description: 'Rows returned to an AI Agent when this node runs as a tool',
		},
		{
			displayName: 'Build',
			name: 'build',
			type: 'string',
			default: '',
			placeholder: 'latest',
			description: 'Actor build tag or number. Leave empty for the default build.',
		},
		{
			displayName: 'Dataset Row Limit',
			name: 'datasetLimit',
			type: 'number',
			default: 1000,
			typeOptions: { minValue: 1 },
			description: 'Most dataset rows to read back into n8n',
		},
		{
			displayName: 'Flatten Lead Fields',
			name: 'flattenLeadFields',
			type: 'boolean',
			default: true,
			description:
				'Whether to add flat leadCompany, leadPhone, leadEmail, leadWebsite, leadCity, leadRegion, leadPostalCode and similar columns for CRM and sheet mapping',
		},
		{
			displayName: 'Include Run Metadata',
			name: 'includeRunMeta',
			type: 'boolean',
			default: false,
			description: 'Whether to attach run ID, status, cost and console link to every row as _run',
		},
		{
			displayName: 'Max Items',
			name: 'maxItems',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0 },
			description: 'Run-level cap on dataset items, sent to Apify as maxItems. Use 0 for no cap.',
		},
		{
			displayName: 'Max Wait (Seconds)',
			name: 'maxWaitSecs',
			type: 'number',
			default: 900,
			typeOptions: { minValue: 60 },
			description: 'How long to wait for the run to finish before failing',
		},
		{
			displayName: 'Memory (MB)',
			name: 'memoryMbytes',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0 },
			description: 'Run memory in megabytes. Use 0 for the Actor default.',
		},
		{
			displayName: 'Run Mode',
			name: 'runMode',
			type: 'options',
			options: [
				{ name: 'Wait for Results', value: 'wait', description: 'Wait for the run and return dataset rows' },
				{ name: 'Start Run Only', value: 'start', description: 'Return the run right away, for webhook flows' },
			],
			default: 'wait',
		},
		{
			displayName: 'Timeout (Seconds)',
			name: 'timeoutSecs',
			type: 'number',
			default: 0,
			typeOptions: { minValue: 0 },
			description: 'Run timeout in seconds. Use 0 for the Actor default.',
		},
	],
};
