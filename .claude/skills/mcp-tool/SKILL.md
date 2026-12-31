---
name: mcp-tool
description: Usar al agregar o modificar herramientas del servidor MCP del cotizador (src/mcp/), o al conectar un cliente MCP (módulo IA, bot de Telegram).
---
# Herramientas MCP del cotizador

- Servidor con el SDK oficial `@modelcontextprotocol/sdk`, en `src/mcp/server.ts`, montado en `/mcp` (HTTP streamable) y protegido con la misma sesión que la web (la clave personal para Claude llega en la v2, `docs/v2/diseno.md`).
- Una herramienta = un archivo en `src/mcp/tools/<nombre>.ts` con: nombre en español snake_case, descripción clara para el LLM, `inputSchema` Zod, handler que **llama al núcleo de dominio** (nunca a la BD directamente ni duplicando lógica).
- **Ninguna herramienta acepta precios ni descuentos** como entrada (AC-30).
- Contrato documentado en la tabla MCP de `specs/api.md`; actualízala en el mismo PR.
- Pruebas: cliente MCP en memoria (`InMemoryTransport`) que lista las herramientas y llama cada una con casos válidos e inválidos. Nombre: `test("AC-30: <herramienta> ...")`.
- Para depurar a mano: MCP Inspector (`npx @modelcontextprotocol/inspector`).
