import { APIGatewayProxyEvent, APIGatewayProxyResultV2 } from 'aws-lambda';
import { getTenantByDomain } from './repositories/tenants.repository';

// Reemplaza GET /api/tenants/by-domain de Nest con el mismo contrato (lo usa
// customer-web para resolver la tienda y su marca), por eso responde con el
// formato de errores de Nest ({ code, message, errors }) y no con el de common/.

const DOMAIN_PATTERN_MESSAGE = 'domain solo puede contener letras minúsculas, números y guiones';

// Igual que FindByDomainDto: sin tildes, minúsculas, solo [a-z0-9-].
export const normalizeDomain = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '');

const json = (statusCode: number, body: object): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const dynamodbTenantByDomain = async (
  event: APIGatewayProxyEvent,
): Promise<APIGatewayProxyResultV2> => {
  const raw = event.queryStringParameters?.domain;
  const domain = raw === undefined ? '' : normalizeDomain(raw);

  if (!domain) {
    return json(400, {
      code: 400,
      message: 'Validation failed',
      errors: [
        ...(raw === undefined ? ['domain must be a string'] : []),
        'domain should not be empty',
        DOMAIN_PATTERN_MESSAGE,
      ],
    });
  }

  const tenant = await getTenantByDomain(domain);
  // deletedAt: marca de tenant.deleted (event-rule-tenants, en lambda-event-rule-v1).
  if (!tenant || tenant.deletedAt) {
    return json(404, { code: 10, message: `Tenant '${domain}' not found`, errors: null });
  }

  return json(200, {
    code: 200,
    message: 'Tenant retrieved successfully',
    data: {
      tenantId: tenant.tenantId,
      name: tenant.name,
      logoUrl: tenant.logoUrl ?? null,
    },
  });
};
