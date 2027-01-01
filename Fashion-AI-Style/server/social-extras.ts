import type { Express } from "express";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
import { initFirebase } from "./lib/firebase-admin";
import { requireAuth } from "./lib/auth-middleware";

const db = () => { initFirebase(); return getFirestore(); };
const validPost = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
function postData(id: string, p: FirebaseFirestore.DocumentData) {
  return { id, authorId: p.authorId, authorName: p.authorName, text: p.text, createdAt: p.createdAt,
    image: p.imageType ? "/api/social/media/" + id : null, style: p.style || null,
    community: p.community || null, editedAt: p.editedAt || null, likes: p.likes || 0, comments: p.comments || 0 };
}
export function registerSocialExtras(app: Express) {
  app.get("/api/social/saved/state", requireAuth, async (req, res) => {
    try {
      const snap = await db().collection("social_saved").doc(req.firebaseUser!.uid).collection("posts").limit(2000).get();
      return res.json({ saved: snap.docs.map(d => d.id) });
    } catch { return res.status(503).json({ error: "Saved posts unavailable" }); }
  });
  app.get("/api/social/saved", requireAuth, async (req, res) => {
    try {
      const store = db(), saved = store.collection("social_saved").doc(req.firebaseUser!.uid).collection("posts");
      let query: FirebaseFirestore.Query = saved.orderBy("createdAt", "desc").orderBy(FieldPath.documentId(), "desc").limit(20);
      if (validPost(req.query.cursor)) {
        const cursor = await saved.doc(req.query.cursor).get();
        if (cursor.exists) query = query.startAfter(cursor);
      }
      const page = await query.get();
      const posts = page.size ? await store.getAll(...page.docs.map(d => store.collection("social_posts").doc(d.id))) : [];
      return res.json({ posts: posts.filter(d => d.exists).map(d => postData(d.id, d.data()!)),
        next: page.size === 20 ? page.docs[19].id : null });
    } catch { return res.status(503).json({ error: "Saved posts unavailable" }); }
  });
  app.put("/api/social/posts/:id/save", requireAuth, async (req, res) => {
    const id = req.params.id, active = req.body?.active;
    if (!validPost(id) || typeof active !== "boolean") return res.sendStatus(400);
    try {
      const store = db(), post = store.collection("social_posts").doc(id);
      const saved = store.collection("social_saved").doc(req.firebaseUser!.uid).collection("posts").doc(id);
      const exists = await store.runTransaction(async tx => {
        const [p, s] = await Promise.all([tx.get(post), tx.get(saved)]);
        if (!p.exists) return false;
        if (active && !s.exists) tx.set(saved, { createdAt: Date.now() });
        if (!active && s.exists) tx.delete(saved);
        return true;
      });
      return exists ? res.json({ active }) : res.sendStatus(404);
    } catch { return res.status(503).json({ error: "Could not save post" }); }
  });
  app.get("/api/social/creators/:uid/posts", async (req, res) => {
    const uid = req.params.uid;
    if (typeof uid !== "string" || !uid || uid.length > 128 || uid.includes("/")) return res.sendStatus(400);
    try {
      const collection = db().collection("social_posts");
      let query: FirebaseFirestore.Query = collection.where("authorId", "==", uid)
        .orderBy("createdAt", "desc").orderBy(FieldPath.documentId(), "desc").limit(20);
      if (validPost(req.query.cursor)) {
        const cursor = await collection.doc(req.query.cursor).get();
        if (cursor.exists && cursor.data()?.authorId === uid) query = query.startAfter(cursor);
      }
      const page = await query.get();
      return res.json({ posts: page.docs.map(d => postData(d.id, d.data())), next: page.size === 20 ? page.docs[19].id : null });
    } catch { return res.status(503).json({ error: "Creator posts unavailable" }); }
  });
  app.patch("/api/social/posts/:id/comments/:commentId", requireAuth, async (req, res) => {
    const { id, commentId } = req.params, text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!validPost(id) || !validPost(commentId)) return res.sendStatus(404);
    if (!text || text.length > 500) return res.sendStatus(400);
    try {
      const store = db(), post = store.collection("social_posts").doc(id), comment = post.collection("comments").doc(commentId);
      const status = await store.runTransaction(async tx => {
        const [p, c] = await Promise.all([tx.get(post), tx.get(comment)]);
        if (!p.exists || !c.exists) return 404;
        if (c.data()?.authorId !== req.firebaseUser!.uid) return 403;
        tx.update(comment, { text, editedAt: Date.now() });
        return 200;
      });
      return status === 200 ? res.json({ success: true }) : res.sendStatus(status);
    } catch { return res.status(503).json({ error: "Could not edit comment" }); }
  });
}
