import { CollectionDeletedDetail } from '../event-bridge.types';
import { markCollectionDeleted } from '../repositories/collections.repository';

export const removeCollection = async (detail: CollectionDeletedDetail): Promise<void> => {
  const { tenantId, collectionId, collectionIds, deletedAt } = detail;
  const ids = collectionIds ?? (collectionId ? [collectionId] : []);

  const applied = await Promise.all(
    ids.map((id) => markCollectionDeleted(tenantId, id, deletedAt)),
  );
  const skipped = ids.filter((_, index) => !applied[index]);
  if (skipped.length) {
    console.log(
      JSON.stringify({
        message: 'removeCollection skipped (a newer version is already stored)',
        tenantId,
        collectionIds: skipped,
        deletedAt,
      }),
    );
  }
};
