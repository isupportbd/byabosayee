import { createRoute, createRouter, HttpStatusCodes, jsonContent, z } from "@/framework/facade.js";
import { authMiddleware } from "@/middlewares/auth-middleware.js";
import {
  createPurchaseReturn,
  createSalesReturn,
  deletePurchaseReturn,
  deleteSalesReturn,
  getPurchaseChallanForReturn,
  getReturnPolicy,
  getSaleInvoiceForReturn,
  listPurchaseReturns,
  listSalesReturns,
  listUnusedCredits,
  redeemStoreCredit,
  saveReturnPolicy
} from "../controllers/returns.controller.js";
import {
  CreatePurchaseReturnSchema,
  CreateSalesReturnSchema,
  IdParamSchema,
  PurchaseIdParamSchema,
  RedeemCreditSchema,
  ReturnPolicySchema,
  SaleIdParamSchema
} from "../controllers/returns.schema.js";

const anyJson = jsonContent(z.any(), "Response");

const listSalesReturnsRoute = createRoute({
  path: "/sales",
  method: "get",
  tags: ["Returns"],
  description: "List all sales returns and exchanges",
  responses: { [HttpStatusCodes.OK]: anyJson }
});

const getSaleInvoiceRoute = createRoute({
  path: "/sales/invoice/{saleId}",
  method: "get",
  tags: ["Returns"],
  description: "Get sale invoice with returnable quantities",
  request: { params: SaleIdParamSchema },
  responses: {
    [HttpStatusCodes.OK]: anyJson,
    [HttpStatusCodes.NOT_FOUND]: anyJson
  }
});

const createSalesReturnRoute = createRoute({
  path: "/sales",
  method: "post",
  tags: ["Returns"],
  description: "Create sales return or exchange",
  request: { body: jsonContent(CreateSalesReturnSchema, "Sales return payload") },
  responses: {
    [HttpStatusCodes.CREATED]: anyJson,
    [HttpStatusCodes.BAD_REQUEST]: anyJson
  }
});

const deleteSalesReturnRoute = createRoute({
  path: "/sales/{id}",
  method: "delete",
  tags: ["Returns"],
  description: "Delete/cancel sales return and reverse stock/due",
  request: { params: IdParamSchema },
  responses: {
    [HttpStatusCodes.OK]: anyJson,
    [HttpStatusCodes.BAD_REQUEST]: anyJson
  }
});

const listPurchaseReturnsRoute = createRoute({
  path: "/purchases",
  method: "get",
  tags: ["Returns"],
  description: "List all purchase returns",
  responses: { [HttpStatusCodes.OK]: anyJson }
});

const getPurchaseChallanRoute = createRoute({
  path: "/purchases/challan/{purchaseId}",
  method: "get",
  tags: ["Returns"],
  description: "Get purchase challan with returnable quantities",
  request: { params: PurchaseIdParamSchema },
  responses: {
    [HttpStatusCodes.OK]: anyJson,
    [HttpStatusCodes.NOT_FOUND]: anyJson
  }
});

const createPurchaseReturnRoute = createRoute({
  path: "/purchases",
  method: "post",
  tags: ["Returns"],
  description: "Create purchase return",
  request: { body: jsonContent(CreatePurchaseReturnSchema, "Purchase return payload") },
  responses: {
    [HttpStatusCodes.CREATED]: anyJson,
    [HttpStatusCodes.BAD_REQUEST]: anyJson
  }
});

const deletePurchaseReturnRoute = createRoute({
  path: "/purchases/{id}",
  method: "delete",
  tags: ["Returns"],
  description: "Delete/cancel purchase return and reverse stock/due",
  request: { params: IdParamSchema },
  responses: {
    [HttpStatusCodes.OK]: anyJson,
    [HttpStatusCodes.BAD_REQUEST]: anyJson
  }
});

const getPolicyRoute = createRoute({
  path: "/policy",
  method: "get",
  tags: ["Returns"],
  description: "Get per-company return policy",
  responses: { [HttpStatusCodes.OK]: anyJson }
});

const savePolicyRoute = createRoute({
  path: "/policy",
  method: "put",
  tags: ["Returns"],
  description: "Save per-company return policy",
  request: { body: jsonContent(ReturnPolicySchema, "Return policy payload") },
  responses: { [HttpStatusCodes.OK]: anyJson }
});

const listCreditsRoute = createRoute({
  path: "/credits",
  method: "get",
  tags: ["Returns"],
  description: "List unused store credits for POS redemption",
  responses: { [HttpStatusCodes.OK]: anyJson }
});

const redeemCreditRoute = createRoute({
  path: "/credits/{id}/redeem",
  method: "post",
  tags: ["Returns"],
  description: "Mark a store credit as redeemed for a POS sale",
  request: {
    params: IdParamSchema,
    body: jsonContent(RedeemCreditSchema, "Redeem payload")
  },
  responses: {
    [HttpStatusCodes.OK]: anyJson,
    [HttpStatusCodes.BAD_REQUEST]: anyJson,
    [HttpStatusCodes.NOT_FOUND]: anyJson
  }
});

export default createRouter()
  .api(listSalesReturnsRoute, [authMiddleware], listSalesReturns)
  .api(getSaleInvoiceRoute, [authMiddleware], getSaleInvoiceForReturn)
  .api(createSalesReturnRoute, [authMiddleware], createSalesReturn)
  .api(deleteSalesReturnRoute, [authMiddleware], deleteSalesReturn)
  .api(listPurchaseReturnsRoute, [authMiddleware], listPurchaseReturns)
  .api(getPurchaseChallanRoute, [authMiddleware], getPurchaseChallanForReturn)
  .api(createPurchaseReturnRoute, [authMiddleware], createPurchaseReturn)
  .api(deletePurchaseReturnRoute, [authMiddleware], deletePurchaseReturn)
  .api(getPolicyRoute, [authMiddleware], getReturnPolicy)
  .api(savePolicyRoute, [authMiddleware], saveReturnPolicy)
  .api(listCreditsRoute, [authMiddleware], listUnusedCredits)
  .api(redeemCreditRoute, [authMiddleware], redeemStoreCredit);
