import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ConectaApi implements ICredentialType {
	name = 'conectaApi';

	displayName = 'Tecnolink Conecta API';

	icon: Icon = { light: 'file:../icons/conecta.png', dark: 'file:../icons/conecta.dark.png' };

	documentationUrl = 'https://github.com/Grupo-Tecnolink/n8n-nodes-conecta#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'ck_live_…',
			description:
				'A client key (ck_live_…) or an organization key (ck_org_…). You get it from the Conecta console or from your provider.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.conecta.tecnolink.net',
			description:
				'Change it only if your organization uses its own domain for the Conecta API',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
			url: '/v1/channels',
			method: 'GET',
		},
	};
}
