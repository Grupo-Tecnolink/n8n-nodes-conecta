# Changelog

## 0.1.3

- README and package description are now in English (with a Spanish section at the end), as required for n8n
  verification. No changes to the nodes.

## 0.1.2

- The «Client» and «App» lists include the empty option («None (client key)» and «The API Key's Own App»), so n8n no
  longer flags the field as invalid when using a client key.
- The app list no longer shows each app's webhook URL.

## 0.1.1

- First version published from GitHub Actions with npm provenance. No changes to the nodes.

## 0.1.0

- **Tecnolink Conecta API** credential: client key (`ck_live_`) or organization key (`ck_org_`) and optional base
  URL; n8n tests it on save.
- **Tecnolink Conecta** node: accounts (get, list, create connect link), messages (send, get, list, mark as read; for
  email with subject, HTML, sender, CC and reply-to address), posts (create, get, list, update, delete), comments
  (list, reply, send private reply, hide, delete), contacts, events and clients (organization keys). It can be used as
  a tool by AI agents.
- **Tecnolink Conecta Trigger** node: registers the webhook of a Conecta app on activation, verifies
  `Conecta-Signature` on every request and removes the webhook URL on deactivation.
