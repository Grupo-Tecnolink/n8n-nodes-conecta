import type { INodeProperties } from 'n8n-workflow';
import { accountField, returnAllFields } from './shared';

// ─── Contact ────────────────────────────────────────────────────────────────

export const contactOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['contact'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a contact with its name and whether its 24 h window is open',
				action: 'Get a contact',
			},
		],
		default: 'get',
	},
];

export const contactFields: INodeProperties[] = [
	accountField('contact', ['get']),
	{
		displayName: 'Contact ID',
		name: 'contactId',
		type: 'string',
		required: true,
		default: '',
		placeholder: '584141234567',
		description: 'WhatsApp number (wa_id), Messenger PSID or Instagram IGSID',
		displayOptions: { show: { resource: ['contact'], operation: ['get'] } },
	},
];

// ─── Event ──────────────────────────────────────────────────────────────────

export const EVENT_TYPES = [
	{ name: 'Account Disconnected', value: 'account.disconnected' },
	{ name: 'Account Token Expiring', value: 'account.token_expiring' },
	{ name: 'Account Updated', value: 'account.updated' },
	{ name: 'Client Health Changed', value: 'client.health_changed' },
	{ name: 'Comment Created', value: 'comment.created' },
	{ name: 'Comment Updated', value: 'comment.updated' },
	{ name: 'Contact Suppressed', value: 'contact.suppressed' },
	{ name: 'History Synced', value: 'history.synced' },
	{ name: 'Message Echo', value: 'message.echo' },
	{ name: 'Message Reaction', value: 'message.reaction' },
	{ name: 'Message Received', value: 'message.received' },
	{ name: 'Message Status', value: 'message.status' },
	{ name: 'Post Failed', value: 'post.failed' },
	{ name: 'Post Published', value: 'post.published' },
	{ name: 'Template Status', value: 'template.status' },
];

export const eventOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['event'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get an event with its deliveries',
				action: 'Get an event',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many events of the last 30 days, to recover what a workflow missed',
				action: 'Get many events',
			},
		],
		default: 'getAll',
	},
];

export const eventFields: INodeProperties[] = [
	{
		displayName: 'Event ID',
		name: 'eventId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'evt_…',
		displayOptions: { show: { resource: ['event'], operation: ['get'] } },
	},
	...returnAllFields('event', ['getAll']),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['event'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Account Name or ID',
				name: 'account_id',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getAccounts', loadOptionsDependsOn: ['clientId'] },
				default: '',
				description:
					'Only events of this account. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Order',
				name: 'order',
				type: 'options',
				default: 'asc',
				options: [
					{ name: 'Oldest First', value: 'asc' },
					{ name: 'Newest First', value: 'desc' },
				],
			},
			{
				displayName: 'Since',
				name: 'since',
				type: 'dateTime',
				default: '',
			},
			{
				displayName: 'Types',
				name: 'types',
				type: 'multiOptions',
				default: [],
				options: EVENT_TYPES,
			},
		],
	},
];

// ─── Client (organization keys) ─────────────────────────────────────────────

export const clientOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['client'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a client with its accounts, apps and health',
				action: 'Get a client',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many clients of the organization with their health',
				action: 'Get many clients',
			},
		],
		default: 'getAll',
	},
];

export const clientFields: INodeProperties[] = [
	{
		displayName: 'Client ID',
		name: 'targetClientId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'cli_…',
		displayOptions: { show: { resource: ['client'], operation: ['get'] } },
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['client'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Health',
				name: 'health',
				type: 'options',
				default: 'ok',
				options: [
					{ name: 'Critical', value: 'critical' },
					{ name: 'OK', value: 'ok' },
					{ name: 'Warning', value: 'warning' },
				],
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'active',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Archived', value: 'archived' },
				],
			},
		],
	},
];
