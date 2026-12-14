# Steamforge — Feature Matrix

Fictional game-store reference inspired by Steam (not affiliated). Port 4013, DB `steam_ref`.
Brand: **Steamforge**. All games, users, prices fictional. Purchases simulated (integer cents, test cards).

Tier: 0 core loop · 1 completeness · 2 depth · 3 polish. Creative rows marked ★.

## Auth & account
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 1 | Register | guest | username+email+password → bcrypt → JWT cookie | POST /api/auth/register | /register | dup email/username 409, weak pw 400, unknown fields 400 | 0 |
| 2 | Login | guest | credentials → JWT httpOnly cookie | POST /api/auth/login | /login | wrong pw 401, generic message | 0 |
| 3 | Logout | user | clear cookie | POST /api/auth/logout | nav menu | reuse cookie after logout → session still valid JWT; client drops it | 0 |
| 4 | Session boot | any | GET /me returns {user:null} 200 when anon | GET /api/auth/me | TopNav | tampered token → null | 0 |
| 5 | Profile edit | user | bio, avatar color, display name | PATCH /api/auth/me | /settings | locked fields 400, empty PATCH 400 | 1 |
| 6 | Privacy setting | user | public/friends/private | PATCH /api/auth/me | /settings | private profile hides library/stats | 1 |
| 7 | Wallet (simulated) | user | balance in cents, test top-up | POST /api/auth/wallet/topup | nav wallet, cart | negative/invalid amount 400 | 1 |
| 8 | Avatar color | user | deterministic hue initials avatar | User.avatarColor | everywhere | — | 3 |

## Store
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 9 | Featured carousel | any | rotate featured games w/ discount | GET /api/games/featured | home hero | empty → hide | 0 |
| 10 | Browse/search | any | q (escapeRegex, ≥2 chars), tag/genre/category filters | GET /api/games | /store | q=".*" literal, clamp limit/page | 0 |
| 11 | Sort | any | price asc/desc, rating, release, title | GET /api/games?sort= | /store | bad sort 400 | 1 |
| 12 | Pagination | any | offset clamped page/limit, total | GET /api/games | /store pager | page>max → empty+total | 1 |
| 13 | Discount badges | any | -% badge, strikethrough price, free label | Game.priceCents/discountPct | cards | 0% → no badge | 0 |
| 14 | Game detail | any | about, screenshots (gradients), sys req, tags | GET /api/games/[slug] | /games/[slug] | unknown slug 404 | 0 |
| 15 | Price history ★ | any | seeded history, sparkline, lowest-ever badge | Game.priceHistory | detail + card | single point | 2 |
| 16 | Seasonal sale countdown ★ | any | countdown to sale end banner | computed client | home/store banner | expired → next sale | 3 |
| 17 | Categories/tags browse | any | chips filter store | GET /api/games meta | home + store | — | 1 |
| 18 | Deals row | any | biggest discounts | GET /api/games?sort=discount | home | — | 1 |

## Reviews & achievements (detail)
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 19 | Review list | any | paginated, helpful counts, playtime | GET /api/games/[slug]/reviews | detail | empty state | 0 |
| 20 | Create/edit review | user | recommend bool + body, one per user/game | POST /api/games/[slug]/reviews | detail form | dup → update (upsert), empty body 400 | 0 |
| 21 | Helpful vote | user | toggle vote, atomic count | POST /api/reviews/[id]/helpful | review card | self-vote allowed once toggle | 1 |
| 22 | Achievement list | any | name/desc/rarity% | Game.achievements | detail | locked vs unlocked for owner | 1 |
| 23 | Rating summary | any | % positive, count | Game denorm recomputed on review write | detail | zero reviews | 1 |

## Cart & checkout (simulated)
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 24 | Cart view | user | items, totals, savings | GET /api/cart | /cart | empty state | 0 |
| 25 | Add/remove item | user | add from store/detail/wishlist | POST/DELETE /api/cart/items | buttons | already owned 409, dup in cart 409 | 0 |
| 26 | Checkout wallet | user | pay from simulated wallet → grant library | POST /api/cart/checkout | /cart | insufficient funds 400 | 0 |
| 27 | Checkout test card | user | test card 4242… labeled simulated | POST /api/cart/checkout | /cart | bad card format 400 | 0 |
| 28 | Order record | user | order w/ items+total, library granted server-side | Order model | confirmation | empty cart 400 | 1 |
| 29 | Bundle checkout ★ | user | tier discount 3+/5+/8+ games | POST /api/bundles/[id]/checkout | /bundles | owned games excluded 409 | 2 |

## Library
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 30 | Owned games grid | user | cover cards, playtime, last played | GET /api/library | /library | empty state CTA to store | 0 |
| 31 | Install/uninstall (sim) | user | toggle installed state | POST /api/library/[id]/install|uninstall | library card | not owned 404 (hiding) | 0 |
| 32 | Play session (sim) | user | +minutes playtime, lastPlayed | POST /api/library/[id]/play | library | not installed → still allowed? require installed 400 | 1 |
| 33 | Achievement unlock (sim) | user | unlock specific achievement, progress % | POST /api/library/[id]/achievements/[key]/unlock | library detail modal | already unlocked 409, unknown key 404 | 1 |
| 34 | Library search/filter | user | q, installed-only, sort recent/playtime/title | GET /api/library | /library | — | 1 |
| 35 | Remove from library | user | hide game (soft) | DELETE /api/library/[id] | library | re-buy possible | 2 |

## Wishlist
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 36 | Wishlist list | user | cards w/ price-at-add, drop indicator ★ | GET /api/wishlist | /wishlist | empty state | 0 |
| 37 | Add/remove | user | toggle from store/detail | POST/DELETE /api/wishlist | heart buttons | owned game 409 | 0 |
| 38 | Move to cart | user | wishlist → cart | POST /api/cart/items (from wishlist UI) | wishlist | dup cart 409 | 1 |

## Community & profile
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 39 | Activity feed | any | cursor-paginated events from all users | GET /api/community/feed | /community | cursor walk no dup/gap | 1 |
| 40 | Discussions per game | user | post in game hub / general | GET/POST /api/community/discussions | /community + detail tab | empty body 400 | 1 |
| 41 | Public profile | any | showcase, stats, recent activity | GET /api/users/[username] | /profile/[name] | private → limited view, unknown 404 | 1 |
| 42 | Achievement showcase ★ | any | rarest unlocked pinned on profile | profile service | profile | none unlocked → empty state | 2 |
| 43 | Recent activity | any | last events per user | profile service | profile | — | 2 |
| 44 | Profile stats | any | games owned, playtime, completion % | profile service | profile | private hides | 2 |

## Creative enhancements ★
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 45 | Backlog planner ★ | user | status pipeline want→playing→paused→done + playtime goal minutes, progress | GET/POST/PATCH/DELETE /api/backlog | /backlog | goal 0 = no goal, not owned allowed (wishlist games) | 2 |
| 46 | Bundle builder ★ | user | pick games, tier discount quote, save, checkout | POST /api/bundles/quote, /api/bundles | /bundles | <3 games no discount tier, owned excluded | 2 |
| 47 | Family sharing (sim) ★ | user | share owned game to username, borrower gets shared library copy, revoke | POST /api/family/share, /api/family/[id]/revoke | library + /settings family | unknown user 404, self-share 400, dup share 409, slot limit 5 | 2 |
| 48 | Price-drop watch ★ | user | wishlist priceAtAdd vs current → "price dropped" badge | wishlist service | /wishlist | price up → neutral | 3 |
| 49 | Sale countdown + sparkline ★ | any | seasonal sale ends countdown; price-history sparkline SVG | client compute + Game.priceHistory | home banner, detail | — | 3 |

## Platform
| # | Feature | Actor | Workflow | Data/API | UI | Edge cases | Tier |
|---|---------|-------|----------|----------|----|------------|------|
| 50 | Health check | any | GET /api/health 200 + db ping | route | — | DB down 503 | 0 |
| 51 | Error envelope | any | {ok:false,error:{code,message,details?}} everywhere | lib/errors | toasts | no stack/secret leakage | 0 |
| 52 | Seed idempotence | dev | seedKey upserts, run twice = no-op | scripts/seed.ts | CLI counts | wrong DB guard | 0 |
| 53 | Responsive/a11y | any | landmarks, focus rings, aria labels, 375px layout | components | all | — | 3 |
