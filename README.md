# AMT SaaS

AMT SaaS (product name: AssetLane) is a multi-tenant asset management application built with Next.js, Prisma, PostgreSQL, and Clerk. It supports tenant-scoped asset tracking, category-driven custom fields, assignment history, QR and barcode workflows, bulk import and export, private image uploads, maintenance scheduling, notifications, and audit activity.

## Current Scope

Implemented today:

- multi-tenant tenant routing with `/t/[slug]`
- Clerk authentication and database-backed user sync
- self-serve onboarding and email invitations
- superadmin tenant management
- asset CRUD with category-based custom fields
- assignment and return flows with history records
- QR code generation and camera scanning
- CSV import, export, and bulk asset actions
- private asset image uploads with local storage or Vercel Blob
- PDF documents per asset (calibration certificates, service reports, invoices, manuals), private like images, and attachable when completing a maintenance job
- maintenance schedules and maintenance jobs
- in-app notifications plus a daily email digest, run by a Vercel Cron job
- tenant dashboard analytics and recent activity
- audit logging and soft delete via `archivedAt`
- a companion Expo mobile app in the separate `amt-mobile` repository
- starter categories for every new workspace, plus load/remove sample data on an empty dashboard
- public privacy, terms and contact pages (privacy and terms are drafts until `LEGAL_PAGES_REVIEWED` in `src/lib/site.ts` is set)

Still planned:

- billing and subscriptions (the `Plan` enum exists but enforces nothing)
- reports and depreciation
- rate limiting on public sign-up
- tests at the API-route layer (existing tests are library-level)

## Stack

- Next.js 16 App Router
- React 19
- TypeScript 5
- PostgreSQL
- Prisma ORM
- Clerk authentication
- Tailwind CSS 4
- shadcn/ui
- Vercel Blob or local filesystem storage

## Local Setup

### Requirements

- Node.js 20.9+ (required by `sharp` 0.35)
- npm
- PostgreSQL
- Clerk application credentials

### Steps

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

3. Fill in the required values in `.env`.

4. Apply database migrations:

   ```bash
   npx prisma migrate dev
   ```

5. Optionally seed a superadmin user:

   ```bash
   npx prisma db seed
   ```

6. Start the app:

   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

`src/lib/env.ts` validates these at startup and throws if any required value is missing or malformed, so the app will not boot with an incomplete `.env`. See `.env.example` for the template.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk frontend key |
| `CLERK_SECRET_KEY` | Yes | Clerk backend key |
| `CRON_SECRET` | Yes | Bearer token for `/api/cron/*`; minimum 16 characters. Vercel Cron sends it automatically |
| `MAIL_TRANSPORT` | Yes | `mailpit` for local SMTP, `resend` for staging and production |
| `MAIL_FROM` | Yes | Sender address for all outbound mail |
| `SMTP_HOST` | When `MAIL_TRANSPORT=mailpit` | Local mail server host |
| `SMTP_PORT` | When `MAIL_TRANSPORT=mailpit` | Local mail server port |
| `RESEND_API_KEY` | When `MAIL_TRANSPORT=resend` | Resend API key |
| `CLERK_WEBHOOK_SECRET` | For webhook sync | Clerk webhook verification |
| `NEXT_PUBLIC_APP_URL` | No | Base URL used in invitation and digest email links; defaults to `http://localhost:3000` |
| `BLOB_STORE_ID` | No | Selects Vercel Blob storage. Injected by Vercel when a Blob store is connected |
| `BLOB_READ_WRITE_TOKEN` | No | Only needed to reach the Blob store from outside Vercel; on Vercel the SDK uses a short-lived OIDC token |
| `EMAIL_OVERRIDE_TO` | No | Staging safety valve: collapses every outbound recipient list to this one address |
| `SUPERADMIN_CLERK_ID` | No | Seed value only |
| `SUPERADMIN_EMAIL` | No | Seed value only |

Storage provider selection keys off `BLOB_STORE_ID`, not `BLOB_READ_WRITE_TOKEN`. If it is unset, image uploads fall back to the local `storage/uploads/` directory.

## Common Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run test              # unit tests
npm run test:integration  # integration tests (needs a database)
npm run test:all
npm run build
npx prisma migrate dev
npx prisma studio
npx prisma db seed
```

## Architecture Notes

### Tenant Routing

- Tenant workspaces live under `/t/[slug]`.
- Superadmins can access any tenant.
- Non-superadmins are restricted to their own tenant.

### Role Hierarchy

- `USER`
- `MANAGER`
- `ADMIN`
- `SUPER_ADMIN`

Asset write operations are currently hardened around `MANAGER+` access.

### Asset Lifecycle

- Active assets use statuses like `AVAILABLE`, `ASSIGNED`, and `MAINTENANCE`.
- Deleting an asset performs a soft delete by setting `archivedAt` and moving status to `RETIRED`.
- Archived assets stay in the database along with their activity, assignments, and image records.

### Assignments

- Current assignee is stored on the asset for quick reads.
- Assignment history is tracked in `AssetAssignment`.
- Single-asset actions, scan flows, and bulk actions now use the same assignment rules and audit behavior.

### Storage

- Local development defaults to filesystem storage under `storage/uploads/`.
- Staging and production switch to Vercel Blob when `BLOB_STORE_ID` is present.
- Uploads are private: images are served through `/api/images/[imageId]`, which checks tenant ownership before returning bytes. File type is verified from the file's own leading bytes, not the uploader's declared MIME type.

### Notifications

- Overdue-maintenance and warranty-expiry scans run once a day via a Vercel Cron job registered in `vercel.json` (`0 13 * * *`).
- The endpoint is `/api/cron/notifications/daily`, guarded by a `CRON_SECRET` bearer token.
- Cron jobs never run on preview deployments; the endpoint can be called by hand there.

## Quality And Verification

- `npm run lint` is expected to pass.
- `npm run typecheck` is expected to pass.
- `npm run test` runs the unit suite. Coverage is library-level; there are no API-route-layer tests yet.
- `npm run build` is the only check that enforces the Next.js client/server boundary — typecheck and tests do not.

## Project Documentation

- Implementation notes live under `PRD/project_implementation/`.
- Start with `PRD/project_implementation/project.md` for the current summary.
- Module-specific docs cover foundation, auth, superadmin, assets, barcode flows, bulk operations, validation, audit, dashboard, notifications, and private image storage.
- `graphify-out/GRAPH_REPORT.md` holds a generated map of the codebase; regenerate it with `graphify update .` after changes.
