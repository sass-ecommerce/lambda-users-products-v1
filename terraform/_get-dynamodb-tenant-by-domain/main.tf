# GET /tenants/by-domain (público): reemplaza /api/tenants/by-domain de Nest.

locals {
  function_name          = "${var.project}-lambda-get-dynamodb-tenant-by-domain-${var.stage}-01"
  dynamodb_table_tenants = "${var.project}-tbl-tenants-read-${var.stage}"
}

module "lambda" {
  source = "sass-ecommerce/ctv-infraestructura-aws/modules/lambda"

  function_name      = local.function_name
  runtime            = "nodejs24.x"
  handler            = "index.dynamodbTenantByDomain"
  role_arn           = var.role_arn
  filename           = "${path.module}/../../_get-dynamodb-tenant-by-domain.zip"
  source_code_hash   = filebase64sha256("${path.module}/../../_get-dynamodb-tenant-by-domain.zip")
  log_retention_days = 7

  environment_variables = {
    STAGE                  = var.stage
    REGION                 = var.aws_region
    DYNAMODB_TABLE_TENANTS = local.dynamodb_table_tenants
  }

  tags = var.tags
}
