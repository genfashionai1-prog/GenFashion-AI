import { z } from "zod";

export const SHIPPING_CENTS = 500;
export const RETURN_DAYS = 14;
export const DAY_MS = 86400000;
export const checkoutSchema = z.object({
  paymentMethod: z.enum(["cod", "card"]).default("card"),
  items: z.array(z.object({
    id: z.number().int().positive(), size: z.string().min(1).max(20), quantity: z.number().int().min(1).max(99),
  }).strict()).min(1).max(50),
  requestId: z.string().uuid(),
  shipping: z.object({
    name: z.string().trim().min(2).max(100), address: z.string().trim().min(5).max(200),
    city: z.string().trim().min(2).max(100), postalCode: z.string().trim().min(2).max(20),
    country: z.string().trim().regex(/^[A-Z]{2}$/),
    phone: z.string().trim().min(7).max(30).regex(/^[+0-9 ()-]+$/).optional(),
  }).strict(),
}).strict().superRefine((data, ctx) => {
  if (data.paymentMethod === "cod" && !data.shipping.phone)
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["shipping", "phone"], message: "Phone required for cash on delivery" });
});

export function orderAmounts(items: { price: number; quantity: number; sellerId: string }[]) {
  const sellers: Record<string, number> = Object.create(null);
  for (const item of items) {
    if (!item.sellerId || !Number.isFinite(item.price) || item.price <= 0) throw new Error("Invalid item");
    sellers[item.sellerId] = (sellers[item.sellerId] || 0) + Math.round(item.price * 100) * item.quantity;
  }
  for (const seller of Object.keys(sellers)) sellers[seller] += SHIPPING_CENTS;
  return { sellerCents: sellers, totalCents: Object.values(sellers).reduce((a, b) => a + b, 0) };
}

export function payoutEligible(part: { status: string; deliveredAtMs?: number; returnStatus?: string; payoutStatus?: string }, now = Date.now()) {
  return part.status === "delivered" && typeof part.deliveredAtMs === "number" &&
    now >= part.deliveredAtMs + RETURN_DAYS * DAY_MS &&
    (!part.returnStatus || part.returnStatus === "denied") && !part.payoutStatus;
}
