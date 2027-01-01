import type { Request, Response } from "express";
import { getAllFirestoreUsers, getFirestoreStats } from "../../lib/firebase-admin";
import { storage } from "../../storage";

/**
 * GET /api/admin/users
 * List all users — reads directly from Firestore, falls back to local storage.
 */
export async function listUsers(_req: Request, res: Response) {
  try {
    // Try Firestore first
    const firestoreUsers = await getAllFirestoreUsers().catch((err: any) => {
      console.warn("[Admin] Firestore user fetch failed, falling back to local storage:", err.message);
      return null;
    });

    if (firestoreUsers && firestoreUsers.length > 0) {
      return res.json(firestoreUsers);
    }

    // Fallback to local storage
    const localUsers = await storage.getAllUsers();
    return res.json(localUsers);
  } catch (err: any) {
    console.error("[Admin] Failed to fetch users:", err);
    return res.status(500).json({ error: "Failed to fetch users", details: err.message });
  }
}

/**
 * GET /api/admin/stats
 * Get dashboard statistics — reads from Firestore, falls back to local storage.
 */
export async function getAdminStats(_req: Request, res: Response) {
  try {
    // Try Firestore first
    const firestoreStats = await getFirestoreStats().catch((err: any) => {
      console.warn("[Admin] Firestore stats fetch failed, falling back to local storage:", err.message);
      return null;
    });

    if (firestoreStats) {
      return res.json(firestoreStats);
    }

    // Fallback to local storage
    const stats = await storage.getAdvancedAnalytics();
    return res.json(stats);
  } catch (err: any) {
    console.error("[Admin] Failed to fetch stats:", err);
    return res.status(500).json({ error: "Failed to fetch stats", details: err.message });
  }
}
