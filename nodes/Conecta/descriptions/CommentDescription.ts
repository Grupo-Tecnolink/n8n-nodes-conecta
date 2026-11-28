import type { INodeProperties } from 'n8n-workflow';
import { accountField, idempotencyKeyOption, returnAllFields } from './shared';

const show = (operation: string[]) => ({ resource: ['comment'], operation });

export const commentOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['comment'] } },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a comment in the network',
				action: 'Delete a comment',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many comments with their replies',
				action: 'Get many comments',
			},
			{
				name: 'Hide',
				value: 'hide',
				description: 'Hide or unhide a comment',
				action: 'Hide a comment',
			},
			{
				name: 'Reply',
				value: 'reply',
				description: 'Reply in public to a comment',
				action: 'Reply to a comment',
			},
			{
				name: 'Send Private Reply',
				value: 'privateReply',
				description: 'Answer by direct message whoever wrote a comment (Facebook and Instagram)',
				action: 'Send a private reply to a comment',
			},
		],
		default: 'reply',
	},
];

export const commentFields: INodeProperties[] = [
	accountField('comment', ['getAll', 'reply', 'hide', 'delete', 'privateReply']),
	{
		displayName: 'Comment ID',
		name: 'commentId',
		type: 'string',
		required: true,
		default: '',
		description: 'ID of the comment in the channel (comment_id of the comment.created event)',
		displayOptions: { show: show(['reply', 'hide', 'delete', 'privateReply']) },
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		displayOptions: { show: show(['reply', 'privateReply']) },
	},
	{
		displayName: 'Hidden',
		name: 'hidden',
		type: 'boolean',
		default: true,
		description: 'Whether to hide the comment. Turn off to show it again.',
		displayOptions: { show: show(['hide']) },
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['reply', 'privateReply']) },
		options: [idempotencyKeyOption],
	},

	// getAll
	...returnAllFields('comment', ['getAll']),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Post ID',
				name: 'post',
				type: 'string',
				default: '',
				description: 'Only comments on this post (its ID in the channel)',
			},
		],
	},
];
