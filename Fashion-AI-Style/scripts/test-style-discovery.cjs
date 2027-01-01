const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const { test } = require("node:test");
require.extensions[".ts"] = (module, filename) => module._compile(
  ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
  }).outputText, filename
);
const { canonicalStyle, canonicalColor, styleMix, productCategory, rankDiscovery, DEFAULT_PROFILE } = require("../shared/style-discovery.ts");
const { safeReturnPath } = require("../shared/return-path.ts");
const { isPlatformAdmin } = require("../shared/admin-identity.ts");
const item = (key, kind, style, price, colors = []) => ({
  key, kind, style, price, colors, category: "Outerwear", title: key, sourceId: key
});
const items = [
  item("minimal", "product", "Minimalist", 90, ["Black"]),
  item("street", "product", "Streetwear", 25, ["Blue"]),
  item("look", "post", "Minimalist", undefined, [])
];
test("normalizes catalog and quiz styles", () => {
  assert.equal(canonicalStyle("Minimal Smart"), "Minimalist");
  assert.equal(canonicalStyle("Urban Street"), "Streetwear");
  assert.equal(canonicalStyle("Dark Academia"), "Dark Academia");
  assert.equal(canonicalStyle("unknown"), null);
  assert.equal(productCategory("Leather Loafers"), "Footwear");
});
test("personalization ranks matching items and explains the match", () => {
  const profile = { ...DEFAULT_PROFILE, personalization: true, styles: ["Minimalist"], colors: ["Black"] };
  const ranked = rankDiscovery(items, profile);
  assert.equal(ranked[0].key, "minimal");
  assert.deepEqual(ranked[0].reasons, ["style", "color"]);
  assert.equal(ranked[1].kind, "post");
});
test("budget, exclusions and social visibility are respected", () => {
  const profile = { ...DEFAULT_PROFILE, personalization: true, maxPrice: 50, excludedStyles: ["Streetwear"], includeSocial: false };
  assert.deepEqual(rankDiscovery(items, profile), []);
});
test("disabled personalization ignores private preference signals", () => {
  const profile = { ...DEFAULT_PROFILE, personalization: false, styles: ["Minimalist"], maxPrice: 1 };
  const ranked = rankDiscovery(items, profile);
  assert.equal(ranked.length, 3);
  assert.ok(ranked.every(x => x.reasons.length === 0));
});

test("style DNA shares are normalized and respond to ordering", () => {
  const mix = styleMix(["Vintage", "Minimalist", "Vintage"]);
  assert.equal(mix.length, 2);
  assert.equal(mix[0].style, "Vintage");
  assert.ok(mix[0].share > mix[1].share);
  assert.ok(Math.abs(mix.reduce((sum, x) => sum + x.share, 0) - 1) < 1e-9);
  assert.deepEqual(styleMix([]), []);
});

test("color aliases match declared preferences", () => {
  assert.equal(canonicalColor(" Navy "), "blue");
  const ranked = rankDiscovery([item("navy", "product", "Casual", 10, ["Navy"])],
    { ...DEFAULT_PROFILE, personalization: true, colors: ["Blue"] });
  assert.deepEqual(ranked[0].reasons, ["color"]);
});

test("availability, occasions and fit are handled independently of size", () => {
  const profile = { ...DEFAULT_PROFILE, personalization: true, fits: ["Relaxed"], occasions: ["Work"], sizes: ["M"] };
  const ranked = rankDiscovery([
    { ...item("unavailable", "product", "Casual", 10), available: false },
    { ...item("match", "product", "Casual", 10), available: true, fit: "Relaxed", occasions: ["Work"], sizes: ["L"] },
    item("other", "product", "Casual", 10),
  ], profile);
  assert.deepEqual(ranked.map(x => x.key), ["match", "other"]);
  assert.deepEqual(ranked[0].reasons, ["fit", "occasion"]);
});

test("feedback requires consent and budget range is enforced", () => {
  const product = item("42", "product", "Casual", 20);
  const profile = { ...DEFAULT_PROFILE, personalization: true, preferredProducts: ["42"], minPrice: 10 };
  assert.deepEqual(rankDiscovery([product], profile)[0].reasons, []);
  assert.deepEqual(rankDiscovery([product], { ...profile, useBehavior: true })[0].reasons, ["feedback"]);
  assert.deepEqual(rankDiscovery([product], { ...profile, minPrice: 30 }), []);
});

test("return paths stay within the application and avoid auth loops", () => {
  assert.equal(safeReturnPath("/marketplace?product=12"), "/marketplace?product=12");
  for (const value of ["https://evil.example", "//evil.example", "/\\evil.example", "/a/..//evil.example", "/%2fevil.example", "/signin?next=/", "/signup", "/\n/evil"]) {
    assert.equal(safeReturnPath(value), null);
  }
});

test("administrator requires the designated verified email and a server claim", () => {
  assert.equal(isPlatformAdmin("GenFashionAI1@gmail.com", true, true), true);
  assert.equal(isPlatformAdmin("genfashionai1@gmail.com", true, false), false);
  assert.equal(isPlatformAdmin("genfashionai1@gmail.com", false, true), false);
  assert.equal(isPlatformAdmin("other@gmail.com", true, true), false);
});

