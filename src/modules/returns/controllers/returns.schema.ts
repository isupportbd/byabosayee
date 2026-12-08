import { z } from "@/framework/facade.js";

export const IdParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "Invalid ID")
});

export const SaleIdParamSchema = z.object({
  saleId: z.string().regex(/^\d+$/, "Invalid Sale ID")
});

export const PurchaseIdParamSchema = z.object({
  purchaseId: z.string().regex(/^\d+$/, "Invalid Purchase ID")
});

export const SalesReturnItemInputSchema = z.object({
  saleItemId: z.number().int().positive(),
  itemId: z.number().int().positive().nullable().optional(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative().optional(),
  condition: z.enum(["good", "damaged"]).default("good")
});

export const ExchangeItemInputSchema = z.object({
  itemId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative().optional()
});

export const CreateSalesReturnSchema = z.object({
  saleId: z.number().int().positive(),
  returnType: z.enum(["store_credit", "cash_refund", "due_adjustment", "exchange"]),
  returnDate: z.string().min(1).optional(),
  paymentMethod: z.string().optional().default("cash"),
  reason: z.string().max(255).optional().nullable(),
  notes: z.string().optional().nullable(),
  paidAmount: z.number().nonnegative().optional(),
  refundAmount: z.number().nonnegative().optional(),
  items: z.array(SalesReturnItemInputSchema).min(1, "অন্তত একটি ফেরত পণ্য নির্বাচন করুন"),
  exchangeItems: z.array(ExchangeItemInputSchema).optional().default([])
});

export const RedeemCreditSchema = z.object({
  saleId: z.number().int().positive()
});

export const PurchaseReturnItemInputSchema = z.object({
  purchaseItemId: z.number().int().positive(),
  itemId: z.number().int().positive().nullable().optional(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative().optional()
});

export const CreatePurchaseReturnSchema = z.object({
  purchaseId: z.number().int().positive(),
  returnType: z.enum(["cash_refund", "due_adjustment"]),
  returnDate: z.string().min(1).optional(),
  paymentMethod: z.string().optional().default("cash"),
  reason: z.string().max(255).optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(PurchaseReturnItemInputSchema).min(1, "অন্তত একটি ফেরত পণ্য নির্বাচন করুন")
});

export const ReturnPolicySchema = z.object({
  returnDays: z.number().int().min(0).max(365).default(7),
  refundType: z.enum(["exchange_only", "cash_refund", "store_credit"]).default("exchange_only"),
  requireMemo: z.boolean().default(true),
  requireTag: z.boolean().default(true),
  allowDiscountReturn: z.boolean().default(false),
  memoTerms: z.string().nullable().optional()
});
