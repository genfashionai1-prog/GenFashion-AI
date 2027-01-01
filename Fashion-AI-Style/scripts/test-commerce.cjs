const fs = require("node:fs"), ts = require("typescript");
const assert = require("node:assert/strict"), { test } = require("node:test");
const { createHmac } = require("node:crypto");
require.extensions[".ts"] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
}).outputText, f);
const { checkoutSchema, orderAmounts, payoutEligible, DAY_MS } = require("../shared/commerce.ts");
const { verifyStripeEvent } = require("../server/lib/stripe-commerce.ts");

test("amounts use cents and charge shipping once per seller", () => {
  const result = orderAmounts([{ sellerId: "a", price: 19.99, quantity: 2 }, { sellerId: "a", price: 5, quantity: 1 },
    { sellerId: "b", price: 10, quantity: 1 }]);
  assert.equal(result.sellerCents.a, 4998);
  assert.equal(result.sellerCents.b, 1500);
  assert.equal(result.totalCents, 6498);
});
test("payout waits for delivery and return window", () => {
  const part = { status: "delivered", deliveredAtMs: 1000 };
  assert.equal(payoutEligible(part, 1000 + 13 * DAY_MS), false);
  assert.equal(payoutEligible(part, 1000 + 14 * DAY_MS), true);
  assert.equal(payoutEligible({ ...part, returnStatus: "requested" }, 1000 + 15 * DAY_MS), false);
  assert.equal(payoutEligible({ ...part, returnStatus: "refunded" }, 1000 + 15 * DAY_MS), false);
  assert.equal(payoutEligible({ ...part, payoutStatus: "transferred" }, 1000 + 15 * DAY_MS), false);
});
test("checkout rejects invalid shipping and untrusted price fields", () => {
  const input = { requestId: "123e4567-e89b-42d3-a456-426614174000", items: [{ id: 1000001, size: "M", quantity: 1 }],
    shipping: { name: "Buyer", address: "123 Main Street", city: "Rabat", postalCode: "10000", country: "MA" } };
  assert.equal(checkoutSchema.safeParse(input).success, true);
  assert.equal(checkoutSchema.safeParse({ ...input, total: 1 }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...input, shipping: { ...input.shipping, country: "ma" } }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...input, paymentMethod: "cod" }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...input, paymentMethod: "cod", shipping: { ...input.shipping, phone: "+212600000000" } }).success, true);
});
test("webhook rejects tampering and stale signatures", () => {
  const raw = Buffer.from(JSON.stringify({ type: "checkout.session.completed" })), secret = "test-secret", t = 1700000000;
  const sig = createHmac("sha256", secret).update(t + ".").update(raw).digest("hex");
  assert.equal(verifyStripeEvent(raw, "t=" + t + ",v1=" + sig, secret, t * 1000).type, "checkout.session.completed");
  assert.throws(() => verifyStripeEvent(Buffer.from("{}"), "t=" + t + ",v1=" + sig, secret, t * 1000));
  assert.throws(() => verifyStripeEvent(raw, "t=" + t + ",v1=" + sig, secret, (t + 301) * 1000));
});
