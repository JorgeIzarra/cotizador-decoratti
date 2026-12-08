#!/bin/sh
# Migraciones al arrancar: el plan gratuito de Render no tiene pre-deploy command.
# Reintenta un poco por si la base tarda en aceptar conexiones al desplegar.
set -e
tries=0
until bun src/db/migrate.ts; do
  tries=$((tries + 1))
  if [ "$tries" -ge 10 ]; then
    echo "No se pudieron aplicar las migraciones tras $tries intentos" >&2
    exit 1
  fi
  echo "Migraciones fallaron (intento $tries/10); reintento en 3 s" >&2
  sleep 3
done
exec bun src/index.ts
