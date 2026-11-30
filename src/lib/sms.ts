/**
 * SMS service layer (currently mocked).
 * Replace with Twilio SDK when ready: npm install twilio
 */

const IS_LIVE = !!process.env.TWILIO_ACCOUNT_SID;

export function isSmsLive(): boolean {
  return IS_LIVE;
}

export async function sendSMS(params: {
  to: string;
  body: string;
  from?: string;
}): Promise<{ sid: string; status: string }> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[SMS Mock] To: ${params.to} | Body: ${params.body.slice(0, 50)}...`);
  }

  return {
    sid: `mock_sms_${Date.now()}`,
    status: "sent",
  };
}
