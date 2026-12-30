# IRIS

[![CI](https://github.com/ahmedabbas52233-a11y/iris-ecommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmedabbas52233-a11y/iris-ecommerce/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/node-20.x-339933?logo=node.js&logoColor=white)](#tech-stack)
[![React](https://img.shields.io/badge/react-18.x-61DAFB?logo=react&logoColor=white)](#tech-stack)
[![PostgreSQL](https://img.shields.io/badge/postgresql-16-4169E1?logo=postgresql&logoColor=white)](#tech-stack)

An e-commerce store for a made-up lawn and ready-to-wear clothing brand,
"IRIS". I built all of it: the database schema, the API, checkout, the
admin panel and the React front end. The main thing I wanted to get right
is **what happens in the database when two people try to buy the last unit
of something at the same time.**

The 29 backend tests pass against a real Postgres database, both
`npm run lint` commands are clean, the front end builds, and the Docker
setup runs the full stack (see below).

---

## Table of contents

- [Why this project exists](#why-this-project-exists)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture & design decisions](#architecture--design-decisions)
- [Getting started](#getting-started)
  - [Option A: Docker](#option-a-docker)
  - [Option B: manual setup](#option-b-manual-setup)
- [API reference](#api-reference)
- [Testing](#testing)
- [Project structure](#project-structure)
- [What's deliberately not built](#whats-deliberately-not-built)
- [Bugs I hit while building this](#bugs-i-hit-while-building-this-and-what-they-taught-me)
- [Roadmap](#roadmap)
- [License](#license)

---

## Why this project exists

Most shop tutorials stop at "add to cart" and "place order". They skip
what happens when stock runs out during checkout, when a client sends its
own price, or when an order has to move through several statuses. Those are
the parts that break in real shops, so I spent most of my time on them. The
front end is there to give that backend a usable UI.

## Features

**Storefront**
- Category browsing (Unstitched / Stitched / Ready to Wear / Essentials) with price-range filtering and pagination
- Full-text-ish product search (`ILIKE`, case-insensitive) with its own results page
- Product detail with size selection, per-size stock awareness ("only 3 left"), and out-of-stock sizes visibly disabled
- Server-side cart tied to a real account, not `localStorage`: refresh, log in on another device, it's still there
- Checkout with shipping-address capture, free-shipping threshold, and a real order confirmation page
- Order history on the account page

**Admin**
- Dashboard: total orders, revenue, pending-order count, low-stock report
- Product management: create products with multiple size/stock variants and images, edit stock per size inline, view inactive products and reactivate them
- Order management: move orders through their lifecycle (`pending → processing → shipped → delivered`, or `→ cancelled`), with illegal transitions rejected server-side

**Cutting across both**
- JWT auth with role-based access (customer/admin)
- Toast notifications, mobile-responsive nav with a working hamburger menu and search, skeleton loaders, an error boundary
- Auto-logout with an explanation if your token expires mid-session, instead of a silently broken UI
- Rate limiting (tighter on auth endpoints specifically, to blunt credential-stuffing)
- Security headers via Helmet, gzip compression, structured request logging

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite + React Router + Tailwind | Fast dev loop, no framework magic hiding what the code does |
| Backend | Node.js + Express | Plain, explicit, easy to reason about at 2am when something's on fire |
| Database | PostgreSQL | Real constraints (FKs, `CHECK`, row locking) that a schemaless DB won't give you for free |
| DB access | `pg` (no ORM) | Every query is SQL you can read and `EXPLAIN`, not a generated black box |
| Auth | JWT + bcrypt | Stateless, simple to reason about for a project this size |
| Testing | Node's built-in `node:test` + `supertest` | Zero extra test-framework dependency; it's already in the runtime |
| Containerization | Docker + Docker Compose | One-command spin-up of the full stack |
| CI | GitHub Actions | Lint + test on every push, against a real Postgres service container |

## Architecture & design decisions

The main design choices:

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
  a price. One test submits a fake `priceCents` in the checkout payload and
  confirms it's silently ignored.
- **Order items are a price/name snapshot**, deliberately not a foreign key
  to `products`. A product's price changing next season must not rewrite
  history for orders already placed.
- **Products are soft-deleted (`is_active = false`), not hard-deleted.**
  `order_items.variant_id` has no `ON DELETE` action on purpose: the
  database itself refuses to let you hard-delete a variant that has order
  history. The API tries a hard delete only if `?hard=true` is passed, and
  a real FK violation from Postgres gets turned into a clean 409 with an
  explanation, not a stack trace.
- **Order status is a small state machine**, not a free-text field. See
  `ALLOWED_TRANSITIONS` in `backend/src/routes/admin.routes.js`: you
  cannot skip from `pending` straight to `delivered`, and you cannot cancel
  something that's already shipped.
- **Login/register return the same generic "Invalid email or password"**
  whether the account doesn't exist or the password is wrong, so the API
  doesn't leak which accounts exist.
- **Auth endpoints are rate-limited separately and more strictly** than the
  rest of the API (20 requests / 15 min vs. 300), to slow down
  password-guessing scripts without affecting normal browsing.
- **The Express app (`app.js`) and the process bootstrap (`server.js`) are
  separate modules** specifically so the test suite can import a fully
  configured app and drive it with `supertest` without ever binding a port.
- **The frontend auto-logs-out on any 401** from an authenticated request
  (not just a failed login): a token that expires mid-session doesn't leave
  the UI stuck showing a "logged in" state against a server that's already
  rejecting it.

## Getting started

### Option A: Docker

```bash
docker compose up --build
```

This brings up Postgres, runs migrations and the seed script automatically
on the backend container's first boot, and serves the frontend on
**http://localhost:5173** (backend API on **http://localhost:4000**).
Seeded admin login: `admin@iris.test` / `Admin1234!`.

Tested with Docker Desktop on Windows (WSL 2): the database starts and
passes its health check, the backend runs migrations and the seed, and you
can sign in, browse products and add to cart at http://localhost:5173.

> **On Windows:** if you already run PostgreSQL locally, stop it first or
> port 5432 will clash. The backend image strips Windows line endings from
> its start script, and `.gitattributes` keeps them out of the repo, so a
> Windows clone starts without changes.

### Option B: manual setup

**1. Database**

```bash
sudo -u postgres psql -c "CREATE USER iris_app WITH PASSWORD 'devpass';"
sudo -u postgres psql -c "CREATE DATABASE iris_store OWNER iris_app;"
cd backend
cp .env.example .env    # edit PGPASSWORD / JWT_SECRET to match what you just created
npm install
npm run migrate           # applies schema.sql
```

**2. Backend**

```bash
npm run seed               # creates categories, 5 sample products, and an admin user
npm run dev                 # http://localhost:4000
```

Seeded admin login: `admin@iris.test` / `Admin1234!`

**3. Frontend**

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

If your backend isn't on `http://localhost:4000`, set `VITE_API_URL` in a
`frontend/.env` file.

## API reference

All routes are prefixed with `/api`. Auth routes marked 🔒 require a
`Authorization: Bearer <token>` header; 🔒👑 requires an admin role.

| Method | Route | Description |
|---|---|---|
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Log in, get a JWT |
| `GET` | `/auth/me` 🔒 | Current user profile |
| `GET` | `/categories` | List categories |
| `POST` `/PUT` `/DELETE` | `/categories` 🔒👑 | Manage categories |
| `GET` | `/products` | List products: supports `?category=`, `?q=`, `?minPrice=`, `?maxPrice=`, `?page=`, `?limit=` |
| `GET` | `/products/:slug` | Product detail with images and size/stock variants |
| `POST` | `/products` 🔒👑 | Create a product with variants and images |
| `PUT` | `/products/:id` 🔒👑 | Update a product |
| `PUT` | `/products/variants/:variantId/stock` 🔒👑 | Update stock for one size |
| `DELETE` | `/products/:id` 🔒👑 | Soft-delete (`?hard=true` attempts a real delete, rejected if order history exists) |
| `GET` `/POST` `/PUT` `/DELETE` | `/cart` 🔒 | View/add/update/remove cart items |
| `POST` | `/orders/checkout` 🔒 | Place an order (the transactional stock-locking logic lives here) |
| `GET` | `/orders` 🔒 | Your order history |
| `GET` | `/orders/:id` 🔒 | Order detail |
| `GET` | `/admin/products` 🔒👑 | List all products, including inactive products |
| `PUT` | `/admin/products/:id/reactivate` 🔒👑 | Reactivate an inactive product |
| `GET` | `/admin/stats` 🔒👑 | Dashboard numbers + low-stock report |
| `GET` | `/admin/orders` 🔒👑 | All orders, optional `?status=` filter |
| `PUT` | `/admin/orders/:id/status` 🔒👑 | Move an order through its state machine |
| `POST` | `/newsletter` | Subscribe an email |
| `GET` | `/health` | Liveness + DB connectivity check |

## Testing

```bash
cd backend
sudo -u postgres psql -c "CREATE DATABASE iris_store_test OWNER iris_app;"
cp .env.example .env.test    # then point PGDATABASE at iris_store_test
cp .env.test .env             # test runner reads .env via dotenv
npm test
```

29 tests, run one file at a time (`--test-concurrency=1`) because every test file
shares one physical test database and a `TRUNCATE` from one file racing
against fixtures being set up in another causes random failures. I found this by
running the suite in parallel first. `resetDatabase()` in `tests/helpers.js` refuses to run unless
`PGDATABASE` contains the string `test`, specifically so a misconfigured
`.env` can't `TRUNCATE` a real database by accident.

What the tests cover:
- Auth: registration validation, duplicate emails, generic invalid-credentials messaging, token rejection
- Cart: stock clamping on add and on update
- Checkout: empty-cart rejection, server-side price computation, stock decrement + cart clearing, **the concurrent-checkout stock race**
- Admin: role enforcement, the full legal order-status lifecycle, illegal-transition rejection
- Products: category/price/search filtering, pagination, non-admin write rejection, soft delete vs. the FK-constraint-blocked hard delete

```bash
npm run lint     # backend
cd ../frontend && npm run lint   # frontend
```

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
      admin.routes.js        -- order state machine + dashboard stats + product reactivation
      newsletter.routes.js
    utils/
      AppError.js
      validate.js
    tests/
      helpers.js             -- resetDatabase() / fixture builders, refuses to run against a non-test DB
      auth.test.js
      checkout.test.js        -- includes the concurrent-checkout stock race test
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

## What's deliberately not built

These are left out on purpose:

- **No payment gateway**: checkout is "cash on delivery," there's no
  Stripe/card flow. Adding one is a project of its own, and I
  didn't want to add a fake one.
- **No guest cart / cart merge-on-login**: cart is server-side and
  requires an account. Most real stores support guest carts; this one
  doesn't yet.
- **No image upload**: product images are stored as URLs (seed data uses
  `picsum.photos` placeholders). A real store needs S3/Cloudinary-style
  upload handling.
- **No email sending** (order confirmations, password reset).
- **No server-side rendering**, so the static content pages
  (`/pages/:slug`, `/policies/:slug`) get their `<title>` set client-side
  via `usePageTitle`: fine for this project, not something I'd ship for a
  page that needs to rank in search.

## Bugs I hit while building this (and what they taught me)

All of these only showed up when I ran the code against a real database:

1. **`LEAST($3, $4)` inside an `INSERT ... VALUES`** failed with
   `column "quantity" is of type integer but expression is of type text`,
   because untyped query parameters inside `LEAST()` defeat Postgres's type
   inference. Fixed with explicit `::int` casts in
   `backend/src/routes/cart.routes.js`.
2. **Running the test suite with the default (parallel) test runner
   concurrency produced random, unrelated-looking failures**: a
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
   by reading the failure output instead of assuming a red test means the
   app is broken. Sometimes the test is wrong.

## Roadmap

What I'd build next, roughly in order:

- [ ] Guest cart with merge-on-login
- [ ] Real payment integration (Stripe test mode)
- [ ] Image upload instead of URL-only product images
- [ ] Email on order placement / status change
- [x] Admin view for deactivated products with reactivation support
- [ ] Deploy a live demo (Render/Railway + Vercel) and link it here

## Contributing

Issues and pull requests are welcome. To get started:

1. Fork the repo and create a branch from `main`.
2. Follow the setup steps above and make sure the tests pass.
3. Open a pull request that explains what you changed and why.

Not sure where to start? Open an issue describing what you would like to work on and I will help you scope it.

## License

MIT: see [LICENSE](./LICENSE).
