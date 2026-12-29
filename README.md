# lambda-users-products-v1 (deprecado)

Este repositorio ya no tiene Lambdas. Cada una se mudó al repositorio de su módulo:

| Antes | Ahora |
| --- | --- |
| `get-dynamodb-products` | `list-store-products` y `get-store-product`, en `lambda-products-v1` |
| `get-dynamodb-collections` | `list-store-collections` y `get-store-collection`, en `lambda-collections-v1` |
| `get-dynamodb-categories` | `list-store-categories`, en `lambda-categories-v1` |
| `get-dynamodb-tenant-by-domain` | `get-store-tenant`, en `lambda-tenants-v1` |
| `event-rule-*` | `lambda-event-rule-v1` |
| `trigger-*` (Cognito) y la configuración del user pool | `lambda-cognito-triggers-v1` |
| APIs públicas | rutas `/store` de `ctv-infrastructure-api-01` |

## Por qué sigue existiendo

En prod, el state de Terraform de este repositorio todavía tiene el **user pool de Cognito**, sus 4 triggers y `event-rule-products`. Los bloques `removed` de `terraform/` los sueltan sin borrarlos cuando este código llegue a `main`.

**No ejecutar `terraform destroy` ni borrar esos bloques antes de eso:** se perderían los usuarios de prod.

Orden para prod:

1. `ctv-infraestructura-aws`.
2. Este repositorio a `main`. El plan debe soltar (no destruir) el user pool, los triggers y `event-rule-products`; solo destruye `get-dynamodb-products`, `trigger-products-upload` y su API.
3. `lambda-cognito-triggers-v1` y `lambda-event-rule-v1`, que los adoptan con `import`.
4. Archivar este repositorio.
