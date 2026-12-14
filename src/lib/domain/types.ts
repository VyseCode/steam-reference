export type PublicUser = {
  id: string; username: string; email: string; displayName: string; bio: string;
  avatarColor: number; privacy: string; walletCents: number; createdAt: string | null;
};
export type GameSummary = {
  id: string; slug: string; title: string; developer: string; genre: string; tags: string[];
  priceCents: number; discountPct: number; effectiveCents: number; hue1: number; hue2: number;
  ratingPct: number; reviewCount: number; featured: boolean; releaseDate: string | null;
};
export type GameDetail = GameSummary & {
  publisher: string; categories: string[]; about: string;
  screenshots: { label: string; hue1: number; hue2: number }[];
  achievements: { key: string; name: string; description: string; rarityPct: number }[];
  priceHistory: { date: string; priceCents: number; discountPct: number }[];
  systemReq: { os: string; processor: string; memory: string; graphics: string; storage: string };
  lowestCents: number;
};
export type ReviewView = {
  id: string; username: string; recommend: boolean; body: string;
  playtimeMinutes: number; helpfulCount: number; createdAt: string | null; mine: boolean; voted: boolean;
};
export type LibraryView = {
  id: string; gameId: string; slug: string; title: string; genre: string; hue1: number; hue2: number;
  installed: boolean; playtimeMinutes: number; lastPlayedAt: string | null;
  unlockedKeys: string[]; achievementTotal: number; source: string;
};
export type CartView = {
  items: { id: string; gameId: string; slug: string; title: string; priceCents: number; discountPct: number; effectiveCents: number; hue1: number; hue2: number }[];
  subtotalCents: number; totalCents: number; savingsCents: number;
};
export type WishlistView = {
  id: string; gameId: string; slug: string; title: string; genre: string; hue1: number; hue2: number;
  priceCents: number; discountPct: number; effectiveCents: number; priceAtAddCents: number; priceDropped: boolean;
};
export function effectivePrice(priceCents: number, discountPct: number): number {
  return Math.round(priceCents * (1 - discountPct / 100));
}
export function bundleDiscountPct(count: number): number {
  if (count >= 8) return 25;
  if (count >= 5) return 15;
  if (count >= 3) return 10;
  return 0;
}
export function avatarHue(username: string): number {
  let h = 0;
  for (let i = 0; i < username.length; i++) h = (h * 31 + username.charCodeAt(i)) % 360;
  return h;
}
