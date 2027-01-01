import type { Express } from "express";
import { z } from "zod";
import { requireAuth, requireAdmin } from "../lib/auth-middleware";
import { orchestrateAgentTeam } from "./agent-orchestrator";
import { analyzeQuizForStyleDna, saveStyleDna } from "./agents/style-dna";
import { addClosetItem, loadAgentMemory, removeClosetItem, removeLook, saveAgentMemory, saveLook,
  type SavedLook } from "./memory/agent-memory";
import { composeLook } from "./agents/look-studio";
import { analyzeClosetPhoto, closetAdvice } from "./agents/closet";
import { getTrendBrief } from "./agents/trend";
import { renderTryOn } from "./agents/try-on";
import { answerAdminQuestion } from "./agents/admin";
import { hasAgnes } from "./providers/agnes";

const imageSchema = z.string()
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Use a JPEG, PNG or WEBP image")
  .max(6_500_000);
const historySchema = z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1200) })
  .strict()).max(8).default([]);

export function registerAgentTeamRoutes(app: Express) {
  app.get("/api/ai/agents/status", (_req, res) => {
    res.json({ provider: hasAgnes() ? "agnes" : process.env.OPENAI_API_KEY ? "openai" : "template",
      agents: ["orchestrator", "style_dna", "outfit", "closet", "look_studio", "trend", "shopping", "try_on", "advisor", "admin"] });
  });

  app.post("/api/ai/agents/chat", requireAuth, async (req, res) => {
    const parsed = z.object({ message: z.string().trim().min(2).max(1200), history: historySchema,
      city: z.string().trim().min(2).max(80).optional(),
      quizAnswers: z.record(z.unknown()).optional() }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid agent request" });
    try {
      return res.json(await orchestrateAgentTeam({ uid: req.firebaseUser!.uid, ...parsed.data }));
    } catch (err) {
      console.error("[Agents] chat failed", err instanceof Error ? err.message : "");
      return res.status(503).json({ error: "The agent team is temporarily unavailable" });
    }
  });

  // Streaming reply for the AI Stylist: SSE events "delta" (text) then "done" (full payload) or "error".
  app.post("/api/ai/agents/chat/stream", requireAuth, async (req, res) => {
    const parsed = z.object({ message: z.string().trim().min(2).max(1200), history: historySchema,
      city: z.string().trim().min(2).max(80).optional(),
      quizAnswers: z.record(z.unknown()).optional() }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid agent request" });
    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
    const send = (event: string, data: unknown) => {
      if (res.writableEnded || res.destroyed) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    // Keep proxies awake while the agents and Agnes are still working.
    const keepAlive = setInterval(() => send("ping", { t: Date.now() }), 15000);
    try {
      const result = await orchestrateAgentTeam({ uid: req.firebaseUser!.uid, ...parsed.data }, {
        onStylistDelta: text => send("delta", { text }),
      });
      send("done", result);
    } catch (err) {
      console.error("[Agents] stream chat failed", err instanceof Error ? err.message : "");
      send("error", { error: "The agent team is temporarily unavailable" });
    } finally {
      clearInterval(keepAlive);
      if (!res.writableEnded) res.end();
    }
  });

  app.post("/api/ai/agents/style-dna", requireAuth, async (req, res) => {
    const parsed = z.object({ answers: z.record(z.unknown()),
      favoriteColors: z.array(z.string().trim().min(1).max(30)).max(12).optional(),
      budget: z.number().finite().positive().max(1_000_000).optional(),
      currency: z.enum(["USD", "MAD"]).optional() }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid style answers" });
    try {
      const dna = await analyzeQuizForStyleDna(parsed.data.answers);
      if (!dna) return res.status(503).json({ error: "Style DNA model unavailable" });
      const memory = await saveStyleDna(req.firebaseUser!.uid, dna, {
        favoriteColors: parsed.data.favoriteColors, budget: parsed.data.budget, currency: parsed.data.currency });
      return res.json({ styleDna: dna, memory });
    } catch { return res.status(503).json({ error: "Could not build Style DNA" }); }
  });

  app.get("/api/ai/agents/memory", requireAuth, async (req, res) => {
    const memory = await loadAgentMemory(req.firebaseUser!.uid);
    return res.json({ memory });
  });

  app.patch("/api/ai/agents/memory", requireAuth, async (req, res) => {
    const parsed = z.object({
      favoriteColors: z.array(z.string().trim().min(1).max(30)).max(12).optional(),
      favoriteBrands: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
      budget: z.number().finite().positive().max(1_000_000).nullable().optional(),
      currency: z.enum(["USD", "MAD"]).nullable().optional(),
      bodyType: z.string().trim().max(60).nullable().optional(),
      sizes: z.array(z.string().trim().min(1).max(20)).max(20).optional(),
      skinTone: z.string().trim().max(40).nullable().optional(),
      likedOutfits: z.array(z.string().trim().min(1).max(300)).max(30).optional(),
      dislikedOutfits: z.array(z.string().trim().min(1).max(300)).max(30).optional(),
    }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid memory update" });
    const memory = await saveAgentMemory(req.firebaseUser!.uid, parsed.data);
    return res.json({ memory });
  });

  // Thumbs up / down from the user. The stylist reads these lists in the next answers.
  app.post("/api/ai/agents/feedback", requireAuth, async (req, res) => {
    const parsed = z.object({ verdict: z.enum(["like", "dislike"]), summary: z.string().trim().min(3).max(300) }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid feedback" });
    const memory = await loadAgentMemory(req.firebaseUser!.uid);
    const summary = parsed.data.summary;
    const updated = parsed.data.verdict === "like"
      ? await saveAgentMemory(req.firebaseUser!.uid, { likedOutfits: [summary, ...memory.likedOutfits.filter(x => x !== summary)].slice(0, 30) })
      : await saveAgentMemory(req.firebaseUser!.uid, { dislikedOutfits: [summary, ...memory.dislikedOutfits.filter(x => x !== summary)].slice(0, 30) });
    return res.json({ ok: true, likedOutfits: updated.likedOutfits.slice(0, 10), dislikedOutfits: updated.dislikedOutfits.slice(0, 10) });
  });

  app.get("/api/ai/agents/closet", requireAuth, async (req, res) => {
    const memory = await loadAgentMemory(req.firebaseUser!.uid);
    return res.json({ closet: memory.closet, advice: closetAdvice(memory) });
  });

  app.post("/api/ai/agents/closet", requireAuth, async (req, res) => {
    const parsed = z.object({ image: imageSchema }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid closet image" });
    try {
      const memory = await loadAgentMemory(req.firebaseUser!.uid);
      const analysis = await analyzeClosetPhoto(parsed.data.image, memory);
      if (!analysis) return res.status(503).json({ error: "Vision model unavailable" });
      const item = await addClosetItem(req.firebaseUser!.uid, { ...analysis, image: parsed.data.image });
      return res.status(201).json({ item });
    } catch { return res.status(503).json({ error: "Could not classify this item" }); }
  });

  app.delete("/api/ai/agents/closet/:id", requireAuth, async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !/^closet_[\w-]{1,60}$/.test(id)) return res.sendStatus(400);
    await removeClosetItem(req.firebaseUser!.uid, id);
    return res.json({ success: true });
  });

  app.post("/api/ai/agents/look-studio", requireAuth, async (req, res) => {
    const parsed = z.object({ itemIds: z.array(z.string().trim().min(1).max(80)).max(6).optional(),
      request: z.string().trim().max(120).optional(), city: z.string().trim().min(2).max(80).optional() })
      .strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid look request" });
    try {
      const memory = await loadAgentMemory(req.firebaseUser!.uid);
      return res.json({ look: await composeLook(memory, parsed.data) });
    } catch { return res.status(503).json({ error: "Look Studio is unavailable" }); }
  });

  app.get("/api/ai/agents/lookbook", requireAuth, async (req, res) => {
    const memory = await loadAgentMemory(req.firebaseUser!.uid);
    return res.json({ lookbook: memory.lookbook });
  });

  const pieceSchema = z.object({ id: z.string().max(80), code: z.string().max(20), name: z.string().max(120),
    category: z.string().max(40), colors: z.array(z.string().max(30)).max(5), image: imageSchema.nullable(),
    role: z.string().max(40) });
  const lookSchema = z.object({ id: z.string().max(80), title: z.string().max(80), occasion: z.string().max(80),
    pieces: z.array(pieceSchema).max(6), stylingNotes: z.array(z.string().max(200)).max(4),
    balance: z.string().max(300), missing: z.array(z.string().max(40)).max(3) }).strict();

  app.post("/api/ai/agents/lookbook", requireAuth, async (req, res) => {
    const parsed = lookSchema.safeParse(req.body?.look);
    if (!parsed.success) return res.status(400).json({ error: "Invalid look" });
    const look: SavedLook = { ...parsed.data, createdAt: Date.now() };
    await saveLook(req.firebaseUser!.uid, look);
    return res.status(201).json({ look });
  });

  app.delete("/api/ai/agents/lookbook/:id", requireAuth, async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !/^look_[\w-]{1,60}$/.test(id)) return res.sendStatus(400);
    return res.json({ lookbook: await removeLook(req.firebaseUser!.uid, id) });
  });

  app.post("/api/ai/agents/outfit-of-day", requireAuth, async (req, res) => {
    const parsed = z.object({ city: z.string().trim().min(2).max(80).optional(),
      occasion: z.string().trim().max(80).optional() }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid request" });
    try {
      return res.json(await orchestrateAgentTeam({ uid: req.firebaseUser!.uid,
        message: `What should I wear today? ${parsed.data.occasion || ""} My closet is in memory.`,
        city: parsed.data.city }));
    } catch { return res.status(503).json({ error: "Outfit agent unavailable" }); }
  });

  app.post("/api/ai/agents/trend", requireAuth, async (req, res) => {
    const parsed = z.object({ request: z.string().trim().max(300).default("") }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid request" });
    const memory = await loadAgentMemory(req.firebaseUser!.uid);
    return res.json({ trends: await getTrendBrief(memory, parsed.data.request) });
  });

  app.post("/api/ai/agents/try-on", requireAuth, async (req, res) => {
    const parsed = z.object({ image: imageSchema, item: z.string().trim().min(2).max(160),
      color: z.string().trim().max(40).optional(), size: z.string().trim().max(20).optional(),
      notes: z.string().trim().max(200).optional() }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid try-on request" });
    try {
      const image = await renderTryOn({ userImage: parsed.data.image, item: parsed.data.item,
        color: parsed.data.color, size: parsed.data.size, notes: parsed.data.notes });
      return res.json({ image, provider: "agnes" });
    } catch { return res.status(503).json({ error: "Virtual Try-On is unavailable" }); }
  });

  app.post("/api/ai/agents/admin", requireAdmin, async (req, res) => {
    const parsed = z.object({ question: z.string().trim().min(2).max(500) }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid question" });
    try { return res.json(await answerAdminQuestion(parsed.data.question)); }
    catch { return res.status(503).json({ error: "Admin Agent unavailable" }); }
  });
}
