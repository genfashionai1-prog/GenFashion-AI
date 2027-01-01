const fs = require("node:fs"), ts = require("typescript"), Module = require("node:module");
const assert = require("node:assert/strict"), { test } = require("node:test");
const { performance } = require("node:perf_hooks");
require.extensions[".ts"] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
}).outputText, f);
const docs = new Map();
class FieldPath { constructor(...segments) { this.segments = segments; } }
const ref = path => ({
  path, id: path.split("/").pop(),
  collection: name => ({ doc: id => ref(path + "/" + name + "/" + id) }),
  get: async () => snap(path),
  set: async (data, options) => { docs.set(path, structuredClone(options?.merge ? { ...docs.get(path), ...data } : data)); },
  create: async data => { if (docs.has(path)) throw Error(); docs.set(path, structuredClone(data)); }
});
function snap(path) { return { exists: docs.has(path), id: path.split("/").pop(), ref: ref(path), data: () => docs.get(path) }; }
const store = {
  collection: name => ({ doc: id => ref(name + "/" + id) }),
  runTransaction: async fn => {
    const writes = [];
    const tx = { get: async r => snap(r.path), getAll: async (...rs) => rs.map(r => snap(r.path)),
      set: (r, d) => writes.push(() => docs.set(r.path, structuredClone(d))),
      delete: r => writes.push(() => docs.delete(r.path)),
      update: (r, d, ...rest) => writes.push(() => {
        const current = structuredClone(docs.get(r.path));
        if (d instanceof FieldPath) {
          let target = current;
          for (const segment of d.segments.slice(0, -1)) target = target[segment];
          target[d.segments.at(-1)] = rest[0];
        } else Object.assign(current, d);
        docs.set(r.path, current);
      }) };
    const result = await fn(tx); writes.forEach(w => w()); return result;
  }
};
const original = Module._load;
Module._load = function(name, parent, ...rest) {
  if (name.endsWith("/firebase-admin")) return { initFirebase() {}, verifyIdToken: async () => { throw Error("invalid"); } };
  if (name === "firebase-admin/firestore") return { getFirestore: () => store, FieldValue: { serverTimestamp: () => 1, increment: n => n }, FieldPath };
  if (name === "firebase-admin/storage") return { getStorage: () => ({}) };
  return original.call(this, name, parent, ...rest);
};
const { registerMarketplaceService } = require("../server/marketplace-service.ts");
const { makeBetaToken, validBetaToken, equalCode, registerBeta } = require("../server/beta.ts");
const { registerSocialRoutes } = require("../server/social.ts");
const { rankDiscovery, DEFAULT_PROFILE } = require("../shared/style-discovery.ts");
Module._load = original;
function appMock() {
  const routes = [];
  const app = {};
  for (const method of ["use", "get", "put", "post", "patch", "delete"]) app[method] = (...args) => routes.push({ method, path: args[0], handlers: args.slice(1) });
  return { app, routes };
}
async function invoke(handlers, req) {
  let status = 200, body;
  const res = { status(n) { status = n; return this; }, json(v) { body = v; return this; }, sendStatus(n) { status = n; return this; }, setHeader() {} };
  async function run(i) { if (!handlers[i]) return; let next; await handlers[i](req, res, () => { next = run(i + 1); }); if (next) await next; }
  await run(0); return { status, body };
}
test("invitation tokens reject tampering, wrong secrets and expiry", () => {
  const secret = "a".repeat(32), token = makeBetaToken(secret, 1700000000000);
  assert.equal(validBetaToken(token, secret, 1700000000001), true);
  assert.equal(validBetaToken(token, "other", 1700000000001), false);
  assert.equal(validBetaToken(token + "x", secret, 1700000000001), false);
  assert.equal(validBetaToken(token, secret, 1700000000000 + 8 * 3600000), false);
  assert.equal(equalCode("abc", "abd"), false);
});
test("closed beta denies API access without an invitation", async () => {
  const old = { ...process.env };
  try {
    process.env.BETA_MODE = "closed"; process.env.BETA_ACCESS_CODE = "test-invite-code"; process.env.BETA_SESSION_SECRET = "s".repeat(32);
    const { app, routes } = appMock(); registerBeta(app);
    const guard = routes.find(r => r.method === "use" && r.path === "/api");
    assert.equal((await invoke(guard.handlers, { path: "/seller/store", headers: {} })).status, 403);
    const token = makeBetaToken(process.env.BETA_SESSION_SECRET);
    let passed = false;
    await guard.handlers[0]({ path: "/seller/store", headers: { cookie: "gf_beta=" + token } }, {}, () => { passed = true; });
    assert.equal(passed, true);
  } finally { for (const k of ["BETA_MODE","BETA_ACCESS_CODE","BETA_SESSION_SECRET"]) { if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; } }
});
test("checkout reserves stock once and cancellation restores it", async () => {
  docs.clear();
  const previous = { key: process.env.STRIPE_SECRET_KEY, hook: process.env.STRIPE_WEBHOOK_SECRET, url: process.env.COMMERCE_PUBLIC_URL, fetch: global.fetch };
  process.env.STRIPE_SECRET_KEY = "sk_test_mock"; process.env.STRIPE_WEBHOOK_SECRET = "whsec_mock"; process.env.COMMERCE_PUBLIC_URL = "http://localhost:5000";
  global.fetch = async (url, options) => ({ ok: true, json: async () => url.includes("/accounts/") ? { capabilities: { transfers: "active" } } :
    url.endsWith("/transfers") ? { id: "tr_test_mock", amount: Number(options.body.get("amount")), destination: options.body.get("destination") } :
    url.endsWith("/expire") ? { status: "expired" } :
    options?.method === "POST" ? { id: "cs_test_mock", url: "https://checkout.stripe.com/test" } : { status: "open" } });
  try {
    const { app, routes } = appMock(); registerMarketplaceService(app);
    const call = (method, path, uid, body, params = {}, role = "user") => {
      const route = routes.find(r => r.method === method && r.path === path);
      assert.ok(route, path);
      return invoke(route.handlers, { headers: {}, firebaseUser: uid ? { uid, role } : undefined, body, params });
    };
    assert.equal((await call("put", "/api/seller/store", null, {})).status, 401);
    assert.equal((await call("put", "/api/seller/store", "seller", { name: "Studio", description: "" })).status, 200);
    const review = "/api/admin/seller-verifications/:uid";
    assert.equal((await call("patch", review, "seller", { status: "approved", note: "", revision: 1 }, { uid: "seller" })).status, 403);
    assert.equal((await call("patch", review, "admin", { status: "approved", note: "", revision: 1 }, { uid: "seller" }, "admin")).status, 200);
    const p = await call("post", "/api/seller/products", "seller", { name: "Coat", description: "A tailored wool coat", style: "Minimalist", category: "Outerwear", price: 20, stock: 2, variantStock: { M: 2 }, image: "https://example.com/coat.jpg", sizes: ["M"], colors: ["Black"] });
    assert.equal(p.status, 201);
    const order = { requestId: "123e4567-e89b-42d3-a456-426614174000", items: [{ id: p.body.id, size: "M", quantity: 2 }],
      shipping: { name: "Buyer", address: "123 Main Street", city: "Rabat", postalCode: "10000", country: "MA" } };
    const first = await call("post", "/api/commerce/checkout", "buyer", order);
    assert.equal(first.status, 200);
    assert.equal(docs.get("market_orders/" + first.body.id).totalCents, 4500);
    assert.equal(docs.get("market_products/" + p.body.id).stock, 0);
    assert.equal((await call("post", "/api/commerce/checkout", "buyer", order)).body.id, first.body.id);
    assert.equal((await call("post", "/api/commerce/checkout", "other", order)).status, 409);
    const cancel = "/api/marketplace/orders/:id/cancel-checkout";
    assert.equal((await call("post", cancel, "other", {}, { id: first.body.id })).status, 409);
    assert.equal((await call("post", cancel, "buyer", {}, { id: first.body.id })).status, 200);
    assert.equal(docs.get("market_products/" + p.body.id).variantStock.M, 2);
    assert.equal((await call("post", cancel, "buyer", {}, { id: first.body.id })).status, 409);
    assert.equal(docs.get("market_products/" + p.body.id).stock, 2);
    const second = await call("post", "/api/commerce/checkout", "buyer", { ...order, requestId: "123e4567-e89b-42d3-a456-426614174001" });
    const hook = routes.find(r => r.method === "post" && r.path === "/api/commerce/stripe-webhook");
    const raw = Buffer.from(JSON.stringify({ type: "checkout.session.completed", data: { object: {
      id: "cs_test_mock", payment_status: "paid", amount_total: 4500, currency: "usd",
      payment_intent: "pi_test_mock", metadata: { orderId: second.body.id }
    } } }));
    const t = Math.floor(Date.now() / 1000);
    const sig = require("node:crypto").createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET).update(t + ".").update(raw).digest("hex");
    assert.equal((await invoke(hook.handlers, { rawBody: raw, get: () => "invalid" })).status, 400);
    const event = { rawBody: raw, get: () => "t=" + t + ",v1=" + sig };
    assert.equal((await invoke(hook.handlers, event)).status, 200);
    assert.equal((await invoke(hook.handlers, event)).status, 200);
    assert.equal(docs.get("market_orders/" + second.body.id).paymentStatus, "paid");
    assert.equal((await call("post", cancel, "buyer", {}, { id: second.body.id })).status, 409);
    const transferPath = "/api/admin/commerce/:id/transfer";
    assert.equal((await call("post", transferPath, "buyer", { sellerId: "seller" }, { id: second.body.id })).status, 403);
    assert.equal((await call("post", transferPath, "admin", { sellerId: "seller" }, { id: second.body.id }, "admin")).status, 409);
    assert.equal((await call("put", "/api/admin/commerce/sellers/:uid/account", "admin", { accountId: "acct_test" }, { uid: "seller" }, "admin")).status, 200);
    const stored = docs.get("market_orders/" + second.body.id);
    stored.parts.seller = { ...stored.parts.seller, status: "delivered", deliveredAtMs: Date.now() - 15 * 86400000 };
    assert.equal((await call("post", transferPath, "admin", { sellerId: "seller" }, { id: second.body.id }, "admin")).status, 200);
    assert.equal(docs.get("market_orders/" + second.body.id).parts.seller.transferId, "tr_test_mock");
    assert.equal((await call("post", transferPath, "admin", { sellerId: "seller" }, { id: second.body.id }, "admin")).status, 409);
  } finally {
    global.fetch = previous.fetch;
    for (const [name, value] of [["STRIPE_SECRET_KEY", previous.key], ["STRIPE_WEBHOOK_SECRET", previous.hook], ["COMMERCE_PUBLIC_URL", previous.url]]) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
  }
});

test("recommendation load benchmark", () => {
  const items = Array.from({ length: 10000 }, (_, i) => ({ key: String(i), sourceId: String(i), title: "Look", kind: "product", style: i % 2 ? "Minimalist" : "Streetwear", colors: [], category: "Tops", price: 20 }));
  const start = performance.now();
  const result = rankDiscovery(items, { ...DEFAULT_PROFILE, personalization: true, styles: ["Minimalist"] });
  const ms = performance.now() - start;
  assert.equal(result.length, 24); assert.equal(result[0].style, "Minimalist");
  console.log("Rank 10,000 candidates: " + ms.toFixed(1) + " ms");
});
test("only the author can edit a fashion post", async () => {
  docs.clear();
  const id = "123e4567-e89b-42d3-a456-426614174000", path = "social_posts/" + id;
  docs.set(path, { authorId: "author", text: "Original" });
  const { app, routes } = appMock(); registerSocialRoutes(app);
  const route = routes.find(r => r.method === "patch" && r.path === "/api/social/posts/:id");
  const request = uid => ({ firebaseUser: { uid }, headers: {}, params: { id }, body: { text: "Updated look", style: "Vintage", community: "vintage" } });
  assert.equal((await invoke(route.handlers, request("other"))).status, 403);
  assert.equal(docs.get(path).text, "Original");
  assert.equal((await invoke(route.handlers, request("author"))).status, 200);
  assert.equal(docs.get(path).text, "Updated look");
});

test("saved posts are private and comments can only be edited by their author", async () => {
  docs.clear();
  const id = "123e4567-e89b-42d3-a456-426614174000", commentId = "123e4567-e89b-42d3-a456-426614174001";
  docs.set("social_posts/" + id, { authorId: "author", text: "Look" });
  docs.set("social_posts/" + id + "/comments/" + commentId, { authorId: "author", text: "Original" });
  const { app, routes } = appMock(); registerSocialRoutes(app);
  const call = (method, path, uid, body, params) => {
    const route = routes.find(r => r.method === method && r.path === path);
    assert.ok(route);
    return invoke(route.handlers, { firebaseUser: uid ? { uid } : undefined, headers: {}, body, params });
  };
  const save = "/api/social/posts/:id/save", edit = "/api/social/posts/:id/comments/:commentId";
  assert.equal((await call("put", save, null, { active: true }, { id })).status, 401);
  assert.equal((await call("put", save, "reader", { active: true }, { id })).status, 200);
  assert.equal((await call("put", save, "reader", { active: true }, { id })).status, 200);
  assert.ok(docs.has("social_saved/reader/posts/" + id));
  assert.equal(docs.has("social_saved/other/posts/" + id), false);
  assert.equal((await call("patch", edit, "other", { text: "Changed" }, { id, commentId })).status, 403);
  assert.equal((await call("patch", edit, "author", { text: "Changed" }, { id, commentId })).status, 200);
  assert.equal(docs.get("social_posts/" + id + "/comments/" + commentId).text, "Changed");
  assert.equal((await call("put", save, "reader", { active: false }, { id })).status, 200);
  assert.equal(docs.has("social_saved/reader/posts/" + id), false);
});
