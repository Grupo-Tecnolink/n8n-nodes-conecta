import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { accountFields, accountOperations } from './descriptions/AccountDescription';
import { commentFields, commentOperations } from './descriptions/CommentDescription';
import { messageFields, messageOperations } from './descriptions/MessageDescription';
import {
	clientFields,
	clientOperations,
	contactFields,
	contactOperations,
	eventFields,
	eventOperations,
} from './descriptions/OtherDescriptions';
import { postFields, postOperations } from './descriptions/PostDescription';
import {
	compact,
	conectaApiRequest,
	conectaApiRequestAllItems,
	getAccounts,
	getClientId,
	getClients,
	parseJsonParameter,
} from './GenericFunctions';

const enc = encodeURIComponent;

function mediaRef(source: string): IDataObject {
	return source.startsWith('med_') ? { media_id: source } : { url: source };
}

export class Conecta implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Tecnolink Conecta',
		name: 'conecta',
		icon: { light: 'file:../../icons/conecta.png', dark: 'file:../../icons/conecta.dark.png' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Send messages and publish on WhatsApp, Facebook, Instagram, TikTok and email with Tecnolink Conecta',
		defaults: { name: 'Tecnolink Conecta' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'conectaApi', required: true }],
		properties: [
			{
				displayName: 'Client Name or ID',
				name: 'clientId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getClients' },
				default: '',
				description:
					'Only with an organization key (ck_org_…): the client to act on. Leave empty with a client key (ck_live_…). Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Client', value: 'client' },
					{ name: 'Comment', value: 'comment' },
					{ name: 'Contact', value: 'contact' },
					{ name: 'Event', value: 'event' },
					{ name: 'Message', value: 'message' },
					{ name: 'Post', value: 'post' },
				],
				default: 'message',
			},
			...accountOperations,
			...accountFields,
			...clientOperations,
			...clientFields,
			...commentOperations,
			...commentFields,
			...contactOperations,
			...contactFields,
			...eventOperations,
			...eventFields,
			...messageOperations,
			...messageFields,
			...postOperations,
			...postFields,
		],
	};

	methods = {
		loadOptions: { getAccounts, getClients },
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const clientId = getClientId.call(this, i);
				const scope = { clientId };

				let response: IDataObject | IDataObject[] = {};

				const listOptions = () => {
					const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
					return { clientId, limit: returnAll ? undefined : (this.getNodeParameter('limit', i, 50) as number) };
				};
				const idempotency = (collection: string) => {
					const value = (this.getNodeParameter(collection, i, {}) as IDataObject).idempotencyKey;
					return typeof value === 'string' && value.trim() ? value.trim() : true;
				};

				if (resource === 'account') {
					if (operation === 'getAll') {
						const channel = this.getNodeParameter('channel', i, '') as string;
						const page = await conectaApiRequest.call(this, 'GET', '/v1/accounts', undefined, compact({ channel }), scope);
						response = (page.data as IDataObject[]) ?? [];
					} else if (operation === 'get') {
						const accountId = this.getNodeParameter('accountId', i) as string;
						response = await conectaApiRequest.call(this, 'GET', `/v1/accounts/${enc(accountId)}`, undefined, undefined, scope);
					} else if (operation === 'createConnectLink') {
						const additional = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
						const channel = this.getNodeParameter('flow', i) as string;
						const body = compact({
							channel,
							mode: channel === 'whatsapp' ? additional.mode : undefined,
							redirect_url: additional.redirect_url,
							expires_in: additional.expires_in,
						});
						response = await conectaApiRequest.call(this, 'POST', '/v1/connect-links', body, undefined, {
							...scope,
							idempotencyKey: true,
						});
					}
				} else if (resource === 'client') {
					if (operation === 'getAll') {
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						const page = await conectaApiRequest.call(this, 'GET', '/v1/clients', undefined, compact(filters));
						response = (page.data as IDataObject[]) ?? [];
					} else if (operation === 'get') {
						const target = this.getNodeParameter('targetClientId', i) as string;
						response = await conectaApiRequest.call(this, 'GET', `/v1/clients/${enc(target)}`);
					}
				} else if (resource === 'message') {
					const accountId = this.getNodeParameter('accountId', i) as string;
					const base = `/v1/accounts/${enc(accountId)}/messages`;

					if (operation === 'send') {
						const type = this.getNodeParameter('messageType', i) as string;
						const options = this.getNodeParameter('sendOptions', i, {}) as IDataObject;
						const body: IDataObject = {
							to: this.getNodeParameter('to', i) as string,
							type,
							mode: (options.mode as string) || 'sync',
						};
						if (type === 'text') {
							body.text = compact({
								body: this.getNodeParameter('text', i) as string,
								preview_url: options.preview_url,
							});
						} else if (type === 'template') {
							const components = options.templateComponents
								? parseJsonParameter.call(this, options.templateComponents, 'Template Components (JSON)', i)
								: [];
							body.template = {
								name: this.getNodeParameter('templateName', i) as string,
								language: this.getNodeParameter('templateLanguage', i) as string,
								components,
							};
						} else if (type === 'reaction') {
							body.reaction = {
								message_id: this.getNodeParameter('reactionMessageId', i) as string,
								emoji: this.getNodeParameter('emoji', i) as string,
							};
						} else {
							const source = this.getNodeParameter('mediaUrl', i) as string;
							body.media = compact({
								...mediaRef(source),
								caption: options.caption,
								filename: type === 'document' ? options.filename : undefined,
							});
						}
						if (options.reply_to) body.reply_to = options.reply_to;
						if (options.tag) body.tag = options.tag;
						const email = compact({
							subject: options.emailSubject,
							html: options.emailHtml,
							from: options.emailFrom,
							from_name: options.emailFromName,
							reply_to_address: options.emailReplyTo,
							cc: options.emailCc
								? String(options.emailCc)
										.split(',')
										.map((address) => address.trim())
										.filter(Boolean)
								: undefined,
						});
						if (Object.keys(email).length) body.extensions = { email };
						response = await conectaApiRequest.call(this, 'POST', base, body, undefined, {
							...scope,
							idempotencyKey: idempotency('sendOptions'),
						});
					} else if (operation === 'getAll') {
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						const qs = compact({
							...filters,
							status:
								Array.isArray(filters.status) && filters.status.length
									? (filters.status as string[]).join(',')
									: undefined,
							since: filters.since ? new Date(filters.since as string).toISOString() : undefined,
							until: filters.until ? new Date(filters.until as string).toISOString() : undefined,
						});
						response = await conectaApiRequestAllItems.call(this, base, qs, listOptions());
					} else if (operation === 'get') {
						const messageId = this.getNodeParameter('messageId', i) as string;
						response = await conectaApiRequest.call(this, 'GET', `${base}/${enc(messageId)}/content`, undefined, undefined, scope);
					} else if (operation === 'markAsRead') {
						const messageId = this.getNodeParameter('messageId', i) as string;
						response = await conectaApiRequest.call(this, 'POST', `${base}/${enc(messageId)}/read`, {}, undefined, {
							...scope,
							idempotencyKey: true,
						});
					}
				} else if (resource === 'post') {
					if (operation === 'create') {
						const additional = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
						const files =
							((this.getNodeParameter('media', i, {}) as IDataObject).files as IDataObject[] | undefined) ?? [];
						const extensions = additional.extensions
							? parseJsonParameter.call(this, additional.extensions, 'Channel Extensions (JSON)', i)
							: undefined;
						const body = compact({
							targets: this.getNodeParameter('targets', i) as string[],
							content: compact({
								text: this.getNodeParameter('text', i, '') as string,
								link: additional.link,
								format: additional.format,
								extensions,
							}),
							media: files
								.filter((file) => file.source)
								.map((file) => ({ ...mediaRef(String(file.source)), type: file.type })),
							publish_at: additional.publish_at
								? new Date(additional.publish_at as string).toISOString()
								: undefined,
						});
						response = await conectaApiRequest.call(this, 'POST', '/v1/posts', body, undefined, {
							...scope,
							idempotencyKey: idempotency('additionalFields'),
						});
					} else {
						if (operation === 'getAll') {
							const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
							response = await conectaApiRequestAllItems.call(this, '/v1/posts', compact(filters), listOptions());
						} else {
							const postId = enc(this.getNodeParameter('postId', i) as string);
							if (operation === 'get') {
								response = await conectaApiRequest.call(this, 'GET', `/v1/posts/${postId}`, undefined, undefined, scope);
							} else if (operation === 'update') {
								const text = this.getNodeParameter('text', i) as string;
								response = await conectaApiRequest.call(this, 'PATCH', `/v1/posts/${postId}`, { text }, undefined, {
									...scope,
									idempotencyKey: true,
								});
							} else if (operation === 'delete') {
								response = await conectaApiRequest.call(this, 'DELETE', `/v1/posts/${postId}`, undefined, undefined, {
									...scope,
									idempotencyKey: true,
								});
							}
						}
					}
				} else if (resource === 'comment') {
					const accountId = enc(this.getNodeParameter('accountId', i) as string);
					if (operation === 'getAll') {
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						response = await conectaApiRequestAllItems.call(
							this,
							`/v1/accounts/${accountId}/comments`,
							compact(filters),
							listOptions(),
						);
					} else {
						const commentId = this.getNodeParameter('commentId', i) as string;
						const path = `/v1/accounts/${accountId}/comments/${enc(commentId)}`;
						if (operation === 'reply') {
							const text = this.getNodeParameter('text', i) as string;
							response = await conectaApiRequest.call(this, 'POST', `${path}/replies`, { text }, undefined, {
								...scope,
								idempotencyKey: idempotency('options'),
							});
						} else if (operation === 'privateReply') {
							const text = this.getNodeParameter('text', i) as string;
							response = await conectaApiRequest.call(
								this,
								'POST',
								`/v1/accounts/${accountId}/messages`,
								{ type: 'text', private_reply_to: commentId, text: { body: text } },
								undefined,
								{ ...scope, idempotencyKey: idempotency('options') },
							);
						} else if (operation === 'hide') {
							const hidden = this.getNodeParameter('hidden', i, true) as boolean;
							response = await conectaApiRequest.call(this, 'POST', `${path}/hide`, { hidden }, undefined, {
								...scope,
								idempotencyKey: true,
							});
						} else if (operation === 'delete') {
							response = await conectaApiRequest.call(this, 'DELETE', path, undefined, undefined, {
								...scope,
								idempotencyKey: true,
							});
						}
					}
				} else if (resource === 'contact') {
					const accountId = enc(this.getNodeParameter('accountId', i) as string);
					const contactId = enc(this.getNodeParameter('contactId', i) as string);
					response = await conectaApiRequest.call(
						this,
						'GET',
						`/v1/accounts/${accountId}/contacts/${contactId}`,
						undefined,
						undefined,
						scope,
					);
				} else if (resource === 'event') {
					if (operation === 'getAll') {
						const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
						const qs = compact({
							...filters,
							since: filters.since ? new Date(filters.since as string).toISOString() : undefined,
							types: Array.isArray(filters.types) && filters.types.length ? (filters.types as string[]).join(',') : undefined,
						});
						response = await conectaApiRequestAllItems.call(this, '/v1/events', qs, listOptions());
					} else if (operation === 'get') {
						const eventId = this.getNodeParameter('eventId', i) as string;
						response = await conectaApiRequest.call(this, 'GET', `/v1/events/${enc(eventId)}`, undefined, undefined, scope);
					}
				} else {
					throw new NodeOperationError(this.getNode(), `Unknown resource: ${resource}`, { itemIndex: i });
				}

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(response),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					const description = (error as { description?: string | null }).description;
					returnData.push({
						json: { error: (error as Error).message, ...(description ? { description } : {}) },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeApiError) {
					throw new NodeOperationError(this.getNode(), error, {
						itemIndex: i,
						message: error.message,
						description: error.description ?? undefined,
					});
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
