/**
 * QuickBooks Online integration layer (currently mocked).
 * Replace with official QBO SDK when ready: npm install node-quickbooks
 * Set QUICKBOOKS_CLIENT_ID and QUICKBOOKS_CLIENT_SECRET in env.
 */

const IS_LIVE = !!process.env.QUICKBOOKS_CLIENT_ID;

export function isQuickBooksLive(): boolean {
  return IS_LIVE;
}

export function getConnectionStatus(): "connected" | "disconnected" | "expired" {
  if (!IS_LIVE) return "disconnected";
  // In real implementation, check stored OAuth tokens
  return "disconnected";
}

export function getAuthUrl(): string {
  if (process.env.NODE_ENV === "development") {
    console.warn("[QuickBooks Mock] getAuthUrl");
  }
  return "/settings?qb=mock-auth";
}

export async function syncCustomer(customer: {
  id: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
}): Promise<{ quickbooksId: string; synced: boolean }> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[QuickBooks Mock] syncCustomer: ${customer.firstName} ${customer.lastName}`);
  }
  return { quickbooksId: `qb_cust_mock_${customer.id.slice(0, 8)}`, synced: true };
}

export async function syncInvoice(invoice: {
  id: string;
  invoiceNumber: number;
  total: number;
  customerId: string;
}): Promise<{ quickbooksId: string; synced: boolean }> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[QuickBooks Mock] syncInvoice: INV-${invoice.invoiceNumber}`);
  }
  return { quickbooksId: `qb_inv_mock_${invoice.id.slice(0, 8)}`, synced: true };
}

export async function disconnect(): Promise<void> {
  if (process.env.NODE_ENV === "development") {
    console.warn("[QuickBooks Mock] disconnect");
  }
}
