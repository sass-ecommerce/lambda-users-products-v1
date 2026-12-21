import { TenantEvent } from './event-bridge.types';
import { putTenantIfNewer } from './repositories/tenants.repository';

export const eventBridgeTenants = async (event: TenantEvent): Promise<void> => {
  console.log(JSON.stringify(event, null, 2));

  switch (event['detail-type']) {
    case 'tenant.created':
    case 'tenant.updated': {
      const written = await putTenantIfNewer(event.detail);
      if (!written) {
        console.warn(
          `Evento descartado, la tabla ya tiene una versión más reciente: ${event.detail.domain} ${event.detail.updatedAt}`,
        );
      }
      break;
    }
  }
};
