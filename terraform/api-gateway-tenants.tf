# API pública de tenants (customer-web, sin authorizer): ctv-api-tenants-public-<env>.
# La API con authorizer es ctv-api-tenants-<env>, en lambda-tenants-v1.

locals {
  tenants_api_name = "${local.project}-api-tenants-public-${local.stage}"
  tenants_api_body = templatefile("${path.module}/api-gateway-tenants.yaml", {
    api_name          = local.tenants_api_name
    lambda_invoke_uri = "arn:aws:apigateway:${var.aws_region}:lambda:path/2015-03-31/functions/${module.get_dynamodb_tenant_by_domain.lambda_arn}/invocations"
  })
}

resource "aws_api_gateway_rest_api" "tenants" {
  name        = local.tenants_api_name
  description = "API REST pública para resolver una tienda por su dominio"
  body        = local.tenants_api_body

  tags = local.tags
}

resource "aws_api_gateway_deployment" "tenants" {
  rest_api_id = aws_api_gateway_rest_api.tenants.id

  triggers = {
    redeployment = sha1(local.tenants_api_body)
  }

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_api_gateway_stage" "tenants" {
  deployment_id = aws_api_gateway_deployment.tenants.id
  rest_api_id   = aws_api_gateway_rest_api.tenants.id
  stage_name    = local.stage

  tags = local.tags
}

# Solo GET /tenants/by-domain de esta API puede invocarla.
resource "aws_lambda_permission" "api_gateway_get_dynamodb_tenant_by_domain" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = module.get_dynamodb_tenant_by_domain.lambda_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.tenants.execution_arn}/*/GET/tenants/by-domain"
}
