import type { INodeProperties } from 'n8n-workflow';
import { idempotencyKeyOption, returnAllFields } from './shared';

const show = (operation: string[]) => ({ resource: ['post'], operation });

export const postOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['post'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Publish now or schedule a post on one or more accounts',
				action: 'Create a post',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Cancel a scheduled post, or delete it in the network if the channel allows it',
				action: 'Delete a post',
			},
			{ name: 'Get', value: 'get', description: 'Get a post with its status per account', action: 'Get a post' },
			{ name: 'Get Many', value: 'getAll', description: 'Get many posts', action: 'Get many posts' },
			{
				name: 'Update',
				value: 'update',
				description: 'Change the text of a scheduled post, or of a published one where the channel allows it',
				action: 'Update a post',
			},
		],
		default: 'create',
	},
];

export const postFields: INodeProperties[] = [
	{
		displayName: 'Post ID',
		name: 'postId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'pst_…',
		displayOptions: { show: show(['get', 'update', 'delete']) },
	},

	// create
	{
		displayName: 'Account Names or IDs',
		name: 'targets',
		type: 'multiOptions',
		typeOptions: { loadOptionsMethod: 'getAccounts', loadOptionsDependsOn: ['clientId'] },
		required: true,
		default: [],
		description:
			'Accounts to publish on (up to 20). Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: show(['create']) },
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		description: 'Post text. A Facebook story takes no text.',
		displayOptions: { show: show(['create', 'update']) },
	},
	{
		displayName: 'Media',
		name: 'media',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Media',
		default: {},
		description: 'Images or videos (up to 10). Reels, stories and TikTok take a single file.',
		displayOptions: { show: show(['create']) },
		options: [
			{
				displayName: 'File',
				name: 'files',
				values: [
					{
						displayName: 'Type',
						name: 'type',
						type: 'options',
						default: 'image',
						options: [
							{ name: 'Image', value: 'image' },
							{ name: 'Video', value: 'video' },
						],
					},
					{
						displayName: 'URL or Media ID',
						name: 'source',
						type: 'string',
						default: '',
						placeholder: 'https://example.com/photo.jpg',
						description: 'Public URL of the file, or a med_… ID uploaded to Conecta',
					},
				],
			},
		],
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			{
				displayName: 'Channel Extensions (JSON)',
				name: 'extensions',
				type: 'json',
				default: '{}',
				description:
					'Channel-specific settings. TikTok needs {"tiktok":{"mode":"direct","privacy_level":"PUBLIC_TO_EVERYONE"}}.',
			},
			{
				displayName: 'Format',
				name: 'format',
				type: 'options',
				default: 'feed',
				options: [
					{ name: 'Feed', value: 'feed' },
					{ name: 'Reel (Instagram)', value: 'reel' },
					{ name: 'Story (Facebook and Instagram)', value: 'story' },
				],
			},
			idempotencyKeyOption,
			{
				displayName: 'Link',
				name: 'link',
				type: 'string',
				default: '',
				placeholder: 'https://example.com',
				description: 'Link to attach (Facebook)',
			},
			{
				displayName: 'Publish At',
				name: 'publish_at',
				type: 'dateTime',
				default: '',
				description: 'Schedule the post. Empty: publish now.',
			},
		],
	},

	// getAll
	...returnAllFields('post', ['getAll']),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Account Name or ID',
				name: 'account_id',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getAccounts', loadOptionsDependsOn: ['clientId'] },
				default: '',
				description:
					'Only posts to this account. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'scheduled',
				options: [
					{ name: 'Cancelled', value: 'cancelled' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Partial', value: 'partial' },
					{ name: 'Published', value: 'published' },
					{ name: 'Publishing', value: 'publishing' },
					{ name: 'Scheduled', value: 'scheduled' },
				],
			},
		],
	},
];
