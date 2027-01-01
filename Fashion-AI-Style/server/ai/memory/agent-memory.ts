import { getFirestore } from "firebase-admin/firestore";
import { initFirebase } from "../../lib/firebase-admin";

export type ClosetItem = { id: string; name: string; category: string; colors: string[]; style: string | null;
  material?: string | null; image?: string | null; createdAt: number };

export type StyleDna = { primaryStyle: string; styles: string[]; colors: string[]; fits: string[];
  budget: number | null; currency: "USD" | "MAD" | null; summary: string; updatedAt: number };

export type LookPiece = { id: string; code: string; name: string; category: string; colors: string[];
  image: string | null; role: string };

export type SavedLook = { id: string; title: string; occasion: string; pieces: LookPiece[];
  stylingNotes: string[]; balance: string; missing: string[]; createdAt: number };

export type AgentMemory = {
  favoriteColors: string[]; favoriteBrands: string[]; budget: number | null; currency: "USD" | "MAD" | null;
  bodyType: string | null; sizes: string[]; skinTone: string | null;
  likedOutfits: string[]; dislikedOutfits: string[]; purchasedItems: string[]; closet: ClosetItem[];
  lookbook: SavedLook[];
  styleDna: StyleDna | null; history: { role: "user" | "assistant"; content: string; at: number }[];
  updatedAt: number;
};

export const EMPTY_MEMORY: AgentMemory = {
  favoriteColors: [], favoriteBrands: [], budget: null, currency: null, bodyType: null, sizes: [],
  skinTone: null, likedOutfits: [], dislikedOutfits: [], purchasedItems: [], closet: [], lookbook: [],
  styleDna: null, history: [], updatedAt: 0,
};

// Local fallback keeps the agents usable when Firestore credentials are absent.
const local = new Map<string, AgentMemory>();
const collection = () => {
  initFirebase();
  return getFirestore().collection("ai_user_memory");
};

function normalize(raw: Record<string, any> | undefined): AgentMemory {
  const strings = (value: unknown, max: number) =>
    Array.isArray(value) ? value.filter(v => typeof v === "string").map(v => v.trim()).filter(Boolean).slice(0, max) : [];
  return {
    ...EMPTY_MEMORY,
    ...raw,
    favoriteColors: strings(raw?.favoriteColors, 12),
    favoriteBrands: strings(raw?.favoriteBrands, 20),
    sizes: strings(raw?.sizes, 20),
    likedOutfits: strings(raw?.likedOutfits, 30),
    dislikedOutfits: strings(raw?.dislikedOutfits, 30),
    purchasedItems: strings(raw?.purchasedItems, 50),
    closet: Array.isArray(raw?.closet) ? raw!.closet.filter((i: any) => i && typeof i.id === "string").slice(0, 200) : [],
    lookbook: Array.isArray(raw?.lookbook) ? raw!.lookbook.filter((l: any) => l && typeof l.id === "string"
      && Array.isArray(l.pieces)).slice(0, 60) : [],
    history: Array.isArray(raw?.history) ? raw!.history.slice(-20) : [],
    updatedAt: typeof raw?.updatedAt === "number" ? raw.updatedAt : 0,
  };
}

export async function loadAgentMemory(uid: string): Promise<AgentMemory> {
  try {
    const snap = await collection().doc(uid).get();
    const memory = normalize(snap.data());
    local.set(uid, memory);
    return memory;
  } catch {
    return local.get(uid) || { ...EMPTY_MEMORY };
  }
}

export async function saveAgentMemory(uid: string, patch: Partial<AgentMemory>): Promise<AgentMemory> {
  const current = await loadAgentMemory(uid);
  const next = normalize({ ...current, ...patch, updatedAt: Date.now() });
  local.set(uid, next);
  try {
    await collection().doc(uid).set(next, { merge: true });
  } catch { /* The local copy still serves this session. */ }
  return next;
}

export async function addClosetItem(uid: string, item: Omit<ClosetItem, "id" | "createdAt">) {
  const memory = await loadAgentMemory(uid);
  const entry: ClosetItem = { ...item, id: `closet_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, createdAt: Date.now() };
  const closet = [entry, ...memory.closet].slice(0, 200);
  await saveAgentMemory(uid, { closet });
  return entry;
}

export async function removeClosetItem(uid: string, id: string) {
  const memory = await loadAgentMemory(uid);
  await saveAgentMemory(uid, { closet: memory.closet.filter(item => item.id !== id) });
}

export async function saveLook(uid: string, look: SavedLook) {
  const memory = await loadAgentMemory(uid);
  const lookbook = [look, ...memory.lookbook.filter(l => l.id !== look.id)].slice(0, 60);
  await saveAgentMemory(uid, { lookbook });
  return look;
}

export async function removeLook(uid: string, id: string) {
  const memory = await loadAgentMemory(uid);
  const lookbook = memory.lookbook.filter(l => l.id !== id);
  await saveAgentMemory(uid, { lookbook });
  return lookbook;
}

export async function appendHistory(uid: string, role: "user" | "assistant", content: string) {
  const memory = await loadAgentMemory(uid);
  await saveAgentMemory(uid, { history: [...memory.history, { role, content: content.slice(0, 1200), at: Date.now() }].slice(-20) });
}
