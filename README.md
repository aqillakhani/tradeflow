# TradeFlow

A modern field-service CRM for HVAC and trades businesses — manage jobs, dispatch, customers, estimates, invoices, leads, service agreements, and communications in one place.

Built with **Next.js** (App Router), **tRPC**, **Prisma**, and **Clerk**.

## Features

- **Jobs & Dispatch** — schedule jobs, drag-and-drop dispatch board, technician assignment
- **Customers** — customer records, sites, contacts, and service history
- **Estimates & Invoices** — build estimates, convert to invoices, PDF generation, payments
- **Price Book** — reusable services, materials, and bundles
- **Leads** — intake and pipeline tracking
- **Service Agreements** — recurring maintenance plans
- **Communications** — email/SMS log, templates, and per-customer timeline
- **Reports** — revenue, jobs, and operational dashboards
- **Admin** — users, roles, and platform settings
- Responsive, mobile-friendly UI

## Tech Stack

| Layer       | Tech                                                        |
| ----------- | ----------------------------------------------------------- |
| Framework   | Next.js 16 (App Router), React 19                           |
| API         | tRPC 11 + TanStack Query                                    |
| Database    | PostgreSQL via Prisma 7 (`@prisma/adapter-pg`)              |
| Auth        | Clerk                                                       |
| UI          | Tailwind CSS 4, shadcn/ui, Lucide, Recharts                 |
| Validation  | Zod + React Hook Form                                       |
| Testing     | Playwright (E2E)                                            |

Integrations are scaffolded for Stripe, Resend (email), Twilio (SMS), Google Maps, QuickBooks, and OpenAI.

## Getting Started

### Prerequisites

- Node.js 20+
- A PostgreSQL database (e.g. [Neon](https://neon.tech))
- A [Clerk](https://clerk.com) application

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in your own keys in .env.local

# 3. Push the schema to your database
npx prisma db push
npx prisma generate

# 4. (optional) Seed demo data
npx tsx scripts/seed-demo.ts

# 5. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Testing

End-to-end tests run with Playwright:

```bash
npx playwright test
```

Test auth uses a Clerk sign-in token — set `CLERK_SECRET_KEY` and `E2E_CLERK_USER_ID` in `.env.local` (see [.env.example](.env.example)).

## Environment Variables

See [.env.example](.env.example) for the full list. **Never commit real secrets** — `.env` and `.env.local` are gitignored.

## License

© Aqil Lakhani. All rights reserved.
