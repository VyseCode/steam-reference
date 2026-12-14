import { connectDB } from "../db";
import { Game, type GameDoc } from "../../models";
import { escapeRegex } from "../pagination";
import { effectivePrice, type GameDetail, type GameSummary } from "./types";
import { notFound } from "../errors";
import { iso } from "../serialize";

export function toSummary(g: GameDoc): GameSummary {
  return {
    id: String(g._id), slug: g.slug, title: g.title, developer: g.developer, genre: g.genre,
    tags: g.tags ?? [], priceCents: g.priceCents, discountPct: g.discountPct,
    effectiveCents: effectivePrice(g.priceCents, g.discountPct), hue1: g.hue1, hue2: g.hue2,
    ratingPct: g.ratingPct, reviewCount: g.reviewCount, featured: g.featured, releaseDate: iso(g.releaseDate),
  };
}
export function toDetail(g: GameDoc): GameDetail {
  const hist = (g.priceHistory ?? []).map((p) => ({ date: iso(p.date) ?? "", priceCents: p.priceCents, discountPct: p.discountPct }));
  const lowest = hist.length ? Math.min(...hist.map((p) => effectivePrice(p.priceCents, p.discountPct))) : effectivePrice(g.priceCents, g.discountPct);
  return {
    ...toSummary(g), publisher: g.publisher, categories: g.categories ?? [], about: g.about,
    screenshots: (g.screenshots ?? []).map((s) => ({ label: s.label, hue1: s.hue1, hue2: s.hue2 })),
    achievements: (g.achievements ?? []).map((a) => ({ key: a.key, name: a.name, description: a.description, rarityPct: a.rarityPct })),
    priceHistory: hist,
    systemReq: g.systemReq ?? { os: "", processor: "", memory: "", graphics: "", storage: "" },
    lowestCents: lowest,
  };
}
const SORTS: Record<string, Record<string, 1 | -1>> = {
  price_asc: { priceCents: 1 }, price_desc: { priceCents: -1 }, rating: { ratingPct: -1, reviewCount: -1 },
  release: { releaseDate: -1 }, title: { title: 1 }, discount: { discountPct: -1, ratingPct: -1 },
};
export async function listGames(opts: { q?: string; genre?: string; tag?: string; category?: string; sort: string; page: number; limit: number }) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (opts.q && opts.q.trim().length >= 2) {
    const rx = new RegExp(escapeRegex(opts.q.trim().slice(0, 100)), "i");
    filter.$or = [{ title: rx }, { genre: rx }, { tags: rx }, { developer: rx }];
  }
  if (opts.genre) filter.genre = opts.genre;
  if (opts.tag) filter.tags = opts.tag;
  if (opts.category) filter.categories = opts.category;
  const sort = SORTS[opts.sort] ?? SORTS.rating;
  const [total, docs] = await Promise.all([
    Game.countDocuments(filter),
    Game.find(filter).select("slug title developer genre tags priceCents discountPct hue1 hue2 ratingPct reviewCount featured releaseDate").sort(sort).skip((opts.page - 1) * opts.limit).limit(opts.limit).lean(),
  ]);
  return { items: (docs as unknown as GameDoc[]).map(toSummary), total };
}
export async function getFeatured(limit = 6) {
  await connectDB();
  const docs = await Game.find({ featured: true }).select("slug title developer genre tags priceCents discountPct hue1 hue2 ratingPct reviewCount featured releaseDate").sort({ discountPct: -1, ratingPct: -1 }).limit(Math.min(20, Math.max(1, limit))).lean();
  return (docs as unknown as GameDoc[]).map(toSummary);
}
export async function getGameBySlug(slug: string): Promise<GameDetail> {
  await connectDB();
  const doc = await Game.findOne({ slug }).lean();
  if (!doc) throw notFound("Game not found");
  return toDetail(doc as unknown as GameDoc);
}
export async function getGameById(id: string) {
  await connectDB();
  return Game.findById(id).lean() as Promise<GameDoc | null>;
}
export async function hydrateGames(ids: string[]) {
  await connectDB();
  if (!ids.length) return new Map<string, GameDoc>();
  const docs = await Game.find({ _id: { $in: ids } }).select("slug title genre priceCents discountPct hue1 hue2 achievements").lean();
  const m = new Map<string, GameDoc>();
  for (const d of docs as unknown as GameDoc[]) m.set(String(d._id), d);
  return m;
}
export async function listGenres() {
  await connectDB();
  const genres = await Game.distinct("genre");
  const tags = await Game.distinct("tags");
  return { genres: (genres as string[]).sort(), tags: (tags as string[]).slice(0, 40).sort() };
}
