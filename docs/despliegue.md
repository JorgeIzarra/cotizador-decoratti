# Despliegue en Render

> Resumen y variables en el [README](../README.md#despliegue-en-render). Aquí está el detalle: primera carga de datos y prueba de la imagen en local.

El repo trae `Dockerfile`, `.dockerignore` y `render.yaml` (Blueprint). El plan gratuito (D-25) crea:
- `cotizador-decoratti`: web service Docker. `autoDeployTrigger: checksPass` despliega `main` solo si el CI de GitHub está en verde; el healthcheck es `GET /health`.
- `cotizador-decoratti-db`: PostgreSQL 16 gratis (1 GB). La instancia gratuita **vence a los 30 días** de crearla; después hay que crear otra y repetir la primera carga.

Las migraciones se aplican al arrancar (`docker-entrypoint.sh` ejecuta `bun src/db/migrate.ts`): el plan gratuito no tiene pre-deploy command. La app corre con `bun src/index.ts` y `node_modules` de producción, sin bundle (ADR-0004: PDFKit lee datos de sus dependencias en ejecución).

## Primera carga de datos (una vez, desde la PC de Jorge)
El catálogo real no se sube al repo ni a la imagen. Se usa la **External Database URL** de la base en Render (no la URL de la app) **con `?sslmode=require` al final**: sin eso Render cierra la conexión (`ERR_POSTGRES_CONNECTION_CLOSED`). Antes, `bun install` para tener las dependencias al día.
```bash
# Ajustes, encabezado desde $PRIVATE_DATA_DIR/company.json (si existe) y admin inicial
DATABASE_URL="<External Database URL>?sslmode=require" PRIVATE_DATA_DIR="<ruta privada>" \
  ADMIN_EMAIL="<correo>" ADMIN_PASSWORD="<contraseña de 12+ caracteres con un símbolo>" bun run db:seed
# Catálogo real digitalizado en $PRIVATE_DATA_DIR/catalog/ (#9): sobrescribe grupos y servicios con las mismas keys
# del DEMO y desactiva los productos DEMO cargados antes
DATABASE_URL="<External Database URL>?sslmode=require" PRIVATE_DATA_DIR="<ruta privada>" bun run catalog:import
```
En Windows PowerShell 5.1 (sin `-MaskInput`, que mostraría la contraseña en pantalla):
```powershell
$env:DATABASE_URL = "<External Database URL>?sslmode=require"
$env:PRIVATE_DATA_DIR = "<ruta privada>"
$env:ADMIN_EMAIL = "<correo>"
$p = Read-Host "Contraseña del admin (12+ caracteres y un símbolo)" -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $p).Password
bun run db:seed
Remove-Item Env:DATABASE_URL, Env:ADMIN_PASSWORD, Env:ADMIN_EMAIL, Env:PRIVATE_DATA_DIR; Remove-Variable p
```
Con `PRIVATE_DATA_DIR` definido, `db:seed` no carga el catálogo DEMO; si el correo del admin ya existe, no cambia su contraseña.

## Probar la imagen en local
```bash
docker build -t cotizador-decoratti .
docker run --rm -p 3001:3000 \
  -e DATABASE_URL=postgres://decoratti:decoratti@host.docker.internal:5433/decoratti \
  -e SESSION_SECRET=local-solo-para-probar-local-000000 \
  cotizador-decoratti
curl http://localhost:3001/health
```
