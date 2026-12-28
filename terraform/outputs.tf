output "get_dynamodb_products_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-products"
  value       = module.get_dynamodb_products.lambda_name
}

output "get_dynamodb_collections_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-collections"
  value       = module.get_dynamodb_collections.lambda_name
}

output "get_dynamodb_categories_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-categories"
  value       = module.get_dynamodb_categories.lambda_name
}

output "get_dynamodb_tenant_by_domain_lambda_name" {
  description = "Nombre de la Lambda get-dynamodb-tenant-by-domain"
  value       = module.get_dynamodb_tenant_by_domain.lambda_name
}
