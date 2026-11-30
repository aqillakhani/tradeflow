/**
 * Email service layer (currently mocked).
 * Replace with Resend SDK when ready: npm install resend
 */

const IS_LIVE = !!process.env.RESEND_API_KEY;

export function isEmailLive(): boolean {
  return IS_LIVE;
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  body: string;
  from?: string;
}): Promise<{ id: string; status: string }> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[Email Mock] To: ${params.to} | Subject: ${params.subject}`);
  }

  return {
    id: `mock_email_${Date.now()}`,
    status: "sent",
  };
}
