-- products: sku is the natural, immutable primary key.
-- stock is NOT stored; it is calculated as the sum of its adjustments' qty.
CREATE TABLE IF NOT EXISTS products (
  sku         TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  image       TEXT NOT NULL,
  price       NUMERIC(12, 2) NOT NULL,
  description TEXT
);

-- adjustment_transactions: qty +/- = stock in/out.
-- amount (price * qty) is NOT stored; it is calculated at read time.
-- Deleting a product deletes its adjustments (ON DELETE CASCADE).
CREATE TABLE IF NOT EXISTS adjustment_transactions (
  id  BIGSERIAL PRIMARY KEY,
  sku TEXT NOT NULL REFERENCES products(sku) ON DELETE CASCADE,
  qty INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_adjustments_sku ON adjustment_transactions (sku);
