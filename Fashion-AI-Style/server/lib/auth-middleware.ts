import type { Request, Response, NextFunction } from "express";
import { verifyIdToken } from "./firebase-admin";
import { isPlatformAdmin } from "./admin-policy";

declare global {
  namespace Express {
    interface Request {
      firebaseUser?: { uid: string; email: string; role: string };
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.firebaseUser) { next(); return; }
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const token = await verifyIdToken(header.slice(7));
    if (!token.email_verified) {
      res.status(403).json({ error: "Email verification required" });
      return;
    }
    // Administrative access is granted only by a server-issued custom claim.
    req.firebaseUser = { uid: token.uid, email: token.email || "",
      role: isPlatformAdmin(token.email, token.email_verified === true, token.admin) ? "admin" : "user" };
    next();
  } catch (err) {
    const code = (err as { code?: string }).code || "unknown";
    if (code === "auth/insufficient-permission" || code === "7") {
      res.status(503).json({ error: "Firebase Admin Auth permission is missing", code: "firebase_auth_permission_required" });
      return;
    }
    if (["auth/argument-error", "auth/invalid-id-token", "auth/id-token-expired",
      "auth/id-token-revoked", "auth/user-not-found"].includes(code)) {
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }
    if (code === "auth/user-disabled") {
      res.status(403).json({ error: "Account disabled" });
      return;
    }
    console.error("[Firebase Auth] Verification unavailable", /^[a-z0-9/_-]+$/i.test(code) ? code : "unknown");
    res.status(503).json({ error: "Authentication service unavailable" });
  }
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, () => {
    if (req.firebaseUser?.role !== "admin") {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    next();
  });
}

