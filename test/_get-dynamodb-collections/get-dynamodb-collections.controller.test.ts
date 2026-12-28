import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { APIGatewayProxyEvent } from 'aws-lambda';
import { dynamodbCollections } from '../../src/_get-dynamodb-collections';
import { dynamodbProducts } from '../../src/_get-dynamodb-products';

const send = jest.spyOn(DynamoDBDocumentClient.prototype, 'send');

const request = (id?: string) =>
  ({
    queryStringParameters: { tenantId: 't1' },
    pathParameters: id ? { id } : null,
  }) as unknown as APIGatewayProxyEvent;

const statusOf = (result: unknown) => (result as { statusCode: number }).statusCode;

afterEach(() => send.mockReset());

describe('public readers skip tombstones', () => {
  it('a deleted collection or product answers 404', async () => {
    send.mockResolvedValue({ Item: { collectionId: 'c1', deletedAt: 'x' } } as never);
    expect(statusOf(await dynamodbCollections(request('c1')))).toBe(404);

    send.mockResolvedValue({ Item: { productId: 'p1', deletedAt: 'x' } } as never);
    expect(statusOf(await dynamodbProducts(request('p1') as never))).toBe(404);

    send.mockResolvedValue({ Item: { productId: 'p1' } } as never);
    expect(statusOf(await dynamodbProducts(request('p1') as never))).toBe(200);
  });

  it('the lists filter them out in the query', async () => {
    send.mockResolvedValue({ Items: [] } as never);

    await dynamodbCollections(request());
    await dynamodbProducts(request() as never);

    for (const [command] of send.mock.calls) {
      expect(command).toBeInstanceOf(QueryCommand);
      expect((command as QueryCommand).input.FilterExpression).toBe(
        'attribute_not_exists(deletedAt)',
      );
    }
  });
});
