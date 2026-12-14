# Steamforge — UI Anatomy (Steam-inspired, fictional brand)

Reference studied: Steam web store + library client (dark blue-grey). Fictional brand "Steamforge",
geometric SVG mark, no copied logos/art. Game art = CSS gradient placeholders with title typography.

## Layout anatomy
- **Global header (56px, dark navy #171a21-family tokens):** logo left, STORE / LIBRARY / COMMUNITY /
  profile-name nav (uppercase, letter-spaced), right: wallet balance pill, cart icon w/ count badge,
  avatar menu (Profile, Backlog, Bundles, Settings, Logout). Sticky.
- **Store sub-nav (40px, blue gradient bar):** Your Store · New & Noteworthy · Categories · Points Shop
  (→ Backlog/Bundles creative links) + search box right (dark inset input).
- **Home:** featured carousel (large gradient hero, thumbnails right rail, auto-advance 6s, arrows),
  "Special Offers" card row (discount badges green), "Browse by category" chips, trending table rows.
- **Store browse:** left filter rail (categories/tags/price) collapses on mobile; main grid/list of
  capsule cards (title, tags, discount badge, price), sort select + pagination footer.
- **Game detail:** breadcrumb, title, two-column: left screenshots gradient gallery + About + sys req;
  right capsule art, release/dev/pub, tags pills, price block, Add to Cart / Wishlist / Buy Now,
  achievements grid, price-history sparkline, reviews list + write form, discussion tab link.
- **Library:** left game list rail (search, installed filter) + main grid of cover cards with
  playtime/last-played, Install/Play buttons, achievement progress bar; detail modal for achievements.
- **Cart:** line items w/ thumbnails, savings summary, wallet vs test-card payment radio, checkout btn.
- **Community:** activity feed cards (avatar, text, game link, time), discussion threads list + composer.
- **Profile:** banner gradient by avatar hue, avatar, name, bio, stats row, showcase rarest achievements,
  recent activity, owned games strip. Private → limited card.
- **Footer:** dark, fictional links (all functional routes), disclaimer line.

## Dimensions & density
- Content max-width 1200px centered; page padding 24px desktop / 16px mobile.
- Header 56px; sub-nav 40px; capsule cards ~300px wide, 4px radius; rows 44px.
- Spacing scale 4px base: 4/8/12/16/20/24/32. Density: compact rows, comfortable cards.

## Typography
- System sans stack (Segoe UI/Inter-like): 12 micro-labels uppercase, 13 body-small, 14 body,
  16 headings-sm, 20 page titles, 28 hero. Weights 400/500/600/700. Letter-spacing on nav uppercase.

## Color tokens (dark-native, :root dark)
- bg-app deep blue-grey; bg-header darker navy; bg-panel raised; bg-hover one step lighter;
  bg-active accent-tinted; text-primary near-white blue-grey; text-secondary muted; text-muted dimmer;
  border-subtle white-alpha; accent Steam-like blue (#66c0f4 family → token --accent);
  success/discount green (#a4d007 family → --discount); danger red token.
- Separation by lightness steps + subtle borders, minimal shadows (menus/modals only).

## Icons
Inline SVG 24px grid, stroke 1.8, currentColor. No emoji as UI icons. Sizes 16 inline / 20 nav / 24 header.

## Motion
120–200ms ease-out opacity/transform/background; carousel crossfade; hover one token step;
prefers-reduced-motion collapses to fade. Focus-visible 2px accent ring everywhere.

## Responsive
≥1024 full; 768–1023 filter rail collapses to top chips; <768 single column, nav scrolls horizontally,
touch targets ≥40px, no horizontal scroll.
