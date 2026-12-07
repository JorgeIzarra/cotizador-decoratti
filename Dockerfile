# Imagen de producción para Render (D-25, issue #25).
# ADR-0004: PDFKit lee datos de node_modules en tiempo de ejecución (unicode-properties,
# perfil ICC), así que la app corre desde el código con node_modules de producción, sin bundle.
FROM oven/bun:1.3.11-slim AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

FROM oven/bun:1.3.11-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=deps /app/node_modules ./node_modules
# tsconfig.json hace falta en ejecución: Bun lo lee para transpilar las vistas JSX (hono/jsx).
COPY package.json bun.lock tsconfig.json ./
COPY drizzle ./drizzle
COPY public ./public
COPY src ./src
COPY docker-entrypoint.sh ./

USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD bun -e "fetch('http://127.0.0.1:'+(process.env.PORT??3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "docker-entrypoint.sh"]
