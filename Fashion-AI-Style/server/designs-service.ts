import { getFirestore } from "firebase-admin/firestore";
import { randomUUID } from "node:crypto";
import { initFirebase } from "./lib/firebase-admin";

export type DesignKind = "outfit" | "concept" | "saved" | "moodboard" | "draft";

export type DesignRecord = {
  id: string;
  ownerUid: string;
  title: string;
  prompt: string;
  imageUrl: string;
  kind: DesignKind;
  favorite: boolean;
  metadata: Record<string, unknown>;
  sourceIds: string[];
  createdAt: number;
  updatedAt: number;
};

export type DesignInput = {
  title: string;
  prompt: string;
  imageUrl: string;
  kind?: DesignKind;
  favorite?: boolean;
  metadata?: Record<string, unknown>;
  sourceIds?: string[];
};

export type DesignPatch = Partial<Pick<DesignInput, "title" | "prompt" | "imageUrl" | "kind" | "favorite" | "metadata" | "sourceIds">>;

// Local fallback keeps the studio usable when Firestore credentials are absent.
const local = new Map<string, DesignRecord>();
const collection = () => {
  initFirebase();
  return getFirestore().collection("designs");
};

function normalize(id: string, raw: Record<string, any>): DesignRecord {
  return {
    id,
    ownerUid: String(raw.ownerUid || raw.userId || id),
    title: String(raw.title || "Untitled concept").slice(0, 120),
    prompt: String(raw.prompt || "").slice(0, 2000),
    imageUrl: String(raw.imageUrl || ""),
    kind: (["outfit", "concept", "saved", "moodboard", "draft"] as string[]).includes(raw.kind) ? raw.kind : "saved",
    favorite: raw.favorite === true,
    metadata: raw.metadata && typeof raw.metadata === "object" && !Array.isArray(raw.metadata) ? raw.metadata : {},
    sourceIds: Array.isArray(raw.sourceIds) ? raw.sourceIds.filter((v: unknown) => typeof v === "string").slice(0, 20) : [],
    createdAt: typeof raw.createdAt === "number" ? raw.createdAt : 0,
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : typeof raw.createdAt === "number" ? raw.createdAt : 0,
  };
}

export async function listDesigns(uid: string): Promise<DesignRecord[]> {
  try {
    // No orderBy: keeps the query index-free, sorting happens in memory.
    const snap = await collection().where("ownerUid", "==", uid).get();
    const records = snap.docs.map(d => normalize(d.id, d.data()));
    for (const record of records) local.set(record.id, record);
    return records.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return Array.from(local.values()).filter(d => d.ownerUid === uid).sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

export async function getDesign(uid: string, id: string): Promise<DesignRecord | null> {
  try {
    const snap = await collection().doc(id).get();
    if (!snap.exists) return null;
    const record = normalize(snap.id, snap.data() || {});
    local.set(record.id, record);
    return record.ownerUid === uid ? record : null;
  } catch {
    const record = local.get(id);
    return record && record.ownerUid === uid ? record : null;
  }
}

export async function createDesign(uid: string, input: DesignInput): Promise<DesignRecord> {
  const now = Date.now();
  const record: DesignRecord = normalize(randomUUID(), {
    ownerUid: uid,
    title: input.title,
    prompt: input.prompt,
    imageUrl: input.imageUrl,
    kind: input.kind || "saved",
    favorite: input.favorite === true,
    metadata: input.metadata || {},
    sourceIds: input.sourceIds || [],
    createdAt: now,
    updatedAt: now,
  });
  local.set(record.id, record);
  try {
    await collection().doc(record.id).set(record);
  } catch { /* The local copy still serves this session. */ }
  return record;
}

export async function updateDesign(uid: string, id: string, patch: DesignPatch): Promise<DesignRecord | null> {
  const current = await getDesign(uid, id);
  if (!current) return null;
  const next = normalize(id, { ...current, ...patch, updatedAt: Date.now() });
  local.set(id, next);
  try {
    await collection().doc(id).set(next);
  } catch { /* The local copy still serves this session. */ }
  return next;
}

export async function deleteDesign(uid: string, id: string): Promise<boolean> {
  const current = await getDesign(uid, id);
  if (!current) return false;
  local.delete(id);
  try {
    await collection().doc(id).delete();
  } catch { /* The local copy still serves this session. */ }
  return true;
}

/** Admin helpers. */
export async function listAllDesigns(limit = 200): Promise<DesignRecord[]> {
  try {
    const snap = await collection().limit(limit).get();
    return snap.docs.map(d => normalize(d.id, d.data())).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return Array.from(local.values()).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit);
  }
}

export async function deleteAnyDesign(id: string): Promise<boolean> {
  local.delete(id);
  try {
    await collection().doc(id).delete();
    return true;
  } catch {
    return false;
  }
}
