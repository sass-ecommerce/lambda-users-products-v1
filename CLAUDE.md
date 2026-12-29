# CLAUDE.md

Repositorio deprecado: no agregar nada aquí. Ver `README.md` para saber dónde está ahora cada Lambda y qué falta para archivarlo.

- Solo queda `terraform/` con los bloques `removed { destroy = false }`. No borrarlos hasta que prod los haya aplicado: el state de prod todavía tiene el user pool de Cognito.
- State: `ctv-terraform-state-<env>`, key `lambdas/user-post-confirmation/<env>/terraform.tfstate`. `develop` → dev, `staging` → staging, `main` → prod. Un PR solo corre el plan; el push a la rama aplica.
