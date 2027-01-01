export type LabPalette = { name: string; hex: string };
export type LabPiece = { slot: string; item: string; detail?: string; color?: string };

export type LabStyleProfile = {
  archetype: string;
  summary: string;
  traits: { label: string; score: number }[];
  palette: LabPalette[];
  strengths: string[];
  watchouts: string[];
  tips: string[];
  updatedAt: number;
};

export type LabLook = {
  id: string;
  title: string;
  concept: string;
  palette: LabPalette[];
  pieces: LabPiece[];
  tips: string[];
  createdAt: number;
};

export type LabWardrobeItem = {
  id: string;
  name: string;
  category: string;
  color: string;
};

const PROFILE_KEY = "gf-lab-profile";
const LOOKS_KEY = "gf-lab-looks";
const WARDROBE_KEY = "gf-lab-wardrobe";

function canUseStorage() {
  return typeof window !== "undefined" && !!window.localStorage;
}

function read<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage is optional */
  }
}

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const labStore = {
  getProfile(): LabStyleProfile | null {
    const value = read<LabStyleProfile | null>(PROFILE_KEY, null);
    return value && typeof value === "object" && typeof value.archetype === "string" ? value : null;
  },
  saveProfile(profile: Omit<LabStyleProfile, "updatedAt">): LabStyleProfile {
    const next: LabStyleProfile = { ...profile, updatedAt: Date.now() };
    write(PROFILE_KEY, next);
    return next;
  },
  clearProfile() {
    if (canUseStorage()) window.localStorage.removeItem(PROFILE_KEY);
  },

  getLooks(): LabLook[] {
    const value = read<LabLook[]>(LOOKS_KEY, []);
    return Array.isArray(value) ? value : [];
  },
  addLook(look: Omit<LabLook, "id" | "createdAt">): LabLook[] {
    const next: LabLook = { ...look, id: newId("look"), createdAt: Date.now() };
    const list = [next, ...labStore.getLooks()].slice(0, 30);
    write(LOOKS_KEY, list);
    return list;
  },
  removeLook(id: string): LabLook[] {
    const list = labStore.getLooks().filter((look) => look.id !== id);
    write(LOOKS_KEY, list);
    return list;
  },

  getWardrobe(): LabWardrobeItem[] {
    const value = read<LabWardrobeItem[]>(WARDROBE_KEY, []);
    return Array.isArray(value) ? value : [];
  },
  addWardrobeItem(item: Omit<LabWardrobeItem, "id">): LabWardrobeItem[] {
    const next: LabWardrobeItem = { ...item, id: newId("item") };
    const list = [...labStore.getWardrobe(), next].slice(0, 120);
    write(WARDROBE_KEY, list);
    return list;
  },
  removeWardrobeItem(id: string): LabWardrobeItem[] {
    const list = labStore.getWardrobe().filter((item) => item.id !== id);
    write(WARDROBE_KEY, list);
    return list;
  },

  reset() {
    if (!canUseStorage()) return;
    [PROFILE_KEY, LOOKS_KEY, WARDROBE_KEY].forEach((key) => window.localStorage.removeItem(key));
  },
};

/** Compact profile text for the advisor context. */
export function profileSummary(profile: LabStyleProfile | null): string {
  if (!profile) return "";
  const palette = profile.palette.map((c) => `${c.name} ${c.hex}`).join(", ");
  return [
    `Archetype: ${profile.archetype}`,
    profile.summary,
    palette ? `Palette: ${palette}` : "",
    profile.tips.length ? `Tips: ${profile.tips.join("; ")}` : "",
  ].filter(Boolean).join(" | ").slice(0, 1100);
}
