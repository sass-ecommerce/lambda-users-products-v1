import { CollectionSnapshotDetail } from '../event-bridge.types';
import { putCollectionSnapshot } from '../repositories/collections.repository';

export const applyCollectionSnapshot = async (detail: CollectionSnapshotDetail): Promise<void> => {
  const applied = await putCollectionSnapshot(detail);
  if (!applied) {
    console.log(
      JSON.stringify({
        message: 'applyCollectionSnapshot skipped (a newer version is already stored)',
        tenantId: detail.tenantId,
        collectionId: detail.collectionId,
        updatedAt: detail.updatedAt,
      }),
    );
  }
};
