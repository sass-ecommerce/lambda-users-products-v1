import { APIGatewayProxyEvent, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import {
  dynamodbTenantByDomain,
  normalizeDomain,
} from '../../src/_get-dynamodb-tenant-by-domain/get-dynamodb-tenant-by-domain.controller';

const call = async (query: Record<string, string> | null) => {
  const result = (await dynamodbTenantByDomain({
    queryStringParameters: query,
  } as unknown as APIGatewayProxyEvent)) as APIGatewayProxyStructuredResultV2;
  return { status: result.statusCode, body: JSON.parse(result.body as string) };
};

describe('normalizeDomain', () => {
  it('igual que FindByDomainDto de Nest', () => {
    expect(normalizeDomain('  Café-Ñandú 2 ')).toBe('cafe-nandu2');
    expect(normalizeDomain('MI_TIENDA.pe')).toBe('mitiendape');
    expect(normalizeDomain('¿?')).toBe('');
  });
});

describe('dynamodbTenantByDomain', () => {
  const send = jest.spyOn(DynamoDBDocumentClient.prototype, 'send');

  afterEach(() => send.mockReset());

  it('devuelve tenantId, nombre y logo (como Nest)', async () => {
    send.mockImplementation(async () => ({
      Item: {
        domain: 'cafe',
        tenantId: 't1',
        name: 'Café',
        logoUrl: 'https://cdn/x.png',
        createdAt: 'a',
        updatedAt: 'b',
      },
    }));

    expect(await call({ domain: 'Café' })).toEqual({
      status: 200,
      body: {
        code: 200,
        message: 'Tenant retrieved successfully',
        data: { tenantId: 't1', name: 'Café', logoUrl: 'https://cdn/x.png' },
      },
    });
    const command = send.mock.calls[0][0] as GetCommand;
    expect(command.input).toEqual({ TableName: 'tbl-tenants-test', Key: { domain: 'cafe' } });
  });

  it('logo ausente → null', async () => {
    send.mockImplementation(async () => ({
      Item: { domain: 'cafe', tenantId: 't1', name: 'Café' },
    }));
    expect((await call({ domain: 'cafe' })).body.data.logoUrl).toBeNull();
  });

  it('dominio inexistente o marcado como borrado → 404 código 10', async () => {
    send.mockImplementation(async () => ({
      Item: { domain: 'nada', tenantId: 't1', name: 'X', deletedAt: 'D' },
    }));
    expect((await call({ domain: 'nada' })).status).toBe(404);

    send.mockImplementation(async () => ({}));
    expect(await call({ domain: 'nada' })).toEqual({
      status: 404,
      body: { code: 10, message: "Tenant 'nada' not found", errors: null },
    });
  });

  it('sin dominio o vacío tras normalizar → 400 sin consultar la tabla', async () => {
    expect((await call(null)).status).toBe(400);
    const { status, body } = await call({ domain: '¿?' });
    expect(status).toBe(400);
    expect(body.errors).toContain('domain should not be empty');
    expect(send).not.toHaveBeenCalled();
  });
});
