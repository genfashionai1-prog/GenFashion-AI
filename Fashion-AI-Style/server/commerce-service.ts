import type { Express } from "express";
import { createHash } from "node:crypto";
import { AggregateField, FieldPath, FieldValue, getFirestore } from "firebase-admin/firestore";
import { z } from "zod";
import { checkoutSchema, orderAmounts, payoutEligible, RETURN_DAYS, SHIPPING_CENTS } from "../shared/commerce";
import { initFirebase } from "./lib/firebase-admin";
import { requireAuth, requireAdmin } from "./lib/auth-middleware";
import { publicOrigin, stripeConfigured, stripeGet, stripePost, verifyStripeEvent } from "./lib/stripe-commerce";

function db() { initFirebase(); return getFirestore(); }
function fail(message: string): never { throw Object.assign(new Error(message), { business: true }); }
const validId = (id: unknown): id is string => typeof id === "string" && /^[a-zA-Z0-9_-]{1,180}$/.test(id);
function errorResponse(res: any, e: any) {
  return res.status(e.business ? 409 : 503).json({ error: e.business ? e.message : "Commerce service unavailable" });
}
function fingerprint(data: unknown) { return createHash("sha256").update(JSON.stringify(data)).digest("hex"); }

// Release an unpaid reservation once, inside the same transaction as the state change.
async function releaseOrder(id: string, codBuyerId?: string) {
  const store = db(), ref = store.collection("market_orders").doc(id);
  await store.runTransaction(async tx => {
    const order = (await tx.get(ref)).data();
    if (codBuyerId) {
      if (!order || order.buyerId !== codBuyerId || order.paymentStatus !== "cod_due" ||
        !Object.values(order.parts || {}).length || !Object.values(order.parts).every((p: any) => p.status === "placed"))
        fail("Order cannot be cancelled");
    } else if (!order || order.paymentStatus !== "pending") return;
    if (!order) return;
    const ids = Array.from(new Set<number>(order.items.map((i: any) => i.id)));
    const products = ids.length ? await tx.getAll(...ids.map(n => store.collection("market_products").doc(String(n)))) : [];
    for (const snap of products) {
      const p = snap.data();
      if (!p) fail("Reserved product unavailable");
      const lines = order.items.filter((i: any) => i.id === p.id);
      const quantity = lines.reduce((n: number, i: any) => n + i.quantity, 0);
      const variants = { ...p.variantStock };
      if (p.variantStock) for (const i of lines) variants[i.size] = (variants[i.size] || 0) + i.quantity;
      tx.update(snap.ref, { stock: p.stock + quantity, ...(p.variantStock ? { variantStock: variants } : {}),
        inventoryVersion: (p.inventoryVersion || 0) + 1 });
    }
    const parts = codBuyerId ? Object.fromEntries(Object.entries(order.parts).map(([key, part]: [string, any]) => [key, { ...part, status: "cancelled" }])) : undefined;
    tx.update(ref, { paymentStatus: codBuyerId ? "cod_cancelled" : "expired", status: "cancelled",
      ...(parts ? { parts } : {}), updatedAt: FieldValue.serverTimestamp() });
  });
}

export function registerCommerceService(app: Express) {
  app.get("/api/commerce/config", (_req, res) => res.json({
    onlinePayment: stripeConfigured(), cashOnDelivery: true, currency: "USD", shippingCents: SHIPPING_CENTS, returnDays: RETURN_DAYS,
  }));
  app.post("/api/commerce/checkout", requireAuth, async (req, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid checkout details" });
    const { items: requested, requestId, shipping, paymentMethod } = parsed.data;
    if (paymentMethod === "card" && !stripeConfigured()) return res.status(503).json({ error: "Online payment is not configured" });
    if (paymentMethod === "cod" && !shipping.phone) return res.status(400).json({ error: "Phone required for cash on delivery" });
    if (new Set(requested.map(i => i.id + ":" + i.size)).size !== requested.length)
      return res.status(400).json({ error: "Duplicate items" });
    try {
      const origin = paymentMethod === "card" ? publicOrigin() : "", store = db(), uid = req.firebaseUser!.uid;
      const id = uid + "_" + requestId, ref = store.collection("market_orders").doc(id);
      const hash = fingerprint({ requested, shipping, paymentMethod });
      const order = await store.runTransaction(async tx => {
        const existing = (await tx.get(ref)).data();
        if (existing) {
          if (existing.fingerprint !== hash) fail("Checkout key already used");
          if (paymentMethod === "cod" && existing.paymentStatus === "cod_due") return existing;
          if (existing.paymentStatus !== "pending") fail("Checkout is already closed");
          if (!existing.checkoutStartedAtMs || Date.now() - existing.checkoutStartedAtMs > 20 * 3600000)
            fail("Checkout requires reconciliation");
          return existing;
        }
        const ids = Array.from(new Set(requested.map(i => i.id)));
        if (ids.some(n => n < 1000000)) fail("Editorial preview products cannot be purchased");
        const snaps = await tx.getAll(...ids.map(n => store.collection("market_products").doc(String(n))));
        const products = snaps.map(s => s.data());
        if (products.some(p => !p || !p.active || !p.sellerId)) fail("Product unavailable");
        const sellerIds = Array.from(new Set<string>(products.map(p => p!.sellerId)));
        const sellers = await tx.getAll(...sellerIds.map(s => store.collection("seller_stores").doc(s)));
        if (sellers.some(s => s.data()?.verificationStatus !== "approved")) fail("Seller unavailable");
        const items = requested.map(i => {
          const p = products.find(p => p!.id === i.id)!;
          if (!p.sizes?.includes(i.size)) fail("Size unavailable");
          return { ...i, name: p.name, price: p.price, sellerId: p.sellerId };
        });
        for (let index = 0; index < snaps.length; index++) {
          const p = products[index]!, lines = items.filter(i => i.id === p.id);
          const quantity = lines.reduce((n, i) => n + i.quantity, 0);
          if (p.stock < quantity) fail("Insufficient stock");
          const variants = { ...p.variantStock };
          if (p.variantStock) for (const i of lines) {
            if ((variants[i.size] || 0) < i.quantity) fail("Size is out of stock");
            variants[i.size] -= i.quantity;
          }
          tx.update(snaps[index].ref, { stock: p.stock - quantity, ...(p.variantStock ? { variantStock: variants } : {}),
            inventoryVersion: (p.inventoryVersion || 0) + 1 });
        }
        const amounts = orderAmounts(items);
        const parts = Object.fromEntries(sellerIds.map(s => [s, { status: "placed", amountCents: amounts.sellerCents[s] }]));
        const data = { buyerId: uid, items, shipping, sellerIds, parts, totalCents: amounts.totalCents,
          total: amounts.totalCents / 100, currency: "usd", fingerprint: hash, paymentMethod,
          paymentStatus: paymentMethod === "cod" ? "cod_due" : "pending",
          checkoutStartedAtMs: Date.now(), status: paymentMethod === "cod" ? "placed" : "awaiting_payment" };
        tx.set(ref, { ...data, createdAt: FieldValue.serverTimestamp() });
        return data;
      });
      if (paymentMethod === "cod") return res.json({ id, cashOnDelivery: true });
      const fields = new URLSearchParams({ mode: "payment", "payment_method_types[0]": "card",
        success_url: origin + "/orders?checkout=success&order=" + encodeURIComponent(id),
        cancel_url: origin + "/orders?checkout=cancelled&order=" + encodeURIComponent(id),
        "metadata[orderId]": id, client_reference_id: id, "payment_intent_data[transfer_group]": id });
      const lines = [...order.items.map((i: any) => ({ name: i.name + " · " + i.size, cents: Math.round(i.price * 100), quantity: i.quantity })),
        { name: "Shipping", cents: SHIPPING_CENTS * order.sellerIds.length, quantity: 1 }];
      lines.forEach((line, i) => {
        const prefix = "line_items[" + i + "]";
        fields.set(prefix + "[price_data][currency]", "usd");
        fields.set(prefix + "[price_data][unit_amount]", String(line.cents));
        fields.set(prefix + "[price_data][product_data][name]", line.name);
        fields.set(prefix + "[quantity]", String(line.quantity));
      });
      const session = await stripePost("checkout/sessions", fields, "checkout_" + id);
      if (!session.url || !session.id) throw Error("Invalid payment session");
      await ref.set({ stripeSessionId: session.id }, { merge: true });
      return res.json({ id, url: session.url });
    } catch (e: any) { return errorResponse(res, e); }
  });

  app.post("/api/commerce/stripe-webhook", async (req, res) => {
    let event: any;
    try { event = verifyStripeEvent(req.rawBody, req.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET || ""); }
    catch { return res.sendStatus(400); }
    try {
      const object = event.data?.object, id = object?.metadata?.orderId;
      if (["checkout.session.completed", "checkout.session.expired"].includes(event.type) && validId(id)) {
        if (event.type === "checkout.session.expired") await releaseOrder(id);
        else if (object.payment_status === "paid") {
          const store = db(), ref = store.collection("market_orders").doc(id);
          await store.runTransaction(async tx => {
            const order = (await tx.get(ref)).data();
            if (!order || order.paymentStatus !== "pending") return;
            if (object.amount_total !== order.totalCents || object.currency !== "usd") fail("Payment amount mismatch");
            tx.update(ref, { paymentStatus: "paid", status: "placed", paymentIntentId: object.payment_intent,
              stripeSessionId: object.id, paidAt: FieldValue.serverTimestamp() });
          });
        }
      }
      if (["refund.updated", "refund.failed"].includes(event.type) && validId(id) && typeof object.metadata?.sellerId === "string")
        await finishRefund(id, object.metadata.sellerId, object);
      return res.sendStatus(200);
    } catch { return res.sendStatus(503); }
  });

  app.get("/api/marketplace/orders", requireAuth, async (req, res) => {
    try {
      const snap = await db().collection("market_orders").where("buyerId", "==", req.firebaseUser!.uid).get();
      return res.json({ orders: snap.docs.map(d => ({ id: d.id, ...d.data() })) });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.post("/api/marketplace/orders/:id/cancel-checkout", requireAuth, async (req, res) => {
    const id = req.params.id;
    if (!validId(id)) return res.sendStatus(400);
    try {
      const order = (await db().collection("market_orders").doc(id).get()).data();
      if (!order || order.buyerId !== req.firebaseUser!.uid || order.paymentStatus !== "pending" ||
        !/^cs_[a-zA-Z0-9_]+$/.test(order.stripeSessionId || "")) fail("Checkout cannot be cancelled");
      let session = await stripeGet("checkout/sessions/" + order.stripeSessionId);
      if (session.status === "open") session = await stripePost("checkout/sessions/" + order.stripeSessionId + "/expire",
        new URLSearchParams(), "expire_" + fingerprint(id));
      if (session.status !== "expired") fail("Payment is being confirmed");
      await releaseOrder(id);
      return res.json({ success: true });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.post("/api/marketplace/orders/:id/cancel-cod", requireAuth, async (req, res) => {
    const id = req.params.id;
    if (!validId(id)) return res.sendStatus(400);
    try {
      await releaseOrder(id, req.firebaseUser!.uid);
      return res.json({ success: true });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.patch("/api/seller/orders/:id", requireAuth, async (req, res) => {
    const id = req.params.id, parsed = z.object({ status: z.enum(["processing", "shipped", "delivered"]),
      tracking: z.string().trim().max(150).optional() }).strict().safeParse(req.body);
    if (!validId(id) || !parsed.success) return res.sendStatus(400);
    try {
      const store = db(), ref = store.collection("market_orders").doc(id), uid = req.firebaseUser!.uid;
      await store.runTransaction(async tx => {
        const order = (await tx.get(ref)).data(), part = order?.parts?.[uid];
        if (!part || !["paid", "cod_due", "cod_collected"].includes(order!.paymentStatus)) fail("Order not found");
        const next: Record<string, string> = { placed: "processing", processing: "shipped", shipped: "delivered" };
        if (next[part.status] !== parsed.data.status) fail("Invalid transition");
        const updated = { ...part, status: parsed.data.status, ...(parsed.data.tracking ? { tracking: parsed.data.tracking } : {}),
          ...(parsed.data.status === "delivered" ? { deliveredAtMs: Date.now() } : {}) };
        const parts = { ...order!.parts, [uid]: updated };
        tx.update(ref, new FieldPath("parts", uid), updated, "status",
          Object.values(parts).every((p: any) => p.status === "delivered") ? "delivered" : "processing");
      });
      return res.json({ success: true });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.post("/api/marketplace/orders/:id/return", requireAuth, async (req, res) => {
    const id = req.params.id, p = z.object({ sellerId: z.string().min(1).max(128), reason: z.string().trim().min(5).max(1000) }).strict().safeParse(req.body);
    if (!validId(id) || !p.success) return res.sendStatus(400);
    try {
      const store = db(), ref = store.collection("market_orders").doc(id);
      await store.runTransaction(async tx => {
        const order = (await tx.get(ref)).data(), part = order?.parts?.[p.data.sellerId];
        if (!order || order.buyerId !== req.firebaseUser!.uid || !["paid", "cod_collected"].includes(order.paymentStatus) || !part) fail("Order not found");
        if (part.status !== "delivered" || !part.deliveredAtMs || Date.now() > part.deliveredAtMs + RETURN_DAYS * 86400000 ||
          part.returnStatus || part.payoutStatus) fail("Return window closed or request already exists");
        tx.update(ref, new FieldPath("parts", p.data.sellerId), { ...part, returnStatus: "requested", returnReason: p.data.reason });
      });
      return res.json({ success: true });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.get("/api/admin/commerce", requireAdmin, async (_req, res) => {
    try {
      const snap = await db().collection("market_orders").limit(500).get();
      return res.json({ orders: snap.docs.map(d => ({ id: d.id, paymentStatus: d.data().paymentStatus, parts: d.data().parts,
        sellerIds: d.data().sellerIds, totalCents: d.data().totalCents })) });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.get("/api/admin/market-analytics", requireAdmin, async (_req, res) => {
    try {
      const store = db(), orders = store.collection("market_orders");
      const [users, sellers, products, allOrders, delivered, sales] = await Promise.all([
        store.collection("users").count().get(), store.collection("seller_stores").count().get(),
        store.collection("market_products").count().get(), orders.count().get(),
        orders.where("status", "==", "delivered").count().get(),
        orders.where("paymentStatus", "in", ["paid", "cod_collected"]).aggregate({ cents: AggregateField.sum("totalCents") }).get(),
      ]);
      return res.json({ users: users.data().count, sellers: sellers.data().count, products: products.data().count,
        orders: allOrders.data().count, delivered: delivered.data().count, gmvCents: sales.data().cents,
        conversionRate: null, retention: null });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.post("/api/admin/commerce/:id/cod-collected", requireAdmin, async (req, res) => {
    const id = req.params.id, parsed = z.object({ reference: z.string().trim().min(3).max(150) }).strict().safeParse(req.body);
    if (!validId(id) || !parsed.success) return res.sendStatus(400);
    try {
      const store = db(), ref = store.collection("market_orders").doc(id);
      await store.runTransaction(async tx => {
        const order = (await tx.get(ref)).data();
        if (!order || order.paymentStatus !== "cod_due" || !Object.keys(order.parts || {}).length ||
          !Object.values(order.parts).every((p: any) => p.status === "delivered")) fail("Collection cannot be recorded");
        tx.update(ref, { paymentStatus: "cod_collected", codCollectionReference: parsed.data.reference,
          codCollectedBy: req.firebaseUser!.uid, codCollectedAt: FieldValue.serverTimestamp() });
      });
      return res.json({ success: true });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.put("/api/admin/commerce/sellers/:uid/account", requireAdmin, async (req, res) => {
    const uid = req.params.uid, p = z.object({ accountId: z.string().regex(/^acct_[a-zA-Z0-9]+$/) }).strict().safeParse(req.body);
    if (typeof uid !== "string" || !uid || uid.length > 128 || uid.includes("/") || !p.success) return res.sendStatus(400);
    try {
      const account = await stripeGet("accounts/" + p.data.accountId);
      if (account.capabilities?.transfers !== "active") fail("Account cannot receive transfers");
      const store = db(), ref = store.collection("seller_stores").doc(uid);
      await store.runTransaction(async tx => {
        const seller = (await tx.get(ref)).data();
        if (!seller || seller.verificationStatus !== "approved") fail("Approved seller required");
        tx.update(ref, { stripeAccountId: p.data.accountId });
      });
      return res.json({ success: true });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.post("/api/admin/commerce/:id/transfer", requireAdmin, async (req, res) => {
    const id = req.params.id, p = z.object({ sellerId: z.string().min(1).max(128) }).strict().safeParse(req.body);
    if (!validId(id) || !p.success || p.data.sellerId.includes("/")) return res.sendStatus(400);
    try {
      const store = db(), ref = store.collection("market_orders").doc(id), sellerId = p.data.sellerId;
      const transfer = await store.runTransaction(async tx => {
        const order = (await tx.get(ref)).data(), part = order?.parts?.[sellerId];
        if (!order || order.paymentStatus !== "paid" || !part) fail("Order not found");
        const retry = part.payoutStatus === "transferring";
        if (retry && (!part.transferStartedAtMs || Date.now() - part.transferStartedAtMs > 20 * 3600000))
          fail("Transfer requires manual reconciliation");
        if (!retry && !payoutEligible(part)) fail("Payout is not eligible");
        const seller = (await tx.get(store.collection("seller_stores").doc(sellerId))).data();
        const accountId = retry ? part.transferAccountId : seller?.stripeAccountId;
        if (!accountId || !/^acct_[a-zA-Z0-9]+$/.test(accountId)) fail("Connect account required");
        if (!retry) tx.update(ref, new FieldPath("parts", sellerId), { ...part, payoutStatus: "transferring",
          transferAccountId: accountId, transferStartedAtMs: Date.now() });
        return { accountId, amount: part.amountCents };
      });
      const fields = new URLSearchParams({ amount: String(transfer.amount), currency: "usd", destination: transfer.accountId,
        transfer_group: id, "metadata[orderId]": id, "metadata[sellerId]": sellerId });
      const result = await stripePost("transfers", fields, "transfer_" + fingerprint([id, sellerId]));
      if (!result.id || result.amount !== transfer.amount || result.destination !== transfer.accountId) throw Error("Transfer confirmation mismatch");
      await store.runTransaction(async tx => {
        const part = (await tx.get(ref)).data()?.parts?.[sellerId];
        if (part?.payoutStatus !== "transferring") return;
        tx.update(ref, new FieldPath("parts", sellerId), { ...part, payoutStatus: "transferred",
          transferId: result.id, payoutRecordedBy: req.firebaseUser!.uid, payoutRecordedAt: FieldValue.serverTimestamp() });
      });
      return res.json({ success: true, transferId: result.id });
    } catch (e: any) { return errorResponse(res, e); }
  });
  app.post("/api/admin/commerce/:id/decision", requireAdmin, async (req, res) => {
    const id = req.params.id, p = z.object({ sellerId: z.string().min(1).max(128),
      action: z.enum(["refund", "deny", "record_payout", "record_cod_refund"]), reference: z.string().trim().max(150).optional() }).strict().safeParse(req.body);
    if (!validId(id) || !p.success) return res.sendStatus(400);
    try {
      const store = db(), ref = store.collection("market_orders").doc(id), { sellerId, action, reference } = p.data;
      const refund = await store.runTransaction(async tx => {
        const order = (await tx.get(ref)).data(), part = order?.parts?.[sellerId];
        if (!order || !["paid", "cod_collected"].includes(order.paymentStatus) || !part) fail("Order not found");
        if (action === "record_cod_refund") {
          if (order.paymentStatus !== "cod_collected" || part.returnStatus !== "requested" || part.payoutStatus || !reference)
            fail("Cash refund cannot be recorded");
          tx.update(ref, new FieldPath("parts", sellerId), { ...part, returnStatus: "refunded", refundReference: reference,
            refundRecordedBy: req.firebaseUser!.uid });
          return null;
        }
        if (action === "record_payout") {
          if (!reference || !payoutEligible(part)) fail("Payout is not eligible or reference missing");
          tx.update(ref, new FieldPath("parts", sellerId), { ...part, payoutStatus: "recorded", payoutReference: reference,
            payoutRecordedAt: FieldValue.serverTimestamp(), payoutRecordedBy: req.firebaseUser!.uid });
          return null;
        }
        if (action === "deny") {
          if (part.returnStatus !== "requested") fail("Return is not pending");
          tx.update(ref, new FieldPath("parts", sellerId), { ...part, returnStatus: "denied" });
          return null;
        }
        if (order.paymentStatus !== "paid" || !["requested", "refunding"].includes(part.returnStatus) || part.payoutStatus || !order.paymentIntentId) fail("Refund unavailable");
        tx.update(ref, new FieldPath("parts", sellerId), { ...part, returnStatus: "refunding" });
        return { amount: part.amountCents, intent: order.paymentIntentId };
      });
      if (refund) {
        const fields = new URLSearchParams({ payment_intent: refund.intent, amount: String(refund.amount),
          "metadata[orderId]": id, "metadata[sellerId]": sellerId });
        const result = await stripePost("refunds", fields, "refund_" + fingerprint([id, sellerId]));
        await finishRefund(id, sellerId, result);
      }
      return res.json({ success: true });
    } catch (e: any) { return errorResponse(res, e); }
  });
}

async function finishRefund(id: string, sellerId: string, refund: any) {
  if (!["succeeded", "failed", "canceled"].includes(refund.status)) return;
  const store = db(), ref = store.collection("market_orders").doc(id);
  await store.runTransaction(async tx => {
    const order = (await tx.get(ref)).data(), part = order?.parts?.[sellerId];
    if (!part || part.returnStatus !== "refunding" || refund.amount !== part.amountCents) return;
    tx.update(ref, new FieldPath("parts", sellerId), { ...part, returnStatus: refund.status === "succeeded" ? "refunded" : "requested",
      refundId: refund.id });
  });
}
