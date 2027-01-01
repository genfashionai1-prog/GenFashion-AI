/**
 * Firebase Admin SDK initialization for Express server.
 *
 * Initializes the Firebase Admin SDK using either:
 * 1. GOOGLE_APPLICATION_CREDENTIALS env var (path to service account JSON)
 * 2. FIREBASE_SERVICE_ACCOUNT_JSON env var (inline JSON string)
 * 3. Default credentials (for Cloud Run, GCE, etc.)
 */

import { getApp, getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";

function initFirebase(): App {
  if (getApps().length) return getApp();
  // The target Firebase project can differ from the credential's home project.
  const projectId = process.env.FIREBASE_PROJECT_ID || "genfashionai-979d0";
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const file = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (raw || file) {
    const serviceAccount = JSON.parse(raw || readFileSync(file!, "utf8"));
    return initializeApp({ credential: cert(serviceAccount), projectId });
  }
  return initializeApp({ projectId });
}

/**
 * Verify a Firebase ID Token and return the decoded claims.
 * @throws Error if the token is invalid or expired.
 */
export async function verifyIdToken(
  idToken: string
): Promise<DecodedIdToken> {
  initFirebase();
  return getAuth().verifyIdToken(idToken, true);
}

/**
 * Get a user's role from Firestore.
 * Returns "user" as default if no role is found.
 */
export async function getUserRole(uid: string): Promise<string> {
  initFirebase();
  const db = getFirestore();

  try {
    const userDoc = await db.collection("users").doc(uid).get();
    if (userDoc.exists) {
      return (userDoc.data() as any)?.role || "user";
    }
  } catch (err) {
    console.warn(`[Firebase] Could not read role for user ${uid}:`, err);
  }

  return "user";
}

/**
 * Get all users from Firestore.
 */
export async function getAllFirestoreUsers(): Promise<any[]> {
  initFirebase();
  const db = getFirestore();

  const snapshot = await db.collection("users").get();
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

/**
 * Delete a user from Firestore and optionally from Firebase Auth.
 */
export async function deleteFirestoreUser(uid: string): Promise<void> {
  initFirebase();
  const db = getFirestore();

  await db.collection("users").doc(uid).delete();

  try {
    await getAuth().deleteUser(uid);
  } catch {
    // User may not exist in Auth — that's OK
  }
}

/**
 * Get system stats from Firestore.
 */
export async function getFirestoreStats(): Promise<{
  totalUsers: number;
  totalDesigns: number;
  totalChats: number;
}> {
  initFirebase();
  const db = getFirestore();

  const [usersSnap, designsSnap, chatsSnap] = await Promise.all([
    db.collection("users").get().catch(() => ({ size: 0 })),
    db.collection("designs").get().catch(() => ({ size: 0 })),
    db.collection("chats").get().catch(() => ({ size: 0 })),
  ]);

  return {
    totalUsers: usersSnap.size,
    totalDesigns: designsSnap.size,
    totalChats: chatsSnap.size,
  };
}

export { initFirebase };


