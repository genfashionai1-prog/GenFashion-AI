import { registerCommerceService } from "./commerce-service";
import type { Express } from "express";
import { randomInt, randomUUID } from "node:crypto";
import { getStorage } from "firebase-admin/storage";
import { cleanImage } from "./social";
import { getFirestore, FieldValue, FieldPath } from "firebase-admin/firestore";
import { z } from "zod";
import { initFirebase } from "./lib/firebase-admin";
import { requireAuth, requireAdmin } from "./lib/auth-middleware";
import { marketplaceCatalog } from "./marketplace-catalog";
import { STYLES, CATEGORIES, FITS, OCCASIONS, AUDIENCES } from "../shared/style-discovery";

const imageUrl = z.string().url().startsWith("https://").max(1000);
const mediaPrefix = "/api/marketplace/media/";
const mediaId = (value: string) => value.startsWith(mediaPrefix) && /^[a-f0-9-]{36}$/.test(value.slice(mediaPrefix.length))
  ? value.slice(mediaPrefix.length) : null;
const imageReference = z.string().max(1000).refine(v => imageUrl.safeParse(v).success || !!mediaId(v));
const bucket = () => getStorage().bucket(process.env.FIREBASE_STORAGE_BUCKET || "genfashionai-979d0.firebasestorage.app");
async function ownedImage(value: string, uid: string) {
  const id = mediaId(value);
  if (id && (await db().collection("market_images").doc(id).get()).data()?.sellerId !== uid) throw problem("Image not owned");
}
const storeSchema = z.object({ name: z.string().trim().min(2).max(80), description: z.string().trim().max(500),
  logo: imageUrl.nullable().optional(), cover: imageUrl.nullable().optional(), contactEmail: z.string().email().max(254).nullable().optional(),
  businessType: z.string().trim().max(80).optional() }).strict();
const productSchema = z.object({
  name: z.string().trim().min(2).max(100), description: z.string().trim().min(10).max(2000),
  style: z.enum(STYLES), category: z.enum(CATEGORIES), price: z.number().finite().positive().max(100000),
  stock: z.number().int().min(0).max(100000), image: imageReference,
  sizes: z.array(z.string().trim().min(1).max(20)).min(1).max(20),
  colors: z.array(z.string().trim().min(1).max(30)).max(20),
  variantStock: z.record(z.number().int().min(0).max(100000)).optional(),
  fit: z.enum(FITS).optional(), occasions: z.array(z.enum(OCCASIONS)).max(OCCASIONS.length).optional(),
  material: z.string().trim().max(100).optional(), shippingInfo: z.string().trim().max(500).optional(),
  audience: z.enum(AUDIENCES).optional(),
  returnPolicy: z.string().trim().max(500).optional(),
}).strict();
function inventoryValid(p: { sizes: string[]; stock: number; variantStock?: Record<string, number> }) {
  if (new Set(p.sizes).size !== p.sizes.length || p.sizes.some(s => s === "prototype" || Object.prototype.hasOwnProperty.call(Object.prototype, s))) return false;
  if (!p.variantStock) return true;
  return Object.keys(p.variantStock).length === p.sizes.length &&
    p.sizes.every(s => Object.prototype.hasOwnProperty.call(p.variantStock, s)) &&
    Object.values(p.variantStock).reduce((a, b) => a + b, 0) === p.stock;
}
const orderSchema = z.object({ items: z.array(z.object({
  id: z.number().int().positive(), size: z.string().min(1).max(20), quantity: z.number().int().min(1).max(99),
})).min(1).max(50), requestId: z.string().uuid() }).strict();
function db() { initFirebase(); return getFirestore(); }
function problem(message: string) { return Object.assign(new Error(message), { business: true }); }
export async function liveProducts(): Promise<FirebaseFirestore.DocumentData[]> {
  const store = db();
  const snap = await store.collection("market_products").where("active", "==", true).limit(500).get();
  const products = snap.docs.map(d => d.data());
  const ids = Array.from(new Set<string>(products.map(p => p.sellerId).filter(Boolean)));
  const sellers = ids.length ? await store.getAll(...ids.map(id => store.collection("seller_stores").doc(id))) : [];
  const approved = new Map(sellers.filter(s => s.data()?.verificationStatus === "approved").map(s => [s.id, s.data()!.name]));
  return products.filter(p => approved.has(p.sellerId)).map(p => ({ ...p, brand: approved.get(p.sellerId) }));
}
export function registerMarketplaceService(app: Express) {
  registerCommerceService(app);
  app.post("/api/seller/product-images", requireAuth, async (req, res) => {
    const encoded = req.body?.image;
    if (typeof encoded !== "string" || encoded.length > 6990508 || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))
      return res.status(400).json({ error: "Invalid image" });
    const bytes = Buffer.from(encoded, "base64");
    const image = bytes.length <= 5 * 1024 * 1024 ? cleanImage(bytes) : null;
    if (!image) return res.status(400).json({ error: "Use a JPEG or PNG under 5 MB" });
    const id = randomUUID(), path = "marketplace/" + id;
    try {
      const store = db(), uid = req.firebaseUser!.uid;
      if (!(await store.collection("seller_stores").doc(uid).get()).exists) return res.sendStatus(403);
      await bucket().file(path).save(image.data, { resumable: false, metadata: { contentType: image.type, cacheControl: "private, max-age=60" } });
      try { await store.collection("market_images").doc(id).create({ sellerId: uid, type: image.type }); }
      catch (error) { await bucket().file(path).delete().catch(() => {}); throw error; }
      return res.status(201).json({ image: mediaPrefix + id });
    } catch { return res.status(503).json({ error: "Image upload unavailable" }); }
  });
  app.get("/api/marketplace/media/:id", async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id)) return res.sendStatus(404);
    try {
      const store = db(), image = (await store.collection("market_images").doc(id).get()).data();
      if (!image || !["image/jpeg", "image/png"].includes(image.type)) return res.sendStatus(404);
      const seller = (await store.collection("seller_stores").doc(image.sellerId).get()).data();
      const products = await store.collection("market_products").where("image", "==", mediaPrefix + id).limit(100).get();
      if (seller?.verificationStatus !== "approved" || !products.docs.some(d => d.data().active && d.data().sellerId === image.sellerId))
        return res.sendStatus(404);
      const [bytes] = await bucket().file("marketplace/" + id).download();
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=60");
      return res.type(image.type).send(bytes);
    } catch { return res.sendStatus(404); }
  });
  app.post("/api/seller/store/submit", requireAuth, async (req, res) => {
    try {
      const store = db(), ref = store.collection("seller_stores").doc(req.firebaseUser!.uid);
      await store.runTransaction(async tx => {
        const data = (await tx.get(ref)).data();
        if (!data || data.verificationStatus === "approved") throw problem("Store cannot be submitted");
        tx.update(ref, { verificationStatus: "pending", reviewNote: "", revision: (data.revision || 0) + 1, submittedAt: FieldValue.serverTimestamp() });
      });
      return res.json({ success: true });
    } catch (e: any) { return res.status(e.business ? 409 : 503).json({ error: "Submission unavailable" }); }
  });
  app.get("/api/admin/seller-verifications", requireAdmin, async (_req, res) => {
    try {
      const snap = await db().collection("seller_stores").limit(500).get();
      return res.json({ stores: snap.docs.map(d => ({ sellerId: d.id, name: d.data().name,
        description: d.data().description, verificationStatus: d.data().verificationStatus || "pending",
        businessType: d.data().businessType || "", contactEmail: d.data().contactEmail || "",
        reviewNote: d.data().reviewNote || "", revision: d.data().revision || 0 })) });
    } catch { return res.status(503).json({ error: "Review queue unavailable" }); }
  });
  app.patch("/api/admin/seller-verifications/:uid", requireAdmin, async (req, res) => {
    const uid = req.params.uid;
    const parsed = z.object({ status: z.enum(["approved", "rejected"]), note: z.string().trim().max(500),
      revision: z.number().int().min(0) }).strict().safeParse(req.body);
    if (typeof uid !== "string" || !uid || uid.length > 128 || uid.includes("/") || !parsed.success ||
      (parsed.data.status === "rejected" && !parsed.data.note)) return res.sendStatus(400);
    try {
      const store = db(), ref = store.collection("seller_stores").doc(uid);
      await store.runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw problem("Store not found");
        if ((snap.data()?.revision || 0) !== parsed.data.revision) throw problem("Store changed. Reload before reviewing.");
        tx.update(ref, { verificationStatus: parsed.data.status, reviewNote: parsed.data.note, revision: parsed.data.revision + 1,
          reviewedBy: req.firebaseUser!.uid, reviewedAt: FieldValue.serverTimestamp() });
      });
      return res.json({ success: true });
    } catch (e: any) { return res.status(e.business ? 409 : 503).json({ error: e.business ? e.message : "Review unavailable" }); }
  });
  app.get("/api/admin/products", requireAdmin, async (_req, res) => {
    try {
      const snap = await db().collection("market_products").limit(500).get();
      return res.json({ products: snap.docs.map(d => ({ ...d.data(), id: d.id })) });
    } catch { return res.status(503).json({ error: "Product review queue unavailable" }); }
  });
  app.patch("/api/admin/products/:id", requireAdmin, async (req, res) => {
    const id = req.params.id;
    const parsed = z.object({ active: z.boolean(), note: z.string().trim().max(500).optional() }).strict().safeParse(req.body);
    if (typeof id !== "string" || !/^\d{1,20}$/.test(id) || !parsed.success) return res.sendStatus(400);
    try {
      const ref = db().collection("market_products").doc(id);
      if (!(await ref.get()).exists) return res.sendStatus(404);
      await ref.update({ active: parsed.data.active, moderationNote: parsed.data.note || "",
        moderatedBy: req.firebaseUser!.uid, moderatedAt: FieldValue.serverTimestamp() });
      return res.json({ success: true });
    } catch { return res.status(503).json({ error: "Product review unavailable" }); }
  });
  app.get("/api/marketplace/stores/:uid", async (req, res) => {
    const uid = req.params.uid;
    if (!uid || uid.length > 128 || uid.includes("/")) return res.sendStatus(404);
    try {
      const store = db(), seller = await store.collection("seller_stores").doc(uid).get();
      if (!seller.exists || seller.data()?.verificationStatus !== "approved") return res.sendStatus(404);
      const products = await store.collection("market_products").where("sellerId", "==", uid).get();
      const data = seller.data()!;
      return res.json({ store: { sellerId: uid, name: data.name, description: data.description, logo: data.logo || null, cover: data.cover || null },
        products: products.docs.map(d => d.data()).filter(p => p.active).map(p => ({ ...p, brand: data.name })) });
    } catch { return res.status(503).json({ error: "Store unavailable" }); }
  });
  app.get("/api/marketplace/catalog", async (_req, res) => {
    try { return res.json({ products: [...marketplaceCatalog, ...await liveProducts()] }); }
    catch { return res.json({ products: marketplaceCatalog, liveUnavailable: true }); }
  });
  app.get("/api/seller/store", requireAuth, async (req, res) => {
    try {
      const uid = req.firebaseUser!.uid, store = db();
      const [seller, products, orders] = await Promise.all([
        store.collection("seller_stores").doc(uid).get(),
        store.collection("market_products").where("sellerId", "==", uid).get(),
        store.collection("market_orders").where("sellerIds", "array-contains", uid).get(),
      ]);
      return res.json({ store: seller.data() || null, products: products.docs.map(d => d.data()),
        orders: orders.docs.map(d => ({ id: d.id, status: d.data().parts?.[uid]?.status || d.data().sellerStatus?.[uid] || "placed",
          paymentStatus: d.data().paymentStatus, shipping: ["paid", "cod_due", "cod_collected"].includes(d.data().paymentStatus) ? d.data().shipping : undefined, part: d.data().parts?.[uid],
          items: d.data().items.filter((i: any) => i.sellerId === uid) })) });
    } catch { return res.status(503).json({ error: "Store unavailable" }); }
  });
  app.put("/api/seller/store", requireAuth, async (req, res) => {
    const p = storeSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Invalid store" });
    try {
      const uid = req.firebaseUser!.uid, store = db(), ref = store.collection("seller_stores").doc(uid);
      await store.runTransaction(async tx => {
        const old = (await tx.get(ref)).data();
        const changed = !old || Object.entries(p.data).some(([key, value]) => old[key] !== value);
        tx.set(ref, { ...p.data, sellerId: uid, ...(changed ? { revision: (old?.revision || 0) + 1, verificationStatus: "pending",
          reviewNote: "", submittedAt: FieldValue.serverTimestamp() } : {}) }, { merge: true });
      });
      return res.json({ success: true });
    } catch { return res.status(503).json({ error: "Store unavailable" }); }
  });
  app.post("/api/seller/products", requireAuth, async (req, res) => {
    const p = productSchema.safeParse(req.body);
    if (!p.success || !p.data.variantStock || !inventoryValid(p.data)) return res.status(400).json({ error: "Invalid product inventory" });
    try {
      const uid = req.firebaseUser!.uid, store = db();
      await ownedImage(p.data.image, uid);
      const seller = await store.collection("seller_stores").doc(uid).get();
      if (!seller.exists) return res.status(403).json({ error: "Register a store first" });
      const id = randomInt(1000000, 2 ** 48 - 1);
      const product = { ...p.data, id, sellerId: uid, brand: seller.data()!.name, active: true, inventoryVersion: 0 };
      await store.collection("market_products").doc(String(id)).create(product);
      return res.status(201).json(product);
    } catch { return res.status(503).json({ error: "Product unavailable" }); }
  });
  app.patch("/api/seller/products/:id", requireAuth, async (req, res) => {
    const p = productSchema.partial().extend({ active: z.boolean().optional(), expectedVersion: z.number().int().min(0).optional() }).strict().safeParse(req.body);
    const id = req.params.id;
    if (!p.success || typeof id !== "string" || !/^\d+$/.test(id)) return res.status(400).json({ error: "Invalid update" });
    try {
      const store = db(), ref = store.collection("market_products").doc(id);
      if (p.data.image) await ownedImage(p.data.image, req.firebaseUser!.uid);
      await store.runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (snap.data()?.sellerId !== req.firebaseUser!.uid) throw problem("Product not found");
        const { expectedVersion, ...changes } = p.data;
        const inventoryChange = changes.stock !== undefined || changes.sizes !== undefined || changes.variantStock !== undefined;
        if (inventoryChange && expectedVersion !== (snap.data()?.inventoryVersion || 0)) throw problem("Inventory changed. Reload and try again.");
        const next = { ...snap.data(), ...changes };
        if (!inventoryValid(next as any)) throw problem("Variant inventory must match sizes and total stock");
        tx.update(ref, { ...changes, ...(inventoryChange ? { inventoryVersion: (expectedVersion || 0) + 1 } : {}) });
      });
      return res.json({ success: true });
    } catch (e: any) { return res.status(e.business ? 409 : 503).json({ error: e.business ? e.message : "Update unavailable" }); }
  });
}
