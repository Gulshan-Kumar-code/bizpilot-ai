# BizPilot AI — "Your AI Employee for Small Businesses"

All 10 original phases, a full UI/UX redesign, and three additional features beyond the
original scope: a public customer-facing storefront, real email delivery, and CSV bulk
product import.

## New since the last handoff

### Public storefront (`/store/:businessSlug`)
The single biggest functional gap before this: there was no way for an actual customer to
browse and order — everything was owner/employee-only. Now every business gets a public,
unauthenticated storefront:
- Product grid, search, cart, and checkout — no login required for the customer
- Checkout reuses the **exact same** `order.service.create()` the authenticated dashboard
  uses — same atomic stock deduction, same tax/delivery calculation, same inventory audit
  trail. A storefront order is not a separate, less-safe code path
- Returning customers are matched by phone number within that business, so they don't get a
  duplicate customer record every time they order
- **Honest limitation**: order creation is unauthenticated by nature (that's what "public
  storefront" means), so it's protected only by a strict rate limit (5 orders/minute per IP),
  not a CAPTCHA or similar. Fine for demoing and early real usage; revisit if it ever sees
  abuse at scale
- Find your store's link on the Dashboard page ("View your public storefront →")

### Real email delivery (Resend)
Invitations and password resets now send actual emails when `RESEND_API_KEY` is configured
(free tier: 100 emails/day). Without it, both features still work exactly as before — a
link is logged to the server console instead. Get a key at https://resend.com.

### CSV bulk product import
Products → **Import CSV**. Expected columns: `name, sku, barcode, price, discountPct, stock,
minStock, category, description, tags` (tags semicolon-separated, e.g. `summer;cotton`).
Invalid rows (missing name, bad price, duplicate SKU) are skipped individually with a
reason — one bad row doesn't fail the whole import. Categories are created automatically if
they don't already exist. Limited to 1000 rows per file.

## The redesign (from the previous handoff)

- Persistent sidebar + topbar shell for every business page, plus a floating "Ask your
  employee" launcher visible everywhere (previously the AI chat lived on its own page you had
  to know to find)
- A real dashboard homepage with KPIs, recent orders, and low-stock alerts
- A distinct visual identity — warm charcoal background, a muted gold accent, `Sora` /
  `Inter` / `IBM Plex Mono` type — instead of a generic dark-mode SaaS look

## Running locally

```bash
docker compose up -d          # Postgres (pgvector-enabled image) + Redis
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp .env.example .env
# Set JWT secrets, OPENAI_API_KEY, CLOUDINARY_*, and optionally RESEND_API_KEY.
npm run prisma:migrate
npm run dev:api
npm run dev:web
npm run dev:worker
```

## Running tests

```bash
npm run test:api
npm run audit
```

## Full setup reference

- **Google login**: OAuth Client ID at https://console.cloud.google.com/apis/credentials
- **Cloudinary** (images + documents): https://cloudinary.com
- **OpenAI** (AI agent + document embeddings): https://platform.openai.com/api-keys
- **Resend** (real email, optional): https://resend.com
- **Sentry** (error tracking, optional): https://sentry.io

## Deploying to production (unchanged from before, still available)

- **Database**: Neon (Postgres, supports the `vector` extension) — https://neon.tech
- **API + worker**: Railway, two services pointed at `apps/api/Dockerfile` and
  `apps/api/Dockerfile.worker` respectively (see `railway.json` / `railway.worker.json`)
- **Frontend**: Vercel, root directory `apps/web` (see `apps/web/vercel.json`)
- **Auto-deploy on push to `main`**: set `VERCEL_TOKEN`/`RAILWAY_TOKEN` secrets and
  `VERCEL_ORG_ID`/`VERCEL_PROJECT_ID`/`RAILWAY_PROJECT_ID` variables in the GitHub repo
  settings — `.github/workflows/deploy.yml` runs the full test suite first and only deploys
  if those are configured, so it's safe to leave in the repo before you've set up hosting

## What's still genuinely missing, if you want to keep going

- WhatsApp integration (your original problem statement's #1 real-world pain point)
- Payment processing (Stripe) — the storefront takes orders but not payments yet
- Discount codes / coupons at checkout (currently only a flat per-order discount, dashboard-side)
- Proactive AI summaries (a daily "here's what happened" message instead of only reactive chat)
- Barcode scanning via camera (currently a text field only)
- A deployed, live instance — everything above still runs locally only

## Test coverage added this round

`storefront-and-import.test.ts` — public storefront tenant scoping (inactive products never
appear, 404 for unknown slugs), unauthenticated order creation with real stock deduction, and
CSV import's per-row validation (valid rows succeed, invalid/duplicate rows are individually
skipped with a reason).



