# Proyecta tenant.created / tenant.updated (publicados por stream-tenants de
# lambda-tenants-v1) en ctv-tbl-tenants-read-<env>, que lee by-domain.

data "aws_ssm_parameter" "rule_tenants_arn" {
  name = "/${var.stage}/${var.project}/eventbridge/rule-tenants-arn"
}

locals {
  function_name          = "${var.project}-lambda-event-rule-tenants-${var.stage}-01"
  rule_name              = "${var.project}-rule-tenants-${var.stage}"
  event_bus_name         = "${var.project}-event-bus-${var.stage}"
  dynamodb_table_tenants = "${var.project}-tbl-tenants-read-${var.stage}"
}

module "lambda" {
  source = "sass-ecommerce/ctv-infraestructura-aws/modules/lambda"

  function_name      = local.function_name
  runtime            = "nodejs24.x"
  handler            = "index.eventBridgeTenants"
  role_arn           = var.role_arn
  filename           = "${path.module}/../../event-rule-tenants.zip"
  source_code_hash   = filebase64sha256("${path.module}/../../event-rule-tenants.zip")
  log_retention_days = 7

  environment_variables = {
    STAGE                  = var.stage
    REGION                 = var.aws_region
    DYNAMODB_TABLE_TENANTS = local.dynamodb_table_tenants
  }

  permissions = {
    allow_eventbridge = {
      action     = "lambda:InvokeFunction"
      principal  = "events.amazonaws.com"
      source_arn = data.aws_ssm_parameter.rule_tenants_arn.value
    }
  }

  tags = var.tags
}

resource "aws_cloudwatch_event_target" "this" {
  rule           = local.rule_name
  event_bus_name = local.event_bus_name
  arn            = module.lambda.function_arn
}
