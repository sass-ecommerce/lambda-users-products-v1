import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { TenantDetail } from '../event-bridge.types';

const client = new DynamoDBClient({ region: process.env.REGION });
const dynamo = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.DYNAMODB_TABLE_TENANTS!;

/**
 * Escribe la fila del dominio solo si es nueva o el evento es más reciente que
 * lo guardado: EventBridge no garantiza el orden, y un reintento o un evento
 * viejo no deben pisar un cambio posterior. Devuelve false si se descartó.
 */
export const putTenantIfNewer = async (
  detail: TenantDetail,
  options: { deleted?: boolean } = {},
): Promise<boolean> => {
  try {
    await dynamo.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          domain: detail.domain,
          tenantId: detail.tenantId,
          name: detail.name,
          logoUrl: detail.logoUrl,
          createdAt: detail.createdAt,
          updatedAt: detail.updatedAt,
          ...(options.deleted ? { deletedAt: detail.updatedAt } : {}),
        },
        ConditionExpression: 'attribute_not_exists(#domain) OR updatedAt <= :updatedAt',
        ExpressionAttributeNames: { '#domain': 'domain' },
        ExpressionAttributeValues: { ':updatedAt': detail.updatedAt },
      }),
    );
    return true;
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) return false;
    throw error;
  }
};
