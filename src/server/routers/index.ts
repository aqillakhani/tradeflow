import { createRouter } from "../trpc";
import { tenantRouter } from "./tenant";
import { userRouter } from "./user";
import { customerRouter } from "./customer";
import { equipmentRouter } from "./equipment";
import { priceBookRouter } from "./pricebook";
import { jobRouter } from "./job";
import { dispatchRouter } from "./dispatch";
import { estimateRouter } from "./estimate";
import { invoiceRouter } from "./invoice";
import { leadRouter } from "./lead";
import { agreementRouter } from "./agreement";
import { communicationRouter } from "./communication";
import { workflowRouter } from "./workflow";
import { reportsRouter } from "./reports";
import { adminRouter } from "./admin";

export const appRouter = createRouter({
  tenant: tenantRouter,
  user: userRouter,
  customer: customerRouter,
  equipment: equipmentRouter,
  pricebook: priceBookRouter,
  job: jobRouter,
  dispatch: dispatchRouter,
  estimate: estimateRouter,
  invoice: invoiceRouter,
  lead: leadRouter,
  agreement: agreementRouter,
  communication: communicationRouter,
  workflow: workflowRouter,
  reports: reportsRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
