import { relations } from "drizzle-orm";
import { boolean, integer, numeric, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "@/modules/auth/database/models/user.js";
import {
  customers,
  items,
  purchaseItems,
  purchases,
  saleItems,
  sales,
  suppliers
} from "@/modules/inventory/database/models/inventory.js";

// 1. Sales Returns & Exchanges (বিক্রয় ফেরত ও এক্সচেঞ্জ)
export const salesReturns = pgTable("sales_returns", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  saleId: integer("sale_id")
    .references(() => sales.id, { onDelete: "cascade" })
    .notNull(),
  customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
  returnNumber: varchar("return_number", { length: 100 }).notNull(),
  returnType: varchar("return_type", { length: 30 }).default("cash_refund").notNull(), // "cash_refund" | "due_adjustment" | "exchange"
  returnTotal: numeric("return_total", { precision: 12, scale: 2 }).default("0").notNull(),
  exchangeTotal: numeric("exchange_total", { precision: 12, scale: 2 }).default("0").notNull(),
  netAmount: numeric("net_amount", { precision: 12, scale: 2 }).default("0").notNull(), // exchangeTotal - returnTotal
  refundAmount: numeric("refund_amount", { precision: 12, scale: 2 }).default("0").notNull(), // Cash Out to customer
  paidAmount: numeric("paid_amount", { precision: 12, scale: 2 }).default("0").notNull(), // Cash In from customer (exchange upgrade)
  dueAdjustedAmount: numeric("due_adjusted_amount", { precision: 12, scale: 2 }).default("0").notNull(), // Amount deducted from sale.dueAmount
  creditAmount: numeric("credit_amount", { precision: 12, scale: 2 }).default("0").notNull(), // Store credit voucher amount
  creditUsed: boolean("credit_used").default(false).notNull(),
  creditUsedSaleId: integer("credit_used_sale_id").references(() => sales.id, { onDelete: "set null" }),
  paymentMethod: varchar("payment_method", { length: 50 }).default("cash"),
  reason: varchar("reason", { length: 255 }),
  notes: text("notes"),
  returnDate: varchar("return_date", { length: 50 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

// 1.1 Sales Return Items (ফেরত আসা বিক্রিত পণ্য)
export const salesReturnItems = pgTable("sales_return_items", {
  id: serial("id").primaryKey(),
  salesReturnId: integer("sales_return_id")
    .references(() => salesReturns.id, { onDelete: "cascade" })
    .notNull(),
  saleItemId: integer("sale_item_id").references(() => saleItems.id, { onDelete: "set null" }),
  itemId: integer("item_id").references(() => items.id, { onDelete: "set null" }),
  itemName: varchar("item_name", { length: 255 }).notNull(),
  quantity: integer("quantity").default(1).notNull(),
  unitCost: numeric("unit_cost", { precision: 12, scale: 2 }).default("0").notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).default("0").notNull(),
  totalPrice: numeric("total_price", { precision: 12, scale: 2 }).default("0").notNull(),
  condition: varchar("condition", { length: 20 }).default("good").notNull(), // "good" | "damaged"
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});

// 1.2 Sales Return Exchange Items (এক্সচেঞ্জ হিসেবে নেওয়া নতুন পণ্য)
export const salesReturnExchangeItems = pgTable("sales_return_exchange_items", {
  id: serial("id").primaryKey(),
  salesReturnId: integer("sales_return_id")
    .references(() => salesReturns.id, { onDelete: "cascade" })
    .notNull(),
  itemId: integer("item_id").references(() => items.id, { onDelete: "set null" }),
  itemName: varchar("item_name", { length: 255 }).notNull(),
  quantity: integer("quantity").default(1).notNull(),
  unitCost: numeric("unit_cost", { precision: 12, scale: 2 }).default("0").notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).default("0").notNull(),
  totalPrice: numeric("total_price", { precision: 12, scale: 2 }).default("0").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});

// 2. Purchase Returns (ক্রয় ফেরত / ডেবিট নোট)
export const purchaseReturns = pgTable("purchase_returns", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  purchaseId: integer("purchase_id")
    .references(() => purchases.id, { onDelete: "cascade" })
    .notNull(),
  supplierId: integer("supplier_id").references(() => suppliers.id, { onDelete: "set null" }),
  returnNumber: varchar("return_number", { length: 100 }).notNull(),
  returnType: varchar("return_type", { length: 30 }).default("due_adjustment").notNull(), // "cash_refund" | "due_adjustment"
  returnTotal: numeric("return_total", { precision: 12, scale: 2 }).default("0").notNull(),
  refundAmount: numeric("refund_amount", { precision: 12, scale: 2 }).default("0").notNull(), // Cash In from supplier
  dueAdjustedAmount: numeric("due_adjusted_amount", { precision: 12, scale: 2 }).default("0").notNull(), // Deducted from purchase.dueAmount
  paymentMethod: varchar("payment_method", { length: 50 }).default("cash"),
  reason: varchar("reason", { length: 255 }),
  notes: text("notes"),
  returnDate: varchar("return_date", { length: 50 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

// 2.1 Purchase Return Items (সাপ্লায়ারকে ফেরত পাঠানো পণ্য)
export const purchaseReturnItems = pgTable("purchase_return_items", {
  id: serial("id").primaryKey(),
  purchaseReturnId: integer("purchase_return_id")
    .references(() => purchaseReturns.id, { onDelete: "cascade" })
    .notNull(),
  purchaseItemId: integer("purchase_item_id").references(() => purchaseItems.id, { onDelete: "set null" }),
  itemId: integer("item_id").references(() => items.id, { onDelete: "set null" }),
  itemName: varchar("item_name", { length: 255 }).notNull(),
  quantity: integer("quantity").default(1).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).default("0").notNull(),
  totalPrice: numeric("total_price", { precision: 12, scale: 2 }).default("0").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});

// 3. Per-Company Return Policies (দোকান-ভিত্তিক রিটার্ন পলিসি)
export const returnPolicies = pgTable("return_policies", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  returnDays: integer("return_days").default(7).notNull(),
  refundType: varchar("refund_type", { length: 30 }).default("exchange_only").notNull(),
  requireMemo: boolean("require_memo").default(true).notNull(),
  requireTag: boolean("require_tag").default(true).notNull(),
  allowDiscountReturn: boolean("allow_discount_return").default(false).notNull(),
  memoTerms: text("memo_terms"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

// Relations
export const salesReturnsRelations = relations(salesReturns, ({ one, many }) => ({
  user: one(users, { fields: [salesReturns.userId], references: [users.id] }),
  sale: one(sales, { fields: [salesReturns.saleId], references: [sales.id] }),
  customer: one(customers, { fields: [salesReturns.customerId], references: [customers.id] }),
  items: many(salesReturnItems),
  exchangeItems: many(salesReturnExchangeItems)
}));

export const salesReturnItemsRelations = relations(salesReturnItems, ({ one }) => ({
  salesReturn: one(salesReturns, { fields: [salesReturnItems.salesReturnId], references: [salesReturns.id] }),
  saleItem: one(saleItems, { fields: [salesReturnItems.saleItemId], references: [saleItems.id] }),
  item: one(items, { fields: [salesReturnItems.itemId], references: [items.id] })
}));

export const salesReturnExchangeItemsRelations = relations(salesReturnExchangeItems, ({ one }) => ({
  salesReturn: one(salesReturns, { fields: [salesReturnExchangeItems.salesReturnId], references: [salesReturns.id] }),
  item: one(items, { fields: [salesReturnExchangeItems.itemId], references: [items.id] })
}));

export const purchaseReturnsRelations = relations(purchaseReturns, ({ one, many }) => ({
  user: one(users, { fields: [purchaseReturns.userId], references: [users.id] }),
  purchase: one(purchases, { fields: [purchaseReturns.purchaseId], references: [purchases.id] }),
  supplier: one(suppliers, { fields: [purchaseReturns.supplierId], references: [suppliers.id] }),
  items: many(purchaseReturnItems)
}));

export const purchaseReturnItemsRelations = relations(purchaseReturnItems, ({ one }) => ({
  purchaseReturn: one(purchaseReturns, { fields: [purchaseReturnItems.purchaseReturnId], references: [purchaseReturns.id] }),
  purchaseItem: one(purchaseItems, { fields: [purchaseReturnItems.purchaseItemId], references: [purchaseItems.id] }),
  item: one(items, { fields: [purchaseReturnItems.itemId], references: [items.id] })
}));

export const returnPoliciesRelations = relations(returnPolicies, ({ one }) => ({
  user: one(users, { fields: [returnPolicies.userId], references: [users.id] })
}));
