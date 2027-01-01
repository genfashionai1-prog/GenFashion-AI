import { getFirestore } from "firebase-admin/firestore";
import { initFirebase } from "../../lib/firebase-admin";
import { generateStructuredText } from "../providers/text-provider";

export async function collectPlatformStats() {
  initFirebase();
  const db = getFirestore();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [users, newUsers, profiles, products, orders, sellers] = await Promise.all([
    db.collection("users").count().get(),
    db.collection("users").where("createdAt", ">=", weekAgo).count().get().catch(() => null),
    db.collection("style_profiles").limit(500).get(),
    db.collection("market_products").count().get(),
    db.collection("market_orders").count().get(),
    db.collection("seller_stores").count().get(),
  ]);
  const styles: Record<string, number> = {};
  profiles.docs.forEach(doc => {
    const list = doc.data().styles;
    if (Array.isArray(list)) list.filter((s: unknown) => typeof s === "string").forEach((s: string) => { styles[s] = (styles[s] || 0) + 1; });
  });
  const topStyles = Object.entries(styles).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([style, count]) => ({ style, count }));
  return { totalUsers: users.data().count, newUsersThisWeek: newUsers?.data().count ?? null,
    totalProducts: products.data().count, totalOrders: orders.data().count,
    totalSellers: sellers.data().count, topStyles };
}

const SYSTEM = `You are the Admin Agent of GenFashion AI. Answer the platform owner in their language.
Use only the supplied Firestore numbers. Do not invent metrics. Be short.
Return JSON: {"answer":"plain text answer, maximum 400 characters"}`;

export async function answerAdminQuestion(question: string) {
  const stats = await collectPlatformStats();
  let answer = `Users: ${stats.totalUsers}. New this week: ${stats.newUsersThisWeek ?? "unavailable"}. ` +
    `Products: ${stats.totalProducts}. Orders: ${stats.totalOrders}. Sellers: ${stats.totalSellers}.`;
  if (stats.topStyles.length) answer += ` Top style: ${stats.topStyles[0].style}.`;
  try {
    const result = await generateStructuredText(SYSTEM, { question, stats }, 400);
    if (typeof result?.answer === "string" && result.answer.trim()) answer = result.answer.slice(0, 500);
  } catch { /* The raw Firestore summary is used. */ }
  return { answer, stats };
}
