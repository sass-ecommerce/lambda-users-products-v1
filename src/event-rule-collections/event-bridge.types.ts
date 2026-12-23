import { EventBridgeEvent } from 'aws-lambda';

// Full snapshot published by lambda-collections-v1 (stream-collections) in
// collection.created and collection.updated. `updatedAt` is the version
// (createdAt until the first change); productIds come newest first.
export interface CollectionSnapshotDetail {
  collectionId: string;
  tenantId: string;
  name: string;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  productIds: string[];
  createdAt: string;
  updatedAt: string;
}

// Legacy (Nest backend): collection.created without products.
export interface CollectionCreatedDetail {
  collectionId: string;
  tenantId: string;
  name: string;
}

// Legacy (Nest backend): collection.updated without products.
export interface CollectionUpdatedDetail {
  collectionId: string;
  tenantId: string;
  name: string;
  coverImageKey: string | null;
  coverImageUrl: string | null;
  updatedAt: string;
}

// lambda-collections-v1 sends one collectionId; the Nest backend sent collectionIds.
export interface CollectionDeletedDetail {
  collectionId?: string;
  collectionIds?: string[];
  tenantId: string;
  deletedAt: string;
}

// Legacy (Nest backend).
export interface CollectionProductsAddedDetail {
  collectionId: string;
  tenantId: string;
  productIds: string[];
  added: number;
}

// Legacy (Nest backend).
export interface CollectionProductsRemovedDetail {
  collectionId: string;
  tenantId: string;
  productIds: string[];
  removed: number;
}

export const isSnapshot = (
  detail: CollectionSnapshotDetail | CollectionCreatedDetail | CollectionUpdatedDetail,
): detail is CollectionSnapshotDetail =>
  Array.isArray((detail as CollectionSnapshotDetail).productIds);

export type CollectionEvent =
  | EventBridgeEvent<'collection.created', CollectionSnapshotDetail | CollectionCreatedDetail>
  | EventBridgeEvent<'collection.updated', CollectionSnapshotDetail | CollectionUpdatedDetail>
  | EventBridgeEvent<'collection.deleted', CollectionDeletedDetail>
  | EventBridgeEvent<'collection.products.added', CollectionProductsAddedDetail>
  | EventBridgeEvent<'collection.products.removed', CollectionProductsRemovedDetail>;
