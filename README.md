# IRIS — a lawn/ready-to-wear storefront (assignment build)

[![CI](https://github.com/YOUR_USERNAME/iris-store/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/iris-store/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

A full-stack e-commerce clone in the spirit of a Pakistani lawn/RTW fashion
store — announcement bar, category navigation, hero banners, product
listing/detail, search, cart, checkout, and an admin panel — built as an
original project (own brand name, copy, and placeholder imagery), not a
copy of any real company's site or assets.

**Stack:** React (Vite) + Node/Express + PostgreSQL. No ORM — plain
parameterized SQL via `pg`, so every query is visible and auditable.

## Quickest way to run it: Docker

```bash
docker compose up --build
```

This brings up Postgres, runs migrations and the seed script automatically
on the backend container's first boot, and serves the frontend on
**http://localhost:5173** (backend API on **http://localhost:4000**).
Seeded admin login: `admin@iris.test` / `Admin1234!`.

> **Honest caveat:** the Docker/Compose setup was written and reviewed
> carefully (multi-stage builds, healthchecks, a migration entrypoint that's
> safe to re-run) but this environment couldn't actually pull Docker images
> or run `docker compose` to verify it end-to-end. Everything else in this
> README — the backend, the tests, the frontend build — genuinely was run
> and its output is what's described below. Treat the Docker layer as
> reviewed-but-unverified until you've run it once yourself.

## Why it's built this way (things a reviewer will likely ask about)

- **Stock lives on the variant, not the product.** "In stock" is a
  per-size fact. `product_variants.stock_quantity` is the single source of
  truth; nothing else duplicates it.
- **Checkout takes a row lock (`FOR UPDATE`) on the cart's variants and
  re-checks stock inside the transaction**, so two customers (or two tabs)
  racing for the last unit of something can't both succeed. There's an
  automated test for exactly this (`checkout.test.js`) that fires two
  concurrent checkout requests at one unit of stock and asserts exactly one
  succeeds and stock never goes negative.
- **Order totals are computed server-side from the database, never from
  the client.** The client sends variant IDs and quantities; it never sends
  a price. `checkout.test.js` includes a test that submits a fake
  `priceCents` in the checkout payload and confirms it's silently ignored.
- **Order items are a price/name snapshot**, deliberately not a foreign key
  to `products`. A product's price changing next season must not rewrite
  history for orders already placed.
- **Products are soft-deleted (`is_active = false`), not hard-deleted.**
  `order_items.variant_id` has no `ON DELETE` action on purpose — the
  database itself refuses to let you hard-delete a variant that has order
  history. The API tries a hard delete only if `?hard=true` is passed, and
  a real FK violation from Postgres gets turned into a clean 409 with an
  explanation, not a stack trace.
- **Order status is a small state machine**, not a free-text field. See
  `ALLOWED_TRANSITIONS` in `backend/src/routes/admin.routes.js` — you
  cannot skip from `pending` straight to `delivered`, and you cannot cancel
  something that's already shipped.
- **Login/register return the same generic "Invalid email or password"**
  whether the account doesn't exist or the password is wrong, so the API
  doesn't leak which accounts exist.
- **Auth endpoints are rate-limited separately and more strictly** than the
  rest of the API (20 requests / 15 min vs. 300), specifically to blunt
  password-guessing scripts rather than legitimate browsing traffic.
- **The Express app (`app.js`) and the process bootstrap (`server.js`) are
  separate modules** specifically so the test suite can import a fully
  configured app and drive it with `supertest` without ever binding a port.
- **The frontend auto-logs-out on any 401** from an authenticated request
  (not just a failed login) — a token that expires mid-session doesn't leave
  the UI stuck showing a "logged in" state against a server that's already
  rejecting it.

## What's deliberately out of scope

- No payment gateway — checkout is "cash on delivery," there's no Stripe/
  card flow. Adding one is a real project on its own; wiring up a fake one
  would be exactly the kind of hollow code this build is trying to avoid.
- No guest cart / cart merge-on-login — cart is server-side and requires an
  account. Worth mentioning if asked, since most real stores do support
  guest carts.
- No image upload — product images are stored as URLs (seed data uses
  `picsum.photos` placeholders). A real store would need S3/Cloudinary-style
  upload handling.
- No email sending (order confirmations, password reset).
- Admin product listing reuses the public listing endpoint, so it only
  shows active products — there's no "view deactivated products" screen.
- No server-side rendering, so the static content pages
  (`/pages/:slug`, `/policies/:slug`) get their `<title>` set client-side
  via `usePageTitle` — fine for this project, not something you'd ship for
  a page that needs to rank in search.

## Project structure

```
backend/
  schema.sql            -- CREATE TABLE IF NOT EXISTS everywhere; safe to re-run
  docker-entrypoint.sh   -- migrate -> seed -> start, used by the Docker image
  Dockerfile
  src/
    app.js               -- express app assembly (security headers, rate limits, routes)
    server.js             -- binds the port, graceful shutdown on SIGTERM/SIGINT
    config.js             -- validates required env vars at boot, fails fast with a clear message
    db.js                 -- pg pool + withTransaction() helper
    migrate.js             -- applies schema.sql (idempotent)
    seed.js                -- categories, sample products, admin user (idempotent)
    middleware/
      auth.js               -- JWT verification, role check
      errorHandler.js       -- maps AppError + Postgres error codes to HTTP responses
    routes/
      auth.routes.js
      categories.routes.js
      products.routes.js
      cart.routes.js
      orders.routes.js      -- checkout transaction lives here
      admin.routes.js        -- order state machine + dashboard stats
      newsletter.routes.js
    utils/
      AppError.js
      validate.js
    tests/
      helpers.js             -- resetDatabase() / fixture builders, refuses to run against a non-test DB
      auth.test.js
      checkout.test.js       -- includes the concurrent-checkout stock race test
      admin.test.js
      products.test.js

frontend/
  Dockerfile               -- multi-stage build, served by nginx
  nginx.conf                -- SPA fallback routing + gzip
  src/
    context/                 -- AuthContext, CartContext, ToastContext
    components/               -- Navbar (mobile menu + search), Footer, ProductCard,
                                  CartDrawer, NewsletterModal, ErrorBoundary, skeletons/
    content/staticPages.js     -- copy for the About/Careers/Policies pages
    pages/                      -- Home, Collection, ProductDetail, Search, Login, Register,
                                   Account, Checkout, OrderDetail, StaticPage
    pages/admin/                -- Dashboard, Products, Orders

.github/workflows/ci.yml   -- lints + tests backend (against a real Postgres service
                               container) and lints + builds frontend, on every push/PR
docker-compose.yml
```

## Setup (without Docker)

### 1. Database

```bash
sudo -u postgres psql -c "CREATE USER iris_app WITH PASSWORD 'devpass';"
sudo -u postgres psql -c "CREATE DATABASE iris_store OWNER iris_app;"
cd backend
cp .env.example .env    # edit PGPASSWORD / JWT_SECRET to match what you just created
npm run migrate           # applies schema.sql
```

### 2. Backend

```bash
cd backend
npm install
npm run seed               # creates categories, 5 sample products, and an admin user
npm run dev                 # http://localhost:4000
```

Seeded admin login: `admin@iris.test` / `Admin1234!`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

If your backend isn't on `http://localhost:4000`, set `VITE_API_URL` in a
`frontend/.env` file.

## Testing

```bash
cd backend
sudo -u postgres psql -c "CREATE DATABASE iris_store_test OWNER iris_app;"
cp .env.example .env.test    # then point PGDATABASE at iris_store_test
cp .env.test .env             # test runner reads .env via dotenv
npm test
```

25 tests, run serially (`--test-concurrency=1`) because every test file
shares one physical test database and a `TRUNCATE` from one file racing
against fixtures being set up in another produces exactly the kind of
flaky, hard-to-explain failure you'd expect — this was caught by actually
running the suite in parallel first and seeing it happen, not guessed at
upfront. `resetDatabase()` in `tests/helpers.js` refuses to run unless
`PGDATABASE` contains the string `test`, specifically so a misconfigured
`.env` can't `TRUNCATE` a real database.

Coverage (via `node --test --experimental-test-coverage`) sits around 70%
line coverage on `src/`, concentrated on the routes with actual business
logic (cart, orders, admin) rather than boilerplate.

```bash
npm run lint     # backend
cd ../frontend && npm run lint   # frontend
```

## Trying to break it (things worth actually testing)

- Add a quantity larger than stock to your cart → it clamps to what's
  available instead of accepting the overshoot.
- Register with a 5-character password → rejected with a real validation
  message, not a generic 500.
- Log in as a non-admin and hit `/admin` → redirected; hit `/api/admin/stats`
  directly with a customer's token → `403`.
- As admin, try to mark a `pending` order `delivered` directly → rejected,
  with the actual list of legal next states in the error message.
- Place an order, then try to hard-delete one of its product variants →
  Postgres's foreign key constraint blocks it, and the API returns a 409
  explaining why, instead of a raw database error.
- Hit `/api/auth/login` with the wrong password 21 times in a row → the
  21st request gets `429`, not another `401`.
- Let your JWT expire (or edit it) and hit any authenticated page → you're
  logged out automatically with a toast, not left staring at a broken UI.

## Bugs this project actually hit during development

Worth knowing about, because they're the kind of thing worth being able to
explain if asked, and none of them would have surfaced without actually
running the code against a real database:

1. **`LEAST($3, $4)` inside an `INSERT ... VALUES`** failed with
   `column "quantity" is of type integer but expression is of type text`,
   because untyped query parameters inside `LEAST()` defeat Postgres's type
   inference. Fixed with explicit `::int` casts in
   `backend/src/routes/cart.routes.js`.
2. **Running the test suite with the default (parallel) test runner
   concurrency produced random, unrelated-looking failures** — a
   `403`-expecting test would get `401`, a `409`-expecting test would get
   `204`. The actual cause was two test files' `beforeEach` hooks
   `TRUNCATE`-ing the same shared test database at the same time, wiping
   fixtures another file's test was mid-way through using. Fixed by forcing
   `--test-concurrency=1` since everything points at one physical database.
3. **Two of my own tests were subtly wrong, not the app**: one used a
   1-character name (`'C'`) against a validator that correctly requires 2+
   characters, and one used a 1-character `fullName` at checkout, which
   made checkout `422` silently, so a later assertion about order history
   was testing against an order that was never created. Both were caught
   by actually reading the failure output rather than assuming a red test
   means the application is broken — sometimes the test is.
