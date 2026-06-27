/**
 * AI service layer — currently mocked.
 * Replace with OpenAI SDK when ready: npm install openai
 * Set OPENAI_API_KEY in env to enable live.
 */

const IS_LIVE = !!process.env.OPENAI_API_KEY;

export function isAILive(): boolean {
  return IS_LIVE;
}

export async function suggestSchedule(params: {
  jobType: string;
  priority: string;
  estimatedDurationMin: number;
  customerAddress?: string;
  availableTechs: { id: string; name: string }[];
}): Promise<{
  suggestedTechId: string;
  suggestedTechName: string;
  suggestedTime: string;
  reason: string;
}> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[AI Mock] suggestSchedule for ${params.jobType}`);
  }

  const tech = params.availableTechs[0] ?? { id: "unknown", name: "No techs available" };

  return {
    suggestedTechId: tech.id,
    suggestedTechName: tech.name,
    suggestedTime: "9:00 AM tomorrow",
    reason: `${tech.name} has the lightest schedule and is closest to the customer's location. ${params.priority === "EMERGENCY" ? "Prioritized due to emergency status." : ""}`,
  };
}

export async function generateEstimateDescription(params: {
  equipmentType?: string;
  issueDescription?: string;
  jobType?: string;
}): Promise<string> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[AI Mock] generateEstimateDescription`);
  }

  const equipment = params.equipmentType ?? "HVAC system";
  const issue = params.issueDescription ?? "general maintenance";

  return `Upon inspection of your ${equipment.toLowerCase().replace("_", " ")}, we recommend the following service to address ${issue}. Our certified technicians will ensure all work meets manufacturer specifications and local building codes. Parts and labor are covered by our standard warranty.`;
}

export async function draftCustomerMessage(params: {
  context: "appointment_reminder" | "follow_up" | "review_request" | "estimate_follow_up" | "general";
  customerFirstName: string;
  companyName: string;
  jobDetails?: string;
}): Promise<{ subject?: string; body: string }> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[AI Mock] draftCustomerMessage: ${params.context}`);
  }

  const templates: Record<string, { subject?: string; body: string }> = {
    appointment_reminder: {
      subject: `Appointment Reminder - ${params.companyName}`,
      body: `Hi ${params.customerFirstName},\n\nThis is a friendly reminder about your upcoming appointment with ${params.companyName}. ${params.jobDetails ? `We'll be there to ${params.jobDetails}.` : ""}\n\nPlease ensure access to the equipment area. If you need to reschedule, give us a call.\n\nThank you,\n${params.companyName}`,
    },
    follow_up: {
      subject: `How was your service? - ${params.companyName}`,
      body: `Hi ${params.customerFirstName},\n\nThank you for choosing ${params.companyName}! We wanted to follow up on your recent service. Is everything working well? If you have any questions or concerns, don't hesitate to reach out.\n\nBest regards,\n${params.companyName}`,
    },
    review_request: {
      body: `Hi ${params.customerFirstName}, thank you for choosing ${params.companyName}! If you were happy with our service, we'd really appreciate a quick Google review. It helps small businesses like ours grow. Thank you!`,
    },
    estimate_follow_up: {
      subject: `Following up on your estimate - ${params.companyName}`,
      body: `Hi ${params.customerFirstName},\n\nWe recently sent you an estimate for service. We wanted to check if you had any questions or would like to discuss the options.\n\nWe're happy to work with you on finding the best solution for your needs.\n\nBest regards,\n${params.companyName}`,
    },
    general: {
      body: `Hi ${params.customerFirstName},\n\nThank you for being a valued customer of ${params.companyName}. We're here to help with all your home service needs.\n\nBest regards,\n${params.companyName}`,
    },
  };

  return templates[params.context] ?? templates.general;
}
