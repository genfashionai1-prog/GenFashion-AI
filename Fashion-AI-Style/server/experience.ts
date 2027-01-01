import type { Express, Request, Response, NextFunction } from "express";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { initFirebase } from "./lib/firebase-admin";
import { requireAuth } from "./lib/auth-middleware";
import { marketplaceCatalog } from "./marketplace-catalog";
import { liveProducts } from "./marketplace-service";
import {
  STYLES, COLORS, CATEGORIES, OCCASIONS, FITS, DEFAULT_PROFILE, canonicalStyle, productCategory, rankDiscovery,
  type ExperienceProfile, type Candidate,
} from "../shared/style-discovery";

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(80), bio: z.string().trim().max(300),
  publicProfile: z.boolean(), personalization: z.boolean(), includeSocial: z.boolean(),
  styles: z.array(z.enum(STYLES)).max(STYLES.length), colors: z.array(z.enum(COLORS)).max(COLORS.length),
  categories: z.array(z.enum(CATEGORIES)).max(CATEGORIES.length), brands: z.array(z.string().trim().min(1).max(60)).max(20),
  excludedStyles: z.array(z.enum(STYLES)).max(STYLES.length), maxPrice: z.number().finite().min(0).max(1000000).nullable(),
  minPrice: z.number().finite().min(0).max(1000000).nullable(),
  occasions: z.array(z.enum(OCCASIONS)).max(OCCASIONS.length), fits: z.array(z.enum(FITS)).max(FITS.length),
  sizes: z.array(z.string().trim().min(1).max(20)).max(20), useBehavior: z.boolean(),
  preferredProducts: z.array(z.string().regex(/^\d{1,16}$/)).max(100),
}).strict();
const quizResultSchema = z.object({
  primaryStyle: z.string().max(60), confidence: z.number().min(0).max(100),
  undertone: z.string().max(60).optional(), bodyType: z.string().max(60).optional(), budget: z.string().max(60).optional(),
  lifestyle: z.string().max(80).optional(), gender: z.string().max(60).optional(), season: z.string().max(60).optional(),
  styleMix: z.record(z.number().finite().min(0).max(100)).refine(v => Object.keys(v).length <= 20 && Object.keys(v).every(k => k.length <= 60)),
  personality: z.array(z.string().max(60)).max(20),
  favoriteColors: z.array(z.union([z.string().max(60), z.object({ name: z.string().max(60), hex: z.string().regex(/^#[0-9a-f]{6}$/i) })])).max(20),
  recommendedItems: z.array(z.string().max(100)).max(20),
}).strict();
function db() { initFirebase(); return getFirestore(); }
function suggestedStyles(data: FirebaseFirestore.DocumentData | undefined): string[] {
  const dna = data?.styleDNA;
  if (!dna || typeof dna !== "object") return [];
  const ordered = Object.entries(dna.styleMix || {}).sort((a, b) => Number(b[1]) - Number(a[1])).map(([k]) => k);
  return Array.from(new Set([dna.primaryStyle, ...ordered].filter((v): v is string => typeof v === "string")
    .map(canonicalStyle).filter((v): v is string => !!v)));
}
async function readProfile(uid: string, fallbackName = "") {
  const store = db();
  const [user, saved] = await Promise.all([store.collection("users").doc(uid).get(), store.collection("style_profiles").doc(uid).get()]);
  const raw = user.data(), parsed = profileSchema.partial().strip().safeParse(saved.data() || {});
  const storedSuggestions = z.array(z.enum(STYLES)).max(STYLES.length).safeParse(saved.data()?.quizSuggestedStyles);
  const suggested = storedSuggestions.success ? storedSuggestions.data : suggestedStyles(raw);
  const profile: ExperienceProfile = {
    ...DEFAULT_PROFILE, displayName: String(raw?.name || fallbackName || "").slice(0, 80),
    bio: String(raw?.bio || "").slice(0, 300), publicProfile: raw?.publicProfile === true,
    ...(!Array.isArray(saved.data()?.styles) ? { styles: suggested.slice(0, 3) } : {}),
    ...(parsed.success ? parsed.data : {}),
  };
  const hidden = z.array(z.string().max(100)).max(200).safeParse(saved.data()?.hiddenDiscoveryKeys);
  return { profile, suggestedStyles: suggested, hiddenKeys: hidden.success ? hidden.data : [] };
}
const authOptional = (req: Request, res: Response, next: NextFunction) => {
  if (req.headers.authorization) { void requireAuth(req, res, next); return; }
  next();
};
function fail(res: Response) { return res.status(503).json({ error: "Experience service unavailable" }); }
export function registerExperienceRoutes(app: Express) {
  app.put("/api/me/discovery/hidden", requireAuth, async (req, res) => {
    const parsed = z.object({ key: z.string().regex(/^(product:[0-9]{1,16}|post:[a-f0-9-]{36})$/), hidden: z.boolean() }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid feedback" });
    try {
      const store = db(), ref = store.collection("style_profiles").doc(req.firebaseUser!.uid);
      await store.runTransaction(async tx => {
        const snap = await tx.get(ref);
        const existing: string[] = Array.isArray(snap.data()?.hiddenDiscoveryKeys) ? snap.data()!.hiddenDiscoveryKeys : [];
        const next = existing.filter(k => k !== parsed.data.key);
        if (parsed.data.hidden) next.push(parsed.data.key);
        tx.set(ref, { hiddenDiscoveryKeys: next.slice(-200) }, { merge: true });
      });
      return res.json({ success: true });
    } catch { return fail(res); }
  });
  app.delete("/api/me/discovery/hidden", requireAuth, async (req, res) => {
    try {
      await db().collection("style_profiles").doc(req.firebaseUser!.uid).set({ hiddenDiscoveryKeys: [] }, { merge: true });
      return res.json({ success: true });
    } catch { return fail(res); }
  });
  app.get("/api/me/experience", requireAuth, async (req, res) => {
    try { return res.json(await readProfile(req.firebaseUser!.uid, req.firebaseUser!.email.split("@")[0])); }
    catch { return fail(res); }
  });
  app.patch("/api/me/experience", requireAuth, async (req, res) => {
    const parsed = profileSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid profile fields" });
    try {
      const uid = req.firebaseUser!.uid, store = db();
      const { profile } = await readProfile(uid, req.firebaseUser!.email.split("@")[0]);
      const next = { ...profile, ...parsed.data };
      next.styles = Array.from(new Set(next.styles));
      next.excludedStyles = Array.from(new Set(next.excludedStyles));
      next.colors = Array.from(new Set(next.colors));
      next.categories = Array.from(new Set(next.categories));
      next.brands = Array.from(new Set(next.brands));
      if (next.minPrice !== null && next.maxPrice !== null && next.minPrice > next.maxPrice)
        return res.status(400).json({ error: "Invalid budget range" });
      // Revoking consent also removes the stored feedback.
      if (!next.useBehavior) next.preferredProducts = [];
      if (next.styles.some(s => next.excludedStyles.includes(s))) return res.status(400).json({ error: "A style cannot be preferred and excluded" });
      if (next.personalization && !next.displayName) return res.status(400).json({ error: "Display name required" });
      const batch = store.batch();
      batch.set(store.collection("style_profiles").doc(uid), { ...next, onboardingCompleted: true, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      batch.set(store.collection("users").doc(uid), { name: next.displayName, bio: next.bio, publicProfile: next.publicProfile }, { merge: true });
      await batch.commit();
      return res.json({ profile: next });
    } catch { return fail(res); }
  });
  app.put("/api/me/experience/feedback", requireAuth, async (req, res) => {
    const parsed = z.object({ productId: z.string().regex(/^\d{1,16}$/), liked: z.boolean() }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid feedback" });
    try {
      const store = db(), ref = store.collection("style_profiles").doc(req.firebaseUser!.uid);
      await store.runTransaction(async tx => {
        const data = (await tx.get(ref)).data();
        if (!data?.useBehavior) throw Object.assign(new Error("Feedback is disabled"), { disabled: true });
        const previous = Array.isArray(data.preferredProducts) ? data.preferredProducts.filter((v: unknown) => typeof v === "string") : [];
        const next = previous.filter((id: string) => id !== parsed.data.productId);
        if (parsed.data.liked) next.push(parsed.data.productId);
        tx.set(ref, { preferredProducts: next.slice(-100) }, { merge: true });
      });
      return res.json({ success: true });
    } catch (e: any) { return e.disabled ? res.status(403).json({ error: "Feedback is disabled" }) : fail(res); }
  });
  app.post("/api/me/experience/quiz", requireAuth, async (req, res) => {
    const parsed = z.array(z.enum(STYLES)).min(1).max(STYLES.length).safeParse(req.body?.styles);
    const result = quizResultSchema.optional().safeParse(req.body?.result);
    if (!parsed.success || !result.success) return res.status(400).json({ error: "Invalid style suggestions" });
    try {
      const store = db(), uid = req.firebaseUser!.uid, batch = store.batch();
      batch.set(store.collection("style_profiles").doc(uid), { quizSuggestedStyles: Array.from(new Set(parsed.data)) }, { merge: true });
      if (result.data) batch.set(store.collection("users").doc(uid), { styleDNA: result.data, quizCompleted: true }, { merge: true });
      await batch.commit();
      return res.json({ success: true });
    } catch { return fail(res); }
  });
  app.get("/api/me/experience/quiz-result", requireAuth, async (req, res) => {
    try { return res.json({ result: (await db().collection("users").doc(req.firebaseUser!.uid).get()).data()?.styleDNA || null }); }
    catch { return fail(res); }
  });
  app.delete("/api/me/style-dna", requireAuth, async (req, res) => {
    try {
      const store = db(), uid = req.firebaseUser!.uid, batch = store.batch();
      batch.delete(store.collection("style_profiles").doc(uid));
      batch.set(store.collection("users").doc(uid), { styleDNA: FieldValue.delete(), quizCompleted: FieldValue.delete(),
        lastAnalysis: FieldValue.delete() }, { merge: true });
      await batch.commit();
      return res.json({ success: true });
    } catch { return fail(res); }
  });
  app.get("/api/profiles/:uid", async (req, res) => {
    try {
      const uid = req.params.uid;
      if (typeof uid !== "string" || !uid || uid.length > 128 || uid.includes("/")) return res.sendStatus(404);
      const snap = await db().collection("users").doc(uid).get(), user = snap.data();
      if (!user?.publicProfile) return res.sendStatus(404);
      const store = db();
      const [posts, followers, following] = await Promise.all([
        store.collection("social_posts").where("authorId", "==", uid).count().get(),
        store.collection("social_follows").where("targetId", "==", uid).count().get(),
        store.collection("social_follows").where("uid", "==", uid).count().get(),
      ]);
      return res.json({ uid, displayName: String(user.name || "Member").slice(0, 80), bio: String(user.bio || "").slice(0, 300),
        counts: { posts: posts.data().count, followers: followers.data().count, following: following.data().count } });
    } catch { return fail(res); }
  });
  app.get("/api/discover", authOptional, async (req, res) => {
    try {
      const saved = req.firebaseUser ? await readProfile(req.firebaseUser.uid, req.firebaseUser.email.split("@")[0]) : null;
      const profile = saved?.profile || null;
      const hidden = new Set(saved?.hiddenKeys || []);
      const candidates: Candidate[] = marketplaceCatalog.map(p => ({
        key: "product:" + p.id, kind: "product", sourceId: String(p.id), title: p.name,
        style: canonicalStyle(p.style), colors: p.colors || [], category: productCategory(p.name),
        brand: p.brand, price: p.price, featured: p.featured, image: p.image,
        sizes: p.sizes,
      }));
      try {
        for (const p of await liveProducts()) {
          if (p.stock === 0) continue;
          candidates.push({ key: "product:" + p.id, kind: "product", sourceId: String(p.id), title: p.name,
            style: canonicalStyle(p.style), colors: p.colors || [], category: p.category || productCategory(p.name),
            brand: p.brand, price: p.price, image: p.image, available: p.stock > 0,
            sizes: p.sizes?.filter((s: string) => !p.variantStock || p.variantStock[s] > 0), fit: p.fit, occasions: p.occasions });
        }
      } catch { /* Demo catalog remains available. */ }
      if (!profile || profile.includeSocial) {
        try {
          const snap = await db().collection("social_posts").orderBy("createdAt", "desc").limit(40).get();
          for (const doc of snap.docs) {
            const p = doc.data();
            candidates.push({ key: "post:" + doc.id, kind: "post", sourceId: doc.id,
              title: String(p.text || "").slice(0, 100), style: canonicalStyle(String(p.style || "")),
              colors: [], category: "Other", author: String(p.authorName || "Member"), createdAt: Number(p.createdAt || 0),
              image: p.imageType ? "/api/social/media/" + doc.id : null });
          }
        } catch { /* Catalog remains available when the social service is unavailable. */ }
      }
      const kind = typeof req.query.kind === "string" ? req.query.kind : "all";
      const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase().slice(0, 100) : "";
      const category = typeof req.query.category === "string" ? req.query.category : "";
      const style = typeof req.query.style === "string" && (STYLES as readonly string[]).includes(req.query.style) ? req.query.style : "";
      const filtered = candidates.filter(x => !hidden.has(x.key) && (!style || x.style === style) && (kind === "all" || x.kind === kind) &&
        (!category || x.kind === "product" && x.category === category) &&
        (!q || [x.title, x.style, x.brand, x.author, x.category].some(v => v?.toLowerCase().includes(q))));
      const offset = Math.min(1000, Math.max(0, Math.floor(Number(req.query.offset) || 0)));
      const paged = req.query.paged === "1";
      const ranked = rankDiscovery(filtered, profile, paged ? filtered.length : 60);
      const page = paged ? ranked.slice(offset, offset + 24) : ranked.slice(0, 60);
      return res.json({ feedbackEnabled: !!profile?.personalization && !!profile?.useBehavior,
        items: page.map(item => ({ ...item, liked: !!profile?.useBehavior && (profile.preferredProducts || []).includes(item.sourceId),
        sizeMatch: item.kind !== "product" || !profile?.personalization || !profile.sizes.length || !item.sizes?.length
        ? "unknown" : item.sizes.some(s => profile.sizes.some(v => v.toLowerCase() === s.toLowerCase())) ? "match" : "no-match" })),
        nextOffset: paged && offset + 24 < ranked.length ? offset + 24 : null,
        personalized: !!profile?.personalization });
    } catch { return fail(res); }
  });
}

