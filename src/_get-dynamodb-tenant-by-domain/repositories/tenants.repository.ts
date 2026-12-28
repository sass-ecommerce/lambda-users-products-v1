import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, NativeAttributeValue } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({ region: process.env.REGION });
const dynamo = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.DYNAMODB_TABLE_TENANTS!;

export const getTenantByDomain = async (
  domain: string,
): Promise<Record<string, NativeAttributeValue> | undefined> => {
  const { Item } = await dynamo.send(new GetCommand({ TableName: TABLE_NAME, Key: { domain } }));
  return Item;
};
