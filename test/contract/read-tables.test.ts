import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { APIGatewayProxyEvent, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { dynamodbCategories } from '../../src/_get-dynamodb-categories';
import { dynamodbCollections } from '../../src/_get-dynamodb-collections';
import { dynamodbProducts } from '../../src/_get-dynamodb-products';
import { dynamodbTenantByDomain } from '../../src/_get-dynamodb-tenant-by-domain';
import { categoryItem, collectionItem, productItem, tenantItem } from './read-items';

// Qué responde la API pública (la usa customer-web) con los ítems que guarda
// lambda-event-rule-v1. products y collections devuelven el ítem tal como está
// en la tabla, así que un cambio de formato allá se ve aquí.

const send = jest.spyOn(DynamoDBDocumentClient.prototype, 'send');

const { tenantId } = productItem;

// Responde con el ítem tanto al GetItem del detalle como a la consulta de la lista.
const respond = async (
  handler: (event: never) => Promise<unknown>,
  item: object,
  query: Record<string, string>,
  id?: string,
) => {
  send.mockImplementation(async (command: unknown) =>
    command instanceof GetCommand ? { Item: item } : { Items: [item] },
  );

  const event = { queryStringParameters: query, pathParameters: id ? { id } : null };
  const result = (await handler(
    event as unknown as APIGatewayProxyEvent as never,
  )) as APIGatewayProxyStructuredResultV2;

  expect(result.statusCode).toBe(200);
  return JSON.parse(result.body as string).data;
};

afterEach(() => send.mockReset());

it('products: el detalle y la lista devuelven el ítem tal como está guardado', async () => {
  expect(await respond(dynamodbProducts, productItem, { tenantId }, 'p1')).toEqual(productItem);
  expect(await respond(dynamodbProducts, productItem, { tenantId })).toEqual({
    items: [productItem],
    nextToken: null,
  });
});

it('collections: el detalle trae productIds; la lista los cambia por productCount', async () => {
  const { productIds, ...collection } = collectionItem;

  expect(await respond(dynamodbCollections, collectionItem, { tenantId }, 'c1')).toEqual(
    collectionItem,
  );
  expect(await respond(dynamodbCollections, collectionItem, { tenantId })).toEqual({
    items: [{ ...collection, productCount: productIds.length }],
    nextToken: null,
  });
});

it('categories: solo los campos que usa la tienda', async () => {
  expect(await respond(dynamodbCategories, categoryItem, { tenantId })).toEqual({
    items: [
      {
        categoryId: 'polos',
        parentId: 'ropa',
        type: 'CHILDREN',
        name: 'Polos',
        slug: 'polos',
        productCount: 3,
      },
    ],
  });
});

it('tenants: by-domain devuelve el id, el nombre y el logo', async () => {
  expect(await respond(dynamodbTenantByDomain, tenantItem, { domain: tenantItem.domain })).toEqual({
    tenantId: 't1',
    name: 'Mi Tienda',
    logoUrl: null,
  });
});
