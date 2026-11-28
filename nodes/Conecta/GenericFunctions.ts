import { randomUUID } from 'crypto';
import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodePropertyOptions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';

type ConectaContext = IExecuteFunctions | ILoadOptionsFunctions | IHookFunctions;

export const DEFAULT_BASE_URL = 'https://api.conecta.tecnolink.net';

export interface ConectaRequestOptions {
	/** `cli_…`: the client an organization key acts on (header `Conecta-Client`). */
	clientId?: string;
	/** Sends an `Idempotency-Key`. Pass a string to reuse one, or `true` to generate it. */
	idempotencyKey?: string | boolean;
}

async function getBaseUrl(this: ConectaContext): Promise<string> {
	const credentials = await this.getCredentials('conectaApi');
	const baseUrl = (credentials.baseUrl as string | undefined)?.trim() || DEFAULT_BASE_URL;
	return baseUrl.replace(/\/+$/, '');
}

/** True when the credential holds an organization key (`ck_org_…`). */
export async function isOrganizationKey(this: ConectaContext): Promise<boolean> {
	const credentials = await this.getCredentials('conectaApi');
	return String(credentials.apiKey ?? '').startsWith('ck_org_');
}

/**
 * Calls the Conecta API. Errors come as `application/problem+json`
 * (`{ type, title, status, code, detail, details }`) and are turned into a NodeApiError
 * that shows the title and the detail in the editor.
 */
export async function conectaApiRequest(
	this: ConectaContext,
	method: IHttpRequestMethods,
	endpoint: string,
	body?: IDataObject,
	qs?: IDataObject,
	options: ConectaRequestOptions = {},
): Promise<IDataObject> {
	const headers: IDataObject = { Accept: 'application/json' };
	if (options.clientId) headers['Conecta-Client'] = options.clientId;
	if (options.idempotencyKey) {
		headers['Idempotency-Key'] =
			typeof options.idempotencyKey === 'string' ? options.idempotencyKey : randomUUID();
	}

	const request: IHttpRequestOptions = {
		method,
		url: `${await getBaseUrl.call(this)}${endpoint}`,
		headers,
		json: true,
	};
	if (body !== undefined) request.body = body;
	if (qs && Object.keys(qs).length) request.qs = qs;

	try {
		return ((await this.helpers.httpRequestWithAuthentication.call(this, 'conectaApi', request)) ??
			{}) as IDataObject;
	} catch (error) {
		const problem = extractProblem(error);
		// n8n already wraps HTTP failures in a NodeApiError, and `new NodeApiError(node, apiError, options)`
		// returns that same instance ignoring the options: the Conecta problem is applied on it directly.
		const apiError = new NodeApiError(this.getNode(), error as JsonObject, {
			message: problem?.title ?? undefined,
			description: problem ? describeProblem(problem) : undefined,
			httpCode: problem?.status ? String(problem.status) : undefined,
		});
		if (problem) {
			if (problem.title) apiError.message = problem.title;
			apiError.description = describeProblem(problem);
			if (problem.status) apiError.httpCode = String(problem.status);
		}
		throw apiError;
	}
}

interface Problem {
	type?: string;
	title?: string;
	status?: number;
	code?: string;
	detail?: string;
	details?: Array<{ path: string; message: string }>;
}

type ErrorLike = {
	response?: { body?: unknown; data?: unknown };
	cause?: unknown;
	error?: unknown;
};

/** Finds the `application/problem+json` body in the error, wherever n8n left it. */
function extractProblem(error: unknown, depth = 0): Problem | undefined {
	if (!error || typeof error !== 'object' || depth > 3) return undefined;
	const candidate = error as ErrorLike;
	for (const raw of [candidate.response?.body, candidate.response?.data, candidate.error]) {
		const problem = parseProblem(raw);
		if (problem) return problem;
	}
	return extractProblem(candidate.cause, depth + 1);
}

function parseProblem(raw: unknown): Problem | undefined {
	if (!raw) return undefined;
	let parsed: unknown = raw;
	if (raw instanceof Uint8Array) parsed = new TextDecoder().decode(raw);
	if (typeof parsed === 'string') {
		try {
			parsed = JSON.parse(parsed);
		} catch {
			return undefined;
		}
	}
	if (parsed && typeof parsed === 'object' && 'title' in parsed && 'status' in parsed) {
		return parsed as Problem;
	}
	return undefined;
}

function describeProblem(problem: Problem): string {
	const parts: string[] = [];
	if (problem.code) parts.push(`[${problem.code}]`);
	if (problem.detail) parts.push(problem.detail);
	for (const item of problem.details ?? []) parts.push(`${item.path}: ${item.message}`);
	return parts.join(' ');
}

/**
 * Lists with cursor pagination (`{ data, next_cursor }`). Without `limit` it follows
 * `next_cursor` until the end.
 */
export async function conectaApiRequestAllItems(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	endpoint: string,
	qs: IDataObject = {},
	options: ConectaRequestOptions & { limit?: number } = {},
): Promise<IDataObject[]> {
	const results: IDataObject[] = [];
	const pageSize = 100;
	let cursor: string | undefined;

	do {
		const remaining = options.limit === undefined ? pageSize : options.limit - results.length;
		const page = await conectaApiRequest.call(
			this,
			'GET',
			endpoint,
			undefined,
			{ ...qs, limit: Math.min(pageSize, remaining), ...(cursor ? { cursor } : {}) },
			{ clientId: options.clientId },
		);
		results.push(...((page.data as IDataObject[] | undefined) ?? []));
		cursor = (page.next_cursor as string | null | undefined) ?? undefined;
	} while (cursor && (options.limit === undefined || results.length < options.limit));

	return options.limit === undefined ? results : results.slice(0, options.limit);
}

/** Client chosen in the node (only with an organization key). */
export function getClientId(this: IExecuteFunctions | IHookFunctions, itemIndex = 0): string | undefined {
	const value =
		'getInputData' in this
			? (this as IExecuteFunctions).getNodeParameter('clientId', itemIndex, '')
			: (this as IHookFunctions).getNodeParameter('clientId', '');
	return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function getLoadOptionsClientId(this: ILoadOptionsFunctions): string | undefined {
	const value = this.getCurrentNodeParameter('clientId');
	return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/** The empty value is always listed, so an empty field is valid (client keys never choose a client). */
const NO_CLIENT: INodePropertyOptions = {
	name: 'None (client key)',
	value: '',
	description: 'With a client key (ck_live_…) the client comes from the key',
};

export async function getClients(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	if (!(await isOrganizationKey.call(this))) return [NO_CLIENT];
	const response = await conectaApiRequest.call(this, 'GET', '/v1/clients', undefined, {
		status: 'active',
	});
	return [
		NO_CLIENT,
		...((response.data as IDataObject[] | undefined) ?? []).map((client) => ({
			name: String(client.name),
			value: String(client.id),
			description: String(client.id),
		})),
	];
}

export async function getAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const clientId = getLoadOptionsClientId.call(this);
	if ((await isOrganizationKey.call(this)) && !clientId) return [];
	const response = await conectaApiRequest.call(this, 'GET', '/v1/accounts', undefined, undefined, {
		clientId,
	});
	return ((response.data as IDataObject[] | undefined) ?? []).map((account) => ({
		name: `${String(account.name)} (${String(account.channel)})`,
		value: String(account.id),
		description: `${String(account.id)} · ${String(account.status)}`,
	}));
}

const OWN_APP: INodePropertyOptions = {
	name: "The API Key's Own App",
	value: '',
	description: 'The app the API key belongs to',
};

export async function getApps(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const clientId = getLoadOptionsClientId.call(this);
	if ((await isOrganizationKey.call(this)) && !clientId) return [OWN_APP];
	const response = await conectaApiRequest.call(this, 'GET', '/v1/apps', undefined, undefined, {
		clientId,
	});
	return [
		OWN_APP,
		...((response.data as IDataObject[] | undefined) ?? [])
			.filter((app) => app.kind === 'integration')
			.map((app) => ({
				name: String(app.name),
				value: String(app.id),
				description: app.webhook_url ? 'Has a webhook (it will be replaced)' : 'No webhook yet',
			})),
	];
}

/** Removes empty strings and empty objects so they are not sent to the API. */
export function compact(input: IDataObject): IDataObject {
	const output: IDataObject = {};
	for (const [key, value] of Object.entries(input)) {
		if (value === '' || value === undefined || value === null) continue;
		if (typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length) continue;
		output[key] = value;
	}
	return output;
}

export function parseJsonParameter(
	this: IExecuteFunctions,
	value: unknown,
	name: string,
	itemIndex: number,
): IDataObject | IDataObject[] {
	if (typeof value !== 'string') return value as IDataObject;
	try {
		return JSON.parse(value) as IDataObject;
	} catch {
		throw new NodeOperationError(this.getNode(), `The field "${name}" is not valid JSON`, { itemIndex });
	}
}
