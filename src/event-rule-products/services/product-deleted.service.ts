import { ProductDeletedDetail } from '../event-bridge.types';
import { markProductDeleted } from '../repositories/products.repository';

export const removeProduct = async (detail: ProductDeletedDetail): Promise<void> => {
  const { tenantId, productId } = detail;
  // The Nest backend sent no deletedAt: the deletion counts from now.
  const deletedAt = detail.deletedAt ?? new Date().toISOString();

  const applied = await markProductDeleted(tenantId, productId, deletedAt);
  if (!applied) {
    console.log(
      JSON.stringify({
        message: 'removeProduct skipped (a newer version is already stored)',
        tenantId,
        productId,
        deletedAt,
      }),
    );
  }
};
