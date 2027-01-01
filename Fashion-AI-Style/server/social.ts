import { registerSocialExtras } from "./social-extras";
import { canonicalStyle } from "../shared/style-discovery";
import { FASHION_COMMUNITIES, communityExists } from "../shared/fashion-communities";
﻿import type { Express, Request, Response } from "express";
import { createHash, randomUUID } from "node:crypto";
import { getFirestore, FieldValue, FieldPath } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { initFirebase } from "./lib/firebase-admin";
import { requireAuth, requireAdmin } from "./lib/auth-middleware";

const idFor = (...parts: string[]) => createHash("sha256").update(parts.join("\0")).digest("hex");
const validId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9-]{36}$/.test(id);
const db = () => { initFirebase(); return getFirestore(); };
const bucket = () => getStorage().bucket(process.env.FIREBASE_STORAGE_BUCKET || "genfashionai-979d0.firebasestorage.app");
export function cleanImage(buf: Buffer): { data: Buffer; type: string } | null {
  // Strip common metadata segments before storing user images.
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
    const chunks: Buffer[] = [buf.subarray(0, 8)]; let pos = 8; let ended = false;
    while (pos + 12 <= buf.length) {
      const size = buf.readUInt32BE(pos); const end = pos + 12 + size;
      if (end > buf.length) return null;
      const type = buf.toString("ascii", pos + 4, pos + 8);
      if (!["eXIf", "tEXt", "zTXt", "iTXt", "tIME"].includes(type)) chunks.push(buf.subarray(pos, end));
      pos = end; if (type === "IEND") { ended = true; break; }
    }
    return ended ? { data: Buffer.concat(chunks), type: "image/png" } : null;
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    const chunks: Buffer[] = [buf.subarray(0, 2)]; let pos = 2;
    while (pos + 4 <= buf.length && buf[pos] === 0xff) {
      const marker = buf[pos + 1];
      if (marker === 0xda) { chunks.push(buf.subarray(pos)); return { data: Buffer.concat(chunks), type: "image/jpeg" }; }
      const length = buf.readUInt16BE(pos + 2), end = pos + 2 + length;
      if (length < 2 || end > buf.length) return null;
      if (![0xe1, 0xed, 0xfe].includes(marker)) chunks.push(buf.subarray(pos, end));
      pos = end;
    }
  }
  return null;
}
function publicPost(id: string, data: FirebaseFirestore.DocumentData) {
  return { id, authorId: data.authorId, authorName: data.authorName, text: data.text, createdAt: data.createdAt,
    image: data.imageType ? "/api/social/media/" + id : null, style: data.style || null,
    community: data.community || null, editedAt: data.editedAt || null, likes: data.likes || 0, comments: data.comments || 0 };
}
function fail(res: Response, error: unknown) {
  console.error("[Social]", error instanceof Error ? error.message : "Request failed");
  return res.status(503).json({ error: "Social service unavailable" });
}
export function registerSocialRoutes(app: Express) {
  app.get("/api/social/communities", (_req, res) => res.json({ communities: FASHION_COMMUNITIES }));
  app.get("/api/social/memberships", requireAuth, async (req, res) => {
    try {
      const snap = await db().collection("social_memberships").where("uid", "==", req.firebaseUser!.uid).get();
      return res.json({ communities: snap.docs.map(d => d.data().community) });
    } catch (err) { return fail(res, err); }
  });
  app.put("/api/social/communities/:id/membership", requireAuth, async (req, res) => {
    const id = req.params.id, uid = req.firebaseUser!.uid;
    if (!communityExists(id) || typeof req.body?.joined !== "boolean") return res.sendStatus(400);
    try {
      const ref = db().collection("social_memberships").doc(idFor(uid, id));
      if (req.body.joined) await ref.set({ uid, community: id, joinedAt: Date.now() });
      else await ref.delete();
      return res.json({ joined: req.body.joined });
    } catch (err) { return fail(res, err); }
  });
  app.get("/api/social/discover", async (req, res) => {
    const community = typeof req.query.community === "string" ? req.query.community : "";
    const author = typeof req.query.author === "string" ? req.query.author : "";
    const style = typeof req.query.style === "string" ? canonicalStyle(req.query.style) : null;
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase().slice(0, 100) : "";
    if (community && !communityExists(community) || author.length > 128 || author.includes("/")) return res.sendStatus(400);
    try {
      const store = db(); let cursor = validId(req.query.cursor) ? req.query.cursor : "";
      const posts: ReturnType<typeof publicPost>[] = []; let more = true;
      for (let batch = 0; batch < 10 && more && posts.length < 20; batch++) {
        let query: FirebaseFirestore.Query = store.collection("social_posts").orderBy("createdAt", "desc").orderBy(FieldPath.documentId(), "desc").limit(50);
        if (cursor) { const doc = await store.collection("social_posts").doc(cursor).get(); if (doc.exists) query = query.startAfter(doc); }
        const snap = await query.get(); more = snap.size === 50;
        for (let i = 0; i < snap.docs.length; i++) {
          const d = snap.docs[i], p = d.data(); cursor = d.id;
          if ((!community || p.community === community) && (!author || p.authorId === author) &&
            (!style || p.style === style) && (!q || [p.text, p.authorName, p.style].some(v => typeof v === "string" && v.toLowerCase().includes(q)))) posts.push(publicPost(d.id, p));
          if (posts.length === 20) { more = i < snap.docs.length - 1 || snap.size === 50; break; }
        }
      }
      return res.json({ posts, next: more && cursor ? cursor : null });
    } catch (err) { return fail(res, err); }
  });
  const limits = new Map<string, { start: number; count: number }>();
  app.use("/api/social", (req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD") return next();
    const key = req.ip || "unknown", now = Date.now();
    if (limits.size > 10000) limits.forEach((v, ip) => { if (now - v.start > 60000) limits.delete(ip); });
    const entry = limits.get(key);
    if (!entry || now - entry.start > 60000) { limits.set(key, { start: now, count: 1 }); return next(); }
    if (++entry.count > 60) return res.status(429).json({ error: "Too many requests" });
    next();
  });

  registerSocialExtras(app);
  app.get("/api/social/feed", async (req, res) => {
    try {
      const store = db(); let query: FirebaseFirestore.Query = store.collection("social_posts")
        .orderBy("createdAt", "desc").orderBy(FieldPath.documentId(), "desc").limit(20);
      if (validId(req.query.cursor)) {
        const cursor = await store.collection("social_posts").doc(req.query.cursor).get();
        if (cursor.exists) query = query.startAfter(cursor);
      }
      const snap = await query.get();
      return res.json({ posts: snap.docs.map(d => publicPost(d.id, d.data())), next: snap.size === 20 ? snap.docs[19].id : null });
    } catch (err) { return fail(res, err); }
  });
  app.get("/api/social/following", requireAuth, async (req, res) => {
    try {
      const store = db(), uid = req.firebaseUser!.uid;
      const follows = await store.collection("social_follows").where("uid", "==", uid).limit(2000).get();
      const authors = new Set([uid, ...follows.docs.map(d => String(d.data().targetId))]);
      let cursor = validId(req.query.cursor) ? req.query.cursor : "";
      const posts: ReturnType<typeof publicPost>[] = [];
      let more = true;
      for (let batch = 0; batch < 10 && more && posts.length < 20; batch++) {
        let query: FirebaseFirestore.Query = store.collection("social_posts").orderBy("createdAt", "desc").orderBy(FieldPath.documentId(), "desc").limit(50);
        if (cursor) { const doc = await store.collection("social_posts").doc(cursor).get(); if (doc.exists) query = query.startAfter(doc); }
        const snap = await query.get(); more = snap.size === 50;
        for (let i = 0; i < snap.docs.length; i++) {
          const d = snap.docs[i]; cursor = d.id;
          if (authors.has(d.data().authorId)) posts.push(publicPost(d.id, d.data()));
          if (posts.length === 20) { more = i < snap.docs.length - 1 || snap.size === 50; break; }
        }
      }
      return res.json({ posts, next: more && cursor ? cursor : null });
    } catch (err) { return fail(res, err); }
  });
  app.get("/api/social/state", requireAuth, async (req, res) => {
    try {
      const store = db(), uid = req.firebaseUser!.uid;
      const [likes, follows] = await Promise.all([
        store.collection("social_likes").where("uid", "==", uid).limit(2000).get(),
        store.collection("social_follows").where("uid", "==", uid).limit(2000).get(),
      ]);
      return res.json({ likes: likes.docs.map(d => d.data().postId), follows: follows.docs.map(d => d.data().targetId) });
    } catch (err) { return fail(res, err); }
  });
  app.post("/api/social/posts", requireAuth, async (req, res) => {
    let savedPath: string | null = null;
    try {
      const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
      if (req.body.community && !communityExists(req.body.community)) return res.status(400).json({ error: "Invalid community" });
      if (!text || text.length > 2000) return res.status(400).json({ error: "Text must contain 1–2000 characters" });
      const encoded = typeof req.body.image === "string" ? req.body.image : "";
      if (encoded && (encoded.length > 6990508 || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))) return res.status(400).json({ error: "Invalid image" });
      const bytes = encoded ? Buffer.from(encoded, "base64") : null;
      if (bytes && bytes.length > 5 * 1024 * 1024) return res.status(400).json({ error: "Image exceeds 5 MB" });
      const image = bytes ? cleanImage(bytes) : null;
      if (encoded && !image) return res.status(400).json({ error: "Use a valid JPEG or PNG image" });
      const store = db(), uid = req.firebaseUser!.uid, id = randomUUID();
      const profile = await store.collection("users").doc(uid).get();
      const authorName = String(profile.data()?.name || "GenFashion member").slice(0, 100);
      if (image) {
        savedPath = "social/" + id;
        await bucket().file(savedPath).save(image.data, { resumable: false, metadata: { contentType: image.type, cacheControl: "private, max-age=60" } });
      }
      const style = typeof req.body.style === "string" ? canonicalStyle(req.body.style) : null;
      const data = { authorId: uid, authorName, text, style, community: req.body.community || null, imageType: image?.type || null, createdAt: Date.now(), likes: 0, comments: 0 };
      await store.collection("social_posts").doc(id).create(data);
      return res.status(201).json(publicPost(id, data));
    } catch (err) {
      if (savedPath) await bucket().file(savedPath).delete().catch(() => {});
      return fail(res, err);
    }
  });
  app.get("/api/social/media/:id", async (req, res) => {
    try {
      if (!validId(req.params.id)) return res.sendStatus(404);
      const post = await db().collection("social_posts").doc(req.params.id).get();
      const type = post.data()?.imageType;
      if (!post.exists || !["image/jpeg", "image/png"].includes(type)) return res.sendStatus(404);
      const [data] = await bucket().file("social/" + req.params.id).download();
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=60");
      return res.type(type).send(data);
    } catch { return res.sendStatus(404); }
  });
  app.put("/api/social/posts/:id/like", requireAuth, async (req, res) => {
    try {
      const id = req.params.id, uid = req.firebaseUser!.uid;
      if (!validId(id)) return res.sendStatus(404);
      const store = db(), post = store.collection("social_posts").doc(id), like = store.collection("social_likes").doc(idFor(uid, id));
      const active = await store.runTransaction(async tx => {
        const [p, l] = await Promise.all([tx.get(post), tx.get(like)]);
        if (!p.exists) return null;
        const desired = typeof req.body?.active === "boolean" ? req.body.active : !l.exists;
        if (desired === l.exists) return desired;
        if (l.exists) { tx.delete(like); tx.update(post, { likes: Math.max(0, (p.data()?.likes || 0) - 1) }); return false; }
        tx.set(like, { uid, postId: id }); tx.update(post, { likes: FieldValue.increment(1) }); return true;
      });
      return active === null ? res.sendStatus(404) : res.json({ active });
    } catch (err) { return fail(res, err); }
  });
  app.put("/api/social/follow/:id", requireAuth, async (req, res) => {
    try {
      const target = req.params.id, uid = req.firebaseUser!.uid;
      if (typeof target !== "string" || !target || target === uid || target.length > 128 || target.includes("/")) return res.status(400).json({ error: "Invalid user" });
      const store = db(), ref = store.collection("social_follows").doc(idFor(uid, target));
      if (req.body?.active !== false && !(await store.collection("users").doc(target).get()).exists) return res.sendStatus(404);
      const active = await store.runTransaction(async tx => {
        const current = await tx.get(ref);
        const desired = typeof req.body?.active === "boolean" ? req.body.active : !current.exists;
        if (desired === current.exists) return desired;
        if (current.exists) { tx.delete(ref); return false; }
        tx.set(ref, { uid, targetId: target }); return true;
      });
      return res.json({ active });
    } catch (err) { return fail(res, err); }
  });
  app.get("/api/social/posts/:id", async (req, res) => {
    try {
      if (!validId(req.params.id)) return res.sendStatus(404);
      const post = await db().collection("social_posts").doc(req.params.id).get();
      return post.exists ? res.json(publicPost(post.id, post.data()!)) : res.sendStatus(404);
    } catch (err) { return fail(res, err); }
  });
  app.patch("/api/social/posts/:id", requireAuth, async (req, res) => {
    const id = req.params.id, text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!validId(id)) return res.sendStatus(404);
    if (!text || text.length > 2000 || (req.body.community && !communityExists(req.body.community)) ||
      (req.body.style && !canonicalStyle(String(req.body.style)))) return res.sendStatus(400);
    try {
      const store = db(), ref = store.collection("social_posts").doc(id);
      const result = await store.runTransaction(async tx => {
        const post = await tx.get(ref);
        if (!post.exists) return 404;
        if (post.data()?.authorId !== req.firebaseUser!.uid) return 403;
        tx.update(ref, { text, style: req.body.style ? canonicalStyle(String(req.body.style)) : null,
          community: req.body.community || null, editedAt: Date.now() });
        return 200;
      });
      return result === 200 ? res.json({ success: true }) : res.sendStatus(result);
    } catch (err) { return fail(res, err); }
  });
  app.get("/api/social/posts/:id/comments", async (req, res) => {
    try {
      if (!validId(req.params.id)) return res.sendStatus(404);
      const post = db().collection("social_posts").doc(req.params.id);
      if (!(await post.get()).exists) return res.sendStatus(404);
      const collection = post.collection("comments");
      let query: FirebaseFirestore.Query = collection.orderBy("createdAt", "desc").orderBy(FieldPath.documentId(), "desc").limit(20);
      if (validId(req.query.cursor)) {
        const cursor = await collection.doc(req.query.cursor).get();
        if (cursor.exists) query = query.startAfter(cursor);
      }
      const snap = await query.get();
      return res.json({ comments: snap.docs.map(d => ({ id: d.id, ...d.data() })), next: snap.size === 20 ? snap.docs[19].id : null });
    } catch (err) { return fail(res, err); }
  });
  app.post("/api/social/posts/:id/comments", requireAuth, async (req, res) => {
    try {
      const id = req.params.id, text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      if (!validId(id)) return res.sendStatus(404);
      if (!text || text.length > 500) return res.status(400).json({ error: "Comment must contain 1–500 characters" });
      const store = db(), uid = req.firebaseUser!.uid, post = store.collection("social_posts").doc(id);
      const profile = await store.collection("users").doc(uid).get();
      const comment = { authorId: uid, authorName: String(profile.data()?.name || "GenFashion member").slice(0, 100), text, createdAt: Date.now() };
      const ref = post.collection("comments").doc(randomUUID());
      const ok = await store.runTransaction(async tx => {
        if (!(await tx.get(post)).exists) return false;
        tx.set(ref, comment); tx.update(post, { comments: FieldValue.increment(1) }); return true;
      });
      return ok ? res.status(201).json({ id: ref.id, ...comment }) : res.sendStatus(404);
    } catch (err) { return fail(res, err); }
  });
  app.delete("/api/social/posts/:id/comments/:commentId", requireAuth, async (req, res) => {
    const id = req.params.id, commentId = req.params.commentId;
    if (!validId(id) || !validId(commentId)) return res.sendStatus(404);
    try {
      const store = db(), post = store.collection("social_posts").doc(id), comment = post.collection("comments").doc(commentId);
      const status = await store.runTransaction(async tx => {
        const [p, c] = await Promise.all([tx.get(post), tx.get(comment)]);
        if (!p.exists || !c.exists) return 404;
        if (c.data()?.authorId !== req.firebaseUser!.uid && req.firebaseUser!.role !== "admin") return 403;
        tx.delete(comment); tx.update(post, { comments: Math.max(0, (p.data()?.comments || 0) - 1) });
        return 200;
      });
      return status === 200 ? res.json({ success: true }) : res.sendStatus(status);
    } catch (err) { return fail(res, err); }
  });
  app.delete("/api/social/posts/:id", requireAuth, async (req, res) => {
    try {
      if (!validId(req.params.id)) return res.sendStatus(404);
      const ref = db().collection("social_posts").doc(req.params.id);
      const result = await db().runTransaction(async tx => {
        const post = await tx.get(ref);
        if (!post.exists) return 404;
        if (post.data()?.authorId !== req.firebaseUser!.uid && req.firebaseUser!.role !== "admin") return 403;
        tx.delete(ref); return 200;
      });
      if (result !== 200) return res.sendStatus(result);
      // Remove comment subcollections after the post becomes inaccessible.
      await db().recursiveDelete(ref).catch(err => console.error("[Social cleanup]", err instanceof Error ? err.message : "Cleanup failed"));
      await bucket().file("social/" + req.params.id).delete({ ignoreNotFound: true }).catch(() => {});
      return res.json({ success: true });
    } catch (err) { return fail(res, err); }
  });
  app.get("/api/social/reports", requireAdmin, async (_req, res) => {
    try {
      const snap = await db().collection("social_reports").where("status", "==", "pending").limit(50).get();
      const reports = await Promise.all(snap.docs.map(async d => { const r = d.data(); const post = validId(r.postId) ? await db().collection("social_posts").doc(r.postId).get() : null; return { id: d.id, postId: r.postId, reason: r.reason, createdAt: r.createdAt, post: post?.exists ? publicPost(post.id, post.data()!) : null }; }));
      return res.json({ reports });
    } catch (err) { return fail(res, err); }
  });
  app.patch("/api/social/reports/:id", requireAdmin, async (req, res) => {
    try {
      const id = req.params.id;
      if (typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id)) return res.sendStatus(404);
      const ref = db().collection("social_reports").doc(id);
      if (!(await ref.get()).exists) return res.sendStatus(404);
      await ref.update({ status: "reviewed", reviewedBy: req.firebaseUser!.uid, reviewedAt: Date.now() });
      return res.json({ success: true });
    } catch (err) { return fail(res, err); }
  });
  app.post("/api/social/posts/:id/report", requireAuth, async (req, res) => {
    try {
      if (!validId(req.params.id)) return res.sendStatus(404);
      const reason = typeof req.body?.reason === "string" ? req.body.reason.trim().slice(0, 500) : "";
      if (!reason) return res.status(400).json({ error: "Reason required" });
      await db().collection("social_reports").doc(idFor(req.firebaseUser!.uid, req.params.id)).set({
        reporterId: req.firebaseUser!.uid, postId: req.params.id, reason, createdAt: Date.now(), status: "pending",
      });
      return res.status(201).json({ success: true });
    } catch (err) { return fail(res, err); }
  });
}

