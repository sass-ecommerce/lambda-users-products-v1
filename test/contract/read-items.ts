// CONTRATO de las tablas -read: el ítem de cada una tal como queda guardado
// después de crearlo y modificarlo. lambda-event-rule-v1 las escribe y
// lambda-users-products-v1 las lee, y este archivo es IDÉNTICO en los dos repos:
// el primero prueba que guarda exactamente esto y el segundo qué responde la API
// pública con esto. Para cambiar un formato se actualiza en los dos y se
// despliega primero lambda-event-rule-v1.
//
// Un borrado agrega `deletedAt` a la fila (products, collections y tenants) o la
// elimina (categories).

export const productItem = {
  tenantId: 't1',
  productId: 'p1',
  categoryId: 'polos',
  category: [
    { id: 'ropa', parentId: null, name: 'Ropa', slug: 'ropa' },
    { id: 'polos', parentId: 'ropa', name: 'Polos', slug: 'polos' },
  ],
  name: 'Polo',
  description: null,
  basePrice: 39.9,
  isActive: true,
  attributes: [{ attributeKey: 'color', attributeLabel: 'Color', value: 'Rojo' }],
  images: [
    {
      id: 'i1',
      s3Key: 't1/products/p1/i1.jpg',
      url: 'https://cdn.test/t1/products/p1/i1.jpg',
      isPrimary: true,
      sortOrder: 0,
    },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  sourceUpdatedAt: '2026-01-02T00:00:00.000Z',
};

export const collectionItem = {
  tenantId: 't1',
  collectionId: 'c1',
  name: 'Verano',
  coverImageKey: 't1/collections/c1/portada.jpg',
  coverImageUrl: 'https://cdn.test/t1/collections/c1/portada.jpg',
  productIds: ['p2', 'p1'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  sourceUpdatedAt: '2026-01-02T00:00:00.000Z',
};

export const categoryItem = {
  tenantId: 't1',
  categoryId: 'polos',
  parentId: 'ropa',
  type: 'CHILDREN',
  name: 'Polos',
  slug: 'polos',
  productCount: 3,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

export const tenantItem = {
  domain: 'mi-tienda',
  tenantId: 't1',
  name: 'Mi Tienda',
  logoUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};
