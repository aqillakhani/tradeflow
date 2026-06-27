/**
 * Stripe Connect service layer — currently mocked.
 * Replace stub implementations with real Stripe SDK calls when ready.
 * Install: npm install stripe
 */

const IS_LIVE = !!process.env.STRIPE_SECRET_KEY;

function mockWarn(method: string) {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[Stripe Mock] ${method} — using mock. Set STRIPE_SECRET_KEY to enable live payments.`);
  }
}

export function isStripeLive(): boolean {
  return IS_LIVE;
}

export async function createConnectAccount(tenantId: string): Promise<{ accountId: string; onboardingUrl: string }> {
  mockWarn("createConnectAccount");
  return {
    accountId: `acct_mock_${tenantId.slice(0, 8)}`,
    onboardingUrl: "/settings?stripe=mock",
  };
}

export async function createAccountLink(accountId: string): Promise<string> {
  mockWarn("createAccountLink");
  return "/settings?stripe=mock-onboarding";
}

export async function getAccountStatus(accountId: string): Promise<"not_started" | "pending" | "active" | "restricted"> {
  mockWarn("getAccountStatus");
  return "active";
}

export async function createPaymentIntent(params: {
  amount: number; // in cents
  currency?: string;
  connectedAccountId: string;
  applicationFeeCents?: number;
  metadata?: Record<string, string>;
}): Promise<{ clientSecret: string; paymentIntentId: string }> {
  mockWarn("createPaymentIntent");
  return {
    clientSecret: `pi_mock_secret_${Date.now()}`,
    paymentIntentId: `pi_mock_${Date.now()}`,
  };
}

export async function refundPayment(paymentIntentId: string, amountCents?: number): Promise<{ refundId: string }> {
  mockWarn("refundPayment");
  return { refundId: `re_mock_${Date.now()}` };
}
