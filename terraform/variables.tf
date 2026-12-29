variable "aws_region" {
  type = string
}

variable "environment" {
  type        = string
  description = "Ambiente al que se despliega (dev, staging, prod)"
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "El valor de environment debe ser dev, staging o prod."
  }
}
