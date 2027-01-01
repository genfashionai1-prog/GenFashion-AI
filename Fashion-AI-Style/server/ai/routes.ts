import type { Express } from "express";
import { z } from "zod";
import { requireAuth } from "../lib/auth-middleware";
import { orchestrateFashionRequest } from "./orchestrator";
import { registerAgentTeamRoutes } from "./agent-routes";

export function registerAiCoreRoutes(app: Express) {
  registerAgentTeamRoutes(app);
  app.post("/api/ai/concierge", requireAuth, async (req, res) => {
    const parsed = z.object({ message: z.string().trim().min(2).max(1200),
      history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1200) }).strict()).max(8).default([]) }).strict().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid fashion request" });
    try {
      return res.json(await orchestrateFashionRequest(req.firebaseUser!.uid, parsed.data.message, parsed.data.history));
    } catch {
      return res.status(503).json({ error: "Fashion assistant is temporarily unavailable" });
    }
  });
}
