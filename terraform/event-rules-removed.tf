# Los 4 consumidores de EventBridge (event-rule-*) pasaron a
# lambda-event-rule-v1. Estos bloques los sacan de este state SIN destruirlos:
# las Lambdas, sus logs, permisos y targets siguen funcionando hasta que el otro
# repo los adopte con import.
# No borrar estos bloques mientras algún ambiente no haya aplicado el cambio.

removed {
  from = module.event_rule_products

  lifecycle {
    destroy = false
  }
}

removed {
  from = module.event_rule_collections

  lifecycle {
    destroy = false
  }
}

removed {
  from = module.event_rule_categories

  lifecycle {
    destroy = false
  }
}

removed {
  from = module.event_rule_tenants

  lifecycle {
    destroy = false
  }
}
