import { getFirestore } from "firebase-admin/firestore";
import { DEFAULT_PROFILE, type ExperienceProfile } from "../../../shared/style-discovery";
import { initFirebase } from "../../lib/firebase-admin";

export type UserStyleMemory = { profile: ExperienceProfile; behaviorNotes: string[]; personalizationEnabled: boolean; behaviorEnabled: boolean };

export async function loadUserStyleMemory(uid: string): Promise<UserStyleMemory> {
  initFirebase();
  const db = getFirestore();
  const [userSnap, styleSnap] = await Promise.all([
    db.collection("users").doc(uid).get(),
    db.collection("style_profiles").doc(uid).get(),
  ]);
  const raw = styleSnap.data() || {};
  const personalizationEnabled = raw.personalization === true;
  const behaviorEnabled = personalizationEnabled && raw.useBehavior === true;
  const profile: ExperienceProfile = personalizationEnabled ? {
    ...DEFAULT_PROFILE,
    displayName: String(userSnap.data()?.name || "").slice(0, 80),
    bio: "",
    publicProfile: false,
    personalization: true,
    includeSocial: raw.includeSocial !== false,
    styles: Array.isArray(raw.styles) ? raw.styles.slice(0, 13) : [],
    colors: Array.isArray(raw.colors) ? raw.colors.slice(0, 12) : [],
    categories: Array.isArray(raw.categories) ? raw.categories.slice(0, 10) : [],
    brands: Array.isArray(raw.brands) ? raw.brands.slice(0, 20) : [],
    excludedStyles: Array.isArray(raw.excludedStyles) ? raw.excludedStyles.slice(0, 13) : [],
    maxPrice: typeof raw.maxPrice === "number" ? raw.maxPrice : null,
    minPrice: typeof raw.minPrice === "number" ? raw.minPrice : null,
    occasions: Array.isArray(raw.occasions) ? raw.occasions.slice(0, 6) : [],
    fits: Array.isArray(raw.fits) ? raw.fits.slice(0, 5) : [],
    sizes: Array.isArray(raw.sizes) ? raw.sizes.slice(0, 20) : [],
    useBehavior: behaviorEnabled,
    preferredProducts: behaviorEnabled && Array.isArray(raw.preferredProducts) ? raw.preferredProducts.slice(0, 100) : [],
  } : DEFAULT_PROFILE;
  let behaviorNotes: string[] = [];
  if (behaviorEnabled) {
    const feedback = await db.collection("ai_design_feedback").where("uid", "==", uid).limit(40).get().catch(() => null);
    behaviorNotes = feedback?.docs.map(d => d.data()).filter(d => d.useForPersonalization === true).slice(-8)
      .map(d => `${d.rating}: ${String(d.designSummary || "fashion concept").slice(0, 100)}`) || [];
  }
  return { profile, behaviorNotes, personalizationEnabled, behaviorEnabled };
}
