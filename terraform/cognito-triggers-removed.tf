# Los 4 triggers de Cognito y la lambda_config del user pool pasaron a
# lambda-cognito-triggers-v1. Estos bloques los sacan de este state SIN
# destruirlos: el user pool tiene a todos los usuarios y las Lambdas siguen
# atendiendo registro y login hasta que el otro repo las adopte con import.
# No borrar estos bloques mientras algún ambiente no haya aplicado el cambio.

removed {
  from = aws_cognito_user_pool.this

  lifecycle {
    destroy = false
  }
}

removed {
  from = module.trigger_pre_signup

  lifecycle {
    destroy = false
  }
}

removed {
  from = module.trigger_post_confirmation

  lifecycle {
    destroy = false
  }
}

removed {
  from = module.trigger_post_authentication

  lifecycle {
    destroy = false
  }
}

removed {
  from = module.trigger_pre_token

  lifecycle {
    destroy = false
  }
}
