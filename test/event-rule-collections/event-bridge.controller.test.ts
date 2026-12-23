import { DynamoDBDocumentClient, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeEvent } from 'aws-lambda';
import { eventBridgeCollections } from '../../src/event-rule-collections';
import {
  CollectionEvent,
  CollectionSnapshotDetail,
} from '../../src/event-rule-collections/event-bridge.types';

const send = jest.spyOn(DynamoDBDocumentClient.prototype, 'send');
const input = (call = 0) => (send.mock.calls[call][0] as PutCommand | UpdateCommand).input;
const conditionalCheckFailed = () =>
  Object.assign(new Error('conditional'), { name: 'ConditionalCheckFailedException' });

const event = <T extends CollectionEvent['detail-type']>(detailType: T, detail: unknown) =>
  ({ 'detail-type': detailType, detail }) as EventBridgeEvent<T, never> as CollectionEvent;

const snapshot: CollectionSnapshotDetail = {
  collectionId: 'c1',
  tenantId: 't1',
  name: 'Verano',
  coverImageKey: null,
  coverImageUrl: null,
  productIds: ['p2', 'p1'],
  createdAt: '2026-10-13T10:00:00.000Z',
  updatedAt: '2026-10-13T10:05:00.000Z',
};

beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => undefined));
afterEach(() => send.mockReset());

describe('snapshots (lambda-collections-v1)', () => {
  it.each(['collection.created', 'collection.updated'] as const)(
    '%s replaces the whole collection if it is not older than the stored one',
    async (detailType) => {
      send.mockResolvedValue({} as never);

      await eventBridgeCollections(event(detailType, snapshot));

      expect(send.mock.calls[0][0]).toBeInstanceOf(PutCommand);
      expect(input()).toEqual({
        TableName: 'tbl-collections-test',
        Item: { ...snapshot, sourceUpdatedAt: snapshot.updatedAt },
        ConditionExpression: 'attribute_not_exists(sourceUpdatedAt) OR sourceUpdatedAt <= :version',
        ExpressionAttributeValues: { ':version': snapshot.updatedAt },
      });
    },
  );

  it('skips an older snapshot without failing; other errors are rethrown', async () => {
    send.mockRejectedValueOnce(conditionalCheckFailed() as never);
    await expect(
      eventBridgeCollections(event('collection.updated', snapshot)),
    ).resolves.toBeUndefined();

    send.mockRejectedValueOnce(new Error('throttled') as never);
    await expect(eventBridgeCollections(event('collection.updated', snapshot))).rejects.toThrow(
      'throttled',
    );
  });
});

describe('collection.deleted', () => {
  it('keeps a versioned tombstone for one id (lambda) or several (Nest)', async () => {
    send.mockResolvedValue({} as never);
    const deletedAt = '2026-10-13T11:00:00.000Z';

    await eventBridgeCollections(
      event('collection.deleted', { tenantId: 't1', collectionId: 'c1', deletedAt }),
    );
    await eventBridgeCollections(
      event('collection.deleted', { tenantId: 't1', collectionIds: ['c2', 'c3'], deletedAt }),
    );

    expect(send.mock.calls.map(([command]) => (command as UpdateCommand).input.Key)).toEqual([
      { tenantId: 't1', collectionId: 'c1' },
      { tenantId: 't1', collectionId: 'c2' },
      { tenantId: 't1', collectionId: 'c3' },
    ]);
    expect(input()).toMatchObject({
      UpdateExpression: 'SET deletedAt = :version, sourceUpdatedAt = :version',
      ConditionExpression: 'attribute_not_exists(sourceUpdatedAt) OR sourceUpdatedAt <= :version',
      ExpressionAttributeValues: { ':version': deletedAt },
    });
  });
});

describe('legacy Nest events', () => {
  it('collection.created without productIds still creates an empty collection', async () => {
    send.mockResolvedValue({} as never);

    await eventBridgeCollections(
      event('collection.created', { collectionId: 'c1', tenantId: 't1', name: 'Verano' }),
    );

    expect(input()).toMatchObject({
      Item: { collectionId: 'c1', tenantId: 't1', name: 'Verano', productIds: [] },
      ConditionExpression: 'attribute_not_exists(deletedAt)',
    });
  });

  it('collection.products.added ignores deleted collections', async () => {
    send.mockResolvedValueOnce({
      Item: { collectionId: 'c1', productIds: [], deletedAt: '2026-10-13T11:00:00.000Z' },
    } as never);

    await eventBridgeCollections(
      event('collection.products.added', {
        collectionId: 'c1',
        tenantId: 't1',
        productIds: ['p1'],
        added: 1,
      }),
    );

    expect(send).toHaveBeenCalledTimes(1);
  });
});
