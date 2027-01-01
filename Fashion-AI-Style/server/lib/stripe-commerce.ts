import { createHmac, timingSafeEqual } from "node:crypto";

export function stripeConfigured() {
  return !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.COMMERCE_PUBLIC_URL);
}

export function publicOrigin() {
  const url = new URL(process.env.COMMERCE_PUBLIC_URL || "");
  if (url.username || url.password || (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))) {
    throw new Error("Invalid commerce public URL");
  }
  return url.origin;
}

export async function stripePost(path: string, fields: URLSearchParams, idempotencyKey: string) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Payment provider is not configured");
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": idempotencyKey },
    body: fields, signal: AbortSignal.timeout(20000),
  });
  const data: any = await response.json();
  if (!response.ok) throw new Error("Payment provider request failed");
  return data;
}

export async function stripeGet(path: string) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Payment provider is not configured");
  const response = await fetch("https://api.stripe.com/v1/" + path, {
    headers: { Authorization: "Bearer " + key }, signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error("Payment provider request failed");
  return response.json() as Promise<any>;
}

export function verifyStripeEvent(raw: unknown, signature: string | undefined, secret: string, now = Date.now()): any {
  if (!Buffer.isBuffer(raw) || !signature || !secret) throw new Error("Invalid signature");
  const parts = signature.split(",").map(s => s.split("="));
  const timestamp = parts.find(p => p[0] === "t")?.[1];
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) throw new Error("Expired signature");
  const expected = createHmac("sha256", secret).update(timestamp + ".").update(raw).digest();
  const valid = parts.filter(p => p[0] === "v1" && /^[a-f0-9]{64}$/i.test(p[1] || ""))
    .some(p => timingSafeEqual(expected, Buffer.from(p[1], "hex")));
  if (!valid) throw new Error("Invalid signature");
  return JSON.parse(raw.toString("utf8"));
}
