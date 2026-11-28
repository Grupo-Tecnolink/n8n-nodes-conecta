import type { INodeProperties } from 'n8n-workflow';

/** Account picker (acc_…), loaded from GET /v1/accounts. */
export function accountField(resource: string, operations: string[]): INodeProperties {
	return {
		displayName: 'Account Name or ID',
		name: 'accountId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getAccounts', loadOptionsDependsOn: ['clientId'] },
		required: true,
		default: '',
		description:
			'Connected account (WhatsApp number, Facebook page, Instagram, TikTok or email domain). Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: { resource: [resource], operation: operations } },
	};
}

export function returnAllFields(resource: string, operations: string[]): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			displayOptions: { show: { resource: [resource], operation: operations } },
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			typeOptions: { minValue: 1 },
			default: 50,
			description: 'Max number of results to return',
			displayOptions: { show: { resource: [resource], operation: operations, returnAll: [false] } },
		},
	];
}

export const idempotencyKeyOption: INodeProperties = {
	displayName: 'Idempotency Key',
	name: 'idempotencyKey',
	type: 'string',
	default: '',
	description:
		'Same key and same body within 24 h returns the first response instead of repeating the action. Leave empty to generate a new one on each run.',
};
