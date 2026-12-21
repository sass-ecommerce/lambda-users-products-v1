import { EventBridgeEvent } from 'aws-lambda';

// Contrato con stream-tenants (lambda-tenants-v1): los tres eventos llevan el
// tenant completo, así el consumidor solo reemplaza la fila del dominio.
// El dominio no cambia nunca (el PATCH solo acepta logoKey). tenant.deleted
// deja una marca (deletedAt) en vez de borrar la fila, para que un
// tenant.created que llegue después, con un updatedAt anterior, no la reviva.
export interface TenantDetail {
  tenantId: string;
  domain: string;
  name: string;
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TenantEvent =
  | EventBridgeEvent<'tenant.created', TenantDetail>
  | EventBridgeEvent<'tenant.updated', TenantDetail>
  | EventBridgeEvent<'tenant.deleted', TenantDetail>;
