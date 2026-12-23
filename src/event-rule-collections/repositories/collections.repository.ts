import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import {
  CollectionCreatedDetail,
  CollectionSnapshotDetail,
  CollectionUpdatedDetail,
} from '../event-bridge.types';

const client = new DynamoDBClient({ region: process.env.REGION });
const dynamo = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.DYNAMODB_TABLE_COLLECTIONS!;

const isConditionalCheckFailed = (error: unknown): boolean =>
  (error as Error).name === 'ConditionalCheckFailedException';

// Snapshots and deletions stamp `sourceUpdatedAt` (the version in the event)
// and only apply when it isn't older than the one stored, so retried or
// reordered events never undo a newer change.
const NOT_OLDER = 'attribute_not_exists(sourceUpdatedAt) OR sourceUpdatedAt <= :version';

// Replaces the whole collection with the snapshot. Returns false when a newer
// version (or the deletion) is already stored.
export const putCollectionSnapshot = async (detail: CollectionSnapshotDetail): Promise<boolean> => {
  try {
    await dynamo.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { ...detail, sourceUpdatedAt: detail.updatedAt },
        ConditionExpression: NOT_OLDER,
        ExpressionAttributeValues: { ':version': detail.updatedAt },
      }),
    );
    return true;
  } catch (error) {
    if (isConditionalCheckFailed(error)) return false;
    throw error;
  }
};

// Keeps a tombstone (deletedAt) instead of deleting the item, so a snapshot
// delivered late never brings the collection back. The readers skip tombstones.
// Returns false when a newer version is already stored.
export const markCollectionDeleted = async (
  tenantId: string,
  collectionId: string,
  deletedAt: string,
): Promise<boolean> => {
  try {
    await dynamo.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { tenantId, collectionId },
        UpdateExpression: 'SET deletedAt = :version, sourceUpdatedAt = :version',
        ConditionExpression: NOT_OLDER,
        ExpressionAttributeValues: { ':version': deletedAt },
      }),
    );
    return true;
  } catch (error) {
    if (isConditionalCheckFailed(error)) return false;
    throw error;
  }
};

// Legacy (Nest backend) from here on: unguarded, as before, but they never
// touch a deleted collection.

export const putCollection = async (detail: CollectionCreatedDetail): Promise<void> => {
  try {
    await dynamo.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          ...detail,
          productIds: [],
          createdAt: new Date().toISOString(),
        },
        ConditionExpression: 'attribute_not_exists(deletedAt)',
      }),
    );
  } catch (error) {
    if (!isConditionalCheckFailed(error)) throw error;
  }
};

export const getCollection = async (tenantId: string, collectionId: string) => {
  const { Item } = await dynamo.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { tenantId, collectionId },
    }),
  );
  return Item && !Item.deletedAt ? Item : undefined;
};

const ACTIVE = 'attribute_exists(collectionId) AND attribute_not_exists(deletedAt)';

export const updateCollection = async (
  tenantId: string,
  collectionId: string,
  fields: Omit<CollectionUpdatedDetail, 'tenantId' | 'collectionId'>,
): Promise<void> => {
  const entries = Object.entries({ ...fields, updatedAt: new Date().toISOString() });

  try {
    await dynamo.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { tenantId, collectionId },
        UpdateExpression: `SET ${entries.map((_, index) => `#field${index} = :value${index}`).join(', ')}`,
        ConditionExpression: ACTIVE,
        ExpressionAttributeNames: Object.fromEntries(
          entries.map(([key], index) => [`#field${index}`, key]),
        ),
        ExpressionAttributeValues: Object.fromEntries(
          entries.map(([, value], index) => [`:value${index}`, value]),
        ),
      }),
    );
  } catch (error) {
    if (!isConditionalCheckFailed(error)) throw error;
  }
};

export const updateCollectionProducts = async (
  tenantId: string,
  collectionId: string,
  productIds: string[],
): Promise<void> => {
  try {
    await dynamo.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { tenantId, collectionId },
        UpdateExpression: 'SET productIds = :productIds, updatedAt = :updatedAt',
        ConditionExpression: ACTIVE,
        ExpressionAttributeValues: {
          ':productIds': productIds,
          ':updatedAt': new Date().toISOString(),
        },
      }),
    );
  } catch (error) {
    if (!isConditionalCheckFailed(error)) throw error;
  }
};
