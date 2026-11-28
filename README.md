# Tecnolink Conecta para n8n: nodos de WhatsApp, Facebook, Instagram, TikTok y correo

[![npm](https://img.shields.io/npm/v/@tecnolink/n8n-nodes-conecta.svg)](https://www.npmjs.com/package/@tecnolink/n8n-nodes-conecta)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE.md)

**`@tecnolink/n8n-nodes-conecta` es el nodo oficial de n8n para [Tecnolink Conecta](https://tecnolink.net/productos/conecta).
Con él, un flujo de n8n envía y recibe mensajes de WhatsApp, Facebook Messenger, Instagram y correo, publica en
Facebook, Instagram y TikTok y modera comentarios, con una sola API key y sin crear una app de Meta ni configurar la
API de WhatsApp Business.**

Tecnolink Conecta es el hub de mensajería y redes sociales de Grupo Tecnolink. Conecta las cuentas de un negocio
(números de WhatsApp Business, páginas de Facebook, perfiles de Instagram, cuentas de TikTok y dominios de correo) y
las expone por una sola API REST y webhooks firmados. Conecta solo transporta mensajes y publicaciones: su chatbot, su
CRM y sus reglas de negocio viven en sus flujos de n8n.

[Instalación](#instalación) · [Credencial](#credencial) · [Operaciones](#operaciones) · [Disparador](#disparador) ·
[Casos de uso](#casos-de-uso) · [Organizaciones](#key-de-organización) · [Preguntas frecuentes](#preguntas-frecuentes) ·
[In English](#in-english) · [Compatibilidad](#compatibilidad)

## En resumen

- **Dos nodos:** *Tecnolink Conecta* (acciones) y *Tecnolink Conecta Trigger* (arranca un flujo cuando llega un
  evento).
- **Canales:** WhatsApp (API Cloud, también en coexistencia con la app de WhatsApp Business), Facebook Messenger y
  páginas, Instagram (mensajes directos y publicaciones), publicación en TikTok y correo de salida con el dominio del
  negocio.
- **Una sola credencial:** la API key de Conecta. Usted no necesita app de Meta, ni configurar la API de WhatsApp
  Business, ni cuenta de desarrollador de TikTok.
- **Webhooks seguros:** cada evento se verifica con una firma HMAC-SHA256 antes de arrancar el flujo.
- **Reintentos sin duplicados:** cada escritura lleva una clave de idempotencia; si el flujo se repite, el mensaje no
  sale dos veces.
- **Listo para IA:** los agentes de IA de n8n pueden usar el nodo de acciones como herramienta.
- **Sin dependencias en tiempo de ejecución**, con licencia MIT.

## Instalación

En n8n, vaya a **Settings → Community Nodes → Install**, escriba `@tecnolink/n8n-nodes-conecta` y confirme. Luego
busque **Conecta** en el panel de nodos. Más detalles en la
[guía de instalación de nodos de la comunidad](https://docs.n8n.io/integrations/community-nodes/installation/) de n8n.

## Credencial

Necesita una API key de Conecta. Se la da su proveedor de Conecta (Tecnolink o la organización que administra su
cuenta), o la crea usted en la consola de Conecta, en **Cliente → Apps y keys**. La key se muestra una sola vez.

1. En n8n, abra **Credentials → Add credential → Tecnolink Conecta API**.
2. Pegue la **API Key**:
   - `ck_live_…`: la key de un cliente. Solo ve las cuentas de ese cliente.
   - `ck_org_…`: la key de una organización. Actúa sobre cualquiera de sus clientes (vea
     [Key de organización](#key-de-organización)).
3. Deje **Base URL** como `https://api.conecta.tecnolink.net`, salvo que su organización tenga la API en un dominio
   propio.
4. Guarde. n8n prueba la key y le dice si funciona.

### Alcances

Dele a la key solo lo que el flujo usa:

| Para… | Alcance |
|---|---|
| Listar y ver cuentas, crear enlaces de conexión | `accounts:read`, `accounts:write` |
| Enviar mensajes y marcarlos como leídos | `messages:send` |
| Leer mensajes y contactos | `messages:read` |
| Crear, editar y borrar publicaciones | `posts:write` (`posts:read` para leerlas) |
| Leer comentarios / responderlos, ocultarlos o borrarlos | `comments:read` / `comments:write` |
| Leer eventos | `events:read` |
| Usar el disparador | `webhook:manage` (y `apps:manage` para el webhook de otra app que no sea la de la key) |

Si falta un alcance, Conecta responde `403 forbidden_scope` y el nodo lo muestra.

## Operaciones

### Nodo Tecnolink Conecta

| Recurso | Operaciones |
|---|---|
| **Account** (cuenta) | Get, Get Many, Create Connect Link (WhatsApp, páginas de Facebook e Instagram, Instagram con login, TikTok, dominio de correo) |
| **Message** (mensaje) | Send (texto, imagen, video, audio, documento, plantilla de WhatsApp, reacción; en correo, con asunto, HTML, remitente, CC y dirección de respuesta), Get, Get Many, Mark as Read |
| **Post** (publicación) | Create (ahora o programada, en una o varias cuentas; feed, reel o historia), Get, Get Many, Update, Delete |
| **Comment** (comentario) | Get Many, Reply, Send Private Reply (Facebook e Instagram), Hide, Delete |
| **Contact** (contacto) | Get: nombre y si la ventana de 24 horas está abierta |
| **Event** (evento) | Get, Get Many: últimos 30 días, para recuperar lo que un flujo no recibió |
| **Client** (cliente) | Get, Get Many (solo con key de organización) |

La interfaz de los nodos está en inglés, como el resto de n8n.

Cada escritura lleva una `Idempotency-Key`. En Send, Create y Reply puede poner la suya en **Options** (en Create,
**Additional Fields**): la misma clave con el mismo contenido durante 24 horas devuelve la primera respuesta en vez
de enviar dos veces. Una expresión como `{{ $json.id }}-respuesta` hace seguros los reintentos.

### Nodo Tecnolink Conecta Trigger

| Evento | Cuándo llega |
|---|---|
| `message.received` | Un contacto le escribe a una cuenta conectada |
| `message.status` | Un mensaje enviado cambia de estado (enviado, entregado, leído, fallido) |
| `message.echo` | Se envió un mensaje desde la app del canal (por ejemplo WhatsApp Business) |
| `message.reaction` | Un contacto reacciona a un mensaje |
| `comment.created`, `comment.updated` | Un comentario en una publicación de una cuenta conectada |
| `post.published`, `post.failed` | Una publicación terminó de publicarse, o falló |
| `account.updated`, `account.disconnected`, `account.token_expiring` | Una cuenta se conectó, cambió, se desconectó o hay que reconectarla pronto |
| `template.status` | Una plantilla de WhatsApp fue aprobada o rechazada |
| `contact.suppressed` | Un correo rebotó, se quejó o pidió la baja |
| `history.synced` | Se importó el historial de WhatsApp tras conectar en coexistencia |
| `client.health_changed` | Cambió la salud del cliente (ok, advertencia, crítica) |

## Disparador

Al activar un flujo (o al pulsar **Listen for test event**), el disparador apunta el webhook de una app de Conecta a
la URL del flujo y pide un secreto de firma nuevo. Al desactivarlo quita la URL, solo si sigue apuntando a ese flujo.

- **Una app, un webhook.** Cada app de Conecta tiene una sola URL de webhook. Si dos flujos usan la misma app, recibe
  los eventos el último que se activó. Cree en la consola una app por cada flujo con disparador (por ejemplo
  *n8n – Ventas* y *n8n – Soporte*) y use en cada flujo la key de su app.
- **No use la key de una app que ya usa otro sistema.** Activar el disparador le cambia la URL del webhook y le rota
  el secreto (el anterior sigue firmando 24 horas).
- **Las firmas se verifican.** Cada petición debe traer un `Conecta-Signature` válido (HMAC-SHA256 de
  `<marca de tiempo>.<cuerpo crudo>`, de 5 minutos como máximo). Si no, responde `401` y el flujo no arranca.
- **Entrega al menos una vez.** Conecta reintenta hasta que su webhook responde `2xx`, así que un evento puede llegar
  dos veces. Si eso le afecta, deduplique por el `id` del evento (`evt_…`) con el nodo **Remove Duplicates**.
- **La URL de n8n debe ser pública y con HTTPS.** Conecta no entrega a `localhost` ni a direcciones privadas. Para
  probar en su computadora, exponga n8n con un túnel y configure `WEBHOOK_URL`.

Cada elemento que sale del disparador es el sobre del evento:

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
      "text": "Hola, ¿tienen cauchos 205/55 R16?"
    }
  }
}
```

Los campos que más va a usar:

| Evento | Campos útiles |
|---|---|
| `message.received` | `data.from.id` (quién escribió: úselo como **To** para responder), `data.from.name`, `data.message.type`, `data.message.text`, `data.message.media`, `data.message.id` |
| `message.status` | `data.conecta_message_id` (`msg_…`), `data.status`, `data.error` |
| `comment.created` | `data.comment_id`, `data.post_id`, `data.author.id`, `data.text`, `data.from_account` (`true` si lo escribió la propia cuenta: sáltelo para no responderse a sí mismo) |
| `account.updated` | `account_id` (en el sobre), `data.status` (por ejemplo `connected`) |

## Casos de uso

### Chatbot o respuesta automática de WhatsApp con n8n

1. **Tecnolink Conecta Trigger** con el evento *Message Received*.
2. Su lógica: un **AI Agent**, un nodo **IF**, una consulta a su CRM o a su base de datos.
3. **Tecnolink Conecta** → Message → Send:
   - **Account**: `{{ $('Tecnolink Conecta Trigger').item.json.account_id }}`
   - **To**: `{{ $('Tecnolink Conecta Trigger').item.json.data.from.id }}`
   - **Text**: su respuesta.

El mismo flujo responde los mensajes de Facebook Messenger e Instagram: el evento dice de qué canal vino.

Las reglas de cada canal se mantienen. Puede responder libremente dentro de las 24 horas siguientes al último mensaje
del contacto. Fuera de esa ventana, WhatsApp pide una plantilla aprobada (tipo *Template*) y Facebook o Instagram la
etiqueta `HUMAN_AGENT` (hasta 7 días). **Contact → Get** le dice si la ventana está abierta.

### Responder por privado los comentarios de Instagram y Facebook

Dispare con *Comment Created* y use **Comment → Send Private Reply** con el `comment_id` del evento. Le escribe por
mensaje directo a quien comentó, una vez por comentario y hasta 7 días después: el clásico «comenta y te envío el
enlace».

### Enviar correos con el dominio del negocio

**Tecnolink Conecta** → Message → Send con la cuenta de correo (por ejemplo `tecnolink.net`), el destinatario en
**To** y el texto. En **Options**, **Email Subject** es obligatorio para empezar una conversación nueva; **Email
HTML**, **Email From**, **Email From Name**, **Email CC** y **Email Reply-To Address** son opcionales. El estado de
entrega llega al disparador como `message.status`.

### Programar publicaciones desde Google Sheets o Airtable

**Schedule Trigger** → **Google Sheets** (filas por publicar) → **Tecnolink Conecta** → Post → Create, con
**Publish At** para programar cada publicación. Una publicación puede ir a varias cuentas a la vez, por ejemplo una
página de Facebook y su Instagram. También publica videos en TikTok.

### Conectar el WhatsApp de un negocio

**Account → Create Connect Link** devuelve un enlace que el negocio abre para autorizar su número de WhatsApp (o su
página de Facebook, su Instagram o su TikTok). Envíelo por correo o por WhatsApp y espere en el disparador el evento
`account.updated` con `status: connected`.

### Manejar errores

Conecta responde los errores en `application/problem+json` con un `code` estable. El nodo muestra el título, el
código y el detalle, incluido el campo que falló (`validation_failed`). Reintente solo `rate_limited`,
`channel_unavailable` e `internal` (opción **Retry On Fail** de n8n) y mantenga la misma clave de idempotencia.

## Key de organización

Una organización (una [agencia o un integrador](https://tecnolink.net/productos/conecta/agencias) que atiende a varios
negocios) puede usar una sola key `ck_org_…` para todos sus clientes:

- En cada nodo, elija el **Client**; el nodo lo envía en la cabecera `Conecta-Client`. Con la key de un cliente,
  déjelo vacío.
- **Client → Get Many** lista los clientes de la organización con su salud.
- En el disparador, elija el **Client** y la **App** que recibirá los eventos.

## Preguntas frecuentes

### ¿Cómo envío mensajes de WhatsApp desde n8n?

Instale `@tecnolink/n8n-nodes-conecta`, cree una credencial *Tecnolink Conecta API* con su API key de Conecta y use
el nodo **Tecnolink Conecta** con **Message → Send**. Elija la cuenta de WhatsApp, escriba el número del destinatario
en formato internacional sin `+` (por ejemplo `584141234567`) y el texto.

### ¿Cómo recibo en n8n los mensajes de WhatsApp, Instagram o Messenger?

Agregue el nodo **Tecnolink Conecta Trigger**, marque *Message Received* y active el flujo. El nodo registra el
webhook por usted y verifica la firma de cada evento.

### ¿Necesito una cuenta de desarrollador de Meta o la API de WhatsApp Business?

No. Conecta tiene sus propias apps de Meta y de TikTok. El negocio autoriza su cuenta con un enlace de conexión, y su
flujo solo necesita la API key de Conecta.

### ¿Puedo seguir usando la app de WhatsApp Business en el mismo número?

Sí. Los enlaces de WhatsApp usan *coexistencia* por defecto: el negocio sigue usando la app de WhatsApp Business, y
los mensajes que envía desde ella llegan como eventos `message.echo`.

### ¿Funciona con los agentes de IA de n8n?

Sí. El nodo *Tecnolink Conecta* se puede usar como herramienta: un AI Agent puede enviar mensajes, responder
comentarios o crear publicaciones.

### ¿Funciona en n8n Cloud y en n8n propio (self-hosted)?

Funciona en n8n propio con los nodos de la comunidad activados, y en n8n Cloud cuando n8n verifique el paquete.

### ¿Un flujo puede atender a varios negocios?

Sí, con una key de organización (`ck_org_…`): elija el cliente en cada nodo, o páselo con una expresión.

### ¿El webhook es seguro?

Sí. Cada petición debe traer una firma HMAC-SHA256 válida, hecha con un secreto que solo conocen Conecta y su n8n.
Las peticiones sin firma, o con más de 5 minutos, se rechazan.

## In English

**`@tecnolink/n8n-nodes-conecta` is the official n8n community node for Tecnolink Conecta.** It lets an n8n workflow
send and receive **WhatsApp, Facebook Messenger, Instagram and email** messages, publish on **Facebook, Instagram and
TikTok** and moderate comments with a single API key, without a Meta developer app or a WhatsApp Business API setup.
Install it from **Settings → Community Nodes**, add a *Tecnolink Conecta API* credential with your `ck_live_…` or
`ck_org_…` key, and use the *Tecnolink Conecta* and *Tecnolink Conecta Trigger* nodes.

## Compatibilidad

- n8n 1.x o posterior con los nodos de la comunidad activados; probado con n8n 2.x (`n8n-workflow` 2.49).
- API de Conecta v1.

## Recursos

- [Tecnolink Conecta](https://tecnolink.net/productos/conecta)
- [Documentación de nodos de la comunidad de n8n](https://docs.n8n.io/integrations/#community-nodes)
- [Reportar un problema](https://github.com/Grupo-Tecnolink/n8n-nodes-conecta/issues)

## Historial de versiones

Vea [CHANGELOG.md](CHANGELOG.md).
