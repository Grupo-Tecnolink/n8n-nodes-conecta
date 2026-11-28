import type { INodeProperties } from 'n8n-workflow';
import { accountField, idempotencyKeyOption, returnAllFields } from './shared';

const show = (operation: string[]) => ({ resource: ['message'], operation });

export const messageOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['message'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get the full content of a message',
				action: 'Get a message',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many messages of an account (last 30 days)',
				action: 'Get many messages',
			},
			{
				name: 'Mark as Read',
				value: 'markAsRead',
				description: 'Mark a received message as read',
				action: 'Mark a message as read',
			},
			{
				name: 'Send',
				value: 'send',
				description: 'Send a message from an account',
				action: 'Send a message',
			},
		],
		default: 'send',
	},
];

export const messageFields: INodeProperties[] = [
	accountField('message', ['send', 'getAll', 'get', 'markAsRead']),

	// get / markAsRead
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'msg_…',
		description:
			'ID of the message in Conecta (msg_…). Mark as Read also accepts the ID the channel gives the message (inside data.message of the Message Received event).',
		displayOptions: { show: show(['get', 'markAsRead']) },
	},

	// send
	{
		displayName: 'To',
		name: 'to',
		type: 'string',
		required: true,
		default: '',
		placeholder: '584141234567',
		description:
			'Contact ID in the channel: WhatsApp number (wa_id), Messenger PSID, Instagram IGSID or email address. In the Message Received event, it is the contact inside data.from.',
		displayOptions: { show: show(['send']) },
	},
	{
		displayName: 'Type',
		name: 'messageType',
		type: 'options',
		default: 'text',
		options: [
			{ name: 'Audio', value: 'audio' },
			{ name: 'Document', value: 'document' },
			{ name: 'Image', value: 'image' },
			{ name: 'Reaction', value: 'reaction' },
			{ name: 'Template (WhatsApp)', value: 'template' },
			{ name: 'Text', value: 'text' },
			{ name: 'Video', value: 'video' },
		],
		displayOptions: { show: show(['send']) },
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		description: 'Message text (up to 4,096 characters)',
		displayOptions: { show: { ...show(['send']), messageType: ['text'] } },
	},
	{
		displayName: 'Media URL',
		name: 'mediaUrl',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'https://example.com/file.jpg',
		description: 'Public URL of the file, or a med_… ID uploaded to Conecta',
		displayOptions: {
			show: { ...show(['send']), messageType: ['image', 'video', 'audio', 'document'] },
		},
	},
	{
		displayName: 'Template Name',
		name: 'templateName',
		type: 'string',
		required: true,
		default: '',
		description: 'Name of an approved WhatsApp template',
		displayOptions: { show: { ...show(['send']), messageType: ['template'] } },
	},
	{
		displayName: 'Template Language',
		name: 'templateLanguage',
		type: 'string',
		required: true,
		default: 'es',
		placeholder: 'es',
		description: 'Language code of the template, for example es or es_MX',
		displayOptions: { show: { ...show(['send']), messageType: ['template'] } },
	},
	{
		displayName: 'Message ID to React To',
		name: 'reactionMessageId',
		type: 'string',
		required: true,
		default: '',
		description: 'ID of the message to react to (its external_id in the channel)',
		displayOptions: { show: { ...show(['send']), messageType: ['reaction'] } },
	},
	{
		displayName: 'Emoji',
		name: 'emoji',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { ...show(['send']), messageType: ['reaction'] } },
	},
	{
		displayName: 'Options',
		name: 'sendOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['send']) },
		options: [
			{
				displayName: 'Caption',
				name: 'caption',
				type: 'string',
				default: '',
				description: 'Text shown with an image, video or document',
			},
			{
				displayName: 'Email CC',
				name: 'emailCc',
				type: 'string',
				default: '',
				placeholder: 'ana@example.com, jose@example.com',
				description: 'Email only: up to 4 addresses, separated by commas',
			},
			{
				displayName: 'Email From',
				name: 'emailFrom',
				type: 'string',
				default: '',
				placeholder: 'ventas',
				description:
					"Email only: the part before the @ of the sender. Empty: the account's default sender.",
			},
			{
				displayName: 'Email From Name',
				name: 'emailFromName',
				type: 'string',
				default: '',
				description: 'Email only: the name the contact sees as sender',
			},
			{
				displayName: 'Email HTML',
				name: 'emailHtml',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
				description:
					'Email only: HTML version of the message. The text above is always sent as the plain-text version.',
			},
			{
				displayName: 'Email Reply-To Address',
				name: 'emailReplyTo',
				type: 'string',
				default: '',
				placeholder: 'support@example.com',
				description: 'Email only: where replies go',
			},
			{
				displayName: 'Email Subject',
				name: 'emailSubject',
				type: 'string',
				default: '',
				description:
					'Email only: required to start a new thread. When answering with Quoted Message ID, it is built automatically.',
			},
			{
				displayName: 'File Name',
				name: 'filename',
				type: 'string',
				default: '',
				description: 'Name the contact sees for a document',
			},
			idempotencyKeyOption,
			{
				displayName: 'Mode',
				name: 'mode',
				type: 'options',
				default: 'sync',
				options: [
					{
						name: 'Sync',
						value: 'sync',
						description: 'Wait for the channel and return the final status',
					},
					{
						name: 'Async',
						value: 'async',
						description: 'Queue the message and return at once (status: queued)',
					},
				],
			},
			{
				displayName: 'Preview URL',
				name: 'preview_url',
				type: 'boolean',
				default: false,
				description: 'Whether to show a preview of the first link in a text message (WhatsApp)',
			},
			{
				displayName: 'Quoted Message ID',
				name: 'reply_to',
				type: 'string',
				default: '',
				description: 'Message this one answers, shown as a quote',
			},
			{
				displayName: 'Tag',
				name: 'tag',
				type: 'string',
				default: '',
				placeholder: 'HUMAN_AGENT',
				description:
					'Facebook and Instagram outside the 24 h window: HUMAN_AGENT lets a person answer up to 7 days later',
			},
			{
				displayName: 'Template Components (JSON)',
				name: 'templateComponents',
				type: 'json',
				default: '[]',
				description:
					'Template variables, as in the WhatsApp Cloud API: [{"type":"body","parameters":[{"type":"text","text":"Ana"}]}]',
			},
		],
	},

	// getAll
	...returnAllFields('message', ['getAll']),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Contact',
				name: 'contact',
				type: 'string',
				default: '',
				description: 'Only messages with this contact (exact ID)',
			},
			{
				displayName: 'Direction',
				name: 'direction',
				type: 'options',
				default: 'in',
				options: [
					{ name: 'Received', value: 'in' },
					{ name: 'Sent', value: 'out' },
				],
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Text in the contact, subject or preview (2–200 characters)',
			},
			{
				displayName: 'Since',
				name: 'since',
				type: 'dateTime',
				default: '',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'multiOptions',
				default: [],
				options: [
					{ name: 'Delivered', value: 'delivered' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Queued', value: 'queued' },
					{ name: 'Read', value: 'read' },
					{ name: 'Sending', value: 'sending' },
					{ name: 'Sent', value: 'sent' },
				],
			},
			{
				displayName: 'Until',
				name: 'until',
				type: 'dateTime',
				default: '',
			},
		],
	},
];
