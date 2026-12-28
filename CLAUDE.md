# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Public read APIs of the storefront (customer-web): products, collections, categories and tenant by domain. TypeScript, Node.js 24, deployed with Terraform. Each Lambda lives in its own `src/<name>/` directory. They only read the `ctv-tbl-<entity>-read-<env>` tables, which are written by the EventBridge consumers in `lambda-event-rule-v1`.

## Deprecated

This repository is being retired: do not add functions here. The `_` prefix in `src/`, `terraform/` and `test/` marks a deprecated Lambda. The deployed names have no prefix (`ctv-lambda-get-dynamodb-*-<env>-01`): renaming them would recreate the Lambdas and break the `/store` routes, which find them by name.

| Folder | Replaced by |
| --- | --- |
| `_get-dynamodb-products` | `list-store-products`, `get-store-product` (`lambda-products-v1`) |
| `_get-dynamodb-collections` | `list-store-collections`, `get-store-collection` (`lambda-collections-v1`) |
| `_get-dynamodb-categories` | `list-store-categories` (`lambda-categories-v1`) |
| `_get-dynamodb-tenant-by-domain` | `get-store-tenant` (`lambda-tenants-v1`) |
| `_trigger-*` | `lambda-cognito-triggers-v1` (not deployed from here) |

## Commands

Standard scripts are in `package.json`. Production deploy goes through Terraform, not `serverless deploy`: `npm run build` (bundles to `.build/<name>/`) then `npm run package` (zips each into `<name>.zip` for Terraform upload).

## Architecture

Four Lambda functions, each isolated under its own `src/<name>/` directory. No authorizer: shoppers call them without a token.

| Function | API and route | Reads |
| --- | --- | --- |
| `get-dynamodb-products` | `ctv-api-products-public-<env>`: `GET /products`, `GET /products/{id}` | `products-read` |
| `get-dynamodb-collections` | `ctv-api-collections-public-<env>`: `GET /collections`, `GET /collections/{id}`, `GET /collections/{id}/products` | `collections-read` |
| `get-dynamodb-categories` | `ctv-api-categories-<env>`: `GET /categories` (only those with active products) | `categories-read` |
| `get-dynamodb-tenant-by-domain` | `ctv-api-tenants-public-<env>`: `GET /tenants/by-domain` | `tenants-read` |

Each function follows the same pattern: `src/_<name>/<name>.controller.ts` is the handler, `src/_<name>/index.ts` re-exports it (this is what `config/functions.yml` and `esbuild.config.js` reference), and DynamoDB access lives in `repositories/`.

The code under `src/_trigger-*` is leftover: the Cognito triggers are deployed by `lambda-cognito-triggers-v1`.

Other key files:

- **`config/functions.yml`** — all Lambda function declarations (handler path + HTTP event for local dev); imported by `serverless.yml`
- **`config/dev.yml`** — environment variables for local dev (`STAGE`, `BACKEND_URL`); injected via `provider.environment`
- **`esbuild.config.js`** — auto-discovers entry points by reading `src/` subdirectories; outputs minified bundles to `.build/<name>/index.js`
- **`serverless.yml`** — provider config; service `user-post-confirmation`, runtime `nodejs24.x`; esbuild bundles TypeScript with `@aws-sdk/*` excluded

## Terraform infrastructure

The `terraform/` directory manages the AWS resources. The primary deploy path for production is Terraform (not `serverless deploy`):

- **`terraform/main.tf`** — root module; instantiates the get-dynamodb child modules
- **`terraform/event-rules-removed.tf`** — `removed { destroy = false }` blocks: the 4 EventBridge consumers (`event-rule-*`) left this state without being destroyed and are managed by `lambda-event-rule-v1`. Keep these blocks until every environment has applied them.
- **`terraform/cognito-triggers-removed.tf`** — `removed { destroy = false }` blocks: the Cognito user pool and the 4 Cognito triggers (pre-signup, post-confirmation, post-authentication, pre-token) left this state without being destroyed and are managed by `lambda-cognito-triggers-v1`. Keep these blocks; never re-add the user pool here. The trigger code under `src/_trigger-*` is no longer deployed from this repo and is removed in the phase 3 cleanup.
- **`terraform/<module>/`** — each child module defines the Lambda function and its log group; the APIs and their invoke permissions are in `terraform/api-gateway*.tf`

Lambda role ARN is read from SSM (`data.aws_ssm_parameter.lambda_role_arn`).

## Contrato con lambda-event-rule-v1

`test/contract/read-items.ts` tiene el ítem exacto de cada tabla `-read` y es **idéntico** en `lambda-event-rule-v1`, que las escribe: allá se prueba que se guarda eso y aquí qué responde la API con eso (`read-tables.test.ts`). `get-dynamodb-products` y `get-dynamodb-collections` devuelven el ítem tal como está guardado, así que un campo nuevo del consumidor sale en la API pública. Al cambiar un formato se actualiza el archivo en los dos repos y se despliega primero `lambda-event-rule-v1`.

## Tenants (lectura pública)

- `get-dynamodb-tenant-by-domain`: `GET /tenants/by-domain?domain=` en la API pública `ctv-api-tenants-public-<env>` (`terraform/api-gateway-tenants.tf`), sin authorizer. Mismo contrato que `/api/tenants/by-domain` de Nest, incluida la normalización del dominio y el formato de errores `{ code, message, errors }` (404 código 10). La API con authorizer es `ctv-api-tenants-<env>`, en `lambda-tenants-v1`.
- Lee `ctv-tbl-tenants-read-<env>` (clave `domain`). Una fila con `deletedAt` es una tienda borrada: responde 404.

## Products y collections (lectura pública)

- Tablas `ctv-tbl-products-read-<env>` (clave `tenantId` + `productId`) y `ctv-tbl-collections-read-<env>` (`tenantId` + `collectionId`); las sirven `get-dynamodb-products` y `get-dynamodb-collections` en `ctv-api-products-public-<env>` y `ctv-api-collections-public-<env>`. Las APIs con auth de la app son de `lambda-products-v1` y `lambda-collections-v1`, que también publican los eventos.
- Las filas borradas quedan con `deletedAt` (marca). Los lectores las filtran (`FilterExpression`, que aplica después de `Limit`: una página puede venir más corta con `nextToken`).

## Key conventions

- All source files go under `src/`
- Tests live under `test/` and must match `**/*.test.ts`
- Prefix unused Lambda parameters with `_` (e.g. `_event`) to satisfy TypeScript strict mode
- Do not add Lambdas here: new ones go in the repository of their module
- Stage is set via `--stage` flag (Serverless) or `var.environment` (Terraform); defaults to `dev`
