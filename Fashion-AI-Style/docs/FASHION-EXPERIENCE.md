# GenFashionAI — Fashion experience and marketplace

## Product scope

Customers can build and edit a Style DNA, discover products and community looks, browse stores, place orders and request returns. Sellers manage a store, products and size inventory. Administrators review stores and manage commerce records.

## Customer journey

1. Sign up or sign in with Firebase and verify the email address.
2. Open `/profile/setup` to select visual looks, colors, clothing types, budget, excluded styles, occasions and optional fit and size preferences. Each step can be skipped.
3. Review the ordered style mix and generate the initial profile. Open `/discover` for the personalized feed.
4. Use `/profile` to edit, reset or delete saved Style DNA and control explicit product feedback. Browsing history is not collected for ranking.
5. Browse `/marketplace`, inspect product details, select a size and add purchasable products to the bag. Checkout supports cash on delivery and optionally Stripe.
6. Use `/orders` to view seller portions, shipping status and return requests. Social features are available through `/social`.

## Recommendation rules

The initial hybrid ranker combines declared style, color, category, brand, fit and occasion matches with budget limits and availability. Explicit feedback affects ranking only with consent. Size availability is displayed separately and does not increase the style score. Unknown product attributes remain unknown. The catalog includes clearly marked editorial previews that cannot be purchased.

## Seller and administrator workflows

Seller Studio provides store settings, verification submission, product details, per-size inventory, order status updates and basic sales metrics. Store changes trigger a new review. Administrators use the verification queue and commerce dashboard to review stores, process returns and record payouts. Cash collection and cash refunds are recorded after external handling. Stripe transfers require a connected account and explicit administrator action.

## Architecture

- React, TypeScript, Vite and Wouter serve the customer, seller and administrator interfaces.
- Express exposes authenticated REST endpoints. Firebase Auth verifies ID tokens and email verification. Administrative routes require the server-issued admin claim and designated verified email.
- Firestore collections include `users`, `style_profiles`, `social_posts`, `seller_stores`, `market_products`, `market_images` and `market_orders`. Order documents preserve seller portions and checkout idempotency keys.
- `shared/style-discovery.ts` contains canonical attributes and the deterministic ranker. `shared/commerce.ts` contains checkout validation and monetary rules.
- Checkout rechecks seller approval, price and per-size inventory in a Firestore transaction. Stripe checkout uses signed webhooks and idempotency keys. Cash orders reserve inventory immediately.
- Key endpoints include `/api/me/experience`, `/api/discover`, `/api/marketplace/catalog`, `/api/seller/store`, `/api/seller/products`, `/api/commerce/checkout` and `/api/admin/commerce`.

## Security and privacy

Keep service credentials and Stripe secrets on the server. On project `genfashionai-979d0`, the configured service account `firebase-adminsdk-fbsvc@genfashion-ai.iam.gserviceaccount.com` requires `roles/firebaseauth.admin` and `roles/datastore.user`. Never expose keys in the client or repository. Verify ownership on every mutation, validate request bodies and calculate prices on the server. Public profiles are opt-in. Product feedback can be disabled and deleted. Payment data is handled by Stripe. Shipping details are available to the relevant seller for fulfillment.

## Operational limits

Firebase IAM access and a working Firestore deployment are required for authenticated workflows. Run `npm.cmd run firebase:check` to check the service account safely. Image uploads also require access to the configured Firebase Storage bucket. The service account needs appropriate object permissions for that bucket. Stripe requires a secret key, webhook secret and public origin. Cash reconciliation and external refunds require an operator. Conversion and retention are unavailable until a consented session analytics pipeline is deployed. Phone verification, automated cash reconciliation, carrier integrations and production load testing remain future work. Catalog and dashboard queries should be paginated and indexed as traffic grows.

## Verification

Run `npm.cmd run check`, `npm.cmd run build` and `node --test scripts/test-style-discovery.cjs scripts/test-commerce.cjs scripts/test-beta-readiness.cjs`. Before a closed beta, verify account creation, consent withdrawal, cross-seller access isolation, concurrent stock reservations, cash collection, Stripe webhook signatures, returns and buyer/seller flows against a configured test Firebase project.
