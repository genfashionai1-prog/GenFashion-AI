import type { Express, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { requireAuth } from "./lib/auth-middleware";
import { verifyIdToken } from "./lib/firebase-admin";
import { createFashionConcepts, saveDesignFeedback } from "./lib/fashion-ai";
import { createDesign, deleteDesign, getDesign, listDesigns, updateDesign } from "./designs-service";

const kindSchema = z.enum(["outfit", "concept", "saved", "moodboard", "draft"]);
const imageUrlSchema = z.string().min(1).max(8_000_000);
const metadataSchema = z.record(z.unknown()).default({});
const sourceIdsSchema = z.array(z.string().max(80)).max(20).default([]);

const createSchema = z.object({
  userId: z.string().max(128).optional(),
  title: z.string().trim().min(1).max(120),
  prompt: z.string().trim().max(2000).default(""),
  imageUrl: imageUrlSchema,
  kind: kindSchema.default("saved"),
  favorite: z.boolean().optional(),
  metadata: metadataSchema,
  sourceIds: sourceIdsSchema,
}).strict();

const patchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  prompt: z.string().trim().max(2000).optional(),
  imageUrl: imageUrlSchema.optional(),
  kind: kindSchema.optional(),
  favorite: z.boolean().optional(),
  metadata: z.record(z.unknown()).optional(),
  sourceIds: z.array(z.string().max(80)).max(20).optional(),
}).strict();

const generateSchema = z.object({
  prompt: z.string().trim().max(1200).default(""),
  garment: z.string().trim().max(60).default("Jacket"),
  material: z.string().trim().max(60).default("Premium cotton"),
  color: z.string().trim().max(60).default("Beige"),
  fit: z.string().trim().max(60).default("Relaxed"),
  details: z.array(z.string().trim().min(1).max(60)).max(12).default([]),
  referenceImage: z.object({
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    data: z.string().regex(/^[A-Za-z0-9+/=]+$/).max(6_000_000),
  }).strict().optional(),
}).strict();

const feedbackSchema = z.object({
  designId: z.string().min(1).max(128),
  rating: z.enum(["like", "dislike"]),
  comment: z.string().trim().max(500).optional(),
}).strict();

// Guest access is allowed for concept generation; a valid token is used when present.
async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next();
  try {
    const token = await verifyIdToken(header.slice(7));
    if (token.email_verified) req.firebaseUser = { uid: token.uid, email: token.email || "", role: "user" };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function registerDesignRoutes(app: Express) {
  app.get("/api/designs", requireAuth, async (req, res) => {
    const uid = req.firebaseUser!.uid;
    const requested = typeof req.query.userId === "string" ? req.query.userId : "";
    if (requested && requested !== uid) return res.sendStatus(403);
    try {
      return res.json(await listDesigns(uid));
    } catch {
      return res.status(503).json({ error: "Design library unavailable" });
    }
  });

  app.post("/api/designs/save", requireAuth, async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid design" });
    }
    const uid = req.firebaseUser!.uid;
    if (parsed.data.userId && parsed.data.userId !== uid) return res.sendStatus(403);
    try {
      const { userId: _ignored, ...input } = parsed.data;
      const saved = await createDesign(uid, input);
      return res.status(201).json(saved);
    } catch {
      return res.status(503).json({ message: "Could not save this design" });
    }
  });

  app.get("/api/designs/:id", requireAuth, async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !id || id.length > 128) return res.sendStatus(400);
    try {
      const design = await getDesign(req.firebaseUser!.uid, id);
      if (!design) return res.status(404).json({ error: "Design not found" });
      return res.json(design);
    } catch {
      return res.status(503).json({ error: "Design library unavailable" });
    }
  });

  app.patch("/api/designs/:id", requireAuth, async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !id || id.length > 128) return res.sendStatus(400);
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid design update" });
    }
    try {
      const updated = await updateDesign(req.firebaseUser!.uid, id, parsed.data);
      if (!updated) return res.status(404).json({ error: "Design not found" });
      return res.json(updated);
    } catch {
      return res.status(503).json({ error: "Could not update this design" });
    }
  });

  app.delete("/api/designs/:id", requireAuth, async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !id || id.length > 128) return res.sendStatus(400);
    try {
      const removed = await deleteDesign(req.firebaseUser!.uid, id);
      if (!removed) return res.status(404).json({ error: "Design not found" });
      return res.json({ success: true });
    } catch {
      return res.status(503).json({ error: "Could not delete this design" });
    }
  });

  app.post("/api/ai/design-feedback", requireAuth, async (req, res) => {
    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid feedback" });
    try {
      const design = await getDesign(req.firebaseUser!.uid, parsed.data.designId);
      if (!design) return res.status(404).json({ error: "Design not found" });
      const summary = `${design.title} · ${design.prompt}`;
      const useForPersonalization = await saveDesignFeedback(
        req.firebaseUser!.uid, design.id, parsed.data.rating, parsed.data.comment || "", summary,
      );
      return res.json({ ok: true, useForPersonalization });
    } catch {
      return res.status(503).json({ error: "Could not save this rating" });
    }
  });

  app.post("/api/generate", optionalAuth, async (req, res) => {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid design brief" });
    }
    if (!parsed.data.prompt && !parsed.data.garment) {
      return res.status(400).json({ message: "Describe your design direction first." });
    }
    try {
      return res.json(await createFashionConcepts(req.firebaseUser?.uid || null, parsed.data));
    } catch (err) {
      console.error("[Designs] concept generation failed", err instanceof Error ? err.message : "");
      return res.status(503).json({ message: "The design model is temporarily unavailable. Try again in a moment." });
    }
  });
}
