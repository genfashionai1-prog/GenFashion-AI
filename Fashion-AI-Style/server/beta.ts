import { createHmac, timingSafeEqual, createHash, randomBytes } from "node:crypto";
import type { Express, Request } from "express";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { initFirebase } from "./lib/firebase-admin";

export const betaClosed = () => process.env.BETA_MODE === "closed";
export function betaConfigured() {
  return (process.env.BETA_ACCESS_CODE?.length || 0) >= 12 && (process.env.BETA_SESSION_SECRET?.length || 0) >= 32;
}
const digest = (s: string) => createHash("sha256").update(s).digest();
export const equalCode = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const sign = (value: string, secret: string) => createHmac("sha256", secret).update(value).digest("hex");
export function makeBetaToken(secret: string, now = Date.now()) {
  const value = (now + 8 * 60 * 60 * 1000) + "." + randomBytes(16).toString("hex");
  return value + "." + sign(value, secret);
}
export function validBetaToken(token: string, secret: string, now = Date.now()) {
  const parts = token.split(".");
  if (parts.length !== 3 || !/^\d{13}$/.test(parts[0]) || !/^[a-f0-9]{32}$/.test(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[2])) return false;
  return Number(parts[0]) > now && equalCode(parts[2], sign(parts[0] + "." + parts[1], secret));
}
function allowed(req: Request) {
  if (!betaClosed()) return true;
  if (!betaConfigured()) return false;
  const token = (req.headers.cookie || "").split(";").map(s => s.trim()).find(s => s.startsWith("gf_beta="))?.slice(8) || "";
  return validBetaToken(token, process.env.BETA_SESSION_SECRET!);
}
export function registerBeta(app: Express) {
  const attempts = new Map<string, { count: number; until: number }>();
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "DENY");
    next();
  });
  app.get("/api/beta/status", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    return res.json({ closed: betaClosed(), allowed: allowed(req) });
  });
  app.post("/api/beta/enter", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!betaClosed()) return res.json({ allowed: true });
    if (!betaConfigured()) return res.status(503).json({ error: "Beta is not configured" });
    const origin = req.get("origin");
    try { if (!origin || new URL(origin).host !== req.get("host")) return res.sendStatus(403); }
    catch { return res.sendStatus(403); }
    const key = req.ip || "unknown", now = Date.now();
    if (attempts.size > 10000) attempts.forEach((v, k) => { if (v.until < now) attempts.delete(k); });
    const entry = attempts.get(key);
    if (entry && entry.until > now && entry.count >= 10) return res.sendStatus(429);
    const current = entry && entry.until > now ? entry : { count: 0, until: now + 60000 };
    current.count++; attempts.set(key, current);
    if (typeof req.body?.code !== "string" || !equalCode(req.body.code, process.env.BETA_ACCESS_CODE!)) return res.status(403).json({ error: "Invalid invitation code" });
    attempts.delete(key);
    res.cookie("gf_beta", makeBetaToken(process.env.BETA_SESSION_SECRET!), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 8 * 60 * 60 * 1000,
    });
    return res.json({ allowed: true });
  });
  app.use("/api", (req, res, next) => {
    if (req.path === "/health" || (req.method === "POST" && req.path === "/commerce/stripe-webhook") || allowed(req)) return next();
    return res.status(403).json({ error: "Beta invitation required" });
  });
  app.post("/api/beta/feedback", async (req, res) => {
    if (!betaClosed()) return res.sendStatus(404);
    const rating = req.body?.rating, message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const area = req.body?.area;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || message.length < 5 || message.length > 1000 ||
        !["buyer", "seller", "recommendations", "social", "other"].includes(area)) return res.status(400).json({ error: "Invalid feedback" });
    const key = "feedback:" + (req.ip || "unknown"), now = Date.now(), entry = attempts.get(key);
    if (entry && entry.until > now && entry.count >= 5) return res.sendStatus(429);
    const current = entry && entry.until > now ? entry : { count: 0, until: now + 60000 };
    current.count++; attempts.set(key, current);
    try {
      initFirebase();
      await getFirestore().collection("beta_feedback").add({ rating, message, area, createdAt: FieldValue.serverTimestamp() });
      return res.status(201).json({ success: true });
    } catch { return res.status(503).json({ error: "Feedback unavailable" }); }
  });
}
