# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

AWS Lambda monorepo hosting Cognito/S3 triggers, EventBridge rule handlers, and HTTP read APIs for products and collections, using Serverless Framework v4, TypeScript, and Node.js 24. Each Lambda lives in its own `src/<name>/` directory.

## Commands

Standard scripts are in `package.json`. Production deploy goes through Terraform, not `serverless deploy`: `npm run build` (bundles to `.build/<name>/`) then `npm run package` (zips each into `<name>.zip` for Terraform upload).

## Architecture

Four Lambda functions, each isolated under its own `src/<name>/` directory:

| Function             | Trigger                         | Purpose                                                                                                                                                                                           |
| -------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pre-signup`         | Cognito Pre Sign-up             | Links a Google sign-in to an existing native (email/password) user with the same email via `AdminLinkProviderForUser`; rejects native sign-up when the email already belongs to a Google identity |
| `post-confirmation`  | Cognito Post Confirmation       | Forwards new user data to the backend at `POST /api/users/cognito-trigger`                                                                                                                        |
| `pre-token`          | Cognito Pre Token Generation V2 | Injects `custom:id` and `custom:tenantId` as `id`/`tenantId` claims into the access token                                                                                                         |

Each function follows the same two-file pattern:

- `src/<name>/<name>.controller.ts` — Lambda handler entry; receives the AWS event type and delegates to the service (for post-confirmation) or handles logic directly (for pre-token)
- `src/<name>/index.ts` — re-exports the handler; this is what `config/functions.yml` and `esbuild.config.js` reference

Other key files:

- **`config/functions.yml`** — all Lambda function declarations (handler path + HTTP event for local dev); imported by `serverless.yml`
- **`config/dev.yml`** — environment variables for local dev (`STAGE`, `BACKEND_URL`); injected via `provider.environment`
- **`esbuild.config.js`** — auto-discovers entry points by reading `src/` subdirectories; outputs minified bundles to `.build/<name>/index.js`
- **`serverless.yml`** — provider config; service `user-post-confirmation`, runtime `nodejs24.x`; esbuild bundles TypeScript with `@aws-sdk/*` excluded

## Terraform infrastructure

The `terraform/` directory manages the AWS resources. The primary deploy path for production is Terraform (not `serverless deploy`):

- **`terraform/main.tf`** — root module; instantiates the event-rule and get-dynamodb child modules
- **`terraform/cognito-triggers-removed.tf`** — `removed { destroy = false }` blocks: the Cognito user pool and the 4 Cognito triggers (pre-signup, post-confirmation, post-authentication, pre-token) left this state without being destroyed and are managed by `lambda-cognito-triggers-v1`. Keep these blocks; never re-add the user pool here. The trigger code under `src/trigger-*` is no longer deployed from this repo and is removed in the phase 3 cleanup.
- **`terraform/<module>/`** — each child module defines the Lambda function resource, IAM permission for Cognito/S3 to invoke it, and any event source mappings

Lambda role ARN is read from SSM (`data.aws_ssm_parameter.lambda_role_arn`).

## Tenants (lectura pública)

- `event-rule-tenants`: consume `tenant.created`, `tenant.updated` y `tenant.deleted` (source `ctv.tenants`, regla `ctv-rule-tenants-<env>`), publicados por `stream-tenants` de `lambda-tenants-v1`. El detail trae el tenant completo `{ tenantId, domain, name, logoUrl, createdAt, updatedAt }` y se guarda en `ctv-tbl-tenants-read-<env>` (clave `domain`). Solo escribe si el evento es más nuevo que lo guardado (`updatedAt`), porque EventBridge no garantiza el orden. El dominio no cambia nunca. `tenant.deleted` deja la fila con `deletedAt` (marca) y `by-domain` responde 404.
- `get-dynamodb-tenant-by-domain`: `GET /tenants/by-domain?domain=` en la API pública `ctv-api-tenants-public-<env>` (`terraform/api-gateway-tenants.tf`), sin authorizer. Mismo contrato que `/api/tenants/by-domain` de Nest, incluida la normalización del dominio y el formato de errores `{ code, message, errors }` (404 código 10). La API con authorizer es `ctv-api-tenants-<env>`, en `lambda-tenants-v1`.

## Products y collections (lectura pública)

- Tablas `ctv-tbl-products-read-<env>` (clave `tenantId` + `productId`) y `ctv-tbl-collections-read-<env>` (`tenantId` + `collectionId`); las sirven `get-dynamodb-products` y `get-dynamodb-collections` en `ctv-api-products-public-<env>` y `ctv-api-collections-public-<env>`. Las APIs con auth de la app son de `lambda-products-v1` y `lambda-collections-v1`, que también publican los eventos.
- `event-rule-products`: `product.created` trae ya las `images` (si no vienen, eventos de Nest, se conservan las guardadas). Cada escritura guarda `sourceUpdatedAt` y solo aplica si el evento no es más viejo. `product.deleted` deja la fila con `deletedAt` (marca) en vez de borrarla, para que un evento atrasado no reviva el producto; los lectores, los conteos de categorías y `event-rule-categories` ignoran las marcas.
- `event-rule-collections`: `collection.created` / `collection.updated` con `productIds` son la foto completa (`lambda-collections-v1`) y reemplazan el ítem si no es más vieja (`updatedAt`). `collection.deleted` deja la marca `deletedAt`. Los eventos de Nest sin `productIds` y `collection.products.added/removed` se siguen aplicando como antes (sin versión) mientras exista Nest; nunca tocan una colección borrada.
- Los lectores filtran las marcas (`FilterExpression`, que aplica después de `Limit`: una página puede venir más corta con `nextToken`).

## Key conventions

- All source files go under `src/`
- Tests live under `test/` and must match `**/*.test.ts`
- Prefix unused Lambda parameters with `_` (e.g. `_event`) to satisfy TypeScript strict mode
- Adding a new Lambda: create `src/<name>/index.ts` + handler file, add an entry to `config/functions.yml`, and add a new Terraform child module under `terraform/<name>/`
- Stage is set via `--stage` flag (Serverless) or `var.environment` (Terraform); defaults to `dev`
