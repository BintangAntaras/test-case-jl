-- Audit + soft-delete columns on all domain tables.
-- *_by columns reference the acting user; all nullable.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users (id),
  ADD COLUMN IF NOT EXISTS updated_by BIGINT REFERENCES users (id),
  ADD COLUMN IF NOT EXISTS deleted_by BIGINT REFERENCES users (id);

ALTER TABLE adjustment_transactions
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users (id),
  ADD COLUMN IF NOT EXISTS updated_by BIGINT REFERENCES users (id),
  ADD COLUMN IF NOT EXISTS deleted_by BIGINT REFERENCES users (id);

-- users already has created_at (migration 002).
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users (id),
  ADD COLUMN IF NOT EXISTS updated_by BIGINT REFERENCES users (id),
  ADD COLUMN IF NOT EXISTS deleted_by BIGINT REFERENCES users (id);

-- Keep "active row" lookups fast.
CREATE INDEX IF NOT EXISTS idx_products_active
  ON products (sku) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_adjustments_active
  ON adjustment_transactions (sku) WHERE deleted_at IS NULL;
