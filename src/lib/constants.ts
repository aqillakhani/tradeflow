export const ROLES = {
  OWNER: "OWNER",
  OFFICE_MANAGER: "OFFICE_MANAGER",
  DISPATCHER: "DISPATCHER",
  TECHNICIAN: "TECHNICIAN",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Owner",
  OFFICE_MANAGER: "Office Manager",
  DISPATCHER: "Dispatcher",
  TECHNICIAN: "Technician",
};

/** Roles that can manage customers (create/edit/delete) */
export const MANAGER_ROLES: readonly Role[] = ["OWNER", "OFFICE_MANAGER"] as const;

/** Roles that can manage company settings and users */
export const ADMIN_ROLES: readonly Role[] = ["OWNER"] as const;

export const EQUIPMENT_TYPE_LABELS: Record<string, string> = {
  FURNACE: "Furnace",
  AC_UNIT: "AC Unit",
  HEAT_PUMP: "Heat Pump",
  WATER_HEATER: "Water Heater",
  BOILER: "Boiler",
  THERMOSTAT: "Thermostat",
  DUCTWORK: "Ductwork",
  AIR_HANDLER: "Air Handler",
  MINI_SPLIT: "Mini Split",
  OTHER: "Other",
};

export const CUSTOMER_SOURCE_LABELS: Record<string, string> = {
  GOOGLE: "Google",
  YELP: "Yelp",
  ANGI: "Angi",
  REFERRAL: "Referral",
  WEBSITE: "Website",
  PHONE: "Phone",
  WALK_IN: "Walk-in",
  REPEAT: "Repeat Customer",
  OTHER: "Other",
};

export const TRADE_TYPE_LABELS: Record<string, string> = {
  HVAC: "HVAC",
  PLUMBING: "Plumbing",
  ELECTRICAL: "Electrical",
  GENERAL: "General",
};

export const US_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Anchorage",
  "Pacific/Honolulu",
] as const;

// ─── Phase 2: Jobs & PriceBook ──────────────────────────

export const JOB_STATUS_LABELS: Record<string, string> = {
  UNSCHEDULED: "Unscheduled",
  SCHEDULED: "Scheduled",
  DISPATCHED: "Dispatched",
  EN_ROUTE: "En Route",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  ON_HOLD: "On Hold",
  CANCELLED: "Cancelled",
  INVOICED: "Invoiced",
};

export const JOB_STATUS_COLORS: Record<string, string> = {
  UNSCHEDULED: "bg-gray-100 text-gray-700 border-gray-300",
  SCHEDULED: "bg-blue-100 text-blue-700 border-blue-300",
  DISPATCHED: "bg-indigo-100 text-indigo-700 border-indigo-300",
  EN_ROUTE: "bg-orange-100 text-orange-700 border-orange-300",
  IN_PROGRESS: "bg-yellow-100 text-yellow-700 border-yellow-300",
  COMPLETED: "bg-green-100 text-green-700 border-green-300",
  ON_HOLD: "bg-purple-100 text-purple-700 border-purple-300",
  CANCELLED: "bg-red-100 text-red-700 border-red-300",
  INVOICED: "bg-emerald-100 text-emerald-700 border-emerald-300",
};

export const JOB_STATUS_BLOCK_COLORS: Record<string, string> = {
  UNSCHEDULED: "bg-gray-400",
  SCHEDULED: "bg-blue-500",
  DISPATCHED: "bg-indigo-500",
  EN_ROUTE: "bg-orange-500",
  IN_PROGRESS: "bg-amber-500",
  COMPLETED: "bg-green-500",
  ON_HOLD: "bg-purple-500",
  CANCELLED: "bg-red-400",
  INVOICED: "bg-emerald-500",
};

export const JOB_TYPE_LABELS: Record<string, string> = {
  SERVICE_CALL: "Service Call",
  INSTALLATION: "Installation",
  MAINTENANCE: "Maintenance",
  INSPECTION: "Inspection",
  EMERGENCY: "Emergency",
};

export const JOB_PRIORITY_LABELS: Record<string, string> = {
  NORMAL: "Normal",
  URGENT: "Urgent",
  EMERGENCY: "Emergency",
};

export const JOB_PRIORITY_COLORS: Record<string, string> = {
  NORMAL: "bg-gray-100 text-gray-700",
  URGENT: "bg-orange-100 text-orange-700",
  EMERGENCY: "bg-red-100 text-red-700",
};

export const TIME_WINDOW_LABELS: Record<string, string> = {
  MORNING: "Morning (8am–12pm)",
  AFTERNOON: "Afternoon (12pm–5pm)",
  SPECIFIC: "Specific Time",
};

export const PRICEBOOK_CATEGORY_LABELS: Record<string, string> = {
  SERVICE: "Service",
  LABOR: "Labor",
  MATERIAL: "Material",
  BUNDLE: "Bundle",
};

export const PRICEBOOK_TRADE_LABELS: Record<string, string> = {
  HVAC: "HVAC",
  PLUMBING: "Plumbing",
  ELECTRICAL: "Electrical",
  GENERAL: "General",
};

export const JOB_STATUS_TRANSITIONS: Record<string, string[]> = {
  UNSCHEDULED: ["SCHEDULED", "CANCELLED"],
  SCHEDULED: ["DISPATCHED", "UNSCHEDULED", "ON_HOLD", "CANCELLED"],
  DISPATCHED: ["EN_ROUTE", "SCHEDULED", "ON_HOLD", "CANCELLED"],
  EN_ROUTE: ["IN_PROGRESS", "DISPATCHED", "ON_HOLD", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "ON_HOLD", "CANCELLED"],
  COMPLETED: ["INVOICED"],
  ON_HOLD: ["SCHEDULED", "DISPATCHED", "EN_ROUTE", "IN_PROGRESS", "CANCELLED"],
  CANCELLED: [],
  INVOICED: [],
};

export const DISPATCH_HOURS = {
  START: 6,
  END: 20,
} as const;

// ─── Phase 3: Estimates, Invoices, Payments ─────────────

export const ESTIMATE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  VIEWED: "Viewed",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

export const ESTIMATE_STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  SENT: "bg-blue-100 text-blue-700",
  VIEWED: "bg-indigo-100 text-indigo-700",
  ACCEPTED: "bg-green-100 text-green-700",
  DECLINED: "bg-red-100 text-red-700",
  EXPIRED: "bg-orange-100 text-orange-700",
};

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  VIEWED: "Viewed",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Paid",
  OVERDUE: "Overdue",
  VOID: "Void",
};

export const INVOICE_STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  SENT: "bg-blue-100 text-blue-700",
  VIEWED: "bg-indigo-100 text-indigo-700",
  PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
  VOID: "bg-gray-100 text-gray-400",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CARD: "Credit/Debit Card",
  ACH: "Bank Transfer (ACH)",
  CASH: "Cash",
  CHECK: "Check",
};

export const DISCOUNT_TYPE_LABELS: Record<string, string> = {
  PERCENT: "Percentage",
  FIXED: "Fixed Amount",
};

export const ESTIMATE_TIER_LABELS: Record<string, string> = {
  SINGLE: "Single Option",
  GOOD: "Good",
  BETTER: "Better",
  BEST: "Best",
};

// ─── Phase 4: Leads, Agreements, Communications, Workflows ──

export const LEAD_STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  ESTIMATE_SENT: "Estimate Sent",
  FOLLOW_UP: "Follow Up",
  WON: "Won",
  LOST: "Lost",
};

export const LEAD_STATUS_COLORS: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-700",
  CONTACTED: "bg-indigo-100 text-indigo-700",
  ESTIMATE_SENT: "bg-purple-100 text-purple-700",
  FOLLOW_UP: "bg-orange-100 text-orange-700",
  WON: "bg-green-100 text-green-700",
  LOST: "bg-red-100 text-red-700",
};

export const LEAD_STATUSES_ORDERED = [
  "NEW",
  "CONTACTED",
  "ESTIMATE_SENT",
  "FOLLOW_UP",
  "WON",
  "LOST",
] as const;

export const AGREEMENT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

export const AGREEMENT_STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  EXPIRED: "bg-orange-100 text-orange-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export const BILLING_FREQUENCY_LABELS: Record<string, string> = {
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  ANNUAL: "Annual",
};

export const VISIT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  MISSED: "Missed",
};

export const VISIT_STATUS_COLORS: Record<string, string> = {
  SCHEDULED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  MISSED: "bg-red-100 text-red-700",
};

export const COMMUNICATION_TYPE_LABELS: Record<string, string> = {
  SMS: "SMS",
  EMAIL: "Email",
  PHONE_CALL: "Phone Call",
  NOTE: "Note",
};

export const COMMUNICATION_TYPE_ICONS: Record<string, string> = {
  SMS: "MessageSquare",
  EMAIL: "Mail",
  PHONE_CALL: "Phone",
  NOTE: "StickyNote",
};

export const WORKFLOW_TRIGGER_LABELS: Record<string, string> = {
  JOB_COMPLETED: "Job Completed",
  ESTIMATE_SENT: "Estimate Sent",
  INVOICE_OVERDUE: "Invoice Overdue",
  MAINTENANCE_DUE: "Maintenance Due",
  REVIEW_REQUEST: "Review Request",
};

export const WORKFLOW_ACTION_LABELS: Record<string, string> = {
  SEND_SMS: "Send SMS",
  SEND_EMAIL: "Send Email",
  CREATE_TASK: "Create Task",
};
