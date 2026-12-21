output "trigger_post_confirmation_lambda_name" {
  description = "Nombre de la Lambda trigger-post-confirmation"
  value       = module.trigger_post_confirmation.lambda_name
}

output "trigger_pre_token_lambda_name" {
  description = "Nombre de la Lambda trigger-pre-token"
  value       = module.trigger_pre_token.lambda_name
}

output "trigger_pre_signup_lambda_name" {
  description = "Nombre de la Lambda trigger-pre-signup"
  value       = module.trigger_pre_signup.lambda_name
}

output "event_rule_products_lambda_name" {
  description = "Nombre de la Lambda event-rule-products"
  value       = module.event_rule_products.lambda_name
}

output "event_rule_products_rule_arn" {
  description = "ARN del EventBridge Rule de products"
  value       = module.event_rule_products.event_rule_arn
  sensitive   = true
}

output "get_dynamodb_products_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-products"
  value       = module.get_dynamodb_products.lambda_name
}

output "get_dynamodb_collections_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-collections"
  value       = module.get_dynamodb_collections.lambda_name
}

output "api_products_url" {
  description = "URL base del API REST de productos"
  value       = "${aws_api_gateway_stage.this.invoke_url}/products"
}

output "api_collections_url" {
  description = "URL base del API REST de colecciones"
  value       = "${aws_api_gateway_stage.collections.invoke_url}/collections"
}

output "event_rule_categories_lambda_name" {
  description = "Nombre de la Lambda event-rule-categories"
  value       = module.event_rule_categories.lambda_name
}

output "get_dynamodb_categories_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-categories"
  value       = module.get_dynamodb_categories.lambda_name
}

output "api_categories_url" {
  description = "URL base del API REST de categorías"
  value       = "${aws_api_gateway_stage.categories.invoke_url}/categories"
}

output "event_rule_tenants_lambda_name" {
  description = "Nombre de la Lambda event-rule-tenants"
  value       = module.event_rule_tenants.lambda_name
}

output "get_dynamodb_tenant_by_domain_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-tenant-by-domain"
  value       = module.get_dynamodb_tenant_by_domain.lambda_name
}

output "api_tenants_url" {
  description = "URL base del API pública de tenants (<url>/tenants/by-domain?domain=)"
  value       = aws_api_gateway_stage.tenants.invoke_url
}
