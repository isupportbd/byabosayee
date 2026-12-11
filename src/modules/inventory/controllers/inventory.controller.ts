import fs from "node:fs/promises";
import path from "node:path";
import { and, desc, eq, isNull, ne, or, sql } from "drizzle-orm";
import type { Handler } from "hono";
import { broadcast, db, HttpStatusCodes } from "@/framework/facade.js";
import { settings } from "@/modules/settings/database/models/settings.js";
import {
  brands,
  customers,
  items,
  itemPricings,
  manufacturers,
  purchases,
  purchaseItems,
  sales,
  saleItems,
  suppliers
} from "@/modules/inventory/database/models/inventory.js";
import { companySettings } from "@/modules/company/database/models/company.js";
import { challanTypes, colors, productTypes } from "@/modules/catalog/database/models/catalog.js";
import { executeRawSql } from "@/framework/database/auto-init.js";

let inventoryTablesEnsured = false;
export async function ensureInventoryTables() {
  if (inventoryTablesEnsured) return;
  try {
    await executeRawSql(`
      CREATE TABLE IF NOT EXISTS "brands" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "category_id" integer REFERENCES "categories"("id") ON DELETE SET NULL,
        "sub_category_id" integer REFERENCES "sub_categories"("id") ON DELETE SET NULL,
        "name" varchar(255) NOT NULL,
        "origin" varchar(100),
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "brands" ADD COLUMN IF NOT EXISTS "category_id" integer REFERENCES "categories"("id") ON DELETE SET NULL;
      ALTER TABLE "brands" ADD COLUMN IF NOT EXISTS "sub_category_id" integer REFERENCES "sub_categories"("id") ON DELETE SET NULL;
      ALTER TABLE "brands" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true NOT NULL;

      CREATE TABLE IF NOT EXISTS "suppliers" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar(255) NOT NULL,
        "contact_person" varchar(150),
        "mobile" varchar(50),
        "email" varchar(255),
        "address" text,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "manufacturers" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar(255) NOT NULL,
        "country" varchar(100),
        "mobile" varchar(50),
        "factory_address" text,
        "notes" text,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "address" text;
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "mobile" varchar(50);
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "contact_person" varchar(150);
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "contacts" jsonb;
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "owner_name" varchar(150);
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "owner_mobile" varchar(50);
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "manager_name" varchar(150);
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "manager_mobile" varchar(50);
      ALTER TABLE "manufacturers" ADD COLUMN IF NOT EXISTS "vendor_type" varchar(100);

      ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "contacts" jsonb;
      ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "owner_name" varchar(150);
      ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "owner_mobile" varchar(50);
      ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "manager_name" varchar(150);
      ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "manager_mobile" varchar(50);
      ALTER TABLE "suppliers" ADD COLUMN IF NOT EXISTS "vendor_type" varchar(100);

      CREATE TABLE IF NOT EXISTS "customers" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar(255) NOT NULL,
        "mobile" varchar(50),
        "alt_mobile" varchar(50),
        "email" varchar(255),
        "address" text,
        "customer_type" varchar(50) DEFAULT 'retail',
        "notes" text,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "alt_mobile" varchar(50);
      DELETE FROM "customers" WHERE "name" IN ('অন্যান্য কাস্টমার', 'কর্পোরেট কাস্টমার', 'পাইকারি কাস্টমার', 'খুচরা কাস্টমার') OR "customer_type" = 'other';

      CREATE TABLE IF NOT EXISTS "items" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" varchar(255) NOT NULL,
        "code" varchar(100),
        "category_id" integer REFERENCES "categories"("id") ON DELETE SET NULL,
        "sub_category_id" integer REFERENCES "sub_categories"("id") ON DELETE SET NULL,
        "product_type_id" integer REFERENCES "product_types"("id") ON DELETE SET NULL,
        "brand_id" integer REFERENCES "brands"("id") ON DELETE SET NULL,
        "supplier_id" integer REFERENCES "suppliers"("id") ON DELETE SET NULL,
        "manufacturer_id" integer REFERENCES "manufacturers"("id") ON DELETE SET NULL,
        "color_id" integer REFERENCES "colors"("id") ON DELETE SET NULL,
        "size_id" integer REFERENCES "sizes"("id") ON DELETE SET NULL,
        "unit_id" integer REFERENCES "units"("id") ON DELETE SET NULL,
        "purchase_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "selling_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "stock_quantity" integer DEFAULT 0 NOT NULL,
        "alert_quantity" integer DEFAULT 5 NOT NULL,
        "design_code" varchar(50),
        "image_url" text,
        "description" text,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "design_code" varchar(50);
      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "image_url" text;
      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "product_type_id" integer REFERENCES "product_types"("id") ON DELETE SET NULL;
      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "brand_id" integer REFERENCES "brands"("id") ON DELETE SET NULL;
      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "barcode" varchar(100);

      UPDATE "items"
      SET "barcode" = LPAD(to_hex("id"), 4, '0') || '-' || RIGHT(to_char("created_at", 'YYYY'), 1) || UPPER(to_hex(EXTRACT(MONTH FROM "created_at")::int)) || '1'
      WHERE "barcode" IS NULL OR "barcode" = '' OR LENGTH("barcode") > 8;

      UPDATE "items" i
      SET "barcode" = pi.code
      FROM (
        SELECT DISTINCT ON (item_id) item_id, code 
        FROM purchase_items 
        WHERE code IS NOT NULL AND code != '' 
        ORDER BY item_id, id DESC
      ) pi
      WHERE i.id = pi.item_id AND pi.code IS NOT NULL AND pi.code != '';

      -- Step 0: Never auto-insert duplicate color variants into items table from purchases.

      -- Step 0b: Auto-generate standard PRD code for any items where code is null or empty
      UPDATE "items"
      SET "code" = 'PRD-' || "id"
      WHERE "code" IS NULL OR "code" = '';

      -- Step 1: Re-link purchase_items to the correct item_id based on base product name, size_id, AND color_id
      UPDATE "purchase_items" pi
      SET "item_id" = i.id
      FROM "items" i, "purchases" p
      WHERE pi.purchase_id = p.id
        AND i.user_id = p.user_id
        AND pi.size_id IS NOT DISTINCT FROM i.size_id
        AND pi.color_id IS NOT DISTINCT FROM i.color_id
        AND TRIM(LOWER(REGEXP_REPLACE(pi.name, '_DGN\\d+.*', '', 'i'))) = TRIM(LOWER(REGEXP_REPLACE(i.name, '_DGN\\d+.*', '', 'i')))
        AND (pi.item_id IS NULL OR pi.item_id != i.id);

      -- Step 1b: Method 2 barcode auto-generation and upgrade
      UPDATE "items"
      SET "barcode" = LPAD(to_hex("id"), 4, '0') || '-' || RIGHT(to_char("created_at", 'YYYY'), 1) || UPPER(to_hex(EXTRACT(MONTH FROM "created_at")::int)) || '1'
      WHERE "barcode" IS NULL OR "barcode" = '' OR LENGTH("barcode") > 8;

      UPDATE "purchase_items" pi
      SET "code" = LPAD(to_hex(pi.item_id), 4, '0') || '-' || RIGHT(to_char(COALESCE(p.created_at, NOW()), 'YYYY'), 1) || UPPER(to_hex(EXTRACT(MONTH FROM COALESCE(p.created_at, NOW()))::int)) || '1'
      FROM "purchases" p
      WHERE pi.purchase_id = p.id AND pi.item_id IS NOT NULL AND (pi.code IS NULL OR pi.code = '' OR LENGTH(pi.code) > 8);

      -- Step 3: Sync latest purchase unit_cost into items.purchase_price for all purchased items.
      -- IMPORTANT: Do NOT overwrite items.barcode from purchase_items.code.
      -- Barcode is the item's own canonical identity (unique per variant); purchase line codes are snapshots.
      UPDATE "items" i
      SET "purchase_price" = pi.unit_cost
      FROM (
        SELECT DISTINCT ON (item_id) item_id, unit_cost
        FROM "purchase_items" 
        WHERE item_id IS NOT NULL AND unit_cost IS NOT NULL AND unit_cost > 0
        ORDER BY item_id, id DESC
      ) pi
      WHERE i.id = pi.item_id;

      -- Step 3b: Reset purchase_price to 0 for items that have no purchase history
      UPDATE "items" i
      SET "purchase_price" = 0
      WHERE i.id NOT IN (
        SELECT DISTINCT item_id 
        FROM "purchase_items" 
        WHERE item_id IS NOT NULL
      );

      -- Step 4: Recalculate stock_quantity for all items having purchase records so stock correctly reflects actual purchases
      UPDATE "items" i
      SET "stock_quantity" = (
        COALESCE((
          SELECT SUM(pi.quantity)::int 
          FROM "purchase_items" pi 
          JOIN "purchases" p ON p.id = pi.purchase_id
          WHERE pi.item_id = i.id
        ), 0)
        -
        COALESCE((
          SELECT SUM(si.quantity)::int 
          FROM "sale_items" si 
          JOIN "sales" s ON s.id = si.sale_id
          WHERE si.item_id = i.id AND s.status != 'draft'
        ), 0)
      )
      WHERE i.id IN (SELECT DISTINCT item_id FROM "purchase_items" WHERE item_id IS NOT NULL);

      CREATE TABLE IF NOT EXISTS "purchases" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "supplier_id" integer REFERENCES "suppliers"("id") ON DELETE SET NULL,
        "invoice_number" varchar(100),
        "total_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "paid_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "due_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "status" varchar(50) DEFAULT 'completed' NOT NULL,
        "notes" text,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "manufacturer_id" integer REFERENCES "manufacturers"("id") ON DELETE SET NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "challan_type_id" integer REFERENCES "challan_types"("id") ON DELETE SET NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "challan_number" varchar(100);
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "challan_date" varchar(50);
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "vat_mode" varchar(20) DEFAULT 'excl' NOT NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "items_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "total_vat_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "other_expenses" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "discount_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "payment_method" varchar(50) DEFAULT 'cash';
      ALTER TABLE "purchases" ALTER COLUMN "payment_method" DROP NOT NULL;
      ALTER TABLE "purchases" ADD COLUMN IF NOT EXISTS "document_url" text;

      CREATE TABLE IF NOT EXISTS "purchase_items" (
        "id" serial PRIMARY KEY NOT NULL,
        "purchase_id" integer NOT NULL REFERENCES "purchases"("id") ON DELETE CASCADE,
        "item_id" integer REFERENCES "items"("id") ON DELETE SET NULL,
        "name" varchar(255) NOT NULL,
        "category_id" integer REFERENCES "categories"("id") ON DELETE SET NULL,
        "sub_category_id" integer REFERENCES "sub_categories"("id") ON DELETE SET NULL,
        "brand_id" integer REFERENCES "brands"("id") ON DELETE SET NULL,
        "size_id" integer REFERENCES "sizes"("id") ON DELETE SET NULL,
        "color_id" integer REFERENCES "colors"("id") ON DELETE SET NULL,
        "unit_id" integer REFERENCES "units"("id") ON DELETE SET NULL,
        "quantity" integer DEFAULT 1 NOT NULL,
        "total_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "unit_cost" numeric(12, 2) DEFAULT '0' NOT NULL,
        "code" varchar(50),
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "purchase_items" ADD COLUMN IF NOT EXISTS "unit_price_excl_vat" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchase_items" ADD COLUMN IF NOT EXISTS "vat_rate" numeric(5, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchase_items" ADD COLUMN IF NOT EXISTS "vat_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchase_items" ADD COLUMN IF NOT EXISTS "unit_price_with_vat" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchase_items" ADD COLUMN IF NOT EXISTS "allocated_expense" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "purchase_items" ADD COLUMN IF NOT EXISTS "selling_price" numeric(12, 2) DEFAULT '0' NOT NULL;

      CREATE TABLE IF NOT EXISTS "sales" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "customer_name" varchar(255),
        "customer_mobile" varchar(50),
        "invoice_number" varchar(100) NOT NULL,
        "total_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "paid_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "due_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "status" varchar(50) DEFAULT 'completed' NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "customer_id" integer REFERENCES "customers"("id") ON DELETE SET NULL;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "customer_address" text;
      
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "cashier_name" varchar(255);
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "sale_date" varchar(50);
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "subtotal" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "discount_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "vat_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "change_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "payment_method" varchar(50) DEFAULT 'cash' NOT NULL;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "transaction_id" varchar(100);
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "vat_mode" varchar(20) DEFAULT 'inclusive' NOT NULL;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "document_url" text;
      ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "notes" text;

      CREATE TABLE IF NOT EXISTS "sale_items" (
        "id" serial PRIMARY KEY NOT NULL,
        "sale_id" integer NOT NULL REFERENCES "sales"("id") ON DELETE CASCADE,
        "item_id" integer REFERENCES "items"("id") ON DELETE SET NULL,
        "barcode" varchar(50),
        "name" varchar(255) NOT NULL,
        "category_name" varchar(100),
        "brand_name" varchar(100),
        "size_name" varchar(50),
        "color_name" varchar(50),
        "quantity" integer DEFAULT 1 NOT NULL,
        "unit_cost" numeric(12, 2) DEFAULT '0' NOT NULL,
        "unit_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "vat_rate" numeric(5, 2) DEFAULT '0' NOT NULL,
        "vat_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "discount_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "total_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "sale_items" ADD COLUMN IF NOT EXISTS "size_name" varchar(50);
      ALTER TABLE "sale_items" ADD COLUMN IF NOT EXISTS "color_name" varchar(50);
      ALTER TABLE "sale_items" ADD COLUMN IF NOT EXISTS "vat_rate" numeric(5, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "sale_items" ADD COLUMN IF NOT EXISTS "vat_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "sale_items" ADD COLUMN IF NOT EXISTS "discount_amount" numeric(12, 2) DEFAULT '0' NOT NULL;

      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "price_effective_date" varchar(50);

      CREATE TABLE IF NOT EXISTS "item_pricings" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "item_id" integer NOT NULL REFERENCES "items"("id") ON DELETE CASCADE,
        "purchase_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "selling_price" numeric(12, 2) NOT NULL,
        "effective_date" varchar(50) NOT NULL,
        "challan_date" varchar(50),
        "vat_rate" numeric(5, 2) DEFAULT '0',
        "vat_type" varchar(20) DEFAULT 'inclusive',
        "notes" text,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "item_pricings" ADD COLUMN IF NOT EXISTS "vat_rate" numeric(5, 2) DEFAULT '0';
      ALTER TABLE "item_pricings" ADD COLUMN IF NOT EXISTS "vat_type" varchar(20) DEFAULT 'inclusive';
      ALTER TABLE "item_pricings" ADD COLUMN IF NOT EXISTS "discount" numeric(12, 2) DEFAULT '0';
      ALTER TABLE "item_pricings" ADD COLUMN IF NOT EXISTS "discount_type" varchar(20) DEFAULT 'percent';
      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "discount" numeric(12, 2) DEFAULT '0';
      ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "discount_type" varchar(20) DEFAULT 'percent';
    `);

    inventoryTablesEnsured = true;
  } catch (e) {
    console.error("Failed to ensure inventory tables:", e);
  }
}

function getUserId(c: any): number | null {
  const auth = c.get("auth") || c.get("user");
  return auth?.id ? Number(auth.id) : null;
}

/**
 * 1. Dashboard Statistics
 */

const lastStockSyncTime = new Map<number, number>();

export async function syncInventoryStockAndItems(userId: number, force = false) {
  if (!userId) return;
  const now = Date.now();
  const lastSync = lastStockSyncTime.get(userId) || 0;
  // If synced within the last 15 seconds and not forced, skip to prevent DB lock contention
  if (!force && now - lastSync < 15000) {
    return;
  }
  lastStockSyncTime.set(userId, now);

  try {
    await executeRawSql(`
      -- Step 0: Never auto-insert duplicate color variants into items table from purchases.

      -- Step 0b: Auto-assign sequential item code (PRD-<n>) for any items where code is null or empty
      WITH max_existing AS (
        SELECT COALESCE(MAX(
          CASE WHEN "code" ~* '^PRD-[0-9]+$' THEN SUBSTRING("code" FROM 5)::int ELSE 0 END
        ), 0) AS max_num
        FROM "items"
        WHERE "user_id" = ${userId}
      ),
      missing AS (
        SELECT "id", ROW_NUMBER() OVER (ORDER BY "id" ASC) AS rn
        FROM "items"
        WHERE "user_id" = ${userId} AND ("code" IS NULL OR "code" = '')
      )
      UPDATE "items" i
      SET "code" = 'PRD-' || (m.max_num + ms.rn)
      FROM max_existing m, missing ms
      WHERE i."id" = ms."id";

      -- Upgrade to Method 2 barcode (VariantHex(4)-YearDigit(1)MonthHex(1)Batch(1))
      UPDATE "items"
      SET "barcode" = LPAD(to_hex("id"), 4, '0') || '-' || RIGHT(to_char("created_at", 'YYYY'), 1) || UPPER(to_hex(EXTRACT(MONTH FROM "created_at")::int)) || '1'
      WHERE "user_id" = ${userId} AND ("barcode" IS NULL OR "barcode" = '' OR LENGTH("barcode") > 8);

      UPDATE "purchase_items" pi
      SET "code" = LPAD(to_hex(pi.item_id), 4, '0') || '-' || RIGHT(to_char(COALESCE(p.created_at, NOW()), 'YYYY'), 1) || UPPER(to_hex(EXTRACT(MONTH FROM COALESCE(p.created_at, NOW()))::int)) || '1'
      FROM "purchases" p
      WHERE pi.purchase_id = p.id AND p.user_id = ${userId} AND pi.item_id IS NOT NULL AND (pi.code IS NULL OR pi.code = '' OR LENGTH(pi.code) > 8);

      -- Step 1: Re-link purchase_items to correct item based on base product name, size_id, AND color_id
      UPDATE "purchase_items" pi
      SET "item_id" = correct_item.id
      FROM "items" correct_item, "purchases" p
      WHERE pi.purchase_id = p.id
        AND p.user_id = ${userId}
        AND correct_item.user_id = ${userId}
        AND pi.size_id IS NOT DISTINCT FROM correct_item.size_id
        AND pi.color_id IS NOT DISTINCT FROM correct_item.color_id
        AND TRIM(LOWER(REGEXP_REPLACE(correct_item.name, '_DGN\\d+.*', '', 'i'))) = TRIM(LOWER(REGEXP_REPLACE(pi.name, '_DGN\\d+.*', '', 'i')))
        AND (pi.item_id IS NULL OR pi.item_id != correct_item.id);

      -- Step 2: Recalculate stock_quantity for ALL items of this user based on actual purchase_items and sale_items
      UPDATE "items" i
      SET "stock_quantity" = (
        COALESCE((
          SELECT SUM(pi.quantity)::int 
          FROM "purchase_items" pi 
          JOIN "purchases" p ON p.id = pi.purchase_id
          WHERE pi.item_id = i.id
        ), 0)
        -
        COALESCE((
          SELECT SUM(si.quantity)::int 
          FROM "sale_items" si 
          JOIN "sales" s ON s.id = si.sale_id
          WHERE si.item_id = i.id AND s.status != 'draft'
        ), 0)
        +
        COALESCE((
          SELECT SUM(sri.quantity)::int
          FROM "sales_return_items" sri
          JOIN "sales_returns" sr ON sr.id = sri.sales_return_id
          WHERE sri.item_id = i.id AND sri.condition = 'good' AND sr.user_id = ${userId}
        ), 0)
        -
        COALESCE((
          SELECT SUM(srei.quantity)::int
          FROM "sales_return_exchange_items" srei
          JOIN "sales_returns" sr ON sr.id = srei.sales_return_id
          WHERE srei.item_id = i.id AND sr.user_id = ${userId}
        ), 0)
        -
        COALESCE((
          SELECT SUM(pri.quantity)::int
          FROM "purchase_return_items" pri
          JOIN "purchase_returns" pr ON pr.id = pri.purchase_return_id
          WHERE pri.item_id = i.id AND pr.user_id = ${userId}
        ), 0)
      )
      WHERE i.user_id = ${userId};

      -- Step 3: Sync latest purchase unit_cost into items.purchase_price for all purchased items.
      -- IMPORTANT: Do NOT overwrite items.barcode from purchase_items.code.
      -- Barcode is the item's own canonical identity (unique per variant); purchase line codes are snapshots.
      UPDATE "items" i
      SET "purchase_price" = pi.unit_cost
      FROM (
        SELECT DISTINCT ON (item_id) item_id, unit_cost
        FROM "purchase_items" 
        WHERE item_id IS NOT NULL AND unit_cost IS NOT NULL AND unit_cost > 0
        ORDER BY item_id, id DESC
      ) pi
      WHERE i.id = pi.item_id AND i.user_id = ${userId};

      -- Step 3b: Reset purchase_price to 0 for items that have no purchase history
      UPDATE "items" i
      SET "purchase_price" = 0
      WHERE i.user_id = ${userId}
        AND i.id NOT IN (
          SELECT DISTINCT pi.item_id 
          FROM "purchase_items" pi
          JOIN "purchases" p ON p.id = pi.purchase_id
          WHERE p.user_id = ${userId} AND pi.item_id IS NOT NULL
        );

      -- Step 4: Sync color_id to items table from purchase_items
      UPDATE "items" i
      SET "color_id" = pi.color_id
      FROM (
        SELECT DISTINCT ON (item_id) item_id, color_id
        FROM "purchase_items"
        WHERE item_id IS NOT NULL AND color_id IS NOT NULL AND color_id > 0
        ORDER BY item_id, id DESC
      ) pi
      WHERE i.id = pi.item_id AND i.user_id = ${userId} AND (i.color_id IS NULL OR i.color_id = 0);

      -- Step 5: Auto generate Method 2 barcode for all items if null, empty, or old format
      UPDATE "items"
      SET "barcode" = LPAD(to_hex("id"), 4, '0') || '-' || RIGHT(to_char("created_at", 'YYYY'), 1) || UPPER(to_hex(EXTRACT(MONTH FROM "created_at")::int)) || '1'
      WHERE "user_id" = ${userId} AND ("barcode" IS NULL OR "barcode" = '' OR LENGTH("barcode") > 8);
    `);
  } catch (err) {
    console.error("syncInventoryStockAndItems error:", err);
  }
}

export const getStats: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) {
    return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);
  }
  // Read-only endpoint: no stock sync mutation on GET.

  try {
    const [
      itemCountRes,
      brandCountRes,
      supplierCountRes,
      manufacturerCountRes,
      customerCountRes,
      purchaseAggRes,
      salesAggRes,
      salesReturnsAggRes,
      purchaseReturnsAggRes,
      pricingsCountRes,
      barcodesCountRes
    ] = await Promise.all([
      db.execute(sql`SELECT count(*)::int as count, coalesce(sum(stock_quantity), 0)::int as total_stock, coalesce(sum(stock_quantity * purchase_price), 0)::numeric as stock_value FROM "items" WHERE "user_id" = ${userId}`),
      db.execute(sql`SELECT count(*)::int as count FROM "brands" WHERE "user_id" = ${userId}`),
      db.execute(sql`SELECT count(*)::int as count FROM "suppliers" WHERE "user_id" = ${userId}`),
      db.execute(sql`SELECT count(*)::int as count FROM "manufacturers" WHERE "user_id" = ${userId}`),
      db.execute(sql`SELECT count(*)::int as count FROM "customers" WHERE "user_id" = ${userId}`),
      db.execute(sql`SELECT count(*)::int as count, coalesce(sum(total_amount), 0)::numeric as total_amount FROM "purchases" WHERE "user_id" = ${userId}`),
      db.execute(sql`SELECT count(*)::int as count, coalesce(sum(total_amount), 0)::numeric as total_amount FROM "sales" WHERE "user_id" = ${userId}`),
      db.execute(sql`SELECT count(*)::int as count, coalesce(sum(return_total), 0)::numeric as total_amount FROM "sales_returns" WHERE "user_id" = ${userId}`).catch(() => ({ rows: [{ count: 0, total_amount: 0 }] })),
      db.execute(sql`SELECT count(*)::int as count, coalesce(sum(return_total), 0)::numeric as total_amount FROM "purchase_returns" WHERE "user_id" = ${userId}`).catch(() => ({ rows: [{ count: 0, total_amount: 0 }] })),
      db.execute(sql`SELECT count(*)::int as count FROM (SELECT "id" FROM "items" WHERE "user_id" = ${userId} AND COALESCE("selling_price", 0) > 0 UNION SELECT "item_id" AS "id" FROM "item_pricings" WHERE "user_id" = ${userId}) p_items`).catch(() => ({ rows: [{ count: 0 }] })),
      db.execute(sql`SELECT count(*)::int as count FROM (SELECT DISTINCT pi."item_id", COALESCE(pi."size_id", 0), COALESCE(pi."color_id", 0) FROM "purchase_items" pi INNER JOIN "purchases" p ON p."id" = pi."purchase_id" WHERE p."user_id" = ${userId} AND pi."item_id" IS NOT NULL) t`).catch(() => ({ rows: [{ count: 0 }] }))
    ]);

    const itemRow = (itemCountRes.rows || itemCountRes)[0] as any || {};
    const brandRow = (brandCountRes.rows || brandCountRes)[0] as any || {};
    const supplierRow = (supplierCountRes.rows || supplierCountRes)[0] as any || {};
    const manufacturerRow = (manufacturerCountRes.rows || manufacturerCountRes)[0] as any || {};
    const customerRow = (customerCountRes.rows || customerCountRes)[0] as any || {};
    const purchaseRow = (purchaseAggRes.rows || purchaseAggRes)[0] as any || {};
    const salesRow = (salesAggRes.rows || salesAggRes)[0] as any || {};
    const salesRetRow = ((salesReturnsAggRes as any).rows || salesReturnsAggRes)[0] as any || {};
    const purchaseRetRow = ((purchaseReturnsAggRes as any).rows || purchaseReturnsAggRes)[0] as any || {};
    const pricingsRow = ((pricingsCountRes as any).rows || pricingsCountRes)[0] as any || {};
    const barcodesRow = ((barcodesCountRes as any).rows || barcodesCountRes)[0] as any || {};

    return c.json(
      {
        message: "Success",
        data: {
          items: {
            count: Number(itemRow.count || 0),
            totalStock: Number(itemRow.total_stock || 0),
            stockValue: Number(itemRow.stock_value || 0)
          },
          brands: { count: Number(brandRow.count || 0) },
          pricings: { count: Number(pricingsRow.count || 0) },
          barcodes: { count: Number(barcodesRow.count || 0) },
          suppliers: { count: Number(supplierRow.count || 0) },
          manufacturers: { count: Number(manufacturerRow.count || 0) },
          customers: { count: Number(customerRow.count || 0) },
          purchases: {
            count: Number(purchaseRow.count || 0),
            totalAmount: Number(purchaseRow.total_amount || 0)
          },
          sales: {
            count: Number(salesRow.count || 0),
            totalAmount: Number(salesRow.total_amount || 0)
          },
          returns: {
            count: Number(salesRetRow.count || 0) + Number(purchaseRetRow.count || 0),
            salesCount: Number(salesRetRow.count || 0),
            purchaseCount: Number(purchaseRetRow.count || 0),
            totalAmount: Number(salesRetRow.total_amount || 0) + Number(purchaseRetRow.total_amount || 0)
          }
        }
      },
      HttpStatusCodes.OK
    );
  } catch (error) {
    console.error("Inventory stats error:", error);
    return c.json({ message: "পরিসংখ্যান লোড করতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

/**
 * 2. Brands CRUD
 */

export const listBrands: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const list = await db.query.brands.findMany({
    where: eq(brands.userId, userId),
    with: {
      category: true,
      subCategory: true
    },
    orderBy: [desc(brands.id)]
  });

  return c.json({ message: "Success", data: list }, HttpStatusCodes.OK);
};

export const createBrand: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  if (!body.name || !body.name.trim()) {
    return c.json({ message: "ব্রান্ডের নাম আবশ্যক" }, HttpStatusCodes.BAD_REQUEST);
  }

  const brandName = body.name.trim();
  const categoryId = body.categoryId ? Number(body.categoryId) : null;
  const subCategoryId = body.subCategoryId ? Number(body.subCategoryId) : null;

  // Unique Check: একই ক্যাটাগরি ও সাব-ক্যাটাগরির অধীনে একই ব্র্যান্ড নেম দ্বিতীয়বার গ্রহণ করা হবে না
  const duplicateConditions = [
    eq(brands.userId, userId),
    sql`LOWER(TRIM(${brands.name})) = LOWER(TRIM(${brandName}))`
  ];
  if (categoryId) {
    duplicateConditions.push(eq(brands.categoryId, categoryId));
  } else {
    duplicateConditions.push(sql`${brands.categoryId} IS NULL`);
  }
  if (subCategoryId) {
    duplicateConditions.push(eq(brands.subCategoryId, subCategoryId));
  } else {
    duplicateConditions.push(sql`${brands.subCategoryId} IS NULL`);
  }

  const existingBrand = await db.query.brands.findFirst({
    where: and(...duplicateConditions)
  });

  if (existingBrand) {
    return c.json({
      message: `সতর্কতা: এই ক্যাটাগরি ও সাব-ক্যাটাগরির অধীনে "${brandName}" ব্র্যান্ডটি ইতিমধ্যে নিবন্ধিত রয়েছে!`
    }, HttpStatusCodes.CONFLICT);
  }

  const [created] = await db
    .insert(brands)
    .values({
      userId,
      name: brandName,
      categoryId,
      subCategoryId,
      origin: body.origin?.trim() || null,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true
    })
    .returning();

  broadcast("catalog.updated", { entity: "brand", userId }, { all: true, rooms: ["catalog"] });

  return c.json({ message: "ব্রান্ড সফলভাবে যোগ করা হয়েছে", data: created }, HttpStatusCodes.CREATED);
};

export const updateBrand: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  const existing = await db.query.brands.findFirst({
    where: and(eq(brands.id, id), eq(brands.userId, userId))
  });
  if (!existing) {
    return c.json({ message: "ব্রান্ড পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
  }

  const brandName = body.name !== undefined && body.name.trim() ? body.name.trim() : existing.name;
  const categoryId = body.categoryId !== undefined ? (body.categoryId ? Number(body.categoryId) : null) : existing.categoryId;
  const subCategoryId = body.subCategoryId !== undefined ? (body.subCategoryId ? Number(body.subCategoryId) : null) : existing.subCategoryId;

  // Duplicate Check against other brands
  const duplicateConditions = [
    eq(brands.userId, userId),
    ne(brands.id, id),
    sql`LOWER(TRIM(${brands.name})) = LOWER(TRIM(${brandName}))`
  ];
  if (categoryId) {
    duplicateConditions.push(eq(brands.categoryId, categoryId));
  } else {
    duplicateConditions.push(sql`${brands.categoryId} IS NULL`);
  }
  if (subCategoryId) {
    duplicateConditions.push(eq(brands.subCategoryId, subCategoryId));
  } else {
    duplicateConditions.push(sql`${brands.subCategoryId} IS NULL`);
  }

  const existingBrand = await db.query.brands.findFirst({
    where: and(...duplicateConditions)
  });

  if (existingBrand && Number(existingBrand.id) !== id) {
    return c.json({
      message: `সতর্কতা: এই ক্যাটাগরি ও সাব-ক্যাটাগরির অধীনে "${brandName}" ব্র্যান্ডটি ইতিমধ্যে নিবন্ধিত রয়েছে!`
    }, HttpStatusCodes.CONFLICT);
  }

  const updateData: any = {
    updatedAt: new Date()
  };

  if (body.name !== undefined && body.name.trim()) {
    updateData.name = body.name.trim();
  }
  if (body.categoryId !== undefined) {
    updateData.categoryId = body.categoryId ? Number(body.categoryId) : null;
  }
  if (body.subCategoryId !== undefined) {
    updateData.subCategoryId = body.subCategoryId ? Number(body.subCategoryId) : null;
  }
  if (body.origin !== undefined) {
    updateData.origin = body.origin?.trim() || null;
  }
  if (body.isActive !== undefined) {
    updateData.isActive = Boolean(body.isActive);
  }

  const [updated] = await db
    .update(brands)
    .set(updateData)
    .where(and(eq(brands.id, id), eq(brands.userId, userId)))
    .returning();

  broadcast("catalog.updated", { entity: "brand", userId }, { all: true, rooms: ["catalog"] });

  return c.json({ message: "ব্রান্ড সফলভাবে আপডেট করা হয়েছে", data: updated }, HttpStatusCodes.OK);
};

export const deleteBrand: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  await db.delete(brands).where(and(eq(brands.id, id), eq(brands.userId, userId)));
  return c.json({ message: "ব্রান্ড সফলভাবে মুছে ফেলা হয়েছে" }, HttpStatusCodes.OK);
};

/**
 * 3. Suppliers CRUD
 */
export const listSuppliers: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const list = await db.query.suppliers.findMany({
    where: eq(suppliers.userId, userId),
    orderBy: [desc(suppliers.id)]
  });

  return c.json({ message: "Success", data: list }, HttpStatusCodes.OK);
};

export const createSupplier: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  if (!body.name || !body.name.trim()) {
    return c.json({ message: "সাপ্লায়ারের নাম আবশ্যক" }, HttpStatusCodes.BAD_REQUEST);
  }

  const contacts = Array.isArray(body.contacts) && body.contacts.length > 0
    ? body.contacts
    : [
        ...(body.ownerName || body.ownerMobile ? [{ name: (body.ownerName || "").trim(), designation: "মালিক", mobile: (body.ownerMobile || "").trim() }] : []),
        ...(body.managerName || body.managerMobile ? [{ name: (body.managerName || "").trim(), designation: "ম্যানেজার/কর্মচারী", mobile: (body.managerMobile || "").trim() }] : [])
      ];
  const firstContact = contacts[0] || {};
  const [created] = await db
    .insert(suppliers)
    .values({
      userId,
      name: body.name.trim(),
      ownerName: (body.ownerName || "").trim() || null,
      ownerMobile: (body.ownerMobile || "").trim() || null,
      managerName: (body.managerName || "").trim() || null,
      managerMobile: (body.managerMobile || "").trim() || null,
      contactPerson: (body.ownerName || body.contactPerson || firstContact.name || "").trim() || null,
      mobile: (body.mobile || body.ownerMobile || firstContact.mobile || "").trim() || null,
      email: body.email?.trim() || null,
      address: body.address?.trim() || null,
      vendorType: body.vendorType?.trim() || null,
      contacts: contacts.length > 0 ? contacts : null
    })
    .returning();

  broadcast("catalog.updated", { entity: "supplier", userId }, { all: true, rooms: ["catalog"] });

  return c.json({ message: "সাপ্লায়ার সফলভাবে যোগ করা হয়েছে", data: created }, HttpStatusCodes.CREATED);
};

export const deleteSupplier: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  await db.delete(suppliers).where(and(eq(suppliers.id, id), eq(suppliers.userId, userId)));
  broadcast("catalog.updated", { entity: "supplier", userId }, { all: true, rooms: ["catalog"] });
  return c.json({ message: "সাপ্লায়ার সফলভাবে মুছে ফেলা হয়েছে" }, HttpStatusCodes.OK);
};

export const updateSupplier: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  const existing = await db.query.suppliers.findFirst({
    where: and(eq(suppliers.id, id), eq(suppliers.userId, userId))
  });
  if (!existing) {
    return c.json({ message: "সাপ্লায়ার পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
  }

  const updateData: any = {
    updatedAt: new Date()
  };

  if (body.isActive !== undefined) {
    updateData.isActive = Boolean(body.isActive);
  }

  if (body.name !== undefined && body.name.trim()) {
    updateData.name = body.name.trim();
  }
  if (body.mobile !== undefined) updateData.mobile = (body.mobile || "").trim() || null;
  if (body.address !== undefined) updateData.address = (body.address || "").trim() || null;
  if (body.ownerName !== undefined) updateData.ownerName = (body.ownerName || "").trim() || null;
  if (body.ownerMobile !== undefined) updateData.ownerMobile = (body.ownerMobile || "").trim() || null;
  if (body.managerName !== undefined) updateData.managerName = (body.managerName || "").trim() || null;
  if (body.managerMobile !== undefined) updateData.managerMobile = (body.managerMobile || "").trim() || null;
  if (body.contacts !== undefined) updateData.contacts = body.contacts;
  if (body.vendorType !== undefined) updateData.vendorType = body.vendorType?.trim() || null;
  if (body.ownerName || body.managerName || body.contactPerson) {
    updateData.contactPerson = (body.ownerName || body.managerName || body.contactPerson || "").trim() || null;
  }

  const [updated] = await db
    .update(suppliers)
    .set(updateData)
    .where(and(eq(suppliers.id, id), eq(suppliers.userId, userId)))
    .returning();

  broadcast("catalog.updated", { entity: "supplier", userId }, { all: true, rooms: ["catalog"] });

  return c.json({ message: "সাপ্লায়ারের তথ্য সফলভাবে আপডেট করা হয়েছে", data: updated }, HttpStatusCodes.OK);
};

/**
 * 4. Manufacturers CRUD
 */
export const listManufacturers: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const list = await db.query.manufacturers.findMany({
    where: eq(manufacturers.userId, userId),
    orderBy: [desc(manufacturers.id)]
  });

  return c.json({ message: "Success", data: list }, HttpStatusCodes.OK);
};

export const createManufacturer: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  if (!body.name || !body.name.trim()) {
    return c.json({ message: "প্রস্তুতকারকের নাম আবশ্যক" }, HttpStatusCodes.BAD_REQUEST);
  }

  const contacts = Array.isArray(body.contacts) && body.contacts.length > 0
    ? body.contacts
    : [
        ...(body.ownerName || body.ownerMobile ? [{ name: (body.ownerName || "").trim(), designation: "মালিক", mobile: (body.ownerMobile || "").trim() }] : []),
        ...(body.managerName || body.managerMobile ? [{ name: (body.managerName || "").trim(), designation: "ম্যানেজার/কর্মচারী", mobile: (body.managerMobile || "").trim() }] : [])
      ];
  const firstContact = contacts[0] || {};
  const [created] = await db
    .insert(manufacturers)
    .values({
      userId,
      name: body.name.trim(),
      ownerName: (body.ownerName || "").trim() || null,
      ownerMobile: (body.ownerMobile || "").trim() || null,
      managerName: (body.managerName || "").trim() || null,
      managerMobile: (body.managerMobile || "").trim() || null,
      contactPerson: (body.ownerName || body.contactPerson || firstContact.name || "").trim() || null,
      country: body.country?.trim() || "বাংলাদেশ",
      mobile: (body.mobile || body.ownerMobile || firstContact.mobile || "").trim() || null,
      factoryAddress: (body.factoryAddress || body.address || "").trim() || null,
      address: (body.address || body.factoryAddress || "").trim() || null,
      vendorType: body.vendorType?.trim() || null,
      contacts: contacts.length > 0 ? contacts : null,
      notes: body.notes?.trim() || null
    })
    .returning();

  broadcast("catalog.updated", { entity: "manufacturer", userId }, { all: true, rooms: ["catalog"] });

  return c.json({ message: "প্রস্তুতকারক সফলভাবে যোগ করা হয়েছে", data: created }, HttpStatusCodes.CREATED);
};

export const deleteManufacturer: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  await db.delete(manufacturers).where(and(eq(manufacturers.id, id), eq(manufacturers.userId, userId)));
  broadcast("catalog.updated", { entity: "manufacturer", userId }, { all: true, rooms: ["catalog"] });
  return c.json({ message: "প্রস্তুতকারক সফলভাবে মুছে ফেলা হয়েছে" }, HttpStatusCodes.OK);
};

export const updateManufacturer: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  const existing = await db.query.manufacturers.findFirst({
    where: and(eq(manufacturers.id, id), eq(manufacturers.userId, userId))
  });
  if (!existing) {
    return c.json({ message: "প্রস্তুতকারক পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
  }

  const updateData: any = {
    updatedAt: new Date()
  };

  if (body.isActive !== undefined) {
    updateData.isActive = Boolean(body.isActive);
  }

  if (body.name !== undefined && body.name.trim()) {
    updateData.name = body.name.trim();
  }
  if (body.mobile !== undefined) updateData.mobile = (body.mobile || "").trim() || null;
  if (body.address !== undefined || body.factoryAddress !== undefined) {
    const cleanAddr = (body.address || body.factoryAddress || "").trim() || null;
    updateData.factoryAddress = cleanAddr;
    updateData.address = cleanAddr;
  }
  if (body.ownerName !== undefined) updateData.ownerName = (body.ownerName || "").trim() || null;
  if (body.ownerMobile !== undefined) updateData.ownerMobile = (body.ownerMobile || "").trim() || null;
  if (body.managerName !== undefined) updateData.managerName = (body.managerName || "").trim() || null;
  if (body.managerMobile !== undefined) updateData.managerMobile = (body.managerMobile || "").trim() || null;
  if (body.contacts !== undefined) updateData.contacts = body.contacts;
  if (body.vendorType !== undefined) updateData.vendorType = body.vendorType?.trim() || null;
  if (body.ownerName || body.managerName || body.contactPerson) {
    updateData.contactPerson = (body.ownerName || body.managerName || body.contactPerson || "").trim() || null;
  }

  const [updated] = await db
    .update(manufacturers)
    .set(updateData)
    .where(and(eq(manufacturers.id, id), eq(manufacturers.userId, userId)))
    .returning();

  broadcast("catalog.updated", { entity: "manufacturer", userId }, { all: true, rooms: ["catalog"] });

  return c.json({ message: "প্রস্তুতকারকের তথ্য সফলভাবে আপডেট করা হয়েছে", data: updated }, HttpStatusCodes.OK);
};

/**
 * 5. Items CRUD
 */
export const listItems: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  // Read-only endpoint: no stock sync mutation on GET.

  const list = await db.query.items.findMany({
    where: eq(items.userId, userId),
    orderBy: [desc(items.id)],
    with: {
      category: { columns: { id: true, name: true } },
      subCategory: { columns: { id: true, name: true } },
      productType: { columns: { id: true, name: true } },
      brand: { columns: { id: true, name: true } },
      supplier: { columns: { id: true, name: true } },
      manufacturer: { columns: { id: true, name: true } },
      color: { columns: { id: true, name: true, code: true } },
      size: { columns: { id: true, name: true, sortOrder: true } },
      unit: { columns: { id: true, name: true, shortName: true } }
    }
  });

    // Query latest pricing info from item_pricings (for accurate selling price & VAT rate per user request)
    let enriched = list;
    try {
      const [latestPurchases, latestPricings, stockPurchases, stockSales, stockGoodReturns, stockExchangeOut, stockPurchaseReturns] = await Promise.all([
        db.execute(sql`
          SELECT DISTINCT ON (pi.item_id) 
            pi.item_id as "itemId",
            p.challan_date as "challanDate",
            p.challan_number as "challanNumber",
            pi.unit_cost as "unitCost",
            pi.code as "barcode",
            pi.vat_rate as "vatRate",
            pi.color_id as "colorId"
          FROM "purchase_items" pi
          JOIN "purchases" p ON p.id = pi.purchase_id
          WHERE p.user_id = ${userId} AND pi.item_id IS NOT NULL
          ORDER BY pi.item_id, p.id DESC, pi.id DESC
        `),
        db.execute(sql`
          SELECT DISTINCT ON (ip.item_id)
            ip.item_id as "itemId",
            ip.selling_price as "sellingPrice",
            ip.vat_rate as "vatRate",
            ip.vat_type as "vatType",
            ip.discount as "discount",
            ip.discount_type as "discountType"
          FROM "item_pricings" ip
          WHERE ip.user_id = ${userId} AND ip.item_id IS NOT NULL
          ORDER BY ip.item_id, ip.id DESC
        `),
        db.execute(sql`
          SELECT pi.item_id as "itemId", SUM(pi.quantity)::int as "totalPurchased"
          FROM "purchase_items" pi
          JOIN "purchases" p ON p.id = pi.purchase_id
          WHERE p.user_id = ${userId} AND pi.item_id IS NOT NULL
          GROUP BY pi.item_id
        `),
        db.execute(sql`
          SELECT si.item_id as "itemId", SUM(si.quantity)::int as "totalSold"
          FROM "sale_items" si
          JOIN "sales" s ON s.id = si.sale_id
          WHERE s.user_id = ${userId} AND s.status != 'draft' AND si.item_id IS NOT NULL
          GROUP BY si.item_id
        `),
        db.execute(sql`
          SELECT sri.item_id as "itemId", SUM(sri.quantity)::int as "totalReturned"
          FROM "sales_return_items" sri
          JOIN "sales_returns" sr ON sr.id = sri.sales_return_id
          WHERE sr.user_id = ${userId} AND sri.condition = 'good' AND sri.item_id IS NOT NULL
          GROUP BY sri.item_id
        `),
        db.execute(sql`
          SELECT srei.item_id as "itemId", SUM(srei.quantity)::int as "totalExchangedOut"
          FROM "sales_return_exchange_items" srei
          JOIN "sales_returns" sr ON sr.id = srei.sales_return_id
          WHERE sr.user_id = ${userId} AND srei.item_id IS NOT NULL
          GROUP BY srei.item_id
        `),
        db.execute(sql`
          SELECT pri.item_id as "itemId", SUM(pri.quantity)::int as "totalPurchaseReturned"
          FROM "purchase_return_items" pri
          JOIN "purchase_returns" pr ON pr.id = pri.purchase_return_id
          WHERE pr.user_id = ${userId} AND pri.item_id IS NOT NULL
          GROUP BY pri.item_id
        `)
      ]);

      const lpMap = new Map<number, any>();
      const rows: any[] = (latestPurchases.rows || latestPurchases) as any[];
      for (const r of rows) {
        const id = Number(r.itemId ?? r.itemid ?? r.item_id);
        if (id) lpMap.set(id, r);
      }

      const priceMap = new Map<number, any>();
      const pRows: any[] = (latestPricings.rows || latestPricings) as any[];
      for (const pr of pRows) {
        const id = Number(pr.itemId ?? pr.itemid ?? pr.item_id);
        if (id) priceMap.set(id, pr);
      }

      const stockPurchasedMap = new Map<number, number>();
      for (const r of ((stockPurchases.rows || stockPurchases) as any[])) {
        const id = Number(r.itemId ?? r.itemid ?? r.item_id);
        if (id) stockPurchasedMap.set(id, Number(r.totalPurchased ?? r.totalpurchased ?? 0));
      }

      const stockSoldMap = new Map<number, number>();
      for (const r of ((stockSales.rows || stockSales) as any[])) {
        const id = Number(r.itemId ?? r.itemid ?? r.item_id);
        if (id) stockSoldMap.set(id, Number(r.totalSold ?? r.totalsold ?? 0));
      }

      const stockReturnedGoodMap = new Map<number, number>();
      for (const r of ((stockGoodReturns.rows || stockGoodReturns) as any[])) {
        const id = Number(r.itemId ?? r.itemid ?? r.item_id);
        if (id) stockReturnedGoodMap.set(id, Number(r.totalReturned ?? r.totalreturned ?? 0));
      }
      const stockExchangeOutMap = new Map<number, number>();
      for (const r of ((stockExchangeOut.rows || stockExchangeOut) as any[])) {
        const id = Number(r.itemId ?? r.itemid ?? r.item_id);
        if (id) stockExchangeOutMap.set(id, Number(r.totalExchangedOut ?? r.totalexchangedout ?? 0));
      }
      const stockPurchaseReturnedMap = new Map<number, number>();
      for (const r of ((stockPurchaseReturns.rows || stockPurchaseReturns) as any[])) {
        const id = Number(r.itemId ?? r.itemid ?? r.item_id);
        if (id) stockPurchaseReturnedMap.set(id, Number(r.totalPurchaseReturned ?? r.totalpurchasereturned ?? 0));
      }

      const allColors = await db.query.colors.findMany();
      const colorMap = new Map<number, any>();
      for (const col of allColors) {
        colorMap.set(Number(col.id), col);
      }

      enriched = list.map((it: any) => {
        const itemId = Number(it.id);
        const hasPurchases = stockPurchasedMap.has(itemId);
        const hasMovement = hasPurchases || stockSoldMap.has(itemId) || stockReturnedGoodMap.has(itemId) || stockExchangeOutMap.has(itemId) || stockPurchaseReturnedMap.has(itemId);
        const calculatedStock = hasMovement
          ? Math.max(0,
              (stockPurchasedMap.get(itemId) || 0)
              - (stockSoldMap.get(itemId) || 0)
              + (stockReturnedGoodMap.get(itemId) || 0)
              - (stockExchangeOutMap.get(itemId) || 0)
              - (stockPurchaseReturnedMap.get(itemId) || 0)
            )
          : Number(it.stockQuantity || 0);
        const lp = lpMap.get(Number(it.id));
        const pr = priceMap.get(Number(it.id));
        const unitCostVal = lp?.unitCost ?? lp?.unitcost ?? lp?.unit_cost;

        // User instruction: "ভ্যাট হিসাব হবে আইটেমের মূল্য নির্ধারণ পেইজে থেকে। সবসময় লাস্ট রেট অনুযায়ী হিসাব হবে।"
        const pricingVatRate = pr?.vatRate ?? pr?.vatrate ?? pr?.vat_rate;
        const purchaseVatRate = lp?.vatRate ?? lp?.vatrate ?? lp?.vat_rate;
        const finalVatRate = pricingVatRate !== undefined && pricingVatRate !== null
          ? Number(pricingVatRate)
          : (purchaseVatRate !== undefined && purchaseVatRate !== null ? Number(purchaseVatRate) : 0);

        const pricingSellingPrice = pr?.sellingPrice ?? pr?.sellingprice ?? pr?.selling_price;
        const finalSellingPrice = pricingSellingPrice !== undefined && pricingSellingPrice !== null && Number(pricingSellingPrice) > 0
          ? String(Number(pricingSellingPrice).toFixed(2))
          : String(Number(it.sellingPrice || 0).toFixed(2));

        // Method 2 Barcode: VariantHex(4) - YearDigit(1) MonthHex(1) Batch(1) e.g. 0009-6B1
        let fallbackBarcode = "";
        const itemIdNum = Number(it.id || 0);
        if (itemIdNum > 0) {
          const hexItem = itemIdNum.toString(16).toUpperCase().padStart(4, "0");
          let d = it.createdAt ? new Date(it.createdAt) : new Date();
          if (isNaN(d.getTime())) d = new Date();
          const yearDigit = String(d.getFullYear()).slice(-1);
          const monthHex = (d.getMonth() + 1).toString(16).toUpperCase();
          fallbackBarcode = `${hexItem}-${yearDigit}${monthHex}1`;
        }

        // Prefer the item's own canonical barcode. Purchase-line codes are snapshots and may be stale/duplicated.
        let purchaseBarcode = it.barcode || lp?.barcode || lp?.code || fallbackBarcode || null;
        if (purchaseBarcode && purchaseBarcode.length > 8 && itemIdNum > 0) {
          purchaseBarcode = fallbackBarcode;
        }
        let resolvedColor = it.color;
        const colorIdCandidate = Number(it.colorId || lp?.colorId || lp?.color_id || 0);
        if (!resolvedColor && colorIdCandidate && colorMap.has(colorIdCandidate)) {
          const cObj = colorMap.get(colorIdCandidate);
          resolvedColor = { id: cObj.id, name: cObj.name, code: cObj.code };
        }

        const actualPurchasePrice = hasPurchases
          ? (unitCostVal !== undefined && unitCostVal !== null ? String(Number(unitCostVal).toFixed(2)) : String(Number(it.purchasePrice || 0).toFixed(2)))
          : "0.00";

        return {
          ...it,
          purchasePrice: actualPurchasePrice,
          stockQuantity: calculatedStock,
          code: it.code || `PRD-${it.id}`,
          color: resolvedColor,
          colorId: colorIdCandidate || it.colorId,
          barcode: purchaseBarcode,
          latestChallanDate: lp?.challanDate || lp?.challandate || lp?.challan_date || null,
          latestChallanNumber: lp?.challanNumber || lp?.challannumber || lp?.challan_number || null,
          latestUnitCost: hasPurchases ? (unitCostVal !== undefined && unitCostVal !== null ? Number(unitCostVal) : Number(it.purchasePrice || 0)) : 0,
          latestBarcode: purchaseBarcode,
          sellingPrice: finalSellingPrice,
          latestVatRate: finalVatRate,
          latestVatType: pr?.vatType || "inclusive",
          latestDiscount: pr?.discount !== undefined && pr?.discount !== null ? Number(pr.discount) : Number(it.discount || 0),
          latestDiscountType: pr?.discountType || pr?.discount_type || it.discountType || "percent",
          hasPurchases: Boolean(hasPurchases),
          totalPurchased: Number(stockPurchasedMap.get(itemId) || 0)
        };
      });
    } catch (err) {
      console.error("Enrich items with latest purchase and pricing error:", err);
    }

  const purchasedOnly = c.req.query("purchasedOnly") === "true";
  const finalData = purchasedOnly
    ? enriched.filter((it: any) => Boolean(it.hasPurchases) || Number(it.totalPurchased || 0) > 0 || Number(it.stockQuantity || 0) > 0)
    : enriched;

  const variantsMode = c.req.query("variants") === "true" || c.req.query("variants") === "1";
  if (variantsMode) {
    try {
      const vpRowsRes = await db.execute(sql`
        SELECT
          pi."item_id" AS item_id,
          COALESCE(pi."size_id", 0)::int AS size_id,
          COALESCE(pi."color_id", 0)::int AS color_id,
          COALESCE(SUM(pi."quantity"), 0)::int AS purchased_qty,
          MAX(pi."unit_cost") AS unit_cost,
          MAX(pi."selling_price") AS selling_price
        FROM "purchase_items" pi
        INNER JOIN "purchases" p ON p."id" = pi."purchase_id"
        WHERE p."user_id" = ${userId} AND pi."item_id" IS NOT NULL
        GROUP BY pi."item_id", COALESCE(pi."size_id", 0), COALESCE(pi."color_id", 0)
      `);
      const vsRowsRes = await db.execute(sql`
        SELECT
          si."item_id" AS item_id,
          COALESCE(NULLIF(si."size_id", 0), 0)::int AS size_id,
          COALESCE(NULLIF(si."color_id", 0), 0)::int AS color_id,
          LOWER(TRIM(COALESCE(si."size_name", ''))) AS size_name,
          LOWER(TRIM(COALESCE(si."color_name", ''))) AS color_name,
          COALESCE(SUM(si."quantity"), 0)::int AS sold_qty
        FROM "sale_items" si
        INNER JOIN "sales" s ON s."id" = si."sale_id"
        WHERE s."user_id" = ${userId} AND s."status" != 'draft' AND si."item_id" IS NOT NULL
        GROUP BY si."item_id", COALESCE(NULLIF(si."size_id", 0), 0), COALESCE(NULLIF(si."color_id", 0), 0), LOWER(TRIM(COALESCE(si."size_name", ''))), LOWER(TRIM(COALESCE(si."color_name", '')))
      `);
      const vrRowsRes = await db.execute(sql`
        SELECT
          sri."item_id" AS item_id,
          COALESCE(NULLIF(si."size_id", 0), 0)::int AS size_id,
          COALESCE(NULLIF(si."color_id", 0), 0)::int AS color_id,
          LOWER(TRIM(COALESCE(si."size_name", ''))) AS size_name,
          LOWER(TRIM(COALESCE(si."color_name", ''))) AS color_name,
          COALESCE(SUM(sri."quantity"), 0)::int AS returned_qty
        FROM "sales_return_items" sri
        INNER JOIN "sales_returns" sr ON sr."id" = sri."sales_return_id"
        LEFT JOIN "sale_items" si ON si."id" = sri."sale_item_id"
        WHERE sr."user_id" = ${userId} AND sri."condition" = 'good' AND sri."item_id" IS NOT NULL
        GROUP BY sri."item_id", COALESCE(NULLIF(si."size_id", 0), 0), COALESCE(NULLIF(si."color_id", 0), 0), LOWER(TRIM(COALESCE(si."size_name", ''))), LOWER(TRIM(COALESCE(si."color_name", '')))
      `);
      const vxRowsRes = await db.execute(sql`
        SELECT
          srei."item_id" AS item_id,
          COALESCE(NULLIF(srei."size_id", 0), 0)::int AS size_id,
          COALESCE(NULLIF(srei."color_id", 0), 0)::int AS color_id,
          COALESCE(SUM(srei."quantity"), 0)::int AS exchanged_qty
        FROM "sales_return_exchange_items" srei
        INNER JOIN "sales_returns" sr ON sr."id" = srei."sales_return_id"
        WHERE sr."user_id" = ${userId} AND srei."item_id" IS NOT NULL
        GROUP BY srei."item_id", COALESCE(NULLIF(srei."size_id", 0), 0), COALESCE(NULLIF(srei."color_id", 0), 0)
      `).catch(() => ({ rows: [] }));
      const vprRowsRes = await db.execute(sql`
        SELECT
          pri."item_id" AS item_id,
          COALESCE(NULLIF(pi."size_id", 0), 0)::int AS size_id,
          COALESCE(NULLIF(pi."color_id", 0), 0)::int AS color_id,
          COALESCE(SUM(pri."quantity"), 0)::int AS purchase_return_qty
        FROM "purchase_return_items" pri
        INNER JOIN "purchase_returns" pr ON pr."id" = pri."purchase_return_id"
        LEFT JOIN "purchase_items" pi ON pi."id" = pri."purchase_item_id"
        WHERE pr."user_id" = ${userId} AND pri."item_id" IS NOT NULL
        GROUP BY pri."item_id", COALESCE(NULLIF(pi."size_id", 0), 0), COALESCE(NULLIF(pi."color_id", 0), 0)
      `).catch(() => ({ rows: [] }));
      const allColorsRes = await db.execute(sql`SELECT "id", "name", "code" FROM "colors"`);
      const allSizesRes = await db.execute(sql`SELECT "id", "name" FROM "sizes"`);

      const vpRows = (vpRowsRes as any).rows || vpRowsRes || [];
      const vsRows = (vsRowsRes as any).rows || vsRowsRes || [];
      const vrRows = (vrRowsRes as any).rows || vrRowsRes || [];
      const vxRows = (vxRowsRes as any).rows || vxRowsRes || [];
      const vprRows = (vprRowsRes as any).rows || vprRowsRes || [];
      const cMap = new Map<number, any>();
      for (const c of ((allColorsRes as any).rows || allColorsRes || [])) cMap.set(Number(c.id), c);
      const sMap = new Map<number, any>();
      for (const s of ((allSizesRes as any).rows || allSizesRes || [])) sMap.set(Number(s.id), s);
      const sizeNameToId = new Map<string, number>();
      for (const s of ((allSizesRes as any).rows || allSizesRes || [])) sizeNameToId.set(String(s.name || '').trim().toLowerCase(), Number(s.id));
      const colorNameToId = new Map<string, number>();
      for (const c of ((allColorsRes as any).rows || allColorsRes || [])) colorNameToId.set(String(c.name || '').trim().toLowerCase(), Number(c.id));

      const soldMap = new Map<string, number>();
      const soldNameMap = new Map<string, number>();
      for (const r of vsRows) {
        const sid = Number(r.size_id || 0) || (sizeNameToId.get(String(r.size_name||'').trim().toLowerCase()) || 0);
        const cid = Number(r.color_id || 0) || (colorNameToId.get(String(r.color_name||'').trim().toLowerCase()) || 0);
        soldMap.set(`${r.item_id}_${sid}_${cid}`, (soldMap.get(`${r.item_id}_${sid}_${cid}`) || 0) + Number(r.sold_qty || 0));
        soldNameMap.set(`${r.item_id}_${String(r.size_name||'').trim().toLowerCase()}_${String(r.color_name||'').trim().toLowerCase()}`, (soldNameMap.get(`${r.item_id}_${String(r.size_name||'').trim().toLowerCase()}_${String(r.color_name||'').trim().toLowerCase()}`) || 0) + Number(r.sold_qty || 0));
      }
      const retMap = new Map<string, number>();
      const retNameMap = new Map<string, number>();
      for (const r of vrRows) {
        const sid = Number(r.size_id || 0) || (sizeNameToId.get(String(r.size_name||'').trim().toLowerCase()) || 0);
        const cid = Number(r.color_id || 0) || (colorNameToId.get(String(r.color_name||'').trim().toLowerCase()) || 0);
        retMap.set(`${r.item_id}_${sid}_${cid}`, (retMap.get(`${r.item_id}_${sid}_${cid}`) || 0) + Number(r.returned_qty || 0));
        retNameMap.set(`${r.item_id}_${String(r.size_name||'').trim().toLowerCase()}_${String(r.color_name||'').trim().toLowerCase()}`, (retNameMap.get(`${r.item_id}_${String(r.size_name||'').trim().toLowerCase()}_${String(r.color_name||'').trim().toLowerCase()}`) || 0) + Number(r.returned_qty || 0));
      }
      const exchMap = new Map<string, number>();
      for (const r of vxRows) { const sid=Number(r.size_id||0); const cid=Number(r.color_id||0); exchMap.set(`${r.item_id}_${sid}_${cid}`, (exchMap.get(`${r.item_id}_${sid}_${cid}`)||0)+Number(r.exchanged_qty||0)); }
      const pretMap = new Map<string, number>();
      for (const r of vprRows) { const sid=Number(r.size_id||0); const cid=Number(r.color_id||0); pretMap.set(`${r.item_id}_${sid}_${cid}`, (pretMap.get(`${r.item_id}_${sid}_${cid}`)||0)+Number(r.purchase_return_qty||0)); }

      const variantsByItem = new Map<number, any[]>();
      for (const r of vpRows) {
        const iid = Number(r.item_id);
        if (!variantsByItem.has(iid)) variantsByItem.set(iid, []);
        variantsByItem.get(iid)!.push(r);
      }

      const expanded: any[] = [];
      for (const it of finalData) {
        const itemVariants = variantsByItem.get(Number(it.id));
        if (!itemVariants || itemVariants.length === 0) {
          expanded.push(it);
          continue;
        }
        for (const v of itemVariants) {
          const sid = Number(v.size_id || 0);
          const cid = Number(v.color_id || 0);
          const colorObj = cid > 0 && cMap.has(cid) ? cMap.get(cid) : it.color;
          const sizeObj = sid > 0 && sMap.has(sid) ? sMap.get(sid) : it.size;
          const sKey = String(sizeObj?.name || "").trim().toLowerCase();
          const cKey = String(colorObj?.name || "").trim().toLowerCase();
          const idKey = `${it.id}_${sid}_${cid}`;
          const nameKey = `${it.id}_${sKey}_${cKey}`;
          const sold = (soldMap.get(idKey) || 0) + ((sid===0&&cid===0) ? 0 : 0);
          const soldFallback = sold > 0 ? sold : (soldNameMap.get(nameKey) || 0);
          const returned = (retMap.get(idKey) || 0) || (retNameMap.get(nameKey) || 0);
          const exchangedOut = exchMap.get(idKey) || 0;
          const purchaseReturned = pretMap.get(idKey) || 0;
          const vStock = Math.max(0, Number(v.purchased_qty || 0) - soldFallback + returned - exchangedOut - purchaseReturned);
          const baseBarcode = it.barcode || `${Number(it.id).toString(16).toUpperCase().padStart(4, "0")}-6C1`;
          const colorHex = cid > 0 ? `-C${cid.toString(16).toUpperCase().padStart(2, "0")}` : "";
          const sizeHex = sid > 0 ? `-S${sid.toString(16).toUpperCase().padStart(2, "0")}` : "";
          const variantBarcode = `${baseBarcode}${sizeHex}${colorHex}`;
          expanded.push({
            ...it,
            variantKey: idKey,
            sizeId: sid || it.sizeId,
            size: sizeObj ? { id: sizeObj.id, name: sizeObj.name } : it.size,
            colorId: cid || it.colorId,
            color: colorObj ? { id: colorObj.id, name: colorObj.name, code: colorObj.code } : it.color,
            stockQuantity: vStock,
            barcode: variantBarcode,
            latestBarcode: variantBarcode,
            purchasePrice: v.unit_cost !== undefined && v.unit_cost !== null ? String(Number(v.unit_cost).toFixed(2)) : it.purchasePrice
          });
        }
      }
      return c.json({ message: "Success", data: expanded }, HttpStatusCodes.OK);
    } catch (err) {
      console.error("Variants expansion error:", err);
    }
  }

  return c.json({ message: "Success", data: finalData }, HttpStatusCodes.OK);
};

export const createItem: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  if (!body.name || !body.name.trim()) {
    return c.json({ message: "আইটেমের নাম আবশ্যক" }, HttpStatusCodes.BAD_REQUEST);
  }

  const subCatId = body.subCategoryId ? Number(body.subCategoryId) : null;
  const brandId = body.brandId ? Number(body.brandId) : null;
  let productTypeId = body.productTypeId ? Number(body.productTypeId) : null;
  if (!productTypeId && body.name && subCatId) {
    try {
      const allPts = await db.select().from(productTypes).where(
        and(
          eq(productTypes.subCategoryId, subCatId),
          sql`('_' || ${body.name.trim()} || '_') ILIKE ('%_' || ${productTypes.name} || '_%')`
        )
      );
      if (allPts.length > 0) {
        productTypeId = allPts[0].id;
      }
    } catch {}
  }

  // Generate code: Category + Subcategory + Type + Brand = Unique product code!
  // If this product family already exists, inherit its existing code so all designs/sizes share it.
  let code = body.code?.trim();
  if (!code && subCatId) {
    const existingFamilyRes = await db.execute(sql`
      SELECT "code"
      FROM "items"
      WHERE "user_id" = ${userId}
        AND "sub_category_id" = ${subCatId}
        AND (${brandId ? sql`"brand_id" = ${brandId}` : sql`"brand_id" IS NULL`})
        AND (${productTypeId ? sql`"product_type_id" = ${productTypeId}` : sql`"product_type_id" IS NULL`})
        AND "code" IS NOT NULL AND "code" != ''
      ORDER BY "id" ASC
      LIMIT 1
    `);
    const existingFamily = (existingFamilyRes.rows || existingFamilyRes)[0];
    if (existingFamily && existingFamily.code) {
      code = existingFamily.code;
    }
  }

  // If no existing product code for this family, generate next sequential code (prefix + max + 1)
  if (!code) {
    const compSettings = await db.query.companySettings.findFirst({
      where: eq(companySettings.userId, userId)
    });
    const prefix = compSettings?.productPrefix || "PRD-";
    const existingMaxCode = await db.execute(sql`
      SELECT COALESCE(MAX(
        CASE 
          WHEN "code" ~* ('^' || ${prefix} || '[0-9]+$') THEN SUBSTRING("code" from (LENGTH(${prefix}) + 1))::int
          WHEN "code" ~* '^PRD-[0-9]+$' THEN SUBSTRING("code" from 5)::int
          ELSE 0
        END
      ), 0)::int as max_num
      FROM "items"
      WHERE "user_id" = ${userId}
    `);
    const maxNum = Number((existingMaxCode.rows || existingMaxCode)[0]?.max_num || 0);
    code = `${prefix}${maxNum + 1}`;
  }

  // Design code: default DGN001 or calculate based on existing max
  let designCode = body.designCode?.trim();
  if (!designCode) {
    const existingMaxDgn = await db.execute(sql`
      SELECT COALESCE(MAX(
        CASE 
          WHEN "design_code" ~* '^DGN[0-9]+' THEN SUBSTRING("design_code" from 4)::int
          ELSE 0
        END
      ), 0)::int as max_num
      FROM "items"
      WHERE "user_id" = ${userId}
        AND (${subCatId ? sql`"sub_category_id" = ${subCatId}` : sql`1=1`})
        AND (${brandId ? sql`"brand_id" = ${brandId}` : sql`1=1`})
        AND (${productTypeId ? sql`"product_type_id" = ${productTypeId}` : sql`1=1`})
    `);
    const maxNum = Number((existingMaxDgn.rows || existingMaxDgn)[0]?.max_num || 0);
    designCode = `DGN${String(maxNum > 0 ? maxNum : 1).padStart(3, "0")}`;
  }
  const sizeId = body.sizeId ? Number(body.sizeId) : null;
  const finalDesignCode = (designCode || "DGN001").trim().toUpperCase();

  // Check duplicate variant in database: একই সাব-ক্যাটাগরি, ব্র্যান্ড, ধরন, সাইজ ও ডিজাইন কোড ইতিমধ্যে থাকলে বাধা দেওয়া হবে
  if (subCatId && sizeId) {
    const duplicateConditions = [
      eq(items.userId, userId),
      eq(items.subCategoryId, subCatId),
      eq(items.sizeId, sizeId),
      sql`UPPER(TRIM(COALESCE(${items.designCode}, 'DGN001'))) = ${finalDesignCode}`
    ];
    if (brandId) {
      duplicateConditions.push(eq(items.brandId, brandId));
    } else {
      duplicateConditions.push(sql`${items.brandId} IS NULL`);
    }
    if (productTypeId) {
      duplicateConditions.push(eq(items.productTypeId, productTypeId));
    } else {
      duplicateConditions.push(sql`${items.productTypeId} IS NULL`);
    }

    const existingDuplicate = await db.query.items.findFirst({
      where: and(...duplicateConditions)
    });

    if (existingDuplicate) {
      return c.json({
        message: `সতর্কতা: এই পণ্যের নির্বাচিত সাইজ ও ডিজাইন কোড (${finalDesignCode}) ইতিমধ্যে তৈরি করা আছে! একই পণ্য একাধিকবার এন্ট্রি করা যাবে না।`
      }, HttpStatusCodes.CONFLICT);
    }
  }

  const [created] = await db
    .insert(items)
    .values({
      userId,
      name: body.name.trim(),
      code,
      designCode: finalDesignCode,
      imageUrl: body.imageUrl?.trim() || null,
      categoryId: body.categoryId ? Number(body.categoryId) : null,
      subCategoryId: subCatId,
      productTypeId,
      brandId,
      sizeId,
      unitId: body.unitId ? Number(body.unitId) : null,
      stockQuantity: 0,
      purchasePrice: "0",
      sellingPrice: "0",
      alertQuantity: 5
    })
    .returning();

  // Auto-generate Method 2 barcode if not provided or old format
  if (!created.barcode || created.barcode.length > 8) {
    const hexItem = Number(created.id).toString(16).toUpperCase().padStart(4, "0");
    const now = new Date();
    const yearDigit = String(now.getFullYear()).slice(-1);
    const monthHex = (now.getMonth() + 1).toString(16).toUpperCase();
    const generatedBarcode = `${hexItem}-${yearDigit}${monthHex}1`;
    await db
      .update(items)
      .set({ barcode: generatedBarcode, updatedAt: new Date() })
      .where(eq(items.id, created.id));
    created.barcode = generatedBarcode;
  }

  broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });

  return c.json({ message: "আইটেম সফলভাবে তৈরি করা হয়েছে", data: created }, HttpStatusCodes.CREATED);
};

export const deleteItem: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  // Check if item has any purchase records
  const hasPurchasesRes = await db.execute(sql`
    SELECT count(*)::int as count FROM "purchase_items" WHERE "item_id" = ${id}
  `);
  const purchaseCount = Number((hasPurchasesRes.rows || hasPurchasesRes)[0]?.count || 0);
  if (purchaseCount > 0) {
    return c.json({
      message: "এই পণ্যটির ক্রয় চালান বিদ্যমান থাকায় এটি মুছে ফেলা যাবে না।"
    }, HttpStatusCodes.CONFLICT);
  }

  // Check if item has any sales records
  const hasSalesRes = await db.execute(sql`
    SELECT count(*)::int as count FROM "sale_items" WHERE "item_id" = ${id}
  `);
  const saleCount = Number((hasSalesRes.rows || hasSalesRes)[0]?.count || 0);
  if (saleCount > 0) {
    return c.json({
      message: "এই পণ্যটির বিক্রয় রেকর্ড বিদ্যমান থাকায় এটি মুছে ফেলা যাবে না।"
    }, HttpStatusCodes.CONFLICT);
  }

  // Clean up any unneeded item_pricings
  try {
    await db.execute(sql`DELETE FROM "item_pricings" WHERE "item_id" = ${id}`);
  } catch {}

  await db.delete(items).where(and(eq(items.id, id), eq(items.userId, userId)));
  broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });
  return c.json({ message: "পণ্য সফলভাবে মুছে ফেলা হয়েছে" }, HttpStatusCodes.OK);
};

export const updateItem: Handler = async (c: any) => {
  try {
    await ensureInventoryTables();
    const userId = getUserId(c);
    const id = Number(c.req.param("id"));
    if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

    const body = await c.req.json();

    const [currentItem] = await db
      .select()
      .from(items)
      .where(and(eq(items.id, id), eq(items.userId, userId)));

    if (!currentItem) {
      return c.json({ message: "পণ্য পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
    }

    const subCatId = body.subCategoryId !== undefined ? (body.subCategoryId ? Number(body.subCategoryId) : null) : currentItem.subCategoryId;
    const brandId = body.brandId !== undefined ? (body.brandId ? Number(body.brandId) : null) : currentItem.brandId;
    let productTypeId = body.productTypeId !== undefined ? (body.productTypeId ? Number(body.productTypeId) : null) : currentItem.productTypeId;
    
    // Auto-detect productTypeId from name if empty
    if (!productTypeId && (body.name || currentItem.name) && subCatId) {
      try {
        const checkName = (body.name || currentItem.name).trim();
        const allPts = await db.select().from(productTypes).where(
          and(
            eq(productTypes.subCategoryId, subCatId),
            sql`('_' || ${checkName} || '_') ILIKE ('%_' || ${productTypes.name} || '_%')`
          )
        );
        if (allPts.length > 0) {
          productTypeId = allPts[0].id;
        }
      } catch {}
    }

    const sizeId = body.sizeId !== undefined ? (body.sizeId ? Number(body.sizeId) : null) : currentItem.sizeId;
    const finalDesignCode = body.designCode !== undefined ? (body.designCode?.trim() || "DGN001").toUpperCase() : (currentItem.designCode || "DGN001").trim().toUpperCase();

    // Check duplicate ONLY if size, designCode, subCategory, brand, or productType changed to conflict with another item
    const curSubCatId = currentItem.subCategoryId;
    const curBrandId = currentItem.brandId;
    const curTypeId = currentItem.productTypeId;
    const curSizeId = currentItem.sizeId;
    const curDgn = (currentItem.designCode || "DGN001").trim().toUpperCase();

    const isVariantChanged =
      subCatId !== curSubCatId ||
      brandId !== curBrandId ||
      productTypeId !== curTypeId ||
      sizeId !== curSizeId ||
      finalDesignCode !== curDgn;

    if (isVariantChanged && subCatId && sizeId && finalDesignCode) {
      const duplicateConditions = [
        eq(items.userId, userId),
        ne(items.id, id),
        eq(items.subCategoryId, subCatId),
        eq(items.sizeId, sizeId),
        sql`UPPER(TRIM(COALESCE(${items.designCode}, 'DGN001'))) = ${finalDesignCode}`
      ];
      if (brandId) {
        duplicateConditions.push(eq(items.brandId, brandId));
      } else {
        duplicateConditions.push(sql`${items.brandId} IS NULL`);
      }
      if (productTypeId) {
        duplicateConditions.push(eq(items.productTypeId, productTypeId));
      } else {
        duplicateConditions.push(sql`${items.productTypeId} IS NULL`);
      }

      const existingDuplicate = await db.query.items.findFirst({
        where: and(...duplicateConditions)
      });

      if (existingDuplicate && Number(existingDuplicate.id) !== id) {
        return c.json({
          message: `সতর্কতা: এই পণ্যের নির্বাচিত সাইজ ও ডিজাইন কোড (${finalDesignCode}) ইতিমধ্যে অন্য পণ্যে ব্যবহৃত!`
        }, HttpStatusCodes.CONFLICT);
      }
    }
    const isFamilyChanged = subCatId !== curSubCatId || brandId !== curBrandId || productTypeId !== curTypeId;
    let finalCode = currentItem.code;
    if (body.code !== undefined && body.code?.trim() && !isFamilyChanged) {
      finalCode = body.code.trim();
    } else if (subCatId && (isFamilyChanged || !finalCode)) {
      const existingFamilyRes = await db.execute(sql`
        SELECT "code"
        FROM "items"
        WHERE "user_id" = ${userId}
          AND "id" != ${id}
          AND "sub_category_id" = ${subCatId}
          AND (${brandId ? sql`"brand_id" = ${brandId}` : sql`"brand_id" IS NULL`})
          AND (${productTypeId ? sql`"product_type_id" = ${productTypeId}` : sql`"product_type_id" IS NULL`})
          AND "code" IS NOT NULL AND "code" != ''
        ORDER BY "id" ASC
        LIMIT 1
      `);
      const existingFamily = (existingFamilyRes.rows || existingFamilyRes)[0];
      if (existingFamily && existingFamily.code) {
        finalCode = existingFamily.code;
      } else if (isFamilyChanged || !finalCode) {
        const sharedOldCodeRes = currentItem.code
          ? await db.execute(sql`SELECT count(*)::int as cnt FROM "items" WHERE "user_id" = ${userId} AND "id" != ${id} AND "code" = ${currentItem.code}`)
          : { rows: [{ cnt: 0 }] };
        const sharedCount = Number(((sharedOldCodeRes as any).rows || sharedOldCodeRes)[0]?.cnt || 0);
        if (sharedCount > 0 || !finalCode) {
          const compSettings = await db.query.companySettings.findFirst({
            where: eq(companySettings.userId, userId)
          });
          const prefix = compSettings?.productPrefix || "PRD-";
          const existingMaxCode = await db.execute(sql`
            SELECT COALESCE(MAX(
              CASE
                WHEN "code" ~* ('^' || ${prefix} || '[0-9]+$') THEN SUBSTRING("code" from (LENGTH(${prefix}) + 1))::int
                WHEN "code" ~* '^PRD-[0-9]+$' THEN SUBSTRING("code" from 5)::int
                ELSE 0
              END
            ), 0)::int as max_num
            FROM "items"
            WHERE "user_id" = ${userId}
          `);
          const maxNum = Number((existingMaxCode.rows || existingMaxCode)[0]?.max_num || 0);
          finalCode = `${prefix}${maxNum + 1}`;
        }
      }
    }

    const [updated] = await db
      .update(items)
      .set({
        name: body.name !== undefined ? body.name.trim() : undefined,
        code: finalCode,
        categoryId: body.categoryId !== undefined ? (body.categoryId ? Number(body.categoryId) : null) : undefined,
        subCategoryId: subCatId,
        productTypeId,
        brandId,
        sizeId,
        unitId: body.unitId !== undefined ? (body.unitId ? Number(body.unitId) : null) : undefined,
        stockQuantity: body.stockQuantity !== undefined ? Number(body.stockQuantity) : undefined,
        designCode: finalDesignCode,
        imageUrl: body.imageUrl !== undefined ? (body.imageUrl?.trim() || null) : undefined,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        updatedAt: new Date()
      })
      .where(and(eq(items.id, id), eq(items.userId, userId)))
      .returning();

    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });

    return c.json({ message: "আইটেম সফলভাবে আপডেট করা হয়েছে", data: updated }, HttpStatusCodes.OK);
  } catch (err: any) {
    console.error("updateItem error:", err);
    return c.json({ message: err.message || "আইটেম আপডেট করতে সমস্যা হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

/**
 * 6. Customers CRUD
 */
export const listCustomers: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  // Delete any dummy demo customers or 'other' types immediately across database
  try {
    await db.execute(
      sql`DELETE FROM "customers" WHERE "name" IN ('অন্যান্য কাস্টমার', 'কর্পোরেট কাস্টমার', 'পাইকারি কাস্টমার', 'খুচরা কাস্টমার') OR "customer_type" = 'other'`
    );
  } catch (err) {
    console.error("Cleanup demo customers error:", err);
  }

  // Ensure default Walk-in customer exists for this user
  try {
    const walkInExists = await db
      .select({ id: customers.id })
      .from(customers)
      .where(and(eq(customers.userId, userId), or(eq(customers.customerType, "walk_in"), eq(customers.name, "ওয়াক-ইন কাস্টমার"))))
      .limit(1);

    if (!walkInExists || walkInExists.length === 0) {
      await db.insert(customers).values({
        userId,
        name: "ওয়াক-ইন কাস্টমার",
        customerType: "walk_in",
        mobile: null,
        address: "কাউন্টার সেল",
        notes: "সিস্টেম ডিফল্ট ওয়াক-ইন গ্রাহক",
        isActive: true
      });
    }
  } catch {}

  const list = await db
    .select()
    .from(customers)
    .where(
      and(
        eq(customers.userId, userId),
        ne(customers.customerType, "other"),
        ne(customers.name, "অন্যান্য কাস্টমার"),
        ne(customers.name, "খুচরা কাস্টমার"),
        ne(customers.name, "পাইকারি কাস্টমার"),
        ne(customers.name, "কর্পোরেট কাস্টমার")
      )
    )
    .orderBy(desc(customers.id));

  return c.json({ message: "Success", data: list }, HttpStatusCodes.OK);
};

export const createCustomer: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  if (!body.name || !body.name.trim()) {
    return c.json({ message: "কাস্টমারের নাম আবশ্যক" }, HttpStatusCodes.BAD_REQUEST);
  }

  const [created] = await db
    .insert(customers)
    .values({
      userId,
      name: body.name.trim(),
      mobile: body.mobile?.trim() || null,
      altMobile: body.altMobile?.trim() || null,
      email: body.email?.trim() || null,
      address: body.address?.trim() || null,
      customerType: body.customerType || "retail",
      notes: body.notes?.trim() || null,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true
    })
    .returning();

  return c.json({ message: "কাস্টমার সফলভাবে তৈরি করা হয়েছে", data: created }, HttpStatusCodes.CREATED);
};

export const updateCustomer: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  const existing = await db
    .select()
    .from(customers)
    .where(and(eq(customers.id, id), eq(customers.userId, userId)))
    .limit(1);

  if (!existing || existing.length === 0) {
    return c.json({ message: "কাস্টমার পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
  }

  const updateData: any = {
    updatedAt: new Date()
  };

  if (body.isActive !== undefined) {
    updateData.isActive = Boolean(body.isActive);
  }
  if (body.mobile !== undefined) {
    updateData.mobile = body.mobile ? body.mobile.trim() : null;
  }
  if (body.altMobile !== undefined) {
    updateData.altMobile = body.altMobile ? body.altMobile.trim() : null;
  }
  if (body.email !== undefined) {
    updateData.email = body.email ? body.email.trim() : null;
  }
  if (body.address !== undefined) {
    updateData.address = body.address ? body.address.trim() : null;
  }
  if (body.customerType !== undefined) {
    updateData.customerType = body.customerType || "retail";
  }
  if (body.notes !== undefined) {
    updateData.notes = body.notes ? body.notes.trim() : null;
  }
  if (body.name !== undefined && body.name.trim()) {
    updateData.name = body.name.trim();
  }

  const [updated] = await db
    .update(customers)
    .set(updateData)
    .where(and(eq(customers.id, id), eq(customers.userId, userId)))
    .returning();

  return c.json({ message: "কাস্টমারের তথ্য সফলভাবে আপডেট করা হয়েছে", data: updated }, HttpStatusCodes.OK);
};

export const deleteCustomer: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  await db.delete(customers).where(and(eq(customers.id, id), eq(customers.userId, userId)));
  return c.json({ message: "কাস্টমার সফলভাবে মুছে ফেলা হয়েছে" }, HttpStatusCodes.OK);
};

/* -------------------------------------------------------------
 * 6. Purchases (ক্রয়) Controllers
 * ----------------------------------------------------------- */
const standardSizeOrder: Record<string, number> = {
  "free": 0,
  "free size": 0,
  "xxs": 1,
  "xs": 2,
  "s": 3,
  "m": 4,
  "l": 5,
  "xl": 6,
  "xxl": 7,
  "2xl": 7,
  "xxxl": 8,
  "3xl": 8,
  "4xl": 9,
  "5xl": 10,
  "6xl": 11
};

function compareSizes(aSize: any, bSize: any, aName: string = "", bName: string = ""): number {
  const aClean = (aName || aSize?.name || "").trim().toLowerCase();
  const bClean = (bName || bSize?.name || "").trim().toLowerCase();

  if (aClean === bClean) return 0;
  if (!aClean) return 1;
  if (!bClean) return -1;

  const aOrder = Number(aSize?.sortOrder ?? aSize?.sort_order ?? 0);
  const bOrder = Number(bSize?.sortOrder ?? bSize?.sort_order ?? 0);
  if (aOrder > 0 && bOrder > 0 && aOrder !== bOrder) {
    return aOrder - bOrder;
  }

  const aRank = standardSizeOrder[aClean];
  const bRank = standardSizeOrder[bClean];
  if (aRank !== undefined && bRank !== undefined) {
    return aRank - bRank;
  }
  if (aRank !== undefined) return -1;
  if (bRank !== undefined) return 1;

  const aNum = parseFloat(aClean);
  const bNum = parseFloat(bClean);
  if (!isNaN(aNum) && !isNaN(bNum) && aNum !== bNum) {
    return aNum - bNum;
  }

  return aClean.localeCompare(bClean, "bn", { numeric: true, sensitivity: "base" });
}

function sortPurchaseItems(items: any[]): any[] {
  if (!Array.isArray(items) || items.length <= 1) return items || [];
  return [...items].sort((a: any, b: any) => {
    // ১. পণ্যের নাম (Item / Product name)
    const nameA = (a.name || a.item?.name || "").trim();
    const nameB = (b.name || b.item?.name || "").trim();
    if (nameA && nameB && nameA !== nameB) {
      const nameCmp = nameA.localeCompare(nameB, "bn", { sensitivity: "base" });
      if (nameCmp !== 0) return nameCmp;
    }

    // ২. কালার অনুযায়ী বর্ণানুক্রমিক সর্ট (Color name)
    const colorA = (a.color?.name || a.colorName || "").trim();
    const colorB = (b.color?.name || b.colorName || "").trim();
    if (colorA !== colorB) {
      if (!colorA || colorA === "-") return 1;
      if (!colorB || colorB === "-") return -1;
      const colorCmp = colorA.localeCompare(colorB, "bn", { sensitivity: "base" });
      if (colorCmp !== 0) return colorCmp;
    }

    // ৩. একই কালারের একাধিক সাইজ থাকলে পরপর হবে (Size order)
    const sizeNameA = a.size?.name || a.sizeName || "";
    const sizeNameB = b.size?.name || b.sizeName || "";
    return compareSizes(a.size, b.size, sizeNameA, sizeNameB);
  });
}

export const listPurchases: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  try {
    const list = await db.query.purchases.findMany({
      where: eq(purchases.userId, userId),
      orderBy: desc(purchases.id),
      with: {
        supplier: true,
        manufacturer: true,
        challanType: true,
        items: {
          with: {
            item: true,
            category: true,
            subCategory: true,
            brand: true,
            size: true,
            color: true,
            unit: true
          }
        }
      }
    });

    for (const p of list) {
      if (Array.isArray(p.items) && p.items.length > 1) {
        p.items = sortPurchaseItems(p.items);
      }
    }

    return c.json(
      {
        message: "ক্রয় তালিকা সফলভাবে পাওয়া গেছে",
        data: list
      },
      HttpStatusCodes.OK
    );
  } catch (error) {
    console.error("List purchases error:", error);
    return c.json({ message: "ক্রয় তালিকা লোড করা যায়নি" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const createPurchase: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  try {
    const body = await c.req.json();
    const rawItems = sortPurchaseItems(Array.isArray(body.items) ? body.items : []);

    if (rawItems.length === 0) {
      return c.json({ message: "চালানে অন্তত একটি পণ্য যোগ করুন" }, HttpStatusCodes.UNPROCESSABLE_ENTITY);
    }

    const challanTypeId = body.challanTypeId ? Number(body.challanTypeId) : null;
    const supplierId = body.supplierId ? Number(body.supplierId) : null;
    const manufacturerId = body.manufacturerId ? Number(body.manufacturerId) : null;
    const challanNumber = (body.challanNumber || "").trim();
    const challanDate = (body.challanDate || new Date().toISOString().split("T")[0]).trim();
    const otherExpenses = Math.max(0, Number(body.otherExpenses) || 0);
    const discountAmount = Math.max(0, Number(body.discountAmount) || 0);
    const paidAmount = Math.max(0, Number(body.paidAmount) || 0);

    const paymentMethod = body.paymentMethod && String(body.paymentMethod).trim()
      ? String(body.paymentMethod).trim()
      : (paidAmount > 0 ? "cash" : "due");
    const notes = body.notes ? body.notes.trim() : null;

    const vatMode = (body.vatMode || "excl").trim().toLowerCase() === "incl" ? "incl" : "excl";

    // 1. Calculate items pricing, subtotal, and total vat
    let itemsAmount = 0;
    let totalVatAmount = 0;

    for (const item of rawItems) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unit = Math.max(0, Number(item.unitPrice) || 0);
      const vatRate = Math.max(0, Number(item.vatRate) || 0);

      let unitWithVat = 0;
      let totalWithVat = 0;
      let unitExclVat = 0;
      let totalExclVat = 0;
      let vatAmount = 0;

      if (vatMode === "incl") {
        unitWithVat = unit;
        totalWithVat = Number((qty * unitWithVat).toFixed(2));
        unitExclVat = vatRate > 0 ? Number((unit / (1 + vatRate / 100)).toFixed(6)) : unit;
        totalExclVat = Number((qty * unitExclVat).toFixed(2));
        vatAmount = Number((totalWithVat - totalExclVat).toFixed(2));
      } else {
        unitExclVat = unit;
        totalExclVat = Number((qty * unitExclVat).toFixed(2));
        unitWithVat = vatRate > 0 ? Number((unit * (1 + vatRate / 100)).toFixed(6)) : unit;
        totalWithVat = Number((qty * unitWithVat).toFixed(2));
        vatAmount = Number((totalWithVat - totalExclVat).toFixed(2));
      }

      item._computed = {
        unitExclVat,
        totalExclVat,
        unitWithVat,
        totalWithVat,
        vatRate,
        vatAmount
      };

      itemsAmount += totalWithVat;
      totalVatAmount += vatAmount;
    }

    // Clamp discount to subtotal so header totals and per-line landed-cost distribution reconcile.
    const effectiveDiscountAmount = Math.min(discountAmount, itemsAmount);
    const totalAmount = Math.max(0, itemsAmount - effectiveDiscountAmount);
    const dueAmount = Math.max(0, totalAmount - paidAmount);

    // 2. Insert purchase header (entry date is auto-managed by database created_at)
    const [purchase] = await db
      .insert(purchases)
      .values({
        userId,
        supplierId,
        manufacturerId,
        challanTypeId,
        challanNumber,
        challanDate,
        vatMode,
        itemsAmount: String(itemsAmount.toFixed(2)),
        totalVatAmount: String(totalVatAmount.toFixed(2)),
        otherExpenses: String(otherExpenses.toFixed(2)),
        discountAmount: String(effectiveDiscountAmount.toFixed(2)),
        totalAmount: String(totalAmount.toFixed(2)),
        paidAmount: String(paidAmount.toFixed(2)),
        dueAmount: String(dueAmount.toFixed(2)),
        paymentMethod,
        status: dueAmount > 0 ? "partial" : "completed",
        notes
      })
      .returning();

    // 3. Process line items with Landed Unit Cost & 14-digit pure numeric code
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yymm = `${yy}${mm}`;

    const createdItems = [];

    for (const item of rawItems) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const comp = item._computed || {};
      const lineTotal = comp.totalWithVat || Math.max(0, Number(item.totalPrice) || 0);

      // Landed cost proportional distribution:
      const netExtra = otherExpenses - effectiveDiscountAmount;
      const itemExtra = itemsAmount > 0 ? (lineTotal / itemsAmount) * netExtra : 0;
      const finalLineCost = Math.max(0, lineTotal + itemExtra);
      const unitCost = Number((finalLineCost / qty).toFixed(2));
      const actualPurchasePrice = String(Number(item.unitPrice || comp.unitWithVat || comp.unitExclVat || 0).toFixed(2));

      const itemName = (item.name || "").trim();
      const categoryId = item.categoryId ? Number(item.categoryId) : null;
      const subCategoryId = item.subCategoryId ? Number(item.subCategoryId) : null;
      const brandId = item.brandId ? Number(item.brandId) : null;
      if (!brandId) {
        return c.json({ message: `"${itemName || 'পণ্য'}" এর জন্য ব্র্যান্ড নির্বাচন করা বাধ্যতামূলক` }, HttpStatusCodes.BAD_REQUEST);
      }
      const sizeId = item.sizeId ? Number(item.sizeId) : null;
      const colorId = item.colorId ? Number(item.colorId) : null;
      const unitId = item.unitId ? Number(item.unitId) : null;

      // Method 2 Barcode: VariantHex(4) - YearDigit(1) MonthHex(1) Batch(1) e.g. 0009-6B1
      let code = (item.code || "").trim();
      const challanDateObj = challanDate ? new Date(challanDate) : new Date();
      const pDate = isNaN(challanDateObj.getTime()) ? new Date() : challanDateObj;
      const yearDigit = String(pDate.getFullYear()).slice(-1);
      const monthHex = (pDate.getMonth() + 1).toString(16).toUpperCase();

      if (!code || code.length > 8) {
        if (item.itemId) {
          const hexItem = Number(item.itemId).toString(16).toUpperCase().padStart(4, "0");
          code = `${hexItem}-${yearDigit}${monthHex}1`;
        }
      }

      // Create or update item in items table to increment stock and set purchase price
      let itemId = item.itemId ? Number(item.itemId) : null;
      const sellingPriceNum = item.sellingPrice !== undefined && item.sellingPrice !== null && !isNaN(Number(item.sellingPrice))
        ? Math.max(0, Number(item.sellingPrice))
        : 0;
      const sellingPriceVal = String(sellingPriceNum.toFixed(2));

      // Match item by base name, sizeId, AND colorId so each variant remains distinct
      const cleanBaseName = itemName.replace(/_DGN\d+.*$/i, "").trim().toLowerCase();
      let matchedItem: any = null;

      if (itemId) {
        const [candidate] = await db.select().from(items).where(and(eq(items.id, itemId), eq(items.userId, userId)));
        if (
          candidate &&
          (candidate.sizeId ?? null) === (sizeId ?? null) &&
          ((candidate.colorId ?? null) === (colorId ?? null) || !colorId || !candidate.colorId)
        ) {
          matchedItem = candidate;
        }
      }

      if (!matchedItem) {
        // Prefer exact variant match (base name + size + color). Never overwrite a different variant's identity.
        const userItems = await db.select().from(items).where(and(
          eq(items.userId, userId),
          sizeId ? eq(items.sizeId, sizeId) : isNull(items.sizeId)
        ));
        matchedItem = userItems.find((ui) => {
          const sameBase = (ui.name || "").replace(/_DGN\d+.*$/i, "").trim().toLowerCase() === cleanBaseName;
          const sameColor = (ui.colorId ?? null) === (colorId ?? null);
          return sameBase && sameColor;
        }) || userItems.find((ui) => {
          const sameBase = (ui.name || "").replace(/_DGN\d+.*$/i, "").trim().toLowerCase() === cleanBaseName;
          // Fallback only when both sides have no color assigned (legacy data)
          return sameBase && !ui.colorId && !colorId;
        }) || null;
      }

      if (matchedItem) {
        itemId = matchedItem.id;
        // Keep the item's canonical barcode. Never overwrite it with a purchase-line code (can be duplicate/stale).
        const canonicalBarcode =
          matchedItem.barcode && matchedItem.barcode.length <= 8
            ? matchedItem.barcode
            : `${Number(matchedItem.id).toString(16).toUpperCase().padStart(4, "0")}-${yearDigit}${monthHex}1`;
        const colorHex = colorId ? `-${Number(colorId).toString(16).toUpperCase().padStart(2, "0")}` : "";
        code = `${canonicalBarcode}${colorHex}`;

        await db.execute(sql`
          UPDATE "items"
          SET "stock_quantity" = "stock_quantity" + ${qty},
              "purchase_price" = ${actualPurchasePrice},
              "selling_price" = ${sellingPriceVal !== "0.00" ? sellingPriceVal : (matchedItem.sellingPrice ?? "0.00")},
              "barcode" = ${canonicalBarcode},
              "color_id" = COALESCE("color_id", ${colorId || null}),
              "size_id" = COALESCE("size_id", ${sizeId || null}),
              "updated_at" = now()
          WHERE "id" = ${itemId} AND "user_id" = ${userId}
        `);
      } else {
        // Create new variant item in items table
        const [newItem] = await db
          .insert(items)
          .values({
            userId,
            name: itemName,
            code: null,
            barcode: null,
            categoryId,
            subCategoryId,
            brandId,
            sizeId,
            colorId,
            unitId,
            supplierId,
            manufacturerId,
            purchasePrice: actualPurchasePrice,
            sellingPrice: sellingPriceVal,
            stockQuantity: qty,
            isActive: true
          })
          .returning();
        itemId = newItem.id;
        const hexItem = Number(newItem.id).toString(16).toUpperCase().padStart(4, "0");
        const colorHex = colorId ? `-${Number(colorId).toString(16).toUpperCase().padStart(2, "0")}` : "";
        code = `${hexItem}-${yearDigit}${monthHex}1${colorHex}`;
        const maxCodeRes = await db.execute(sql`
          SELECT COALESCE(MAX(
            CASE WHEN "code" ~* '^PRD-[0-9]+$' THEN SUBSTRING("code" FROM 5)::int ELSE 0 END
          ), 0)::int AS max_num
          FROM "items" WHERE "user_id" = ${userId}
        `);
        const nextPrdNum = Number(((maxCodeRes as any).rows || maxCodeRes)[0]?.max_num || 0) + 1;
        await db.update(items).set({ code: `PRD-${nextPrdNum}`, barcode: `${hexItem}-${yearDigit}${monthHex}1` }).where(eq(items.id, newItem.id));
      }

      // Insert purchase item record with all 21 audit/accounting fields
      const [pItem] = await db
        .insert(purchaseItems)
        .values({
          purchaseId: purchase.id,
          itemId,
          name: itemName,
          categoryId,
          subCategoryId,
          brandId,
          sizeId,
          colorId,
          unitId,
          quantity: qty,
          unitPriceExclVat: String((comp.unitExclVat ?? 0).toFixed(2)),
          vatRate: String((comp.vatRate ?? 0).toFixed(2)),
          vatAmount: String((comp.vatAmount ?? 0).toFixed(2)),
          unitPriceWithVat: String((comp.unitWithVat ?? 0).toFixed(2)),
          totalPrice: String(lineTotal.toFixed(2)),
          allocatedExpense: String(itemExtra.toFixed(2)),
          unitCost: String(unitCost.toFixed(2)),
          sellingPrice: sellingPriceVal,
          code
        })
        .returning();

      createdItems.push(pItem);
    }

    await syncInventoryStockAndItems(userId, true);
    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });

    return c.json(
      {
        message: "নতুন ক্রয় চালান সফলভাবে সংরক্ষিত হয়েছে এবং স্টক আপডেট হয়েছে",
        data: {
          ...purchase,
          items: createdItems
        }
      },
      HttpStatusCodes.CREATED
    );
  } catch (error) {
    console.error("Create purchase error:", error);
    return c.json({ message: "ক্রয় চালান সংরক্ষণ করতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const updatePurchase: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const purchaseId = Number(c.req.param("id"));
  if (isNaN(purchaseId)) return c.json({ message: "অবৈধ চালান আইডি" }, HttpStatusCodes.BAD_REQUEST);

  try {
    const [existingPurchase] = await db
      .select()
      .from(purchases)
      .where(and(eq(purchases.id, purchaseId), eq(purchases.userId, userId)));

    if (!existingPurchase) {
      return c.json({ message: "ক্রয় চালান পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
    }

    const body = await c.req.json();
    const rawItems = sortPurchaseItems(Array.isArray(body.items) ? body.items : []);

    if (rawItems.length === 0) {
      return c.json({ message: "চালানে অন্তত একটি পণ্য যোগ করুন" }, HttpStatusCodes.UNPROCESSABLE_ENTITY);
    }

    const challanTypeId = body.challanTypeId ? Number(body.challanTypeId) : null;
    const supplierId = body.supplierId ? Number(body.supplierId) : null;
    const manufacturerId = body.manufacturerId ? Number(body.manufacturerId) : null;
    const challanNumber = (body.challanNumber || "").trim();
    const challanDate = (body.challanDate || new Date().toISOString().split("T")[0]).trim();
    const otherExpenses = Math.max(0, Number(body.otherExpenses) || 0);
    const discountAmount = Math.max(0, Number(body.discountAmount) || 0);
    const paidAmount = Math.max(0, Number(body.paidAmount) || 0);

    const paymentMethod = body.paymentMethod && String(body.paymentMethod).trim()
      ? String(body.paymentMethod).trim()
      : (paidAmount > 0 ? "cash" : "due");
    const notes = body.notes ? body.notes.trim() : null;

    const vatMode = (body.vatMode || "excl").trim().toLowerCase() === "incl" ? "incl" : "excl";

    // Revert stock for existing purchase items
    const oldPItems = await db
      .select()
      .from(purchaseItems)
      .where(eq(purchaseItems.purchaseId, purchaseId));

    for (const oldIt of oldPItems) {
      if (oldIt.itemId) {
        const qtyToRevert = Math.max(0, Number(oldIt.quantity) || 0);
        await db.execute(sql`
          UPDATE "items"
          SET "stock_quantity" = GREATEST(0, "stock_quantity" - ${qtyToRevert}),
              "updated_at" = now()
          WHERE "id" = ${Number(oldIt.itemId)} AND "user_id" = ${userId}
        `);
      }
    }

    // Delete old purchase items
    await db.delete(purchaseItems).where(eq(purchaseItems.purchaseId, purchaseId));

    // Calculate items pricing, subtotal, and total vat
    let itemsAmount = 0;
    let totalVatAmount = 0;

    for (const item of rawItems) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unit = Math.max(0, Number(item.unitPrice) || 0);
      const vatRate = Math.max(0, Number(item.vatRate) || 0);

      let unitWithVat = 0;
      let totalWithVat = 0;
      let unitExclVat = 0;
      let totalExclVat = 0;
      let vatAmount = 0;

      if (vatMode === "incl") {
        unitWithVat = unit;
        totalWithVat = Number((qty * unitWithVat).toFixed(2));
        unitExclVat = vatRate > 0 ? Number((unit / (1 + vatRate / 100)).toFixed(6)) : unit;
        totalExclVat = Number((qty * unitExclVat).toFixed(2));
        vatAmount = Number((totalWithVat - totalExclVat).toFixed(2));
      } else {
        unitExclVat = unit;
        totalExclVat = Number((qty * unitExclVat).toFixed(2));
        unitWithVat = vatRate > 0 ? Number((unit * (1 + vatRate / 100)).toFixed(6)) : unit;
        totalWithVat = Number((qty * unitWithVat).toFixed(2));
        vatAmount = Number((totalWithVat - totalExclVat).toFixed(2));
      }

      item._computed = {
        unitExclVat,
        totalExclVat,
        unitWithVat,
        totalWithVat,
        vatRate,
        vatAmount
      };

      itemsAmount += totalWithVat;
      totalVatAmount += vatAmount;
    }

    const effectiveDiscountAmount = Math.min(discountAmount, itemsAmount);
    const totalAmount = Math.max(0, itemsAmount - effectiveDiscountAmount);
    const dueAmount = Math.max(0, totalAmount - paidAmount);

    // Update purchase header
    const [updatedPurchase] = await db
      .update(purchases)
      .set({
        supplierId,
        manufacturerId,
        challanTypeId,
        challanNumber,
        challanDate,
        vatMode,
        itemsAmount: String(itemsAmount.toFixed(2)),
        totalVatAmount: String(totalVatAmount.toFixed(2)),
        otherExpenses: String(otherExpenses.toFixed(2)),
        discountAmount: String(effectiveDiscountAmount.toFixed(2)),
        totalAmount: String(totalAmount.toFixed(2)),
        paidAmount: String(paidAmount.toFixed(2)),
        dueAmount: String(dueAmount.toFixed(2)),
        paymentMethod,
        status: dueAmount > 0 ? "partial" : "completed",
        notes,
        updatedAt: new Date()
      })
      .where(and(eq(purchases.id, purchaseId), eq(purchases.userId, userId)))
      .returning();

    // Process line items with Landed Unit Cost
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yymm = `${yy}${mm}`;

    const createdItems = [];

    for (const item of rawItems) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const comp = item._computed || {};
      const lineTotal = comp.totalWithVat || Math.max(0, Number(item.totalPrice) || 0);

      const netExtra = otherExpenses - effectiveDiscountAmount;
      const itemExtra = itemsAmount > 0 ? (lineTotal / itemsAmount) * netExtra : 0;
      const finalLineCost = Math.max(0, lineTotal + itemExtra);
      const unitCost = Number((finalLineCost / qty).toFixed(2));

      const itemName = (item.name || "").trim();
      const categoryId = item.categoryId ? Number(item.categoryId) : null;
      const subCategoryId = item.subCategoryId ? Number(item.subCategoryId) : null;
      const brandId = item.brandId ? Number(item.brandId) : null;
      if (!brandId) {
        return c.json(
          { message: `"${itemName || 'পণ্য'}" এর জন্য ব্র্যান্ড নির্বাচন করা বাধ্যতামূলক` },
          HttpStatusCodes.BAD_REQUEST
        );
      }
      const sizeId = item.sizeId ? Number(item.sizeId) : null;
      const colorId = item.colorId ? Number(item.colorId) : null;
      const unitId = item.unitId ? Number(item.unitId) : null;

      // Method 2 Barcode: VariantHex(4) - YearDigit(1) MonthHex(1) Batch(1) e.g. 0009-6B1
      let code = (item.code || "").trim();
      const challanDateObj = challanDate ? new Date(challanDate) : new Date();
      const pDate = isNaN(challanDateObj.getTime()) ? new Date() : challanDateObj;
      const yearDigit = String(pDate.getFullYear()).slice(-1);
      const monthHex = (pDate.getMonth() + 1).toString(16).toUpperCase();

      if (!code || code.length > 8) {
        if (item.itemId) {
          const hexItem = Number(item.itemId).toString(16).toUpperCase().padStart(4, "0");
          code = `${hexItem}-${yearDigit}${monthHex}1`;
        }
      }

      let itemId = item.itemId ? Number(item.itemId) : null;
      const sellingPriceNum = item.sellingPrice !== undefined && item.sellingPrice !== null && !isNaN(Number(item.sellingPrice))
        ? Math.max(0, Number(item.sellingPrice))
        : 0;
      const sellingPriceVal = String(sellingPriceNum.toFixed(2));

      if (itemId) {
        let actualItemId = itemId;
        const [existingItem] = await db.select().from(items).where(and(eq(items.id, itemId), eq(items.userId, userId)));
        if (existingItem) {
          const sizeMatches = (existingItem.sizeId ?? null) === (sizeId ?? null);
          const colorMatches = (existingItem.colorId ?? null) === (colorId ?? null) || !colorId || !existingItem.colorId;
          if (!(sizeMatches && colorMatches)) {
            const existingBaseName = (existingItem.name || "").replace(/_DGN\d+.*$/i, "").trim().toLowerCase();
            const userItems = await db.select().from(items).where(and(eq(items.userId, userId), sizeId ? eq(items.sizeId, sizeId) : isNull(items.sizeId)));
            const matchingItem = userItems.find((ui) => {
              const sameBase = (ui.name || "").replace(/_DGN\d+.*$/i, "").trim().toLowerCase() === existingBaseName;
              return sameBase && ((ui.colorId ?? null) === (colorId ?? null));
            }) || userItems.find((ui) => {
              const sameBase = (ui.name || "").replace(/_DGN\d+.*$/i, "").trim().toLowerCase() === existingBaseName;
              return sameBase && !ui.colorId && !colorId;
            });
            if (matchingItem) actualItemId = matchingItem.id;
          }
        }
        itemId = actualItemId;

        const [itemToUpdate] = await db.select().from(items).where(and(eq(items.id, itemId), eq(items.userId, userId)));
        if (itemToUpdate) {
          const canonicalBarcode =
            itemToUpdate.barcode && String(itemToUpdate.barcode).length <= 8
              ? itemToUpdate.barcode
              : `${Number(itemToUpdate.id).toString(16).toUpperCase().padStart(4, "0")}-${yearDigit}${monthHex}1`;
          const colorHex = colorId ? `-${Number(colorId).toString(16).toUpperCase().padStart(2, "0")}` : "";
          code = `${canonicalBarcode}${colorHex}`;
          await db.execute(sql`
            UPDATE "items"
            SET "stock_quantity" = "stock_quantity" + ${qty},
                "purchase_price" = ${String(unitCost)},
                "selling_price" = ${sellingPriceVal},
                "barcode" = ${canonicalBarcode},
                "color_id" = COALESCE("color_id", ${colorId || null}),
                "size_id" = COALESCE("size_id", ${sizeId || null}),
                "updated_at" = now()
            WHERE "id" = ${itemId} AND "user_id" = ${userId}
          `);
        } else {
          // Stale itemId: create a new variant instead of inserting a broken FK.
          itemId = null;
        }
      }
      if (!itemId) {
        const [newItem] = await db
          .insert(items)
          .values({
            userId,
            name: itemName,
            code: null,
            barcode: null,
            categoryId,
            subCategoryId,
            brandId,
            sizeId,
            colorId,
            unitId,
            supplierId,
            manufacturerId,
            purchasePrice: String(unitCost),
            sellingPrice: sellingPriceVal,
            stockQuantity: qty,
            isActive: true
          })
          .returning();
        itemId = newItem.id;
        const hexItem = Number(newItem.id).toString(16).toUpperCase().padStart(4, "0");
        const colorHex = colorId ? `-${Number(colorId).toString(16).toUpperCase().padStart(2, "0")}` : "";
        code = `${hexItem}-${yearDigit}${monthHex}1${colorHex}`;
        const maxCodeRes = await db.execute(sql`
          SELECT COALESCE(MAX(
            CASE WHEN "code" ~* '^PRD-[0-9]+$' THEN SUBSTRING("code" FROM 5)::int ELSE 0 END
          ), 0)::int AS max_num
          FROM "items" WHERE "user_id" = ${userId}
        `);
        const nextPrdNum = Number(((maxCodeRes as any).rows || maxCodeRes)[0]?.max_num || 0) + 1;
        await db.update(items).set({ code: `PRD-${nextPrdNum}`, barcode: `${hexItem}-${yearDigit}${monthHex}1` }).where(eq(items.id, newItem.id));
      }

      const [pItem] = await db
        .insert(purchaseItems)
        .values({
          purchaseId,
          itemId,
          name: itemName,
          categoryId,
          subCategoryId,
          brandId,
          sizeId,
          colorId,
          unitId,
          quantity: qty,
          unitPriceExclVat: String((comp.unitExclVat ?? 0).toFixed(2)),
          vatRate: String((comp.vatRate ?? 0).toFixed(2)),
          vatAmount: String((comp.vatAmount ?? 0).toFixed(2)),
          unitPriceWithVat: String((comp.unitWithVat ?? 0).toFixed(2)),
          totalPrice: String(lineTotal.toFixed(2)),
          allocatedExpense: String(itemExtra.toFixed(2)),
          unitCost: String(unitCost.toFixed(2)),
          sellingPrice: sellingPriceVal,
          code
        })
        .returning();

      createdItems.push(pItem);
    }

    await syncInventoryStockAndItems(userId, true);
    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });

    return c.json(
      {
        message: "ক্রয় চালান সফলভাবে আপডেট করা হয়েছে এবং স্টক সমন্বয় করা হয়েছে",
        data: {
          ...updatedPurchase,
          items: createdItems
        }
      },
      HttpStatusCodes.OK
    );
  } catch (error) {
    console.error("Update purchase error:", error);
    return c.json({ message: "ক্রয় চালান আপডেট করতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const deletePurchase: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const purchaseId = Number(c.req.param("id"));
  if (isNaN(purchaseId)) return c.json({ message: "অবৈধ চালান আইডি" }, HttpStatusCodes.BAD_REQUEST);

  try {
    const [purchase] = await db
      .select()
      .from(purchases)
      .where(and(eq(purchases.id, purchaseId), eq(purchases.userId, userId)));

    if (!purchase) {
      return c.json({ message: "ক্রয় চালান পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
    }

    // Revert stock for all purchase items
    const pItems = await db
      .select()
      .from(purchaseItems)
      .where(eq(purchaseItems.purchaseId, purchaseId));

    for (const pItem of pItems) {
      if (pItem.itemId) {
        const qtyToRevert = Math.max(0, Number(pItem.quantity) || 0);
        await db.execute(sql`
          UPDATE "items"
          SET "stock_quantity" = GREATEST(0, "stock_quantity" - ${qtyToRevert}),
              "updated_at" = now()
          WHERE "id" = ${Number(pItem.itemId)} AND "user_id" = ${userId}
        `);
      }
    }

    // Delete purchase items & purchase
    await db.delete(purchaseItems).where(eq(purchaseItems.purchaseId, purchaseId));
    await db.delete(purchases).where(eq(purchases.id, purchaseId));
    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });

    return c.json({ message: "ক্রয় চালান সফলভাবে মুছে ফেলা হয়েছে এবং স্টক সমন্বয় করা হয়েছে" }, HttpStatusCodes.OK);
  } catch (error) {
    console.error("Delete purchase error:", error);
    return c.json({ message: "ক্রয় চালান মুছতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get Media Configuration (Current Superadmin settings)
 */
export const getMediaConfig: Handler = async (c: any) => {
  try {
    const rows = await db.select().from(settings).where(eq(settings.group, "media"));
    const config: Record<string, any> = {};
    for (const r of rows) {
      if (r.key) config[r.key] = r.value;
    }
    return c.json({
      data: {
        uploadMode: config.media_upload_mode || "both",
        maxSizeMb: Number(config.media_max_size_mb) || 2,
        allowedFormats: config.media_allowed_formats || "jpg,jpeg,png,webp"
      }
    }, HttpStatusCodes.OK);
  } catch (err) {
    return c.json({
      data: {
        uploadMode: "both",
        maxSizeMb: 2,
        allowedFormats: "jpg,jpeg,png,webp"
      }
    }, HttpStatusCodes.OK);
  }
};

/**
 * Upload Image (Direct file upload)
 * Checks Superadmin media settings before proceeding
 */
export const uploadMediaImage: Handler = async (c: any) => {
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  // Check superadmin media settings
  const mediaSettingsRows = await db.select().from(settings).where(eq(settings.group, "media"));
  const mediaConfig: Record<string, string> = {};
  for (const row of mediaSettingsRows) {
    if (row.key && row.value) mediaConfig[row.key] = row.value;
  }

  const uploadMode = mediaConfig.media_upload_mode || "both";
  if (uploadMode === "google_drive") {
    return c.json(
      { message: "সুপারএডমিন সরাসরি ফাইল আপলোড বন্ধ রেখেছেন। শুধুমাত্র গুগল ড্রাইভ বা ওয়েব লিংক ব্যবহার করুন।" },
      HttpStatusCodes.FORBIDDEN
    );
  }

  const maxMb = Number(mediaConfig.media_max_size_mb || 2);
  const allowedFormats = (mediaConfig.media_allowed_formats || "jpg,jpeg,png,webp").split(",").map((s) => s.trim().toLowerCase());

  try {
    const body = await c.req.parseBody();
    const file = body["file"] as File | undefined;
    if (!file || typeof file === "string") {
      return c.json({ message: "কোনো ফাইল সিলেক্ট করা হয়নি" }, HttpStatusCodes.BAD_REQUEST);
    }

    if (file.size > maxMb * 1024 * 1024) {
      return c.json({ message: `ফাইলের সাইজ সর্বোচ্চ ${maxMb}MB হতে পারবে` }, HttpStatusCodes.BAD_REQUEST);
    }

    const origName = file.name || "image.jpg";
    const ext = path.extname(origName).replace(".", "").toLowerCase() || "jpg";
    if (!allowedFormats.includes(ext)) {
      return c.json({ message: `অনুমোদিত ফরম্যাট: ${allowedFormats.join(", ")}` }, HttpStatusCodes.BAD_REQUEST);
    }

    const uniqueName = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const uploadDir = path.resolve(process.cwd(), "src/storage/app/public/uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(path.join(uploadDir, uniqueName), buffer);

    const publicUrl = `/storage/uploads/${uniqueName}`;
    return c.json({
      message: "ছবি সফলভাবে আপলোড হয়েছে",
      data: { url: publicUrl, filename: uniqueName }
    }, HttpStatusCodes.OK);
  } catch (err: any) {
    console.error("Upload image error:", err);
    return c.json({ message: "ছবি আপলোড করতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Update Purchase Attachments (Document URL & Product Image URLs)
 */
export const updatePurchaseAttachments: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const purchaseId = Number(c.req.param("id"));
  if (isNaN(purchaseId)) return c.json({ message: "ভুল চালান আইডি" }, HttpStatusCodes.BAD_REQUEST);

  try {
    const [purchase] = await db
      .select()
      .from(purchases)
      .where(and(eq(purchases.id, purchaseId), eq(purchases.userId, userId)));

    if (!purchase) {
      return c.json({ message: "ক্রয় চালান পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
    }

    const body = await c.req.json();
    const documentUrl = body.documentUrl !== undefined ? (body.documentUrl ? String(body.documentUrl).trim() : null) : undefined;
    const itemImages = Array.isArray(body.itemImages) ? body.itemImages : [];

    // 1. Update purchase document_url if provided
    if (documentUrl !== undefined) {
      await db
        .update(purchases)
        .set({ documentUrl, updatedAt: new Date() })
        .where(eq(purchases.id, purchaseId));
    }

    // 2. Update each item's image_url
    for (const it of itemImages) {
      if (it.itemId) {
        const img = it.imageUrl ? String(it.imageUrl).trim() : null;
        await db
          .update(items)
          .set({ imageUrl: img, updatedAt: new Date() })
          .where(and(eq(items.id, Number(it.itemId)), eq(items.userId, userId)));
      }
    }

    return c.json({ message: "ছবি ও ডকুমেন্টস সফলভাবে সংরক্ষিত হয়েছে" }, HttpStatusCodes.OK);
  } catch (error) {
    console.error("Update purchase attachments error:", error);
    return c.json({ message: "সংযুক্তি সংরক্ষণ করতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

/* -------------------------------------------------------------
 * 7. Item Pricing Controllers (মূল্য নির্ধারণ ব্যবস্থাপনা)
 * ----------------------------------------------------------- */
export const listItemPricings: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  try {
    const list = await db.query.itemPricings.findMany({
      where: eq(itemPricings.userId, userId),
      orderBy: desc(itemPricings.id),
      with: {
        item: {
          with: {
            category: true,
            subCategory: true,
            brand: true,
            size: true,
            color: true,
            unit: true
          }
        }
      }
    });

    return c.json({ message: "Success", data: list }, HttpStatusCodes.OK);
  } catch (error) {
    console.error("List item pricings error:", error);
    return c.json({ message: "মূল্য নির্ধারণ তালিকা লোড করা যায়নি" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const saveItemPricing: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  try {
    const body = await c.req.json();
    const itemId = Number(body.itemId);
    const sellingPrice = Number(body.sellingPrice);
    const effectiveDate = (body.effectiveDate || "").trim();
    const notes = (body.notes || "").trim();
    const pricingId = body.id ? Number(body.id) : null;

    if (!itemId || isNaN(itemId)) {
      return c.json({ message: "অনুগ্রহ করে পণ্য নির্বাচন করুন" }, HttpStatusCodes.UNPROCESSABLE_ENTITY);
    }
    if (isNaN(sellingPrice) || sellingPrice <= 0) {
      return c.json({ message: "সঠিক বিক্রয়মূল্য লিখুন (০ এর বেশি হতে হবে)" }, HttpStatusCodes.UNPROCESSABLE_ENTITY);
    }
    if (!effectiveDate) {
      return c.json({ message: "কার্যকর করার তারিখ উল্লেখ করুন" }, HttpStatusCodes.UNPROCESSABLE_ENTITY);
    }

    // Verify item belongs to user
    const [item] = await db
      .select()
      .from(items)
      .where(and(eq(items.id, itemId), eq(items.userId, userId)));

    if (!item) {
      return c.json({ message: "পণ্যটি পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
    }

    // Find latest purchase information (challan date & landed unit cost)
    const [latestPurchase] = await db
      .select({
        challanDate: purchases.challanDate,
        unitCost: purchaseItems.unitCost
      })
      .from(purchaseItems)
      .innerJoin(purchases, eq(purchases.id, purchaseItems.purchaseId))
      .where(and(eq(purchaseItems.itemId, itemId), eq(purchases.userId, userId)))
      .orderBy(desc(purchases.id), desc(purchaseItems.id))
      .limit(1);

    const challanDate = body.challanDate || latestPurchase?.challanDate || null;
    const purchasePrice = latestPurchase?.unitCost !== undefined && latestPurchase?.unitCost !== null
      ? String(Number(latestPurchase.unitCost).toFixed(2))
      : String(Number(item.purchasePrice || 0).toFixed(2));

    // রেট কার্যকর করার তারিখ: চালান তারিখের সাথে স্বয়ংক্রিয় সমন্বয় (ইউজার যাতে কোনো বাধার সম্মুখীন না হন)
    let finalEffectiveDate = effectiveDate;
    if (challanDate) {
      const effD = new Date(effectiveDate).getTime();
      const challanD = new Date(challanDate).getTime();
      if (!isNaN(effD) && !isNaN(challanD) && effD < challanD) {
        finalEffectiveDate = challanDate;
      }
    }

    const vatRate = body.vatRate !== undefined && body.vatRate !== null ? String(Number(body.vatRate).toFixed(2)) : "0";
    const vatType = body.vatType || "inclusive";
    const discount = body.discount !== undefined && body.discount !== null ? String(Number(body.discount).toFixed(2)) : "0";
    const discountType = body.discountType === "fixed" ? "fixed" : "percent";

    let record: any = null;
    if (pricingId) {
      const [updated] = await db
        .update(itemPricings)
        .set({
          itemId,
          purchasePrice,
          sellingPrice: String(sellingPrice.toFixed(2)),
          effectiveDate: finalEffectiveDate,
          challanDate,
          vatRate,
          vatType,
          discount,
          discountType,
          notes,
          updatedAt: new Date()
        })
        .where(and(eq(itemPricings.id, pricingId), eq(itemPricings.userId, userId)))
        .returning();
      record = updated;
    } else {
      const [existing] = await db
        .select()
        .from(itemPricings)
        .where(and(eq(itemPricings.itemId, itemId), eq(itemPricings.userId, userId)))
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(itemPricings)
          .set({
            purchasePrice,
            sellingPrice: String(sellingPrice.toFixed(2)),
            effectiveDate: finalEffectiveDate,
          challanDate,
            vatRate,
            vatType,
            discount,
            discountType,
            notes,
            updatedAt: new Date()
          })
          .where(eq(itemPricings.id, existing.id))
          .returning();
        record = updated;
      } else {
        const [created] = await db
          .insert(itemPricings)
          .values({
            userId,
            itemId,
            purchasePrice,
            sellingPrice: String(sellingPrice.toFixed(2)),
            effectiveDate: finalEffectiveDate,
          challanDate,
            vatRate,
            vatType,
            discount,
            discountType,
            notes
          })
          .returning();
        record = created;
      }
    }

    // Sync items table
    await db
      .update(items)
      .set({
        sellingPrice: String(sellingPrice.toFixed(2)),
        purchasePrice,
        priceEffectiveDate: finalEffectiveDate,
        discount,
        discountType,
        updatedAt: new Date()
      })
      .where(eq(items.id, itemId));

    return c.json(
      {
        message: "পণ্যের মূল্য নির্ধারণ সফলভাবে সংরক্ষিত হয়েছে",
        data: record
      },
      HttpStatusCodes.OK
    );
  } catch (error) {
    console.error("Save item pricing error:", error);
    return c.json({ message: "মূল্য নির্ধারণ সংরক্ষণ করা যায়নি" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const deleteItemPricing: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const id = Number(c.req.param("id"));
  if (!id) return c.json({ message: "আইডি পাওয়া যায়নি" }, HttpStatusCodes.BAD_REQUEST);

  try {
    const [record] = await db
      .select()
      .from(itemPricings)
      .where(and(eq(itemPricings.id, id), eq(itemPricings.userId, userId)));

    if (!record) {
      return c.json({ message: "রেকর্ড পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
    }

    // Delete record from item_pricings
    await db.delete(itemPricings).where(eq(itemPricings.id, id));

    // Reset items sellingPrice & priceEffectiveDate
    if (record.itemId) {
      await db
        .update(items)
        .set({
          sellingPrice: "0",
          priceEffectiveDate: null,
          updatedAt: new Date()
        })
        .where(eq(items.id, record.itemId));
    }

    return c.json({ message: "মূল্য নির্ধারণ রেকর্ড সফলভাবে মুছে ফেলা হয়েছে", data: { id } }, HttpStatusCodes.OK);
  } catch (error) {
    console.error("Delete item pricing error:", error);
    return c.json({ message: "রেকর্ড মুছতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

/**
 * 8. Sales (পণ্য বিক্রয় ও পিওএস) CRUD
 */

export const listSales: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  try {
    const list = await db.query.sales.findMany({
      where: eq(sales.userId, userId),
      orderBy: [desc(sales.id)],
      with: {
        items: true,
        customer: true
      }
    });

    return c.json({ message: "Success", data: list }, HttpStatusCodes.OK);
  } catch (error) {
    console.error("List sales error:", error);
    return c.json({ message: "বিক্রয় তালিকা লোড করতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const getSaleById: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const id = Number(c.req.param("id"));
  if (!id) return c.json({ message: "আইডি পাওয়া যায়নি" }, HttpStatusCodes.BAD_REQUEST);

  try {
    const sale = await db.query.sales.findFirst({
      where: and(eq(sales.id, id), eq(sales.userId, userId)),
      with: {
        items: true,
        customer: true
      }
    });

    if (!sale) {
      return c.json({ message: "বিক্রয় রেকর্ড পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
    }

    return c.json({ message: "Success", data: sale }, HttpStatusCodes.OK);
  } catch (error) {
    console.error("Get sale error:", error);
    return c.json({ message: "বিক্রয় বিবরণ লোড করতে ব্যর্থ হয়েছে" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

function formatInvoiceNumber(pattern: string, prefix: string, count: number): string {
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const yy = yyyy.slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");

  let result = (pattern || "{PREFIX}-{YYYY}-{0001}").trim();
  result = result
    .replace(/\{PREFIX\}/gi, (prefix || "INV").trim().toUpperCase())
    .replace(/\{YYYY\}/gi, yyyy)
    .replace(/\{YY\}/gi, yy)
    .replace(/\{MM\}/gi, mm)
    .replace(/\{DD\}/gi, dd);

  const seqMatch = result.match(/\{(0+1|1)\}/);
  if (seqMatch) {
    const token = seqMatch[1];
    const width = token.length;
    const seqStr = String(count).padStart(width, "0");
    result = result.replace(seqMatch[0], seqStr);
  } else {
    result += `-${String(count).padStart(4, "0")}`;
  }

  return result;
}

export const createSale: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const body = await c.req.json();
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (rawItems.length === 0) {
    return c.json({ message: "কমপক্ষে একটি পণ্য যোগ করুন" }, HttpStatusCodes.BAD_REQUEST);
  }

  try {
    // 1. Get Logged-in User's name for Cashier / Salesperson
    // Requirement: "বিক্রেতা/ক্যাশিয়ার (Salesperson / Cashier): যে ডাটা এন্ট্রি করছে তার নাম বসবে।"
    const uRes = await db.execute(sql`SELECT name FROM "users" WHERE id = ${userId}`);
    const uRows: any[] = (uRes.rows || uRes) as any[];
    const cashierName = uRows[0]?.name || body.cashierName || "ক্যাশিয়ার";

    // 2. Generate Invoice Number according to company settings (invoicePattern, invoicePrefix, invoiceResetCycle)
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");

    const settingsRow = await db.query.companySettings.findFirst({
      where: eq(companySettings.userId, userId)
    });
    const prefix = (settingsRow?.invoicePrefix || "INV").trim().toUpperCase();
    const pattern = (settingsRow?.invoicePattern || "{PREFIX}-{YYYY}-{0001}").trim();
    const resetCycle = settingsRow?.invoiceResetCycle || "yearly";

    let countQuery;
    if (resetCycle === "yearly") {
      const currentYear = now.getFullYear();
      countQuery = await db.execute(sql`
        SELECT count(*)::int as count 
        FROM "sales" 
        WHERE "user_id" = ${userId} 
          AND (
            "sale_date" LIKE ${`${currentYear}-%`} 
            OR EXTRACT(YEAR FROM "created_at") = ${currentYear}
          )
      `);
    } else {
      countQuery = await db.execute(sql`
        SELECT count(*)::int as count 
        FROM "sales" 
        WHERE "user_id" = ${userId}
      `);
    }
    const currentSeq = Number((countQuery.rows || countQuery)[0]?.count || 0) + 1;
    const autoInvoiceNumber = formatInvoiceNumber(pattern, prefix, currentSeq);

    let invoiceNumber = (body.invoiceNumber || "").trim();
    if (!invoiceNumber || invoiceNumber.startsWith("INV-261025-")) {
      invoiceNumber = autoInvoiceNumber;
    }

    let customerId = body.customerId ? Number(body.customerId) : null;
    const customerType = body.customerType || "walk_in";
    const customerName = (body.customerName || "ওয়াক-ইন কাস্টমার").trim();
    const customerMobile = (body.customerMobile || "").trim();
    const customerAddress = (body.customerAddress || "").trim();

    // Wholesale & Corporate mandatory validation
    if (customerType === "wholesale" || customerType === "corporate") {
      if (!customerName || customerName === "ওয়াক-ইন কাস্টমার" || customerName === "ওয়াকিং কাস্টমার") {
        return c.json({ message: "পাইকারী ও কর্পোরেট কাস্টমারের ক্ষেত্রে নাম আবশ্যক" }, HttpStatusCodes.BAD_REQUEST);
      }
      if (!customerMobile) {
        return c.json({ message: "পাইকারী ও কর্পোরেট কাস্টমারের ক্ষেত্রে মোবাইল নম্বর আবশ্যক" }, HttpStatusCodes.BAD_REQUEST);
      }
    }

    // Auto-save new customer into customers table if not already linked
    if (!customerId && customerName && customerName !== "ওয়াক-ইন কাস্টমার" && customerName !== "ওয়াকিং কাস্টমার") {
      try {
        const [existing] = await db
          .select({ id: customers.id })
          .from(customers)
          .where(
            and(
              eq(customers.userId, userId),
              customerMobile ? eq(customers.mobile, customerMobile) : eq(customers.name, customerName)
            )
          )
          .limit(1);

        if (existing) {
          customerId = existing.id;
        } else {
          const [newCust] = await db
            .insert(customers)
            .values({
              userId,
              name: customerName,
              mobile: customerMobile || null,
              customerType,
              address: customerAddress || "কাউন্টার সেল",
              notes: "সেলস পিওএস থেকে স্বয়ংক্রিয়ভাবে সংরক্ষিত",
              isActive: true
            })
            .returning();
          if (newCust) {
            customerId = newCust.id;
          }
        }
      } catch (e) {
        console.error("Auto customer save error in createSale:", e);
      }
    }
    const saleDate = body.saleDate || `${now.getFullYear()}-${mm}-${dd}`;
    const paymentMethod = body.paymentMethod || "cash";
    const transactionId = (body.transactionId || "").trim();
    const vatMode = (body.vatMode === "exclusive" ? "exclusive" : "inclusive");
    const isDraft = body.isDraft === true || body.status === "draft";
    const notes = body.notes || "";

    // Server-side line computation (do not trust client totals)
    let subtotal = 0;
    let totalVatAmountCalc = 0;
    let totalLineAmount = 0;
    const computedLines: any[] = [];
    for (const item of rawItems) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
      const unitCost = Math.max(0, Number(item.unitCost) || 0);
      const lineDiscount = Math.max(0, Number(item.discountAmount) || 0);
      let vatRate = Number(item.vatRate || 0);
      if (item.itemId && (item.vatRate === undefined || item.vatRate === null)) {
        const [latestPricing] = await db
          .select({ vatRate: itemPricings.vatRate })
          .from(itemPricings)
          .where(and(eq(itemPricings.userId, userId), eq(itemPricings.itemId, Number(item.itemId))))
          .orderBy(desc(itemPricings.id))
          .limit(1);
        if (latestPricing && latestPricing.vatRate !== null) vatRate = Number(latestPricing.vatRate);
      }
      const base = Math.max(0, unitPrice * qty - lineDiscount);
      let lineVatAmount = 0;
      let lineTotalPrice = 0;
      if (vatMode === "inclusive") {
        lineVatAmount = vatRate > 0 ? Number((base - (base / (1 + vatRate / 100))).toFixed(2)) : 0;
        lineTotalPrice = Number(base.toFixed(2));
      } else {
        lineVatAmount = vatRate > 0 ? Number((base * (vatRate / 100)).toFixed(2)) : 0;
        lineTotalPrice = Number((base + lineVatAmount).toFixed(2));
      }
      subtotal += base;
      totalVatAmountCalc += lineVatAmount;
      totalLineAmount += lineTotalPrice;
      computedLines.push({ ...item, qty, unitPrice, unitCost, lineDiscount, vatRate, lineVatAmount, lineTotalPrice });
    }
    const discountAmount = Math.min(Math.max(0, Number(body.discountAmount) || 0), totalLineAmount);
    const vatAmount = Number(totalVatAmountCalc.toFixed(2));
    const totalAmount = Math.max(0, Number((totalLineAmount - discountAmount).toFixed(2)));
    const paidAmount = Math.max(0, Number(body.paidAmount) || 0);
    const changeAmount = Math.max(0, paidAmount > totalAmount ? Number((paidAmount - totalAmount).toFixed(2)) : 0);
    const retainedPaid = Math.min(paidAmount, totalAmount);
    const dueAmount = Math.max(0, Number((totalAmount - retainedPaid).toFixed(2)));
    const status = isDraft ? "draft" : (dueAmount > 0 ? (retainedPaid > 0 ? "partial" : "due") : "completed");

    // 3. Insert Sale Header
    const [createdSale] = await db
      .insert(sales)
      .values({
        userId,
        customerId,
        customerName,
        customerMobile,
        customerAddress: customerAddress || null,
        cashierName,
        invoiceNumber,
        saleDate,
        subtotal: String(subtotal.toFixed(2)),
        discountAmount: String(discountAmount.toFixed(2)),
        vatAmount: String(vatAmount.toFixed(2)),
        totalAmount: String(totalAmount.toFixed(2)),
        paidAmount: String(paidAmount.toFixed(2)),
        changeAmount: String(changeAmount.toFixed(2)),
        dueAmount: String(dueAmount.toFixed(2)),
        paymentMethod,
        transactionId: transactionId || null,
        vatMode,
        status,
        notes
      })
      .returning();

    // 4. Insert Sale Items and Deduct Stock Quantity
    const createdSaleItems = [];
    for (const item of computedLines) {
      const qty = item.qty;
      const unitPrice = item.unitPrice;
      const unitCost = item.unitCost;
      const lineDiscount = item.lineDiscount;
      const vatRate = item.vatRate;
      const lineVatAmount = item.lineVatAmount;
      const lineTotalPrice = item.lineTotalPrice;
      const sizeId = item.sizeId ? Number(item.sizeId) : (item.size?.id ? Number(item.size.id) : null);
      const colorId = item.colorId ? Number(item.colorId) : (item.color?.id ? Number(item.color.id) : null);

      if (!isDraft && item.itemId) {
        // Stock guard: prevent oversell
        const updated = await db.execute(sql`
          UPDATE "items"
          SET "stock_quantity" = "stock_quantity" - ${qty},
              "updated_at" = now()
          WHERE "id" = ${Number(item.itemId)} AND "user_id" = ${userId} AND "stock_quantity" >= ${qty}
          RETURNING "id"
        `);
        const updatedRows = (updated as any).rows || updated;
        if (!Array.isArray(updatedRows) || updatedRows.length === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${item.name || item.itemId}`);
        }
      }

      const [sItem] = await db
        .insert(saleItems)
        .values({
          saleId: createdSale.id,
          itemId: item.itemId ? Number(item.itemId) : null,
          barcode: item.barcode || null,
          name: item.name || "Item",
          categoryName: item.categoryName || item.category?.name || null,
          brandName: item.brandName || item.brand?.name || null,
          sizeId,
          colorId,
          sizeName: item.sizeName || item.size?.name || null,
          colorName: item.colorName || item.color?.name || null,
          quantity: qty,
          unitCost: String(unitCost.toFixed(2)),
          unitPrice: String(unitPrice.toFixed(2)),
          vatRate: String(vatRate),
          vatAmount: String(lineVatAmount.toFixed(2)),
          discountAmount: String(lineDiscount.toFixed(2)),
          totalPrice: String(lineTotalPrice.toFixed(2))
        })
        .returning();

      createdSaleItems.push(sItem);
    }

        broadcast("catalog.updated", { entity: "sale", userId }, { all: true, rooms: ["catalog"] });

    return c.json(
      {
        message: isDraft ? "Sale draft saved" : "Sale saved",
        data: {
          ...createdSale,
          items: createdSaleItems
        }
      },
      HttpStatusCodes.CREATED
    );
  } catch (error: any) {
    console.error("Create sale error:", error);
    if (String(error?.message || "").startsWith("INSUFFICIENT_STOCK:")) {
      const item = String(error.message).split(":").slice(1).join(":");
      return c.json({ message: `Insufficient stock for ${item}` }, HttpStatusCodes.BAD_REQUEST);
    }
    return c.json({ message: "Failed to create sale" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const deleteSale: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "Unauthorized" }, HttpStatusCodes.UNAUTHORIZED);

  const id = Number(c.req.param("id"));
  if (!id) return c.json({ message: "Invalid sale id" }, HttpStatusCodes.BAD_REQUEST);

  try {
    const sale = await db.query.sales.findFirst({
      where: and(eq(sales.id, id), eq(sales.userId, userId)),
      with: { items: true }
    });

    if (!sale) {
      return c.json({ message: "Sale not found" }, HttpStatusCodes.NOT_FOUND);
    }

    // Guard: do not delete a sale that already has returns (would orphan accounting/stock history)
    const existingReturn = await db.execute(sql`SELECT id FROM "sales_returns" WHERE "sale_id" = ${id} AND "user_id" = ${userId} LIMIT 1`);
    const existingReturnRows = (existingReturn as any).rows || existingReturn;
    if (Array.isArray(existingReturnRows) && existingReturnRows.length > 0) {
      return c.json({ message: "Cannot delete a sale that has returns. Delete/adjust returns first." }, HttpStatusCodes.BAD_REQUEST);
    }

    // Restore stock quantities only if not draft
    if (sale.status !== "draft" && Array.isArray(sale.items)) {
      for (const item of sale.items) {
        if (item.itemId) {
          await db.execute(sql`
            UPDATE "items"
            SET "stock_quantity" = "stock_quantity" + ${item.quantity},
                "updated_at" = now()
            WHERE "id" = ${item.itemId} AND "user_id" = ${userId}
          `);
        }
      }
    }

    await db.delete(sales).where(eq(sales.id, id));
    broadcast("catalog.updated", { entity: "sale", userId }, { all: true, rooms: ["catalog"] });

    return c.json({ message: "Sale deleted", data: { id } }, HttpStatusCodes.OK);
  } catch (error) {
    console.error("Delete sale error:", error);
    return c.json({ message: "Failed to delete sale" }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};

export const updateSale: Handler = async (c: any) => {
  await ensureInventoryTables();
  const userId = getUserId(c);
  if (!userId) return c.json({ message: "অননুমোদিত অ্যাক্সেস" }, HttpStatusCodes.UNAUTHORIZED);

  const saleId = Number(c.req.param("id"));
  if (!saleId) return c.json({ message: "অবৈধ বিক্রয় আইডি" }, HttpStatusCodes.BAD_REQUEST);

  try {
    const existing = await db.query.sales.findFirst({
      where: and(eq(sales.id, saleId), eq(sales.userId, userId)),
      with: { items: true }
    });

    if (!existing) {
      return c.json({ message: "Sale not found" }, HttpStatusCodes.NOT_FOUND);
    }

    // Guard: block editing a sale that already has returns (prevents stock/accounting corruption)
    const existingReturn = await db.execute(sql`SELECT id FROM "sales_returns" WHERE "sale_id" = ${saleId} AND "user_id" = ${userId} LIMIT 1`);
    const existingReturnRows = (existingReturn as any).rows || existingReturn;
    if (Array.isArray(existingReturnRows) && existingReturnRows.length > 0) {
      return c.json({ message: "Cannot edit a sale that has returns. Delete/adjust returns first." }, HttpStatusCodes.BAD_REQUEST);
    }

    const body = await c.req.json();
    const rawItems = sortPurchaseItems(Array.isArray(body.items) ? body.items : []);
    if (rawItems.length === 0) {
      return c.json({ message: "বিক্রয় চালানে অন্তত একটি পণ্য যোগ করুন" }, HttpStatusCodes.BAD_REQUEST);
    }

    // 1. Revert previous sale items stock if not draft
    if (existing.status !== "draft" && Array.isArray(existing.items)) {
      for (const oldItem of existing.items) {
        if (oldItem.itemId) {
          await db.execute(sql`
            UPDATE "items"
            SET "stock_quantity" = "stock_quantity" + ${oldItem.quantity},
                "updated_at" = now()
            WHERE "id" = ${oldItem.itemId} AND "user_id" = ${userId}
          `);
        }
      }
    }

    // 2. Delete existing sale items
    await db.delete(saleItems).where(eq(saleItems.saleId, saleId));

    // 3. Customer handling
    let customerId = body.customerId ? Number(body.customerId) : null;
    let customerName = (body.customerName || existing.customerName || "ওয়াক-ইন কাস্টমার").trim();
    let customerMobile = (body.customerMobile || "").trim();
    let customerAddress = (body.customerAddress || "").trim();

    if (body.customerType && !customerId && customerMobile && customerName !== "ওয়াক-ইন কাস্টমার") {
      try {
        const existingCust = await db.query.customers.findFirst({
          where: and(eq(customers.userId, userId), eq(customers.mobile, customerMobile))
        });
        if (existingCust) {
          customerId = existingCust.id;
        } else {
          const [newCust] = await db
            .insert(customers)
            .values({
              userId,
              name: customerName,
              mobile: customerMobile || null,
              customerType: body.customerType || "retail",
              address: customerAddress || "কাউন্টার সেল",
              notes: "সেলস পিওএস থেকে স্বয়ংক্রিয়ভাবে সংরক্ষিত",
              isActive: true
            })
            .returning();
          if (newCust) customerId = newCust.id;
        }
      } catch (e) {
        console.error("Customer sync error in updateSale:", e);
      }
    }

    // Server-side line computation (do not trust client totals)
    const vatMode = body.vatMode === "exclusive" ? "exclusive" : "inclusive";
    let subtotal = 0;
    let totalVatAmountCalc = 0;
    let totalLineAmount = 0;
    const computedLines: any[] = [];
    for (const item of rawItems) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
      const unitCost = Math.max(0, Number(item.unitCost) || 0);
      const lineDiscount = Math.max(0, Number(item.discountAmount) || 0);
      let vatRate = Number(item.vatRate || 0);
      if (item.itemId && (item.vatRate === undefined || item.vatRate === null)) {
        const [latestPricing] = await db
          .select({ vatRate: itemPricings.vatRate })
          .from(itemPricings)
          .where(and(eq(itemPricings.userId, userId), eq(itemPricings.itemId, Number(item.itemId))))
          .orderBy(desc(itemPricings.id))
          .limit(1);
        if (latestPricing && latestPricing.vatRate !== null) vatRate = Number(latestPricing.vatRate);
      }
      const base = Math.max(0, unitPrice * qty - lineDiscount);
      let lineVatAmount = 0;
      let lineTotalPrice = 0;
      if (vatMode === "inclusive") {
        lineVatAmount = vatRate > 0 ? Number((base - (base / (1 + vatRate / 100))).toFixed(2)) : 0;
        lineTotalPrice = Number(base.toFixed(2));
      } else {
        lineVatAmount = vatRate > 0 ? Number((base * (vatRate / 100)).toFixed(2)) : 0;
        lineTotalPrice = Number((base + lineVatAmount).toFixed(2));
      }
      subtotal += base;
      totalVatAmountCalc += lineVatAmount;
      totalLineAmount += lineTotalPrice;
      computedLines.push({ ...item, qty, unitPrice, unitCost, lineDiscount, vatRate, lineVatAmount, lineTotalPrice });
    }
    const discountAmount = Math.min(Math.max(0, Number(body.discountAmount) || 0), totalLineAmount);
    const vatAmount = Number(totalVatAmountCalc.toFixed(2));
    const totalAmount = Math.max(0, Number((totalLineAmount - discountAmount).toFixed(2)));
    const paidAmount = Math.max(0, Number(body.paidAmount) || 0);
    const changeAmount = Math.max(0, paidAmount > totalAmount ? Number((paidAmount - totalAmount).toFixed(2)) : 0);
    const retainedPaid = Math.min(paidAmount, totalAmount);
    const dueAmount = Math.max(0, Number((totalAmount - retainedPaid).toFixed(2)));
    const paymentMethod = body.paymentMethod || existing.paymentMethod || "cash";
    const transactionId = (body.transactionId || "").trim();
    const isDraft = body.isDraft === true || body.status === "draft";
    const status = isDraft ? "draft" : (dueAmount > 0 ? (retainedPaid > 0 ? "partial" : "due") : "completed");
    const notes = body.notes || "";

    // 4. Update sale header
    const [updatedSale] = await db
      .update(sales)
      .set({
        customerId,
        customerName,
        customerMobile,
        customerAddress: customerAddress || null,
        subtotal: String(subtotal.toFixed(2)),
        discountAmount: String(discountAmount.toFixed(2)),
        vatAmount: String(vatAmount.toFixed(2)),
        totalAmount: String(totalAmount.toFixed(2)),
        paidAmount: String(paidAmount.toFixed(2)),
        changeAmount: String(changeAmount.toFixed(2)),
        dueAmount: String(dueAmount.toFixed(2)),
        paymentMethod,
        transactionId: transactionId || null,
        vatMode,
        status,
        notes,
        updatedAt: new Date()
      })
      .where(and(eq(sales.id, saleId), eq(sales.userId, userId)))
      .returning();

    // 5. Insert updated sale items and deduct stock
    const createdSaleItems = [];
    for (const item of computedLines) {
      const qty = item.qty;
      const unitPrice = item.unitPrice;
      const unitCost = item.unitCost;
      const lineDiscount = item.lineDiscount;
      const vatRate = item.vatRate;
      const lineVatAmount = item.lineVatAmount;
      const lineTotalPrice = item.lineTotalPrice;
      const sizeId = item.sizeId ? Number(item.sizeId) : (item.size?.id ? Number(item.size.id) : null);
      const colorId = item.colorId ? Number(item.colorId) : (item.color?.id ? Number(item.color.id) : null);

      if (!isDraft && item.itemId) {
        const updated = await db.execute(sql`
          UPDATE "items"
          SET "stock_quantity" = "stock_quantity" - ${qty},
              "updated_at" = now()
          WHERE "id" = ${Number(item.itemId)} AND "user_id" = ${userId} AND "stock_quantity" >= ${qty}
          RETURNING "id"
        `);
        const updatedRows = (updated as any).rows || updated;
        if (!Array.isArray(updatedRows) || updatedRows.length === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${item.name || item.itemId}`);
        }
      }

      const [sItem] = await db
        .insert(saleItems)
        .values({
          saleId: updatedSale.id,
          itemId: item.itemId ? Number(item.itemId) : null,
          barcode: item.barcode || null,
          name: item.name || "Item",
          categoryName: item.categoryName || item.category?.name || null,
          brandName: item.brandName || item.brand?.name || null,
          sizeId,
          colorId,
          sizeName: item.sizeName || item.size?.name || null,
          colorName: item.colorName || item.color?.name || null,
          quantity: qty,
          unitCost: String(unitCost.toFixed(2)),
          unitPrice: String(unitPrice.toFixed(2)),
          vatRate: String(vatRate),
          vatAmount: String(lineVatAmount.toFixed(2)),
          discountAmount: String(lineDiscount.toFixed(2)),
          totalPrice: String(lineTotalPrice.toFixed(2))
        })
        .returning();

      createdSaleItems.push(sItem);
    }

    broadcast("catalog.updated", { entity: "sale", userId }, { all: true, rooms: ["catalog"] });

return c.json(
      {
        message: "বিক্রয় চালান সফলভাবে আপডেট করা হয়েছে",
        data: {
          ...updatedSale,
          items: createdSaleItems
        }
      },
      HttpStatusCodes.OK
    );
  } catch (error: any) {
    console.error("Update sale error:", error);
    if (String(error?.message || "").startsWith("INSUFFICIENT_STOCK:")) {
      const item = String(error.message).split(":").slice(1).join(":");
      return c.json({ message: `Insufficient stock for ${item}` }, HttpStatusCodes.BAD_REQUEST);
    }
    const detail = error?.message ? `: ${error.message}` : "";
    return c.json({ message: `বিক্রয় আপডেট করতে ব্যর্থ হয়েছে${detail}` }, HttpStatusCodes.INTERNAL_SERVER_ERROR);
  }
};
