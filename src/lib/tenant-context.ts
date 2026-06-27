import { AsyncLocalStorage } from "async_hooks";

interface TenantContext {
  tenantId: string;
  userId: string;
  userRole: string;
}

export const tenantStore = new AsyncLocalStorage<TenantContext>();

export function getTenantContext(): TenantContext {
  const ctx = tenantStore.getStore();
  if (!ctx) {
    throw new Error("Tenant context not set. Ensure request runs within withTenant().");
  }
  return ctx;
}

export function getTenantId(): string {
  return getTenantContext().tenantId;
}

export function withTenant<T>(
  context: TenantContext,
  fn: () => Promise<T>
): Promise<T> {
  return tenantStore.run(context, fn);
}
