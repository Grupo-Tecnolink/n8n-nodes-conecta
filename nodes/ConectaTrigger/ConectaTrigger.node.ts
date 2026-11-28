import { createHmac, timingSafeEqual } from 'crypto';
import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { EVENT_TYPES } from '../Conecta/descriptions/OtherDescriptions';
import {
	conectaApiRequest,
	getApps,
	getClientId,
	getClients,
	isOrganizationKey,
} from '../Conecta/GenericFunctions';

/** Signatures older than this are rejected (docs: 5 minutes). */
const SIGNATURE_TOLERANCE_SECONDS = 300;

interface TriggerStaticData extends IDataObject {
	webhookUrl?: string;
	webhookSecret?: string;
	appId?: string;
}

/**
 * Checks `Conecta-Signature: t=<unix>,v1=<hex>` where v1 is HMAC-SHA256(secret, "<t>.<raw body>").
 * During a secret rotation two v1 values arrive: one match is enough.
 */
export function isValidSignature(
	secret: string,
	rawBody: string,
	header: string | undefined,
	nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
	if (!header) return false;
	const parts = header.split(',').map((part) => part.trim().split('='));
	const timestamp = Number(parts.find(([key]) => key === 't')?.[1]);
	if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > SIGNATURE_TOLERANCE_SECONDS) {
		return false;
	}
	const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest();
	return parts
		.filter(([key, value]) => key === 'v1' && value)
		.some(([, value]) => {
			const received = Buffer.from(value, 'hex');
			return received.length === expected.length && timingSafeEqual(received, expected);
		});
}

/** The app whose webhook this trigger manages: the chosen one, or the app of the key. */
async function webhookQuery(this: IHookFunctions): Promise<IDataObject | undefined> {
	const appId = (this.getNodeParameter('appId', '') as string).trim();
	if (appId) return { app_id: appId };
	if (await isOrganizationKey.call(this)) {
		throw new NodeOperationError(
			this.getNode(),
			'With an organization key, choose the client and the app that will receive the events',
		);
	}
	return undefined;
}

export class ConectaTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Tecnolink Conecta Trigger',
		name: 'conectaTrigger',
		icon: { light: 'file:../../icons/conecta.png', dark: 'file:../../icons/conecta.dark.png' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].length ? $parameter["events"].join(", ") : "All events"}}',
		description:
			'Starts the workflow when a message, comment or account event arrives through Tecnolink Conecta',
		defaults: { name: 'Tecnolink Conecta Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'conectaApi', required: true }],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName:
					'Each Conecta app has one webhook. Use an API key from an app dedicated to this workflow: activating it replaces the webhook URL of that app.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Client Name or ID',
				name: 'clientId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getClients' },
				default: '',
				description:
					'Only with an organization key (ck_org_…): the client whose events you want. Leave empty with a client key. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'App Name or ID',
				name: 'appId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getApps', loadOptionsDependsOn: ['clientId'] },
				default: '',
				description:
					'App whose webhook points to this workflow. Leave empty to use the app the API key belongs to (required with an organization key). Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				options: EVENT_TYPES,
				default: ['message.received'],
				description: 'Events that start the workflow. Leave empty to receive all of them.',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Include Raw Payload',
						name: 'includeRaw',
						type: 'boolean',
						default: false,
						description: 'Whether to add the original payload of the channel to each event (raw)',
					},
				],
			},
		],
	};

	methods = {
		loadOptions: { getApps, getClients },
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node') as TriggerStaticData;
				const webhookUrl = this.getNodeWebhookUrl('default');
				const app = await conectaApiRequest.call(
					this,
					'GET',
					'/v1/webhook',
					undefined,
					await webhookQuery.call(this),
					{ clientId: getClientId.call(this) },
				);
				// It only counts as ours if it points here and we still hold the secret to verify it.
				return app.webhook_url === webhookUrl && Boolean(staticData.webhookSecret);
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node') as TriggerStaticData;
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const events = this.getNodeParameter('events', []) as string[];
				const options = this.getNodeParameter('options', {}) as IDataObject;
				const query = await webhookQuery.call(this);

				const response = await conectaApiRequest.call(
					this,
					'PUT',
					'/v1/webhook',
					{
						webhook_url: webhookUrl,
						event_types: events,
						include_raw: Boolean(options.includeRaw),
						rotate_secret: true,
					},
					query,
					{ clientId: getClientId.call(this), idempotencyKey: true },
				);

				const secret = response.webhook_secret as string | undefined;
				if (!secret) {
					throw new NodeOperationError(
						this.getNode(),
						'Conecta did not return a webhook secret, so incoming events could not be verified',
					);
				}
				staticData.webhookUrl = webhookUrl;
				staticData.webhookSecret = secret;
				staticData.appId = (response.app as IDataObject | undefined)?.id as string | undefined;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const staticData = this.getWorkflowStaticData('node') as TriggerStaticData;
				const webhookUrl = this.getNodeWebhookUrl('default');
				const query = await webhookQuery.call(this);
				const clientId = getClientId.call(this);

				const app = await conectaApiRequest.call(this, 'GET', '/v1/webhook', undefined, query, {
					clientId,
				});
				// Only remove the URL if it is still ours: someone may have pointed the app elsewhere.
				if (app.webhook_url === webhookUrl) {
					await conectaApiRequest.call(this, 'PUT', '/v1/webhook', { webhook_url: null }, query, {
						clientId,
						idempotencyKey: true,
					});
				}
				delete staticData.webhookUrl;
				delete staticData.webhookSecret;
				delete staticData.appId;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const staticData = this.getWorkflowStaticData('node') as TriggerStaticData;
		const request = this.getRequestObject();
		const headers = this.getHeaderData();
		const body = this.getBodyData();

		const rawBody =
			(request as unknown as { rawBody?: Buffer }).rawBody?.toString('utf8') ?? JSON.stringify(body);
		const signature = headers['conecta-signature'];
		const secret = staticData.webhookSecret;

		if (!secret || !isValidSignature(secret, rawBody, Array.isArray(signature) ? signature[0] : signature)) {
			const response = this.getResponseObject();
			response.status(401).json({ error: 'Invalid signature' });
			return { noWebhookResponse: true };
		}

		const eventId = headers['conecta-event-id'];
		return {
			workflowData: [
				this.helpers.returnJsonArray({
					...body,
					id: body.id ?? (Array.isArray(eventId) ? eventId[0] : eventId),
				}),
			],
		};
	}
}
