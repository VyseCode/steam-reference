# Steamforge — Reference Clone

A fictional game-store reference implementation inspired by Steam, built for learning. **Independent reference clone inspired by Steam — not affiliated with or endorsed by Steam or Valve.** All brands, games, people, prices, and artwork are fictional; game art is CSS gradient placeholders and purchases are simulated (integer cents, test cards only).

**Brand:** Steamforge · **Port:** 4013 · **Database:** `steam_ref` (`mongodb://127.0.0.1:27017/steam_ref`)

## Features

### Auth & account
- Register / login / logout with bcryptjs (cost 12) passwords and a `jose` JWT in an httpOnly cookie; `GET /api/auth/me` returns `{user:null}` with 200 when anonymous.
- Profile edit (display name, bio, avatar color hue, privacy public/friends/private) with locked-field rejection.
- Simulated wallet in integer cents: $50 starting credit, test top-ups, wallet checkout.

### Store
- Featured carousel (auto-advance, thumbnails, arrows), Special Offers row, genre/tag filter chips.
- Search with `escapeRegex` (literal `.*` matches nothing), genre/tag/category filters, six sort orders, clamped offset pagination.
- Discount badges with strikethrough prices, free-to-play label, rating badges.
- Game detail: gradient screenshot gallery, about, simulated system requirements, tags, achievements list, price-history sparkline with lowest-ever price, reviews.

### Reviews & achievements
- One review per user/game (upsert), recommend flag, playtime snapshot, helpful-vote toggle with atomic counters, rating % recomputed server-side.
- Achievement list on detail pages; simulated unlocks from the library with rarity percentages.

### Cart & checkout (simulated)
- Cart add/remove with owned/duplicate guards, savings summary.
- Checkout by simulated wallet or test card `4242 4242 4242 4242` (labeled simulated everywhere); orders recorded and library granted server-side.

### Library
- Owned-games grid with playtime, last-played, achievement progress; search, installed-only filter, sort.
- Simulated install/uninstall, play sessions (+minutes, requires installed), achievement unlocks, hide-from-library.

### Wishlist
- Wishlist with price-at-add tracking and a "price dropped" indicator; move-to-cart.

### Community & profile
- Cursor-paginated activity feed from all users; per-game and general discussions with composer.
- Public profiles with stats (games owned, playtime, completion %), rarest-achievement showcase, recent activity; private profiles render a limited view.

## Creative enhancements

1. **Backlog Planner** — status pipeline (want → playing → paused → done) with per-game playtime goals and progress bars; works for owned and wishlisted games. (`/backlog`)
2. **Bundle Builder** — pick games, get a tier-discount quote (3+ games −10%, 5+ −15%, 8+ −25%), save named bundles, check out with the same simulated payment flow. (`/bundles`)
3. **Family Sharing (simulated)** — share an owned game to another username (5 active slots); the borrower receives a shared library copy until revoked. Managed in Settings.
4. **Achievement Showcase** — each public profile pins the user's rarest unlocked achievements with game art and rarity. (`/profile/[username]`)
5. **Seasonal Sale Countdown + Price History** — "Forge Winter Sale" banner with a live countdown on the store home, plus a seeded price-history sparkline and lowest-ever badge on every game detail page.
6. **Price-Drop Watch** — wishlist entries remember the price when added and flag drops against the current effective price. (`/wishlist`)

## Scalability notes

- Modular monolith: thin routes → services (business logic + authorization) → repositories/models. Stateless JWT sessions; no server memory.
- Compound indexes match real queries (feed cursor `{createdAt:-1,_id:-1}`, library `{userId,lastPlayedAt}`, unique `{userId,gameId}` pairs, text index on games).
- Lean projections everywhere, batched `$in` hydration (≤5 queries/request), atomic `$inc` counters for helpful votes and wallet.
- Cursor pagination for the activity feed; clamped offset pagination for store/reviews/discussions; `escapeRegex` + length caps on search.
- Central `{ok, data|error}` envelope; ownership-hiding 404s; event seam (`lib/events.ts#publish`) ready for a realtime gateway.
- Production swaps: real payment/email adapters behind the same service interfaces, object storage for art, Redis rate limiting, Atlas/sharding via `lib/db.ts` only.

## Setup

Prerequisites: Node 20+, local MongoDB on `127.0.0.1:27017`.

```bash
npm install
cp .env.example .env.local   # PORT=4013, MONGODB_URI=mongodb://127.0.0.1:27017/steam_ref, JWT_SECRET>=32 chars
npm run seed                 # idempotent — safe to run twice
npm run dev                  # http://127.0.0.1:4013
# or: npm run build && npm run start
```

## Environment

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | yes | `4013` | Assigned clone port |
| `MONGODB_URI` | yes | `mongodb://127.0.0.1:27017/steam_ref` | Per-clone database |
| `JWT_SECRET` | yes | long random ≥32 chars | Session signing secret |
| `COOKIE_SECURE` | no | `1` | Set Secure flag on the session cookie in production |

## Demo accounts

All seeded accounts use password `Demo1234!` (bcrypt-hashed in DB).

| Email | Username | Role / notes | Try first |
|---|---|---|---|
| `demo@steamforge.test` | demo | Main demo — 8 owned games, wishlist, backlog, saved bundle, cart item | Checkout the seeded cart, then install + play + unlock an achievement |
| `novafox@example.test` | novafox | Community member; receives a family-shared game from demo | Check Library for the shared copy |
| `hushsignal@example.test` | hushsignal | Private-profile demo | View `/profile/hushsignal` signed out — limited view |

Seeded world (fresh DB): 15 users, 22 games, 67 reviews, 70 library items, 5 wishlist items, 4 backlog items, 1 bundle, 1 family share, 8 discussions, 15 activity events.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run seed   # counts printed
npm run seed   # identical counts — idempotence proof
npm run start &  # on port 4013
npm run smoke    # BASE_URL=http://127.0.0.1:4013
```

## API

Envelope: success `{ok:true, data, meta?}`, failure `{ok:false, error:{code, message, details?}}`. Errors: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found/hidden, 409 conflict, 503 DB down.

| Method | Path | Auth | Summary |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create account, set cookie (201) |
| POST | `/api/auth/login` | – | Login, set httpOnly cookie |
| POST | `/api/auth/logout` | – | Clear cookie |
| GET/PATCH | `/api/auth/me` | session | Current user (`{user:null}` anon) / edit profile |
| POST | `/api/auth/wallet/topup` | user | Simulated wallet top-up (cents) |
| GET | `/api/games/featured` | – | Featured games + genre/tag meta |
| GET | `/api/games` | – | Search/filter/sort/paginate (`q, genre, tag, category, sort, page, limit`) |
| GET | `/api/games/[slug]` | optional | Detail + owned/wishlisted/inCart flags |
| GET/POST | `/api/games/[slug]/reviews` | POST: user | List / create-or-update review |
| POST | `/api/reviews/[id]/helpful` | user | Toggle helpful vote |
| GET | `/api/cart` | user | Cart view with totals/savings |
| POST/DELETE | `/api/cart/items` | user | Add / remove (`?gameId=`) |
| POST | `/api/cart/checkout` | user | Simulated checkout → library grant (201) |
| GET | `/api/library` | user | Owned games (`q, installed, sort`) |
| POST | `/api/library/[gameId]/install\|uninstall\|play` | user | Simulated install state / play session |
| GET | `/api/library/[gameId]/achievements` | user | Achievements with unlocked flags |
| POST | `/api/library/[gameId]/achievements/[key]/unlock` | user | Simulated unlock |
| DELETE | `/api/library/[gameId]` | user | Hide from library |
| GET | `/api/wishlist` | user | Wishlist with price-drop flags |
| POST/DELETE | `/api/wishlist/items` | user | Add / remove |
| GET | `/api/community/feed` | – | Cursor-paginated activity (`cursor, limit`) |
| GET/POST | `/api/community/discussions` | POST: user | Discussions, optional `?gameId=` |
| GET | `/api/users/[username]` | optional | Public profile / limited private view |
| GET/POST | `/api/backlog` | user | Backlog list / upsert |
| PATCH/DELETE | `/api/backlog/[id]` | user | Update / remove backlog item |
| GET/POST | `/api/bundles` | user | Saved bundles / create |
| POST | `/api/bundles/quote` | user | Tier-discount quote for game ids |
| POST | `/api/bundles/[id]/checkout` | user | Simulated bundle checkout |
| GET/POST | `/api/family` | user | Shares list / share a game |
| POST | `/api/family/[id]/revoke` | user | Revoke a share |
| GET | `/api/health` | – | `{status:"ok", db:"up"}` |

## Simulation boundary

Real: auth (bcrypt + JWT), authorization, catalog search/filter/pagination, cart/order/library state machines, reviews, backlog, bundles, family-share bookkeeping, activity feed.

Simulated (labeled in UI): payments (wallet balance + test card `4242 4242 4242 4242`, integer cents), installs and play sessions, achievement unlocks, family sharing slots, system requirements, game art (CSS gradients). No real charge, download, or delivery ever occurs. Seams: `lib/domain/cart.ts` checkout, `lib/domain/bundles.ts` checkout, `lib/events.ts#publish`.

## Known limitations

- Logout clears the cookie client-side; the stateless JWT remains technically valid until expiry (no server-side revocation list).
- Activity feed and lists refresh on navigation/actions — no realtime push (polling seam in place).
- Library search filters in memory after a capped 200-row fetch; fine at reference scale.
- Bundle checkout re-quotes ownership at purchase time but prices are frozen at bundle creation.
- No email verification, password reset, or rate limiting (documented production swaps above).
- Game art is gradient placeholders by design — no image assets are shipped.
