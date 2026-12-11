import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { Handler } from "hono";
import { broadcast, db, HttpStatusCodes } from "@/framework/facade.js";
import { executeRawSql } from "@/framework/database/auto-init.js";
import {
  customers,
  items,
  purchaseItems,
  purchases,
  saleItems,
  sales,
  suppliers
} from "@/modules/inventory/database/models/inventory.js";
import {
  purchaseReturnItems,
  purchaseReturns,
  returnPolicies,
  salesReturnExchangeItems,
  salesReturnItems,
  salesReturns
} from "@/modules/returns/database/models/returns.js";
import { companySettings } from "@/modules/company/database/models/company.js";

let returnsTablesEnsured = false;

export async function ensureReturnsTables() {
  if (returnsTablesEnsured) return;
  try {
    await executeRawSql(`
      CREATE TABLE IF NOT EXISTS "sales_returns" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "sale_id" integer NOT NULL REFERENCES "sales"("id") ON DELETE CASCADE,
        "customer_id" integer REFERENCES "customers"("id") ON DELETE SET NULL,
        "return_number" varchar(100) NOT NULL,
        "return_type" varchar(30) DEFAULT 'cash_refund' NOT NULL,
        "return_total" numeric(12, 2) DEFAULT '0' NOT NULL,
        "exchange_total" numeric(12, 2) DEFAULT '0' NOT NULL,
        "net_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "refund_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "paid_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "due_adjusted_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "payment_method" varchar(50) DEFAULT 'cash',
        "reason" varchar(255),
        "notes" text,
        "return_date" varchar(50) NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "sales_return_items" (
        "id" serial PRIMARY KEY NOT NULL,
        "sales_return_id" integer NOT NULL REFERENCES "sales_returns"("id") ON DELETE CASCADE,
        "sale_item_id" integer REFERENCES "sale_items"("id") ON DELETE SET NULL,
        "item_id" integer REFERENCES "items"("id") ON DELETE SET NULL,
        "item_name" varchar(255) NOT NULL,
        "quantity" integer DEFAULT 1 NOT NULL,
        "unit_cost" numeric(12, 2) DEFAULT '0' NOT NULL,
        "unit_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "total_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "condition" varchar(20) DEFAULT 'good' NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "sales_return_exchange_items" (
        "id" serial PRIMARY KEY NOT NULL,
        "sales_return_id" integer NOT NULL REFERENCES "sales_returns"("id") ON DELETE CASCADE,
        "item_id" integer REFERENCES "items"("id") ON DELETE SET NULL,
        "item_name" varchar(255) NOT NULL,
        "quantity" integer DEFAULT 1 NOT NULL,
        "unit_cost" numeric(12, 2) DEFAULT '0' NOT NULL,
        "unit_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "total_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "purchase_returns" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "purchase_id" integer NOT NULL REFERENCES "purchases"("id") ON DELETE CASCADE,
        "supplier_id" integer REFERENCES "suppliers"("id") ON DELETE SET NULL,
        "return_number" varchar(100) NOT NULL,
        "return_type" varchar(30) DEFAULT 'due_adjustment' NOT NULL,
        "return_total" numeric(12, 2) DEFAULT '0' NOT NULL,
        "refund_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "due_adjusted_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
        "payment_method" varchar(50) DEFAULT 'cash',
        "reason" varchar(255),
        "notes" text,
        "return_date" varchar(50) NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "purchase_return_items" (
        "id" serial PRIMARY KEY NOT NULL,
        "purchase_return_id" integer NOT NULL REFERENCES "purchase_returns"("id") ON DELETE CASCADE,
        "purchase_item_id" integer REFERENCES "purchase_items"("id") ON DELETE SET NULL,
        "item_id" integer REFERENCES "items"("id") ON DELETE SET NULL,
        "item_name" varchar(255) NOT NULL,
        "quantity" integer DEFAULT 1 NOT NULL,
        "unit_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "total_price" numeric(12, 2) DEFAULT '0' NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "return_policies" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" integer NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
        "return_days" integer DEFAULT 7 NOT NULL,
        "refund_type" varchar(30) DEFAULT 'exchange_only' NOT NULL,
        "require_memo" boolean DEFAULT true NOT NULL,
        "require_tag" boolean DEFAULT true NOT NULL,
        "allow_discount_return" boolean DEFAULT false NOT NULL,
        "memo_terms" text,
        "updated_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "sales_returns" ADD COLUMN IF NOT EXISTS "credit_amount" numeric(12, 2) DEFAULT '0' NOT NULL;
      ALTER TABLE "sales_returns" ADD COLUMN IF NOT EXISTS "credit_used" boolean DEFAULT false NOT NULL;
      ALTER TABLE "sales_returns" ADD COLUMN IF NOT EXISTS "credit_used_sale_id" integer REFERENCES "sales"("id") ON DELETE SET NULL;
    `);
    returnsTablesEnsured = true;
  } catch (err) {
    console.error("ensureReturnsTables warning:", err);
  }
}

function getUserId(c: any): number {
  const user = c.get("auth") || c.get("user");
  return Number(user?.id || user?.userId);
}

function generateReturnNumber(prefix: "SR" | "PR"): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

// ── SALES RETURNS ────────────────────────────────────────────────────────────

export const listSalesReturns: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);

  const rows = await db
    .select({
      id: salesReturns.id,
      saleId: salesReturns.saleId,
      customerId: salesReturns.customerId,
      returnNumber: salesReturns.returnNumber,
      returnType: salesReturns.returnType,
      returnTotal: salesReturns.returnTotal,
      exchangeTotal: salesReturns.exchangeTotal,
      netAmount: salesReturns.netAmount,
      refundAmount: salesReturns.refundAmount,
      paidAmount: salesReturns.paidAmount,
      dueAdjustedAmount: salesReturns.dueAdjustedAmount,
      creditAmount: salesReturns.creditAmount,
      creditUsed: salesReturns.creditUsed,
      creditUsedSaleId: salesReturns.creditUsedSaleId,
      paymentMethod: salesReturns.paymentMethod,
      reason: salesReturns.reason,
      notes: salesReturns.notes,
      returnDate: salesReturns.returnDate,
      createdAt: salesReturns.createdAt,
      invoiceNumber: sales.invoiceNumber,
      customerName: sales.customerName,
      customerMobile: sales.customerMobile
    })
    .from(salesReturns)
    .leftJoin(sales, eq(salesReturns.saleId, sales.id))
    .where(eq(salesReturns.userId, userId))
    .orderBy(desc(salesReturns.createdAt));

  const returnIds = rows.map((r: any) => r.id);
  const retItems = returnIds.length
    ? await db.select().from(salesReturnItems).where(inArray(salesReturnItems.salesReturnId, returnIds))
    : [];
  const exItems = returnIds.length
    ? await db
        .select()
        .from(salesReturnExchangeItems)
        .where(inArray(salesReturnExchangeItems.salesReturnId, returnIds))
    : [];

  const data = rows.map((r: any) => ({
    ...r,
    items: retItems.filter((i: any) => i.salesReturnId === r.id),
    exchangeItems: exItems.filter((i: any) => i.salesReturnId === r.id)
  }));

  return c.json({ data }, HttpStatusCodes.OK);
};

export const getSaleInvoiceForReturn: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const saleId = Number(c.req.param("saleId"));

  const [sale] = await db
    .select()
    .from(sales)
    .where(and(eq(sales.id, saleId), eq(sales.userId, userId)));

  if (!sale) {
    return c.json({ message: "বিক্রয় চালান পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
  }

  const sItems = await db.select().from(saleItems).where(eq(saleItems.saleId, saleId));

  // Sum already returned quantities per saleItemId
  const existingReturns = await db
    .select({ id: salesReturns.id })
    .from(salesReturns)
    .where(and(eq(salesReturns.saleId, saleId), eq(salesReturns.userId, userId)));

  const existingIds = existingReturns.map((r: any) => r.id);
  const returnedMap = new Map<number, number>();

  if (existingIds.length > 0) {
    const prevItems = await db
      .select()
      .from(salesReturnItems)
      .where(inArray(salesReturnItems.salesReturnId, existingIds));

    for (const pi of prevItems) {
      if (pi.saleItemId) {
        returnedMap.set(pi.saleItemId, (returnedMap.get(pi.saleItemId) || 0) + Number(pi.quantity));
      }
    }
  }

  const enrichedItems = sItems.map((si: any) => {
    const alreadyReturned = returnedMap.get(si.id) || 0;
    const returnableQuantity = Math.max(0, Number(si.quantity) - alreadyReturned);
    return {
      ...si,
      alreadyReturned,
      returnableQuantity
    };
  });

  return c.json({ data: { ...sale, items: enrichedItems } }, HttpStatusCodes.OK);
};

export const createSalesReturn: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const body = await c.req.json();

  const {
    saleId,
    returnType,
    returnDate,
    paymentMethod = "cash",
    reason,
    notes,
    items: returnItemsInput,
    exchangeItems: exchangeItemsInput = []
  } = body;

  if (returnType === "exchange" && (!exchangeItemsInput || exchangeItemsInput.length === 0)) {
    return c.json(
      { message: "এক্সচেঞ্জের জন্য অন্তত একটি নতুন পণ্য নির্বাচন করুন" },
      HttpStatusCodes.BAD_REQUEST
    );
  }

  try {
    const result = await db.transaction(async (tx: any) => {
      const [sale] = await tx
        .select()
        .from(sales)
        .where(and(eq(sales.id, saleId), eq(sales.userId, userId)));

      if (!sale) {
        throw new Error("বিক্রয় চালান পাওয়া যায়নি");
      }

      const sItems = await tx.select().from(saleItems).where(eq(saleItems.saleId, saleId));
      const sItemMap = new Map<number, any>(sItems.map((i: any) => [i.id, i]));

      // Already returned qty check
      const existingReturns = await tx
        .select({ id: salesReturns.id })
        .from(salesReturns)
        .where(and(eq(salesReturns.saleId, saleId), eq(salesReturns.userId, userId)));

      const existingIds = existingReturns.map((r: any) => r.id);
      const returnedMap = new Map<number, number>();
      if (existingIds.length > 0) {
        const prevItems = await tx
          .select()
          .from(salesReturnItems)
          .where(inArray(salesReturnItems.salesReturnId, existingIds));
        for (const pi of prevItems) {
          if (pi.saleItemId) {
            returnedMap.set(pi.saleItemId, (returnedMap.get(pi.saleItemId) || 0) + Number(pi.quantity));
          }
        }
      }

      let returnTotal = 0;
      const preparedReturnItems: any[] = [];
      const requestedQtyPerSaleItem = new Map<number, number>();

      for (const reqItem of returnItemsInput) {
        const saleItem = sItemMap.get(reqItem.saleItemId);
        if (!saleItem) {
          throw new Error(`চালানের আইটেম (#${reqItem.saleItemId}) পাওয়া যায়নি`);
        }
        const alreadyReturned = returnedMap.get(saleItem.id) || 0;
        const soFar = (requestedQtyPerSaleItem.get(saleItem.id) || 0) + Number(reqItem.quantity);
        requestedQtyPerSaleItem.set(saleItem.id, soFar);
        const maxReturnable = Number(saleItem.quantity) - alreadyReturned;
        if (soFar > maxReturnable) {
          throw new Error(
            `"${saleItem.name}" সর্বোচ্চ ${maxReturnable} টি ফেরত নেওয়া যাবে`
          );
        }

        const unitPrice = reqItem.unitPrice !== undefined ? Number(reqItem.unitPrice) : Number(saleItem.unitPrice);
        const totalPrice = unitPrice * reqItem.quantity;
        returnTotal += totalPrice;

        preparedReturnItems.push({
          saleItemId: saleItem.id,
          itemId: saleItem.itemId,
          itemName: saleItem.name,
          quantity: reqItem.quantity,
          unitCost: String(Number(saleItem.unitCost || 0).toFixed(2)),
          unitPrice: unitPrice.toFixed(2),
          totalPrice: totalPrice.toFixed(2),
          condition: reqItem.condition || "good"
        });
      }

      // Exchange items validation & total
      let exchangeTotal = 0;
      const preparedExchangeItems: any[] = [];

      if (returnType === "exchange") {
        for (const exReq of exchangeItemsInput) {
          const [invItem] = await tx
            .select()
            .from(items)
            .where(and(eq(items.id, exReq.itemId), eq(items.userId, userId)));

          if (!invItem) {
            throw new Error(`এক্সচেঞ্জ পণ্য (#${exReq.itemId}) পাওয়া যায়নি`);
          }
          if (Number(invItem.stockQuantity) < exReq.quantity) {
            throw new Error(
              `"${invItem.name}"-এর পর্যাপ্ত স্টক নেই (বর্তমান স্টক: ${invItem.stockQuantity})`
            );
          }

          const unitPrice =
            exReq.unitPrice !== undefined ? Number(exReq.unitPrice) : Number(invItem.sellingPrice);
          const totalPrice = unitPrice * exReq.quantity;
          exchangeTotal += totalPrice;

          preparedExchangeItems.push({
            itemId: invItem.id,
            itemName: invItem.name,
            quantity: exReq.quantity,
            unitCost: String(Number(invItem.purchasePrice || 0).toFixed(2)),
            unitPrice: unitPrice.toFixed(2),
            totalPrice: totalPrice.toFixed(2)
          });
        }
      }

      // Financial settlement calculation
      const netAmount = exchangeTotal - returnTotal;
      let refundAmount = 0;
      let paidAmount = 0;
      let dueAdjustedAmount = 0;
      let creditAmount = 0;
      const currentDue = Number(sale.dueAmount || 0);

      if (returnType === "store_credit") {
        creditAmount = returnTotal;
      } else if (returnType === "cash_refund") {
        refundAmount = returnTotal;
      } else if (returnType === "due_adjustment") {
        dueAdjustedAmount = Math.min(currentDue, returnTotal);
        refundAmount = Math.max(0, returnTotal - dueAdjustedAmount);
      } else if (returnType === "exchange") {
        if (netAmount > 0) {
          // Customer pays extra (or keeps as due)
          paidAmount = body.paidAmount !== undefined ? Math.min(netAmount, Number(body.paidAmount)) : netAmount;
          const extraDue = netAmount - paidAmount;
          if (extraDue > 0) {
            await tx
              .update(sales)
              .set({ dueAmount: (currentDue + extraDue).toFixed(2), updatedAt: new Date() })
              .where(eq(sales.id, sale.id));
          }
        } else if (netAmount < 0) {
          // Customer gets money back or due reduction
          const credit = Math.abs(netAmount);
          if (currentDue > 0) {
            dueAdjustedAmount = Math.min(currentDue, credit);
            refundAmount = Math.max(0, credit - dueAdjustedAmount);
          } else {
            refundAmount = credit;
          }
        }
      }

      // Keep sale financials consistent after return/refund/credit.
      const nextDue = Math.max(0, currentDue - dueAdjustedAmount + (returnType === "exchange" && netAmount > 0 ? (netAmount - paidAmount) : 0));
      const nextPaid = Math.max(0, Number(sale.paidAmount || 0) - (returnType === "cash_refund" ? refundAmount : 0) + (returnType === "exchange" && netAmount > 0 ? paidAmount : 0));
      // For due_adjustment/exchange-negative, due was reduced by dueAdjustedAmount only.
      const adjustedDue = Math.max(0, currentDue - dueAdjustedAmount + (returnType === "exchange" && netAmount > 0 ? Math.max(0, netAmount - paidAmount) : 0));
      const adjustedPaid = Math.max(0, Number(sale.paidAmount || 0) - (returnType === "cash_refund" ? refundAmount : 0) + (returnType === "exchange" && netAmount > 0 ? paidAmount : 0));
      const saleTotal = Number(sale.totalAmount || 0);
      const finalDue = Math.min(adjustedDue, saleTotal);
      const finalPaid = Math.min(adjustedPaid, saleTotal);
      const nextStatus = finalDue > 0 ? (finalPaid > 0 ? "partial" : "due") : "completed";
      if (dueAdjustedAmount > 0 || refundAmount > 0 || (returnType === "exchange" && netAmount > 0)) {
        await tx
          .update(sales)
          .set({
            paidAmount: finalPaid.toFixed(2),
            dueAmount: finalDue.toFixed(2),
            status: nextStatus,
            updatedAt: new Date()
          })
          .where(eq(sales.id, sale.id));
      }

      // Insert sales_returns record
      const [created] = await tx
        .insert(salesReturns)
        .values({
          userId,
          saleId: sale.id,
          customerId: sale.customerId,
          returnNumber: generateReturnNumber("SR"),
          returnType,
          returnTotal: returnTotal.toFixed(2),
          exchangeTotal: exchangeTotal.toFixed(2),
          netAmount: netAmount.toFixed(2),
          refundAmount: refundAmount.toFixed(2),
          paidAmount: paidAmount.toFixed(2),
          dueAdjustedAmount: dueAdjustedAmount.toFixed(2),
          creditAmount: creditAmount.toFixed(2),
          creditUsed: false,
          paymentMethod,
          reason: reason || null,
          notes: notes || null,
          returnDate: returnDate || todayIso()
        })
        .returning();

      // Insert return items & update stock ONLY for good condition
      for (const ri of preparedReturnItems) {
        await tx.insert(salesReturnItems).values({
          salesReturnId: created.id,
          ...ri
        });

        if (ri.itemId && ri.condition === "good") {
          await tx
            .update(items)
            .set({
              stockQuantity: sql`${items.stockQuantity} + ${ri.quantity}`,
              updatedAt: new Date()
            })
            .where(and(eq(items.id, ri.itemId), eq(items.userId, userId)));
        }
      }

      // Insert exchange items & deduct stock
      for (const ei of preparedExchangeItems) {
        await tx.insert(salesReturnExchangeItems).values({
          salesReturnId: created.id,
          ...ei
        });

        if (ei.itemId) {
          await tx
            .update(items)
            .set({
              stockQuantity: sql`${items.stockQuantity} - ${ei.quantity}`,
              updatedAt: new Date()
            })
            .where(and(eq(items.id, ei.itemId), eq(items.userId, userId)));
        }
      }

      return created;
    });

    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });
    return c.json(
      { message: "বিক্রয় ফেরত সফলভাবে সংরক্ষিত হয়েছে", data: result },
      HttpStatusCodes.CREATED
    );
  } catch (err: any) {
    return c.json(
      { message: err?.message || "বিক্রয় ফেরত সংরক্ষণ ব্যর্থ হয়েছে" },
      HttpStatusCodes.BAD_REQUEST
    );
  }
};

export const deleteSalesReturn: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));

  try {
    await db.transaction(async (tx: any) => {
      const [ret] = await tx
        .select()
        .from(salesReturns)
        .where(and(eq(salesReturns.id, id), eq(salesReturns.userId, userId)));

      if (!ret) {
        throw new Error("রিটার্ন রেকর্ড পাওয়া যায়নি");
      }

      const rItems = await tx
        .select()
        .from(salesReturnItems)
        .where(eq(salesReturnItems.salesReturnId, id));

      const exItems = await tx
        .select()
        .from(salesReturnExchangeItems)
        .where(eq(salesReturnExchangeItems.salesReturnId, id));

      // Reverse good returned items stock
      for (const ri of rItems) {
        if (ri.itemId && ri.condition === "good") {
          await tx
            .update(items)
            .set({
              stockQuantity: sql`GREATEST(0, ${items.stockQuantity} - ${ri.quantity})`,
              updatedAt: new Date()
            })
            .where(and(eq(items.id, ri.itemId), eq(items.userId, userId)));
        }
      }

      // Reverse exchange items stock (add back)
      for (const ei of exItems) {
        if (ei.itemId) {
          await tx
            .update(items)
            .set({
              stockQuantity: sql`${items.stockQuantity} + ${ei.quantity}`,
              updatedAt: new Date()
            })
            .where(and(eq(items.id, ei.itemId), eq(items.userId, userId)));
        }
      }

      // Reverse due adjustment on sale
      const dueAdj = Number(ret.dueAdjustedAmount || 0);
      if (dueAdj > 0) {
        await tx
          .update(sales)
          .set({
            dueAmount: sql`${sales.dueAmount} + ${dueAdj}`,
            updatedAt: new Date()
          })
          .where(eq(sales.id, ret.saleId));
      }

      // Reverse extraDue added during exchange upgrade
      if (ret.returnType === "exchange" && Number(ret.netAmount || 0) > 0) {
        const extraDue = Math.max(0, Number(ret.netAmount || 0) - Number(ret.paidAmount || 0));
        if (extraDue > 0) {
          await tx
            .update(sales)
            .set({
              dueAmount: sql`GREATEST(0, ${sales.dueAmount} - ${extraDue})`,
              updatedAt: new Date()
            })
            .where(eq(sales.id, ret.saleId));
        }
      }

      await tx.delete(salesReturns).where(eq(salesReturns.id, id));
    });

    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });
    return c.json({ message: "বিক্রয় ফেরত বাতিল ও স্টক সমন্বয় করা হয়েছে" }, HttpStatusCodes.OK);
  } catch (err: any) {
    return c.json(
      { message: err?.message || "রিটার্ন বাতিল করতে ব্যর্থ হয়েছে" },
      HttpStatusCodes.BAD_REQUEST
    );
  }
};

// ── PURCHASE RETURNS ─────────────────────────────────────────────────────────

export const listPurchaseReturns: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);

  const rows = await db
    .select({
      id: purchaseReturns.id,
      purchaseId: purchaseReturns.purchaseId,
      supplierId: purchaseReturns.supplierId,
      returnNumber: purchaseReturns.returnNumber,
      returnType: purchaseReturns.returnType,
      returnTotal: purchaseReturns.returnTotal,
      refundAmount: purchaseReturns.refundAmount,
      dueAdjustedAmount: purchaseReturns.dueAdjustedAmount,
      paymentMethod: purchaseReturns.paymentMethod,
      reason: purchaseReturns.reason,
      notes: purchaseReturns.notes,
      returnDate: purchaseReturns.returnDate,
      createdAt: purchaseReturns.createdAt,
      challanNumber: purchases.challanNumber,
      supplierName: suppliers.name
    })
    .from(purchaseReturns)
    .leftJoin(purchases, eq(purchaseReturns.purchaseId, purchases.id))
    .leftJoin(suppliers, eq(purchaseReturns.supplierId, suppliers.id))
    .where(eq(purchaseReturns.userId, userId))
    .orderBy(desc(purchaseReturns.createdAt));

  const ids = rows.map((r: any) => r.id);
  const pItems = ids.length
    ? await db
        .select()
        .from(purchaseReturnItems)
        .where(inArray(purchaseReturnItems.purchaseReturnId, ids))
    : [];

  const data = rows.map((r: any) => ({
    ...r,
    items: pItems.filter((i: any) => i.purchaseReturnId === r.id)
  }));

  return c.json({ data }, HttpStatusCodes.OK);
};

export const getPurchaseChallanForReturn: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const purchaseId = Number(c.req.param("purchaseId"));

  const [purchase] = await db
    .select()
    .from(purchases)
    .where(and(eq(purchases.id, purchaseId), eq(purchases.userId, userId)));

  if (!purchase) {
    return c.json({ message: "ক্রয় চালান পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
  }

  const pItems = await db
    .select()
    .from(purchaseItems)
    .where(eq(purchaseItems.purchaseId, purchaseId));

  const existingReturns = await db
    .select({ id: purchaseReturns.id })
    .from(purchaseReturns)
    .where(and(eq(purchaseReturns.purchaseId, purchaseId), eq(purchaseReturns.userId, userId)));

  const existingIds = existingReturns.map((r: any) => r.id);
  const returnedMap = new Map<number, number>();

  if (existingIds.length > 0) {
    const prevItems = await db
      .select()
      .from(purchaseReturnItems)
      .where(inArray(purchaseReturnItems.purchaseReturnId, existingIds));

    for (const pi of prevItems) {
      if (pi.purchaseItemId) {
        returnedMap.set(pi.purchaseItemId, (returnedMap.get(pi.purchaseItemId) || 0) + Number(pi.quantity));
      }
    }
  }

  const enrichedItems = pItems.map((pi: any) => {
    const alreadyReturned = returnedMap.get(pi.id) || 0;
    const returnableQuantity = Math.max(0, Number(pi.quantity) - alreadyReturned);
    return {
      ...pi,
      alreadyReturned,
      returnableQuantity
    };
  });

  return c.json({ data: { ...purchase, items: enrichedItems } }, HttpStatusCodes.OK);
};

export const createPurchaseReturn: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const body = await c.req.json();

  const {
    purchaseId,
    returnType,
    returnDate,
    paymentMethod = "cash",
    reason,
    notes,
    items: returnItemsInput
  } = body;

  try {
    const result = await db.transaction(async (tx: any) => {
      const [purchase] = await tx
        .select()
        .from(purchases)
        .where(and(eq(purchases.id, purchaseId), eq(purchases.userId, userId)));

      if (!purchase) {
        throw new Error("ক্রয় চালান পাওয়া যায়নি");
      }

      const pItems = await tx
        .select()
        .from(purchaseItems)
        .where(eq(purchaseItems.purchaseId, purchaseId));
      const pItemMap = new Map<number, any>(pItems.map((i: any) => [i.id, i]));

      const existingReturns = await tx
        .select({ id: purchaseReturns.id })
        .from(purchaseReturns)
        .where(and(eq(purchaseReturns.purchaseId, purchaseId), eq(purchaseReturns.userId, userId)));

      const existingIds = existingReturns.map((r: any) => r.id);
      const returnedMap = new Map<number, number>();
      if (existingIds.length > 0) {
        const prevItems = await tx
          .select()
          .from(purchaseReturnItems)
          .where(inArray(purchaseReturnItems.purchaseReturnId, existingIds));
        for (const pi of prevItems) {
          if (pi.purchaseItemId) {
            returnedMap.set(pi.purchaseItemId, (returnedMap.get(pi.purchaseItemId) || 0) + Number(pi.quantity));
          }
        }
      }

      let returnTotal = 0;
      const preparedItems: any[] = [];

      for (const reqItem of returnItemsInput) {
        const pItem = pItemMap.get(reqItem.purchaseItemId);
        if (!pItem) {
          throw new Error(`ক্রয় আইটেম (#${reqItem.purchaseItemId}) পাওয়া যায়নি`);
        }

        const alreadyReturned = returnedMap.get(pItem.id) || 0;
        const maxReturnable = Number(pItem.quantity) - alreadyReturned;
        if (reqItem.quantity > maxReturnable) {
          throw new Error(`"${pItem.name}" সর্বোচ্চ ${maxReturnable} টি ফেরত পাঠানো যাবে`);
        }

        if (pItem.itemId) {
          const [invItem] = await tx
            .select()
            .from(items)
            .where(and(eq(items.id, pItem.itemId), eq(items.userId, userId)));

          if (invItem && Number(invItem.stockQuantity) < reqItem.quantity) {
            throw new Error(
              `"${pItem.name}"-এর বর্তমান স্টক (${invItem.stockQuantity}) ফেরত পরিমাণের চেয়ে কম`
            );
          }
        }

        const unitPrice = reqItem.unitPrice !== undefined ? Number(reqItem.unitPrice) : Number(pItem.unitCost || pItem.unitPriceWithVat || 0);
        const totalPrice = unitPrice * reqItem.quantity;
        returnTotal += totalPrice;

        preparedItems.push({
          purchaseItemId: pItem.id,
          itemId: pItem.itemId,
          itemName: pItem.name,
          quantity: reqItem.quantity,
          unitPrice: unitPrice.toFixed(2),
          totalPrice: totalPrice.toFixed(2)
        });
      }

      const currentDue = Number(purchase.dueAmount || 0);
      let refundAmount = 0;
      let dueAdjustedAmount = 0;

      if (returnType === "cash_refund") {
        refundAmount = returnTotal;
      } else {
        dueAdjustedAmount = Math.min(currentDue, returnTotal);
        refundAmount = Math.max(0, returnTotal - dueAdjustedAmount);
      }

      if (dueAdjustedAmount > 0) {
        await tx
          .update(purchases)
          .set({
            dueAmount: Math.max(0, currentDue - dueAdjustedAmount).toFixed(2),
            updatedAt: new Date()
          })
          .where(eq(purchases.id, purchase.id));
      }

      const [created] = await tx
        .insert(purchaseReturns)
        .values({
          userId,
          purchaseId: purchase.id,
          supplierId: purchase.supplierId,
          returnNumber: generateReturnNumber("PR"),
          returnType,
          returnTotal: returnTotal.toFixed(2),
          refundAmount: refundAmount.toFixed(2),
          dueAdjustedAmount: dueAdjustedAmount.toFixed(2),
          paymentMethod,
          reason: reason || null,
          notes: notes || null,
          returnDate: returnDate || todayIso()
        })
        .returning();

      for (const pi of preparedItems) {
        await tx.insert(purchaseReturnItems).values({
          purchaseReturnId: created.id,
          ...pi
        });

        if (pi.itemId) {
          await tx
            .update(items)
            .set({
              stockQuantity: sql`${items.stockQuantity} - ${pi.quantity}`,
              updatedAt: new Date()
            })
            .where(and(eq(items.id, pi.itemId), eq(items.userId, userId)));
        }
      }

      return created;
    });

    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });
    return c.json(
      { message: "ক্রয় ফেরত সফলভাবে সংরক্ষিত হয়েছে", data: result },
      HttpStatusCodes.CREATED
    );
  } catch (err: any) {
    return c.json(
      { message: err?.message || "ক্রয় ফেরত সংরক্ষণ ব্যর্থ হয়েছে" },
      HttpStatusCodes.BAD_REQUEST
    );
  }
};

export const deletePurchaseReturn: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));

  try {
    await db.transaction(async (tx: any) => {
      const [ret] = await tx
        .select()
        .from(purchaseReturns)
        .where(and(eq(purchaseReturns.id, id), eq(purchaseReturns.userId, userId)));

      if (!ret) {
        throw new Error("ক্রয় ফেরত রেকর্ড পাওয়া যায়নি");
      }

      const rItems = await tx
        .select()
        .from(purchaseReturnItems)
        .where(eq(purchaseReturnItems.purchaseReturnId, id));

      for (const ri of rItems) {
        if (ri.itemId) {
          await tx
            .update(items)
            .set({
              stockQuantity: sql`${items.stockQuantity} + ${ri.quantity}`,
              updatedAt: new Date()
            })
            .where(and(eq(items.id, ri.itemId), eq(items.userId, userId)));
        }
      }

      const dueAdj = Number(ret.dueAdjustedAmount || 0);
      if (dueAdj > 0) {
        await tx
          .update(purchases)
          .set({
            dueAmount: sql`${purchases.dueAmount} + ${dueAdj}`,
            updatedAt: new Date()
          })
          .where(eq(purchases.id, ret.purchaseId));
      }

      await tx.delete(purchaseReturns).where(eq(purchaseReturns.id, id));
    });

    broadcast("catalog.updated", { entity: "item", userId }, { all: true, rooms: ["catalog"] });
    return c.json({ message: "ক্রয় ফেরত বাতিল ও স্টক সমন্বয় করা হয়েছে" }, HttpStatusCodes.OK);
  } catch (err: any) {
    return c.json(
      { message: err?.message || "ক্রয় ফেরত বাতিল করতে ব্যর্থ হয়েছে" },
      HttpStatusCodes.BAD_REQUEST
    );
  }
};

// ── PER-COMPANY RETURN POLICY ────────────────────────────────────────────────

export const getReturnPolicy: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);

  const [policy] = await db
    .select()
    .from(returnPolicies)
    .where(eq(returnPolicies.userId, userId));

  const [company] = await db
    .select({ companyName: companySettings.companyName })
    .from(companySettings)
    .where(eq(companySettings.userId, userId));

  const data = policy || {
    returnDays: 7,
    refundType: "exchange_only",
    requireMemo: true,
    requireTag: true,
    allowDiscountReturn: false,
    memoTerms: "বিক্রিত পণ্য ৭ দিনের মধ্যে ক্যাশ মেমোসহ পরিবর্তনযোগ্য। ব্যবহৃত বা ধোয়া পণ্য ফেরত নেওয়া হয় না।"
  };

  return c.json(
    {
      data: {
        ...data,
        companyName: company?.companyName || "আমাদের শোরুম"
      }
    },
    HttpStatusCodes.OK
  );
};

export const saveReturnPolicy: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const body = await c.req.json();

  const [existing] = await db
    .select()
    .from(returnPolicies)
    .where(eq(returnPolicies.userId, userId));

  const payload = {
    returnDays: Number(body.returnDays ?? 7),
    refundType: body.refundType || "exchange_only",
    requireMemo: Boolean(body.requireMemo ?? true),
    requireTag: Boolean(body.requireTag ?? true),
    allowDiscountReturn: Boolean(body.allowDiscountReturn ?? false),
    memoTerms: body.memoTerms ?? null,
    updatedAt: new Date()
  };

  let saved: any;
  if (existing) {
    [saved] = await db
      .update(returnPolicies)
      .set(payload)
      .where(eq(returnPolicies.userId, userId))
      .returning();
  } else {
    [saved] = await db
      .insert(returnPolicies)
      .values({ userId, ...payload })
      .returning();
  }

  return c.json(
    { message: "রিটার্ন ও এক্সচেঞ্জ পলিসি সফলভাবে সংরক্ষিত হয়েছে", data: saved },
    HttpStatusCodes.OK
  );
};

// ── STORE CREDITS (POS REDEMPTION) ───────────────────────────────────────────

export const listUnusedCredits: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);

  const rows = await db
    .select({
      id: salesReturns.id,
      returnNumber: salesReturns.returnNumber,
      creditAmount: salesReturns.creditAmount,
      returnDate: salesReturns.returnDate,
      invoiceNumber: sales.invoiceNumber,
      customerName: sales.customerName,
      customerMobile: sales.customerMobile
    })
    .from(salesReturns)
    .leftJoin(sales, eq(salesReturns.saleId, sales.id))
    .where(
      and(
        eq(salesReturns.userId, userId),
        eq(salesReturns.returnType, "store_credit"),
        eq(salesReturns.creditUsed, false)
      )
    )
    .orderBy(desc(salesReturns.createdAt));

  return c.json({ data: rows }, HttpStatusCodes.OK);
};

export const redeemStoreCredit: Handler = async (c) => {
  await ensureReturnsTables();
  const userId = getUserId(c);
  const id = Number(c.req.param("id"));
  const body = await c.req.json();

  const [existing] = await db
    .select()
    .from(salesReturns)
    .where(
      and(
        eq(salesReturns.id, id),
        eq(salesReturns.userId, userId),
        eq(salesReturns.returnType, "store_credit")
      )
    );

  if (!existing) {
    return c.json({ message: "স্টোর ক্রেডিট পাওয়া যায়নি" }, HttpStatusCodes.NOT_FOUND);
  }
  if (existing.creditUsed) {
    return c.json({ message: "এই স্টোর ক্রেডিট ইতিমধ্যেই ব্যবহৃত হয়েছে" }, HttpStatusCodes.BAD_REQUEST);
  }

  const [updated] = await db
    .update(salesReturns)
    .set({
      creditUsed: true,
      creditUsedSaleId: Number(body.saleId),
      updatedAt: new Date()
    })
    .where(eq(salesReturns.id, id))
    .returning();

  return c.json({ message: "স্টোর ক্রেডিট সফলভাবে প্রয়োগ হয়েছে", data: updated }, HttpStatusCodes.OK);
};
