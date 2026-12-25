# Jubelio Omni — Fullstack Engineer Project

A small web app that imports products from [DummyJSON](https://dummyjson.com/docs)
into PostgreSQL and manages products and their stock adjustments.

- **`backend/`** — REST API: Node.js, Fastify, pg-promise (raw SQL, no ORM), PostgreSQL, TypeScript
- **`frontend/`** — UI: Next.js (App Router), Zustand, Tailwind CSS, TypeScript

```
jubelio/
├── backend/     # Fastify API on http://localhost:3001
└── frontend/    # Next.js UI on http://localhost:3000
```

---

## Prerequisites

- **Node.js >= 22** (backend uses the built-in `process.loadEnvFile`)
- **PostgreSQL >= 14** running locally

## Quick start

### 1. Database

```bash
createdb jubelio                 # or: psql -c "CREATE DATABASE jubelio"
```

### 2. Backend → http://localhost:3001

```bash
cd backend
npm install
cp .env.example .env             # edit DATABASE_URL to match your Postgres
npm run migrate                  # creates the tables
npm run dev                      # or: npm start
```

Health check: `GET http://localhost:3001/health` → `{ "status": "ok" }`.

### 3. Frontend → http://localhost:3000

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000**. The frontend talks to the backend at
`http://localhost:3001` by default; override with `NEXT_PUBLIC_API_URL` in
`frontend/.env.local` if needed.

### 4. Load the catalog

Click **Import from DummyJSON** on the Products page, or:

```bash
curl -X POST http://localhost:3001/products/import
# -> { "total": 194, "imported": 194, "skipped": 0 }
```

> **Ports:** backend `3001`, frontend `3000`. If you change the backend port,
> update `NEXT_PUBLIC_API_URL` and the backend `CORS_ORIGIN` accordingly.

---

## Environment variables

### Backend (`backend/.env`)

| Variable       | Default                                               | Description                     |
| -------------- | ----------------------------------------------------- | ------------------------------- |
| `PORT`         | `3001`                                                | HTTP port                       |
| `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/jubelio` | PostgreSQL connection string    |
| `DUMMYJSON_URL`| `https://dummyjson.com`                               | Import source base URL          |
| `CORS_ORIGIN`  | `http://localhost:3000`                               | Allowed browser origin; `*` all |

### Frontend (`frontend/.env.local`, optional)

| Variable              | Default                 | Description      |
| --------------------- | ----------------------- | ---------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Backend base URL |

---

## Scripts

**Backend**

| Script            | Description                               |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Start in watch mode                       |
| `npm start`       | Start once                                |
| `npm run migrate` | Apply pending SQL migrations (idempotent) |

**Frontend**

| Script          | Description               |
| --------------- | ------------------------- |
| `npm run dev`   | Start the Next.js dev server |
| `npm run build` | Production build          |
| `npm start`     | Serve the production build |
| `npm run lint`  | Lint                      |

---

## Backend

### Architecture

Request flow: **route → service → repository**.

```
backend/src/
├── server.ts          # entry point — builds the app and listens
├── app.ts             # Fastify instance, CORS, error handler, route registration
├── env.ts             # config (.env loading)
├── db.ts              # pg-promise connection + type parsers
├── migrate.ts         # migration runner (tracked in schema_migrations)
├── errors.ts          # HttpError + NotFound/Conflict/BadRequest/Unprocessable
├── clients/           # outbound integrations (DummyJSON)
├── schemas/           # TypeBox request/response schemas (+ inferred types)
├── routes/            # HTTP layer — validation, status codes (no SQL)
├── services/          # business logic + error translation (no SQL, no HTTP)
└── repositories/      # raw SQL data access (no business rules)
```

### Data model

**`products`**: `sku` (PK, immutable), `title`, `image`, `price` (`NUMERIC(12,2)`),
`description` (nullable). `stock` is **calculated** — `SUM(qty)` of its adjustments.

**`adjustment_transactions`**: `id`, `sku` (FK → `products` `ON DELETE CASCADE`),
`qty` (`+` in / `-` out). `amount` is **calculated** — `price * qty`.

`stock` and `amount` are **not stored**; they are computed on read. This keeps a
single source of truth (they can never drift from the adjustments) and avoids
maintaining a denormalized counter on every write.

### API

#### Products

| Method   | Path                       | Description                                 |
| -------- | -------------------------- | ------------------------------------------- |
| `GET`    | `/products?page=&limit=`   | Paginated list (default `limit=8`), incl. `stock` |
| `GET`    | `/products/:sku`           | Detail                                      |
| `POST`   | `/products`                | Create (`409` on duplicate SKU)             |
| `PUT`    | `/products/:sku`           | Update (`sku` is immutable)                 |
| `DELETE` | `/products/:sku`           | Delete (cascades to adjustments)            |
| `POST`   | `/products/import`         | Import from DummyJSON                        |

#### Adjustments

| Method   | Path                             | Description                                   |
| -------- | -------------------------------- | --------------------------------------------- |
| `GET`    | `/adjustments?page=&limit=&sku=` | Paginated list (default `limit=10`), incl. `amount` |
| `GET`    | `/adjustments/:id`               | Detail                                        |
| `POST`   | `/adjustments`                   | Create `{ sku, qty }`                         |
| `PUT`    | `/adjustments/:id`               | Update `{ qty }`                              |
| `DELETE` | `/adjustments/:id`               | Delete                                        |

Errors are returned as `{ "error": "<message>" }` with an appropriate status
(`400` validation, `404` not found, `409` conflict, `422` stock rule violated).

### Stock rules & concurrency

> _Stock can never go below 0 — whether an adjustment is created, updated or
> deleted — even under concurrent requests._

Every stock-changing operation runs inside a **single database transaction** that:

1. Locks the owning product row: `SELECT ... FROM products WHERE sku = $1 FOR UPDATE`.
2. Recomputes current stock: `SELECT COALESCE(SUM(qty), 0) FROM adjustment_transactions WHERE sku = $1`.
3. Computes the **resulting** stock and rejects (`422`) if it would be `< 0`:
   - **create** → `stock + qty`
   - **update** → `stock - oldQty + newQty`
   - **delete** → `stock - qty`
4. Performs the write and commits.

The product row acts as a **mutex**: because every create/update/delete for a SKU
must acquire that same row lock, the check-then-write sequence cannot interleave
across requests. Concurrent requests on the same product are serialized; requests
on different products never block each other.

**Example** — stock is 5 and two `-5` requests arrive together: the first
transaction locks the row, sees 5, writes, commits; the second then acquires the
lock, sees 0, and is rejected with `422`. Verified with a stress test: 10
concurrent `-1` on stock 5 → exactly 5 succeed and final stock is 0.

Update and delete also **re-read the adjustment under the lock**, so a row changed
or deleted by a transaction that committed first is handled correctly. All
operations lock a single product row in the same order, so there are no deadlocks.
Deleting a product removes its adjustments via `ON DELETE CASCADE`.

### Import from DummyJSON

`POST /products/import` pages through DummyJSON with `limit`/`skip`, selecting only
the fields it needs, and maps `thumbnail → image`. Duplicate SKUs are prevented on
two levels: de-duplication by SKU within the batch, and `INSERT ... ON CONFLICT
(sku) DO NOTHING` at the database. Re-running imports nothing — safe to repeat.

### Migrations

`npm run migrate` applies every `*.sql` file in `backend/migrations/` in filename
order and records applied files in a `schema_migrations` table, so it is
idempotent. Add a migration by creating the next numbered file (e.g. `002_*.sql`).

---

## Frontend

Next.js App Router with client components; data lives in **Zustand** stores and is
fetched from the backend via a small typed client (`lib/api.ts`).

```
frontend/
├── lib/           api.ts (typed client + error handling), types.ts
├── store/         products.ts, adjustments.ts   (Zustand)
├── components/    Nav, Modal, products/*, adjustments/*
└── app/           layout (nav), / → /products, products/, adjustments/
```

- **Products** (`/products`) — card grid with images, **infinite scroll** (8 per
  page, via `IntersectionObserver`), detail in a **modal**, add and delete, and an
  **Import from DummyJSON** button.
- **Adjustments** (`/adjustments`) — table with **pagination** (10 per page), add
  (SKU + qty), inline **edit**, delete, and **API errors shown** inline.

Product images use a plain `<img>` tag because image URLs are arbitrary user input
(so there is no fixed set of hosts to allowlist for `next/image`).

---

## Notable design decisions

- **Computed `stock` / `amount`** — benchmarked at 10k products / 1M adjustments:
  detail and keyset-paginated reads stay sub-millisecond. Kept computed for
  correctness (single source of truth). The one weak spot is deep OFFSET
  pagination, for which keyset pagination is the planned improvement.
- **Clear errors from one place** — TypeBox validates every request; a global
  Fastify error handler returns `{ error }` with the right status. The frontend
  client parses that and the UI renders it.
- **No duplicate SKUs** — enforced at the database with `ON CONFLICT`.
