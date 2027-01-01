# GenFashionAI System Architecture

## Purpose and current state

GenFashionAI is structured as a **modular monolith**: one React application and one Node.js REST server, with domain modules separated in the codebase. This keeps authentication and commerce transactions simple while the product is an MVP. The modules are logical boundaries, not separate deployed services.

The target platform architecture uses PostgreSQL as the relational source of truth, object storage for media, and pgvector for semantic fashion discovery. The current application is in a transition state: Firebase Authentication, Firestore, and Firebase Storage support several active modules; Drizzle/PostgreSQL schemas exist, but the main storage adapter still exports an in-memory fallback. See [Implementation status](#implementation-status) before planning production deployment.

## Logical architecture

```mermaid
flowchart TB
  subgraph Clients[Frontend · React + TypeScript]
    Customer[Customer app]
    Seller[Seller dashboard]
    Admin[Admin dashboard]
  end
  subgraph API[Backend · Node.js / Express REST API]
    Auth[Authentication and authorization]
    User[User module · accounts and profiles]
    Style[Style module · discovery and Style DNA]
    Market[Marketplace module · catalog and sellers]
    Orders[Order module · cart and orders]
    Payments[Payment module · checkout and payouts]
    Social[Social module · feed, posts and reports]
    AI[Central AI module · context, prompts, images and feedback]
    AdminOps[Admin module · moderation and management]
  end
  subgraph Data[Data and infrastructure]
    AuthStore[Firebase Authentication · current]
    Firestore[Firestore · current operational store]
    ObjectStore[Firebase Storage · current object storage]
    Postgres[(PostgreSQL · target system of record)]
    Vector[(pgvector · target semantic index)]
    Analytics[Analytics / reporting]
  end
  subgraph External[External integrations]
    AIProvider[AI APIs · optional configuration]
    Stripe[Stripe · payment and Connect]
    Shipping[Shipping provider · planned]
    Email[Email provider · planned]
  end

  Customer --> API
  Seller --> API
  Admin --> API
  API --> Auth
  Auth --> AuthStore
  Auth --> User
  User --> Firestore
  Style --> Firestore
  Market --> Firestore
  Orders --> Firestore
  Social --> Firestore
  AI --> Firestore
  AI --> ObjectStore
  AdminOps --> Firestore
  Payments --> Stripe
  Payments --> Orders
  AI --> AIProvider
  Market -. migration target .-> Postgres
  Orders -. migration target .-> Postgres
  User -. migration target .-> Postgres
  Style -. vectors from product and style features .-> Vector
  Firestore --> Analytics
  Postgres -. future .-> Analytics
  Payments -. planned .-> Shipping
  User -. planned .-> Email
```

## Module responsibilities

| Module | Owns | Main boundaries |
| --- | --- | --- |
| User | Firebase identity, account profile, user preferences and privacy choices | Verifies identity; owns profile access and consent state |
| Style | Visual discovery, Style DNA, explicit preferences and behavior controls | Reads user preferences; exposes normalized style signals to discovery and AI |
| Marketplace | Seller applications, store verification, products, variants, stock, categories and search | Seller writes are owner-scoped; public catalog only returns active items from approved stores |
| Orders | Cart validation, checkout snapshots, seller order parts, status, returns and order history | Rechecks product status and stock before creating a purchase; preserves seller-level order state |
| Payments | Card checkout, cash-on-delivery collection state, refunds and seller transfers | Stripe webhooks confirm card payments; payout actions are admin-gated and idempotency-aware |
| Social | Profiles, posts, feed, likes, follows, communities and reports | Authenticated writes are author-scoped; moderation endpoints require admin authorization |
| AI | User context, style intelligence, prompt construction, optional image understanding, text and image generation, result processing and feedback | Calls providers only from the server; uses profile context only when personalization consent is enabled |
| Admin | User, seller, product, order, return, report and platform review | Firebase custom claim plus verified designated email is required for admin access |
| Analytics | Operational counts and beta feedback summaries | Uses aggregate operational data; session-level conversion/retention metrics need a consented event pipeline |

## Target AI agent topology

The supplied target diagram is represented below. The Orchestrator is the only request coordinator; agents call narrow shared services and tools. “API Gateway” means the existing Express API boundary in the current deployment, not a separately deployed gateway product.

```mermaid
flowchart TB
  Frontend[Frontend · Next.js / React target]
  Gateway[API Gateway · Express REST API current]
  Orchestrator[Orchestrator Agent]
  Style[Style Agent]
  Outfit[Outfit Agent]
  Closet[Closet Agent]
  Shopping[Shopping Agent]
  Shared[Shared AI Services]
  Vision[Vision AI]
  LLM[LLM and image generation APIs]
  Firebase[Firebase Auth · Firestore · Storage]
  Catalog[Marketplace catalog tools]

  Frontend --> Gateway --> Orchestrator
  Orchestrator --> Style
  Orchestrator --> Outfit
  Orchestrator --> Closet
  Orchestrator --> Shopping
  Style --> Shared
  Outfit --> Shared
  Closet --> Shared
  Shopping --> Shared
  Shared --> Vision
  Shared --> LLM
  Shared --> Firebase
  Shopping --> Catalog
  Outfit --> Catalog
```

### Mapping to the current implementation

| Target name | Current implementation | Status |
| --- | --- | --- |
| Frontend · Next.js / React | React + TypeScript + Vite SPA | React is active; Next.js is not adopted |
| API Gateway | Express REST app and route registration | Active as the single API boundary |
| Orchestrator Agent | `server/ai/orchestrator.ts` | Active for the AI Concierge request |
| Style Agent | `server/ai/agents/style-intelligence.ts` plus consent-aware Style DNA memory | Active |
| Outfit Agent | `server/ai/agents/fashion-stylist.ts` | Active for outfit direction and explanation |
| Shopping Agent | `server/ai/agents/recommendation.ts` and catalog-search tool | Product ranking is active; a broader conversational shopping agent remains future work |
| Closet Agent | My Studio / Design Library data | Library is active; outfit planning from a digitized clothing inventory is not implemented |
| Vision AI | Optional reference-image input to the Fashion Designer | Limited garment/style reference understanding; not a general image recognition service |
| LLM + image APIs | Shared text provider and Fashion Designer image flow | Optional provider configuration; deterministic fallback is available |
| Firebase | Authentication, Firestore and Storage | Active for the current MVP; PostgreSQL/pgvector remain target infrastructure |

The Phase 1 Orchestrator currently coordinates Style, Outfit and product Recommendation agents. Closet inventory and full Shopping Agent behavior stay behind the same boundaries for later phases rather than being represented as already-complete features.

## API organization

The application currently registers routes through `server/routes.new.ts` and domain route registration functions. New routes should be added to the owning module instead of introducing another server process.

| Route group | Module | Examples |
| --- | --- | --- |
| `/api/auth/*`, `/api/users/*` | User | Profile bootstrap and user preference operations |
| `/api/me/experience/*`, `/api/discover` | Style | Style DNA, preference updates, discovery and feedback controls |
| `/api/marketplace/*`, `/api/seller/*` | Marketplace | Catalog, stores, products, inventory and seller order views |
| `/api/marketplace/orders/*`, `/api/commerce/*` | Orders / Payments | Checkout, order status, cancellations and Stripe webhooks |
| `/api/social/*` | Social | Feed, posts, follows, communities and report review |
| `/api/ai/concierge` | AI Orchestrator | Runs the Phase 1 style, stylist and product-recommendation agents for an authenticated request |
| `/api/generate`, `/api/designs/*`, `/api/ai/design-feedback` | AI / Design Library | Concept generation, design persistence and feedback |
| `/api/admin/*` | Admin | Platform overview, seller verification, product moderation, orders and payouts |

Authenticated API calls carry a Firebase ID token. The server verifies the token and scopes data operations to its UID. Admin access also checks the server-issued `admin` custom claim and the configured platform admin email; client-side route protection is only a usability layer.

## Central AI request flow

### Phase 1 agent topology

The first usable AI Core is a hybrid orchestrator inside the existing TypeScript backend. It coordinates three focused agents and gives them narrow tools instead of direct database access:

| Agent | Phase 1 responsibility | Tool boundary |
| --- | --- | --- |
| Style Intelligence | Interprets the request, occasion and budget alongside permitted Style DNA | `get_user_style_profile` |
| Recommendation | Ranks available Marketplace candidates by style, explicit budget and product attributes | `search_catalog` |
| Fashion Stylist | Explains the suggested direction using only the returned product facts | Receives normalized style signals and catalog matches |

`POST /api/ai/concierge` is the orchestrator entry point. It returns the answer, candidate products, reasons, consent-aware context flags and warnings. The client can send up to eight recent turns as request-scoped session memory; conversation history is not persisted by this endpoint. Payment, order creation, social publishing and message sending are outside agent tools and require their own explicit user flows.

The Shopping Assistant, Trend Research and Social agents remain later-phase modules. AI Core uses deterministic ranking and response fallbacks when no model key is configured; the Fashion Stylist can use the shared text provider when configured. The Fashion Designer already uses the same central provider boundary for concept text/image generation.

1. The client submits a brief and explicit garment, material, color, fit and detail choices.
2. The server loads the user's `style_profiles` record. It includes Style DNA only when `personalization` is enabled and includes previous design ratings only when both `personalization` and `useBehavior` are enabled.
3. The prompt engine combines explicit choices with allowed context and asks for three distinct creative directions. Explicit user choices take priority.
4. When an optional reference image is provided, the server sends it for this request's visual analysis only. The upload is not added to the user's design record.
5. With `OPENAI_API_KEY` configured, the server uses the Responses API for concept descriptions and the image generation API for concept imagery. Image output is written to Firebase Storage; design metadata is written to Firestore.
6. Without provider configuration, the API returns clearly labelled template concepts and local sketch artwork. This is preview mode, not model-generated imagery.
7. The user can save and rate a concept. Ratings are stored separately and are only included in later AI context if behavior-based personalization remains enabled.

Concept outputs are creative references. They do not represent technical patterns, measurements, production files or manufacturing specifications.

## Data ownership and target storage

| Data | Current location | Target location |
| --- | --- | --- |
| Login identity and verified email | Firebase Authentication | Keep Firebase Auth or migrate behind the User module without exposing provider tokens |
| User profile and Style DNA | Firestore (`users`, `style_profiles`) | PostgreSQL user/profile tables |
| Sellers, stores, products and variants | Firestore collections | PostgreSQL relational tables with explicit foreign keys and inventory constraints |
| Orders, seller parts and payment state | Firestore (`market_orders`) | PostgreSQL transactional order and payment tables |
| Posts, follows, likes and reports | Firestore collections | PostgreSQL relational tables; media remains in object storage |
| Design library and AI feedback | Firestore (`design_library`, `ai_design_feedback`) | PostgreSQL metadata and feedback tables |
| Product, post and generated images | Firebase Storage | Object storage with private-by-default access and controlled share URLs |
| Style/product similarity | Not yet implemented with vectors | pgvector embeddings, versioned separately from relational product truth |
| Analytics | Firestore aggregate queries and beta feedback | Analytics warehouse or event store with consent-aware collection and retention |

PostgreSQL should own business transactions and durable relational records. Object storage should own binary media, not database rows. pgvector should index derived embeddings and always resolve candidates back to active, available PostgreSQL records before display or checkout.

## External integrations

- **AI:** OpenAI Responses API and image generation are optional and require a server-side API key. Keep prompts, keys and provider failures behind the AI module.
- **Payments:** Stripe Checkout and Stripe Connect routes exist. Keep webhook verification and order state transitions on the server.
- **Shipping:** The product model has shipping information and checkout has a current fixed shipping charge; there is no carrier API integration yet.
- **Email:** Firebase Auth handles identity flows. A transactional email service for order updates and seller notices is not connected yet.

## Implementation status

| Capability | Status |
| --- | --- |
| React/TypeScript customer app and Express server | Active |
| Firebase Auth and verified-token API middleware | Active |
| Firestore-backed Style DNA, Marketplace, Social, Orders and Design Library paths | Active, subject to configured project and Storage bucket |
| PostgreSQL/Drizzle schema | Present in the repository, but not the active storage adapter for all current routes |
| pgvector | Not configured |
| Stripe checkout, webhook and payout workflow | Implemented; credentials and Connect account setup are required |
| AI concept text/image generation | Integrated behind optional API configuration; template preview is used when AI credentials are absent |
| AI Core orchestrator and three Phase 1 agents | Implemented in TypeScript at `/api/ai/concierge`; model-generated stylist prose is optional and catalog matches are grounded in Marketplace data |
| Image understanding | Optional reference-image path in the AI concept request |
| Shipping carrier and transactional email | Not integrated |
| Consent-aware analytics | Basic operational counts and beta feedback; no complete event pipeline |

## Recommended migration sequence

1. Keep the modular monolith and add module-level validation, API contracts, structured logs and health checks.
2. Choose one durable source of truth for each domain. Migrate active Firestore collections to PostgreSQL with an explicit backfill and reconciliation plan; do not dual-write without idempotency and repair tooling.
3. Preserve Firebase Auth initially while replacing the in-memory storage fallback. Add PostgreSQL transactions for checkout, stock reservations and seller-order state.
4. Move image binaries to a production object-storage policy with size/type validation, retention rules and private access by default.
5. Add pgvector only after product/style embeddings and quality evaluation are defined. Re-rank candidates against current inventory and availability.
6. Add shipping and email providers behind module interfaces, then add consent-aware analytics events and retention limits.
7. Split services only when traffic, scaling or team ownership requires independent deployment. Until then, the module boundaries in this document are the service boundaries.

## Operational configuration

Secrets stay in server-side environment configuration or a managed secret store. Never commit Firebase service-account JSON, OpenAI keys, Stripe keys or webhook secrets. Keep provider keys out of all `VITE_*` variables because those are delivered to the browser.

Current optional AI variables are documented in `.env.example`: `OPENAI_API_KEY`, `OPENAI_DESIGN_MODEL` and `OPENAI_IMAGE_MODEL`. Storage requires a valid Firebase Storage bucket configuration. Payment variables and public callback origin are documented alongside the commerce implementation.
