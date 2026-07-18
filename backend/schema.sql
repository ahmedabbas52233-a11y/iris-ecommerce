-- IRIS store schema
-- Run with: psql -U iris_app -d iris_store -f schema.sql

BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  role           VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  slug       VARCHAR(140) NOT NULL UNIQUE,
  parent_id  INTEGER REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS products (
  id                       SERIAL PRIMARY KEY,
  category_id              INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name                      VARCHAR(200) NOT NULL,
  slug                      VARCHAR(220) NOT NULL UNIQUE,
  description               TEXT NOT NULL DEFAULT '',
  price_cents               INTEGER NOT NULL CHECK (price_cents >= 0),
  compare_at_price_cents    INTEGER CHECK (compare_at_price_cents IS NULL OR compare_at_price_cents >= price_cents),
  sku                       VARCHAR(64) UNIQUE,
  is_active                 BOOLEAN NOT NULL DEFAULT true,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

CREATE TABLE IF NOT EXISTS product_images (
  id          SERIAL PRIMARY KEY,
  product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  position    INTEGER NOT NULL DEFAULT 0,
  alt_text    VARCHAR(200) NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);

-- One row per sellable size. Stock lives here, not on the product,
-- because "in stock" is a per-size fact, not a per-product fact.
CREATE TABLE IF NOT EXISTS product_variants (
  id              SERIAL PRIMARY KEY,
  product_id      INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size            VARCHAR(20) NOT NULL,
  stock_quantity  INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  UNIQUE(product_id, size)
);

CREATE TABLE IF NOT EXISTS addresses (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name      VARCHAR(150) NOT NULL,
  phone          VARCHAR(30) NOT NULL,
  address_line1  VARCHAR(200) NOT NULL,
  city           VARCHAR(100) NOT NULL,
  postal_code    VARCHAR(20),
  country        VARCHAR(100) NOT NULL DEFAULT 'Pakistan'
);

-- Cart is server-side and per-user (assignment scope: no guest checkout).
CREATE TABLE IF NOT EXISTS cart_items (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  variant_id  INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  UNIQUE(user_id, variant_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id                    SERIAL PRIMARY KEY,
  user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status                VARCHAR(20) NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  subtotal_cents        INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  shipping_cents        INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cents >= 0),
  total_cents           INTEGER NOT NULL CHECK (total_cents >= 0),
  shipping_address_id   INTEGER REFERENCES addresses(id),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Order items snapshot product name/price at time of purchase.
-- Deliberately NOT a foreign key to products, because a product's
-- name/price can change later and the order must stay historically accurate.
-- variant_id has no ON DELETE action: a variant that appears in an order
-- can never be hard-deleted, only deactivated. This is intentional.
CREATE TABLE IF NOT EXISTS order_items (
  id                 SERIAL PRIMARY KEY,
  order_id           INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id         INTEGER NOT NULL REFERENCES product_variants(id),
  product_name       VARCHAR(200) NOT NULL,
  size               VARCHAR(20) NOT NULL,
  unit_price_cents   INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  quantity           INTEGER NOT NULL CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id                SERIAL PRIMARY KEY,
  email             VARCHAR(255) NOT NULL UNIQUE,
  style_preference  VARCHAR(50),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
