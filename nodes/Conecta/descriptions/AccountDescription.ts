import type { INodeProperties } from 'n8n-workflow';
import { accountField } from './shared';

export const accountOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Create Connect Link',
				value: 'createConnectLink',
				description: 'Create a link a business opens to connect its account',
				action: 'Create a connect link',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get an account with its status, health and capabilities',
				action: 'Get an account',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many connected accounts',
				action: 'Get many accounts',
			},
		],
		default: 'getAll',
	},
];

export const accountFields: INodeProperties[] = [
	accountField('account', ['get']),

	// getAll
	{
		displayName: 'Channel',
		name: 'channel',
		type: 'options',
		default: '',
		description: 'Only accounts of this channel',
		options: [
			{ name: 'All', value: '' },
			{ name: 'Email', value: 'email' },
			{ name: 'Facebook', value: 'facebook' },
			{ name: 'Instagram', value: 'instagram' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'WhatsApp', value: 'whatsapp' },
		],
		displayOptions: { show: { resource: ['account'], operation: ['getAll'] } },
	},

	// createConnectLink
	{
		displayName: 'Flow',
		name: 'flow',
		type: 'options',
		required: true,
		default: 'whatsapp',
		description: 'What the business will connect',
		options: [
			{ name: 'Email Domain', value: 'email_domain' },
			{ name: 'Facebook and Instagram (Page)', value: 'meta_pages' },
			{ name: 'Instagram (Login)', value: 'instagram_login' },
			{ name: 'TikTok', value: 'tiktok' },
			{ name: 'WhatsApp', value: 'whatsapp' },
		],
		displayOptions: { show: { resource: ['account'], operation: ['createConnectLink'] } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource: ['account'], operation: ['createConnectLink'] } },
		options: [
			{
				displayName: 'Expires In (Seconds)',
				name: 'expires_in',
				type: 'number',
				typeOptions: { minValue: 600, maxValue: 2592000 },
				default: 604800,
				description: 'How long the link is valid. Default: 7 days.',
			},
			{
				displayName: 'Redirect URL',
				name: 'redirect_url',
				type: 'string',
				default: '',
				placeholder: 'https://example.com/connected',
				description:
					"Where the business goes when it finishes. Empty: the organization's default.",
			},
			{
				displayName: 'WhatsApp Mode',
				name: 'mode',
				type: 'options',
				default: 'coexistence',
				options: [
					{
						name: 'Coexistence',
						value: 'coexistence',
						description: 'Keep using the WhatsApp Business app on the same number',
					},
					{ name: 'New Number', value: 'new_number', description: 'A number not used in WhatsApp' },
				],
			},
		],
	},
];
