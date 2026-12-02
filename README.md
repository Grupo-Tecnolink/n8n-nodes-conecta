# Tecnolink Conecta for n8n: WhatsApp, Facebook, Instagram, TikTok and email nodes

[![npm](https://img.shields.io/npm/v/@tecnolink/n8n-nodes-conecta.svg)](https://www.npmjs.com/package/@tecnolink/n8n-nodes-conecta)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

**`@tecnolink/n8n-nodes-conecta` is the official n8n node for [Tecnolink Conecta](https://tecnolink.net/productos/conecta).
With it, an n8n workflow sends and receives WhatsApp, Facebook Messenger, Instagram and email messages, publishes on
Facebook, Instagram and TikTok and moderates comments, with a single API key and without creating a Meta app or
setting up the WhatsApp Business API.**

Tecnolink Conecta is Grupo Tecnolink's messaging and social media hub. It connects a business's accounts (WhatsApp
Business numbers, Facebook pages, Instagram profiles, TikTok accounts and email domains) and exposes them through a
single REST API and signed webhooks. Conecta only carries messages and posts: your chatbot, your CRM and your business
rules live in your n8n workflows.

[Installation](#installation) · [Credential](#credential) · [Operations](#operations) · [Trigger](#trigger) ·
[Use cases](#use-cases) · [Organization keys](#organization-keys) · [FAQ](#faq) ·
[Compatibility](#compatibility) · [Español](#español)

## At a glance

- **Two nodes:** *Tecnolink Conecta* (actions) and *Tecnolink Conecta Trigger* (starts a workflow when an event
  arrives).
- **Channels:** WhatsApp (Cloud API, also in coexistence with the WhatsApp Business app), Facebook Messenger and
  pages, Instagram (direct messages and posts), TikTok publishing and outbound email from the business's own domain.
- **One credential:** the Conecta API key. You don't need a Meta app, a WhatsApp Business API setup or a TikTok
  developer account.
- **Secure webhooks:** every event is verified with an HMAC-SHA256 signature before the workflow starts.
- **Retries without duplicates:** every write carries an idempotency key; if the workflow runs again, the message is
  not sent twice.
- **AI-ready:** n8n AI agents can use the action node as a tool.
- **No runtime dependencies**, MIT licensed.

## Installation

In n8n, go to **Settings → Community Nodes → Install**, enter `@tecnolink/n8n-nodes-conecta` and confirm. Then search
for **Conecta** in the nodes panel. More details in n8n's
[community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credential

You need a Conecta API key. Your Conecta provider (Tecnolink or the organization that manages your account) gives it
to you, or you create it in the Conecta console under **Client → Apps and keys**. The key is shown only once.

1. In n8n, open **Credentials → Add credential → Tecnolink Conecta API**.
2. Paste the **API Key**:
   - `ck_live_…`: a client key. It only sees that client's accounts.
   - `ck_org_…`: an organization key. It acts on any of the organization's clients (see
     [Organization keys](#organization-keys)).
3. Leave **Base URL** as `https://api.conecta.tecnolink.net`, unless your organization serves the API on its own
   domain.
4. Save. n8n tests the key and tells you whether it works.

### Scopes

Give the key only what the workflow uses:

| To… | Scope |
|---|---|
| List and get accounts, create connect links | `accounts:read`, `accounts:write` |
| Send messages and mark them as read | `messages:send` |
| Read messages and contacts | `messages:read` |
| Create, update and delete posts | `posts:write` (`posts:read` to read them) |
| Read comments / reply to, hide or delete them | `comments:read` / `comments:write` |
| Read events | `events:read` |
| Use the trigger | `webhook:manage` (and `apps:manage` for the webhook of an app other than the key's own) |

If a scope is missing, Conecta responds `403 forbidden_scope` and the node shows it.

## Operations

### Tecnolink Conecta node

| Resource | Operations |
|---|---|
| **Account** | Get, Get Many, Create Connect Link (WhatsApp, Facebook pages and Instagram, Instagram Login, TikTok, email domain) |
| **Message** | Send (text, image, video, audio, document, WhatsApp template, reaction; for email, with subject, HTML, sender, CC and reply-to address), Get, Get Many, Mark as Read |
| **Post** | Create (now or scheduled, on one or several accounts; feed, reel or story), Get, Get Many, Update, Delete |
| **Comment** | Get Many, Reply, Send Private Reply (Facebook and Instagram), Hide, Delete |
| **Contact** | Get: name and whether the 24-hour window is open |
| **Event** | Get, Get Many: last 30 days, to recover anything a workflow missed |
| **Client** | Get, Get Many (organization keys only) |

Every write carries an `Idempotency-Key`. In Send, Create and Reply you can set your own under **Options** (in Create,
**Additional Fields**): the same key with the same content within 24 hours returns the first response instead of
sending twice. An expression such as `{{ $json.id }}-reply` makes retries safe.

### Tecnolink Conecta Trigger node

| Event | When it arrives |
|---|---|
| `message.received` | A contact writes to a connected account |
| `message.status` | A sent message changes status (sent, delivered, read, failed) |
| `message.echo` | A message was sent from the channel's own app (for example WhatsApp Business) |
| `message.reaction` | A contact reacts to a message |
| `comment.created`, `comment.updated` | A comment on a post of a connected account |
| `post.published`, `post.failed` | A post finished publishing, or failed |
| `account.updated`, `account.disconnected`, `account.token_expiring` | An account was connected, changed, disconnected, or must be reconnected soon |
| `template.status` | A WhatsApp template was approved or rejected |
| `contact.suppressed` | An email bounced, got a complaint or the recipient unsubscribed |
| `history.synced` | WhatsApp history was imported after connecting in coexistence |
| `client.health_changed` | The client's health changed (ok, warning, critical) |

## Trigger

When you activate a workflow (or click **Listen for test event**), the trigger points the webhook of a Conecta app at
the workflow's URL and requests a new signing secret. When you deactivate it, it removes the URL, only if it still
points at that workflow.

- **One app, one webhook.** Each Conecta app has a single webhook URL. If two workflows use the same app, the one
  activated last receives the events. Create one app per workflow with a trigger in the console (for example
  *n8n – Sales* and *n8n – Support*) and use each app's key in its workflow.
- **Don't use the key of an app another system already uses.** Activating the trigger changes the app's webhook URL
  and rotates its secret (the previous one keeps signing for 24 hours).
- **Signatures are verified.** Every request must carry a valid `Conecta-Signature` (HMAC-SHA256 of
  `<timestamp>.<raw body>`, at most 5 minutes old). Otherwise the trigger responds `401` and the workflow doesn't
  start.
- **At-least-once delivery.** Conecta retries until your webhook responds `2xx`, so an event can arrive twice. If that
  matters, deduplicate by the event `id` (`evt_…`) with the **Remove Duplicates** node.
- **The n8n URL must be public and use HTTPS.** Conecta doesn't deliver to `localhost` or private addresses. To test
  on your computer, expose n8n with a tunnel and set `WEBHOOK_URL`.

Each item the trigger outputs is the event envelope:

```json
{
  "id": "evt_01JC7Z9K2M4P6R8T0V2X4Z6B8D",
  "type": "message.received",
  "channel": "whatsapp",
  "created_at": "2026-11-07T14:02:11.000Z",
  "client_id": "cli_01JC7XZ8R5Q8T1V9W3Y6B2N4K8",
  "account_id": "acc_01JC7Y0Q7R3D3W9Y1S6F2N4K8M",
  "data": {
    "from": { "id": "584143657411", "name": "Pedro", "phone": "+584143657411" },
    "message": {
      "id": "wamid.HBgMNTg0MTQzNjU3NDExFQIAEhggQUQ",
      "type": "text",
      "timestamp": "2026-11-07T14:02:10.000Z",
      "text": "Hi, do you have 205/55 R16 tires?"
    }
  }
}
```

The fields you'll use most:

| Event | Useful fields |
|---|---|
| `message.received` | `data.from.id` (who wrote: use it as **To** to reply), `data.from.name`, `data.message.type`, `data.message.text`, `data.message.media`, `data.message.id` |
| `message.status` | `data.conecta_message_id` (`msg_…`), `data.status`, `data.error` |
| `comment.created` | `data.comment_id`, `data.post_id`, `data.author.id`, `data.text`, `data.from_account` (`true` if the account itself wrote it: skip it so you don't reply to yourself) |
| `account.updated` | `account_id` (in the envelope), `data.status` (for example `connected`) |

## Use cases

### WhatsApp chatbot or auto-reply with n8n

1. **Tecnolink Conecta Trigger** with the *Message Received* event.
2. Your logic: an **AI Agent**, an **IF** node, a lookup in your CRM or database.
3. **Tecnolink Conecta** → Message → Send:
   - **Account**: `{{ $('Tecnolink Conecta Trigger').item.json.account_id }}`
   - **To**: `{{ $('Tecnolink Conecta Trigger').item.json.data.from.id }}`
   - **Text**: your reply.

The same workflow answers Facebook Messenger and Instagram messages: the event says which channel it came from.

Each channel's rules still apply. You can reply freely within 24 hours of the contact's last message. Outside that
window, WhatsApp requires an approved template (type *Template*) and Facebook or Instagram the `HUMAN_AGENT` tag (up
to 7 days). **Contact → Get** tells you whether the window is open.

### Reply privately to Instagram and Facebook comments

Trigger on *Comment Created* and use **Comment → Send Private Reply** with the event's `comment_id`. It sends a direct
message to the commenter, once per comment and up to 7 days later: the classic "comment and I'll send you the link".

### Send email from the business's domain

**Tecnolink Conecta** → Message → Send with the email account (for example `tecnolink.net`), the recipient in **To**
and the text. In **Options**, **Email Subject** is required to start a new conversation; **Email HTML**, **Email
From**, **Email From Name**, **Email CC** and **Email Reply-To Address** are optional. Delivery status arrives at the
trigger as `message.status`.

### Schedule posts from Google Sheets or Airtable

**Schedule Trigger** → **Google Sheets** (rows to publish) → **Tecnolink Conecta** → Post → Create, with **Publish
At** to schedule each post. One post can go to several accounts at once, for example a Facebook page and its
Instagram. It also publishes videos on TikTok.

### Connect a business's WhatsApp

**Account → Create Connect Link** returns a link the business opens to authorize its WhatsApp number (or its Facebook
page, Instagram or TikTok). Send it by email or WhatsApp and wait in the trigger for the `account.updated` event with
`status: connected`.

### Handle errors

Conecta returns errors as `application/problem+json` with a stable `code`. The node shows the title, the code and the
detail, including the field that failed (`validation_failed`). Retry only `rate_limited`, `channel_unavailable` and
`internal` (n8n's **Retry On Fail** option) and keep the same idempotency key.

## Organization keys

An organization (an [agency or integrator](https://tecnolink.net/productos/conecta/agencias) serving several
businesses) can use a single `ck_org_…` key for all its clients:

- In each node, choose the **Client**; the node sends it in the `Conecta-Client` header. With a client key, leave it
  empty.
- **Client → Get Many** lists the organization's clients with their health.
- In the trigger, choose the **Client** and the **App** that will receive the events.

## FAQ

### How do I send WhatsApp messages from n8n?

Install `@tecnolink/n8n-nodes-conecta`, create a *Tecnolink Conecta API* credential with your Conecta API key and use
the **Tecnolink Conecta** node with **Message → Send**. Choose the WhatsApp account, enter the recipient's number in
international format without `+` (for example `584141234567`) and the text.

### How do I receive WhatsApp, Instagram or Messenger messages in n8n?

Add the **Tecnolink Conecta Trigger** node, check *Message Received* and activate the workflow. The node registers
the webhook for you and verifies the signature of every event.

### Do I need a Meta developer account or the WhatsApp Business API?

No. Conecta has its own Meta and TikTok apps. The business authorizes its account with a connect link, and your
workflow only needs the Conecta API key.

### Can I keep using the WhatsApp Business app on the same number?

Yes. WhatsApp connect links use *coexistence* by default: the business keeps using the WhatsApp Business app, and the
messages it sends from it arrive as `message.echo` events.

### Does it work with n8n AI agents?

Yes. The *Tecnolink Conecta* node can be used as a tool: an AI Agent can send messages, reply to comments or create
posts.

### Does it work on n8n Cloud and self-hosted n8n?

It works on self-hosted n8n with community nodes enabled, and on n8n Cloud once n8n verifies the package.

### Can one workflow serve several businesses?

Yes, with an organization key (`ck_org_…`): choose the client in each node, or pass it with an expression.

### Is the webhook secure?

Yes. Every request must carry a valid HMAC-SHA256 signature, made with a secret only Conecta and your n8n know.
Unsigned requests, or requests older than 5 minutes, are rejected.

## Compatibility

- n8n 1.x or later with community nodes enabled; tested with n8n 2.x (`n8n-workflow` 2.49).
- Conecta API v1.

## Resources

- [Tecnolink Conecta](https://tecnolink.net/productos/conecta)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Report an issue](https://github.com/Grupo-Tecnolink/n8n-nodes-conecta/issues)

## Version history

See [CHANGELOG.md](CHANGELOG.md).

## Español

**`@tecnolink/n8n-nodes-conecta` es el nodo oficial de n8n para Tecnolink Conecta.** Con él, un flujo de n8n envía y
recibe mensajes de **WhatsApp, Facebook Messenger, Instagram y correo**, publica en **Facebook, Instagram y TikTok** y
modera comentarios, con una sola API key y sin crear una app de Meta ni configurar la API de WhatsApp Business.

1. **Instalación:** en n8n, vaya a **Settings → Community Nodes → Install** y escriba `@tecnolink/n8n-nodes-conecta`.
2. **Credencial:** cree una credencial *Tecnolink Conecta API* con su key `ck_live_…` (de un cliente) o `ck_org_…`
   (de una organización). Se la da su proveedor de Conecta, o la crea en la consola en **Cliente → Apps y keys**.
3. **Nodos:** use *Tecnolink Conecta* para enviar mensajes, publicar y gestionar comentarios, y *Tecnolink Conecta
   Trigger* para arrancar un flujo cuando llega un mensaje, un comentario u otro evento. El disparador registra el
   webhook por usted y verifica la firma HMAC-SHA256 de cada evento.

La interfaz de los nodos está en inglés, como el resto de n8n. Las secciones anteriores de este documento describen
en detalle las operaciones, los eventos y los casos de uso.
