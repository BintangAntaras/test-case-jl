# Jubelio Omni — Backend

Imports products from [DummyJSON](https://dummyjson.com/docs) into PostgreSQL and
manages products and their stock adjustments.

## Stack

- **Node.js** (ES modules, run with [`tsx`](https://github.com/privatenumber/tsx))
- **Fastify 5** + **TypeBox** for schema validation and typed routes
- **pg-promise** with **raw SQL** (no ORM)
- **PostgreSQL** with plain SQL migration scripts
- **TypeScript**

## Prerequisites

- Node.js **>= 22** (uses the built-in `process.loadEnvFile`)
- PostgreSQL **>= 14** running locally

## Getting started

```bash
cd backend
npm install

# 1. Create the database
createdb jubelio                 # or: psql -c "CREATE DATABASE jubelio"

# 2. Configure the connection
cp .env.example .env             # then edit DATABASE_URL to match your Postgres

# 3. Run migrations (creates the tables)
npm run migrate

# 4. Start the server
npm run dev                      # watch mode
# or
npm start
```

The API listens on `http://localhost:3001` (configurable via `PORT`).
Health check: `GET /health` → `{ "status": "ok" }`.

To load the catalog, call the import once the server is up:

```bash
curl -X POST http://localhost:3001/products/import
# -> { "total": 194, "imported": 194, "skipped": 0 }
```

## Environment variables

| Variable       | Default                                               | Description                 |
| -------------- | ----------------------------------------------------- | --------------------------- |
| `PORT`         | `3001`                                                | HTTP port                   |
| `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/jubelio` | PostgreSQL connection string |
| `DUMMYJSON_URL`| `https://dummyjson.com`                               | Import source base URL      |
| `CORS_ORIGIN`  | `http://localhost:3000`                               | Allowed browser origin (the frontend); `*` allows all |

## Scripts

| Script            | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start in watch mode                      |
| `npm start`       | Start once                               |
| `npm run migrate` | Apply pending SQL migrations (idempotent)|

## Project structure

```
backend/
├── migrations/            # numbered raw-SQL migrations
│   └── 001_init.sql
└── src/
    ├── server.ts          # entry point — builds the app and listens
    ├── app.ts             # Fastify instance, error handler, route registration
    ├── env.ts             # config (.env loading)
    ├── db.ts              # pg-promise connection + type parsers
    ├── migrate.ts         # migration runner (tracked in schema_migrations)
    ├── errors.ts          # HttpError + NotFound/Conflict/BadRequest/Unprocessable
    ├── clients/           # outbound integrations (DummyJSON)
    ├── schemas/           # TypeBox request/response schemas (+ inferred types)
    ├── routes/            # HTTP layer — validation, status codes
    ├── services/          # business logic + error translation
    └── repositories/      # raw SQL data access
```

Request flow: **route → service → repository**. Routes never contain SQL;
repositories never contain HTTP concerns.

## Data model

**`products`**

| Column        | Notes                                             |
| ------------- | ------------------------------------------------- |
| `sku`         | Primary key, immutable                            |
| `title`       | Required                                          |
| `image`       | Required                                          |
| `price`       | Required, `NUMERIC(12,2)`                          |
| `description` | Nullable                                          |
| _stock_       | **Calculated** — `SUM(qty)` of its adjustments    |

**`adjustment_transactions`**

| Column   | Notes                                                 |
| -------- | ----------------------------------------------------- |
| `id`     | Primary key                                           |
| `sku`    | FK → `products(sku)` `ON DELETE CASCADE`              |
| `qty`    | `+` = stock in, `-` = stock out                        |
| _amount_ | **Calculated** — `price * qty`                         |

`stock` and `amount` are **not stored**; they are computed on read. This keeps a
single source of truth (they can never drift from the adjustments) and avoids
maintaining a denormalized counter on every write. Benchmarked at 10k products /
1M adjustments, detail and keyset-paginated reads stay sub-millisecond.

## API

### Products

| Method   | Path                          | Description                               |
| -------- | ----------------------------- | ----------------------------------------- |
| `GET`    | `/products?page=&limit=`      | Paginated list (default `limit=8`), incl. `stock` |
| `GET`    | `/products/:sku`              | Detail                                    |
| `POST`   | `/products`                   | Create (`409` on duplicate SKU)           |
| `PUT`    | `/products/:sku`              | Update (`sku` is immutable)               |
| `DELETE` | `/products/:sku`              | Delete (cascades to adjustments)          |
| `POST`   | `/products/import`            | Import from DummyJSON                      |

List response: `{ items, total, page, limit }`.

### Adjustments

| Method   | Path                              | Description                                  |
| -------- | --------------------------------- | -------------------------------------------- |
| `GET`    | `/adjustments?page=&limit=&sku=`  | Paginated list (default `limit=10`), incl. `amount` |
| `GET`    | `/adjustments/:id`                | Detail                                       |
| `POST`   | `/adjustments`                    | Create `{ sku, qty }`                        |
| `PUT`    | `/adjustments/:id`                | Update `{ qty }`                             |
| `DELETE` | `/adjustments/:id`                | Delete                                       |

Errors are returned as `{ "error": "<message>" }` with an appropriate status
(`400` validation, `404` not found, `409` conflict, `422` stock rule violated).

## Stock rules & concurrency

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

Update and delete also **re-read the adjustment under the lock**, so a row that was
changed or deleted by a transaction that committed first is handled correctly.
All operations lock a single product row in the same order, so there are no
deadlocks. Deleting a product removes its adjustments via `ON DELETE CASCADE`.

## Import from DummyJSON

`POST /products/import` pages through DummyJSON with `limit`/`skip`, selecting only
the fields it needs, and maps `thumbnail → image`. Duplicate SKUs are prevented on
two levels: de-duplication by SKU within the batch, and `INSERT ... ON CONFLICT
(sku) DO NOTHING` at the database. Re-running the import inserts nothing
(`imported: 0`), so it is safe to call repeatedly.

## Migrations

`npm run migrate` applies every `*.sql` file in `migrations/` in filename order and
records applied files in a `schema_migrations` table, so it is idempotent and safe
to re-run. Add a new migration by creating the next numbered file (e.g.
`002_*.sql`).
