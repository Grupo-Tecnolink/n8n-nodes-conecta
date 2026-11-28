# Historial de cambios

## 0.1.2

- Las listas «Client» y «App» incluyen la opción vacía («None (client key)» y «The API Key's Own App»), así que n8n ya no marca el campo como inválido al usar una key de cliente.
- La lista de apps ya no muestra la URL del webhook de cada app.

## 0.1.1

- Primera versión publicada desde GitHub Actions con provenance de npm. Sin cambios en los nodos.

## 0.1.0

- Credencial **Tecnolink Conecta API**: key de cliente (`ck_live_`) o de organización (`ck_org_`) y URL base
  opcional; n8n la prueba al guardarla.
- Nodo **Tecnolink Conecta**: cuentas (consultar, listar, crear enlace de conexión), mensajes (enviar, consultar,
  listar, marcar como leído; en correo con asunto, HTML, remitente, CC y dirección de respuesta), publicaciones (crear, consultar, listar, editar, borrar), comentarios (listar,
  responder, responder por privado, ocultar, borrar), contactos, eventos y clientes (keys de organización). Se puede
  usar como herramienta de los agentes de IA.
- Nodo **Tecnolink Conecta Trigger**: registra el webhook de una app de Conecta al activarse, verifica
  `Conecta-Signature` en cada petición y quita la URL del webhook al desactivarse.
