import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { eventBridgeTenants } from '../../src/event-rule-tenants/event-bridge.controller';
import { TenantEvent } from '../../src/event-rule-tenants/event-bridge.types';

const detail = {
  tenantId: 't1',
  domain: 'mi-tienda',
  name: 'Mi Tienda',
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

const event = (detailType: string, d: object = detail) =>
  ({ 'detail-type': detailType, detail: d }) as unknown as TenantEvent;

describe('eventBridgeTenants', () => {
  const send = jest.spyOn(DynamoDBDocumentClient.prototype, 'send');

  beforeEach(() => {
    send.mockReset();
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it.each(['tenant.created', 'tenant.updated'])(
    '%s reemplaza la fila del dominio',
    async (type) => {
      send.mockImplementation(async () => ({}));

      await eventBridgeTenants(event(type));

      const command = send.mock.calls[0][0] as PutCommand;
      expect(command).toBeInstanceOf(PutCommand);
      expect(command.input).toEqual({
        TableName: 'tbl-tenants-test',
        Item: detail,
        ConditionExpression: 'attribute_not_exists(#domain) OR updatedAt <= :updatedAt',
        ExpressionAttributeNames: { '#domain': 'domain' },
        ExpressionAttributeValues: { ':updatedAt': detail.updatedAt },
      });
    },
  );

  it('descarta sin error un evento más viejo que lo guardado', async () => {
    send.mockImplementation(async () => {
      throw new ConditionalCheckFailedException({ message: 'x', $metadata: {} });
    });

    await expect(eventBridgeTenants(event('tenant.updated'))).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalled();
  });

  it('otro error se propaga para que EventBridge reintente', async () => {
    send.mockImplementation(async () => {
      throw new Error('throttled');
    });

    await expect(eventBridgeTenants(event('tenant.created'))).rejects.toThrow('throttled');
  });

  it('tenant.deleted deja la fila marcada con deletedAt, con la misma condición', async () => {
    send.mockImplementation(async () => ({}));

    await eventBridgeTenants(event('tenant.deleted'));

    const command = send.mock.calls[0][0] as PutCommand;
    expect(command.input.Item).toEqual({ ...detail, deletedAt: detail.updatedAt });
    expect(command.input.ConditionExpression).toBe(
      'attribute_not_exists(#domain) OR updatedAt <= :updatedAt',
    );
  });

  it('ignora tipos desconocidos', async () => {
    await eventBridgeTenants(event('tenant.moved'));
    expect(send).not.toHaveBeenCalled();
  });
});
