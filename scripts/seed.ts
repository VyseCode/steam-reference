import { loadLocalEnv } from "../src/lib/load-env";
loadLocalEnv();
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { ActivityEvent, BacklogItem, Bundle, CartItem, DiscussionPost, FamilyShare, Game, HelpfulVote, LibraryItem, Review, User, WishlistItem } from "../src/models";
import { hashPassword } from "../src/lib/auth";
import { avatarHue, bundleDiscountPct, effectivePrice } from "../src/lib/domain/types";

// Deterministic PRNG (mulberry32, seed 42)
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const daysAgo = (d: number) => new Date(Date.now() - d * 86400000);

type GameSeed = {
  slug: string; title: string; developer: string; publisher: string; genre: string;
  priceCents: number; discountPct: number; releaseDaysAgo: number; hue1: number; hue2: number;
  featured?: boolean; tags: string[]; about: string;
};
const GAMES: GameSeed[] = [
  { slug: "starfall-odyssey", title: "Starfall Odyssey", developer: "Northlight Interactive", publisher: "Northlight", genre: "RPG", priceCents: 5999, discountPct: 40, releaseDaysAgo: 400, hue1: 222, hue2: 278, featured: true, tags: ["Space", "Story Rich", "Exploration", "Choices Matter"], about: "Chart a course through a shattered star system in this choice-driven space RPG. Negotiate with drifting guilds, salvage derelict fleets, and decide which worlds burn and which endure. Every jump rewrites the map — and the politics — of the Rim." },
  { slug: "neon-drift-racing", title: "Neon Drift Racing", developer: "Voltline Studios", publisher: "Voltline", genre: "Racing", priceCents: 2999, discountPct: 50, releaseDaysAgo: 260, hue1: 315, hue2: 190, featured: true, tags: ["Arcade", "Synthwave", "Multiplayer", "Drifting"], about: "Slide through rain-slick megacity circuits at 300 km/h. Chain drifts to charge your nitro, tune your ride between heats, and outrun rival crews in ranked online seasons." },
  { slug: "emberfall-tactics", title: "Emberfall Tactics", developer: "Cinderworks", publisher: "Cinderworks", genre: "Strategy", priceCents: 3999, discountPct: 25, releaseDaysAgo: 520, hue1: 18, hue2: 42, tags: ["Turn-Based", "Tactics", "Fantasy", "Grid-Based"], about: "Command the last ember-knights in a grid-based tactics campaign. Terrain, morale and weather shape every skirmish across 40 hand-crafted maps." },
  { slug: "the-quiet-harbor", title: "The Quiet Harbor", developer: "Mosslight Games", publisher: "Mosslight", genre: "Indie", priceCents: 1999, discountPct: 0, releaseDaysAgo: 180, hue1: 175, hue2: 205, tags: ["Atmospheric", "Story Rich", "Walking Simulator", "Relaxing"], about: "A slow, gentle story about returning to a fishing village that time forgot. Mend nets, share tea, and listen to what the tide brings in." },
  { slug: "voidborn-legends", title: "Voidborn Legends", developer: "Umbral Forge", publisher: "Umbral Forge", genre: "Action RPG", priceCents: 4999, discountPct: 60, releaseDaysAgo: 610, hue1: 262, hue2: 318, featured: true, tags: ["Souls-like", "Dark Fantasy", "Challenging", "Boss Rush"], about: "Forge your legend in a collapsing void-realm. Brutal boss encounters, deep build crafting, and a world that remembers every death." },
  { slug: "pixel-farm-tycoon", title: "Pixel Farm Tycoon", developer: "Sunpatch Co.", publisher: "Sunpatch", genre: "Simulation", priceCents: 2499, discountPct: 20, releaseDaysAgo: 340, hue1: 95, hue2: 45, tags: ["Farming Sim", "Management", "Cozy", "Pixel Graphics"], about: "Grow crops, raise chocobos—er, chocobo-adjacent birds—and build a farming empire one pixel at a time. Hire helpers, automate harvests, win the county fair." },
  { slug: "hollow-signal", title: "Hollow Signal", developer: "Static Bloom", publisher: "Static Bloom", genre: "Horror", priceCents: 3499, discountPct: 33, releaseDaysAgo: 150, hue1: 200, hue2: 150, tags: ["Psychological Horror", "Atmospheric", "Story Rich", "First-Person"], about: "A late-night radio host receives calls from listeners who should not exist. Tune in, stay calm, and do not answer the last caller." },
  { slug: "mech-arena-forge", title: "Mech Arena Forge", developer: "Ironpetal Works", publisher: "Ironpetal", genre: "Action", priceCents: 0, discountPct: 0, releaseDaysAgo: 90, hue1: 205, hue2: 25, featured: true, tags: ["Free to Play", "Mechs", "PvP", "Customization"], about: "Build your war machine bolt by bolt, then clash in 6v6 arena brawls. Free to play — every part is earnable through play." },
  { slug: "cartographers-guild", title: "Cartographers' Guild", developer: "Inkwell & Pine", publisher: "Inkwell & Pine", genre: "Puzzle", priceCents: 1499, discountPct: 10, releaseDaysAgo: 290, hue1: 38, hue2: 160, tags: ["Puzzle", "Hand-drawn", "Relaxing", "Exploration"], about: "Draw maps of uncharted islands by hand. Place rivers, forests and dragon-haunted peaks, then watch your charts come alive." },
  { slug: "dragonbound-realms", title: "Dragonbound Realms", developer: "Wyrmspire", publisher: "Wyrmspire", genre: "RPG", priceCents: 6999, discountPct: 15, releaseDaysAgo: 720, hue1: 350, hue2: 28, featured: true, tags: ["Dragons", "Open World", "Story Rich", "Fantasy"], about: "Bond with a dragon and soar over a continent of warring kingdoms. Your mount grows with you — in power, in stubbornness, and in appetite for gold." },
  { slug: "turbo-noodle-delivery", title: "Turbo Noodle Delivery", developer: "Brothworks", publisher: "Brothworks", genre: "Indie", priceCents: 999, discountPct: 70, releaseDaysAgo: 210, hue1: 28, hue2: 340, tags: ["Arcade", "Comedy", "Time Trial", "Casual"], about: "Deliver piping-hot noodles across a vertical city on a rocket scooter. Physics chaos, tight timers, and broth physics you did not know you needed." },
  { slug: "ironwood-chronicles", title: "Ironwood Chronicles", developer: "Rootbound Studio", publisher: "Rootbound", genre: "RPG", priceCents: 4499, discountPct: 50, releaseDaysAgo: 480, hue1: 140, hue2: 85, tags: ["Fantasy", "Turn-Based Combat", "Story Rich", "Choices Matter"], about: "An ancient forest is waking, and it remembers every axe. Lead a band of wardens through a branching tale of bargains with the old powers." },
  { slug: "shadow-circuit", title: "Shadow Circuit", developer: "Voltline Studios", publisher: "Voltline", genre: "Action", priceCents: 3999, discountPct: 75, releaseDaysAgo: 365, hue1: 285, hue2: 200, featured: true, tags: ["Stealth", "Cyberpunk", "Fast-Paced", "Singleplayer"], about: "A courier for hire in a city that runs on secrets. Chain parkour, hacks and takedowns through neon districts in this lightning-fast stealth-action game." },
  { slug: "garden-of-echoes", title: "Garden of Echoes", developer: "Mosslight Games", publisher: "Mosslight", genre: "Indie", priceCents: 1699, discountPct: 0, releaseDaysAgo: 130, hue1: 150, hue2: 95, tags: ["Atmospheric", "Puzzle", "Relaxing", "Hand-drawn"], about: "Tend a garden where plants grow from memories. Water the past, prune the future, and bloom something new." },
  { slug: "starforge-commander", title: "Starforge Commander", developer: "Northlight Interactive", publisher: "Northlight", genre: "Strategy", priceCents: 5499, discountPct: 30, releaseDaysAgo: 560, hue1: 230, hue2: 190, tags: ["Grand Strategy", "Space", "Management", "4X"], about: "Forge a star empire from a single colony ship. Diplomacy, fleets and forbidden technologies — the galaxy is yours to command." },
  { slug: "midnight-bakery", title: "Midnight Bakery", developer: "Sunpatch Co.", publisher: "Sunpatch", genre: "Simulation", priceCents: 1299, discountPct: 40, releaseDaysAgo: 240, hue1: 320, hue2: 35, tags: ["Cooking", "Management", "Cozy", "Casual"], about: "Run a bakery that only opens at midnight for insomniacs, night-shift workers and one very punctual ghost. Perfect your sourdough; keep the ghost happy." },
  { slug: "crypt-of-the-ninth-king", title: "Crypt of the Ninth King", developer: "Umbral Forge", publisher: "Umbral Forge", genre: "Action", priceCents: 2799, discountPct: 20, releaseDaysAgo: 310, hue1: 45, hue2: 260, tags: ["Roguelike", "Dungeon Crawler", "Challenging", "Pixel Graphics"], about: "Descend a procedurally-shifting crypt beneath a drowned kingdom. Nine kings died here. The tenth throne is still warm." },
  { slug: "orbital-decay", title: "Orbital Decay", developer: "Static Bloom", publisher: "Static Bloom", genre: "Horror", priceCents: 3199, discountPct: 45, releaseDaysAgo: 200, hue1: 210, hue2: 280, tags: ["Sci-fi Horror", "Survival", "Atmospheric", "First-Person"], about: "Aboard a decaying station, oxygen is a currency and every shadow is a debt. Manage systems, ration power, and keep the lights on — something is using them." },
  { slug: "kingdom-of-paper", title: "Kingdom of Paper", developer: "Inkwell & Pine", publisher: "Inkwell & Pine", genre: "Strategy", priceCents: 2299, discountPct: 0, releaseDaysAgo: 440, hue1: 50, hue2: 200, tags: ["Deckbuilding", "Strategy", "Hand-drawn", "Turn-Based"], about: "Rule a kingdom built from folded paper and bold decrees. Draft edicts, fold armies, and try not to crease the realm." },
  { slug: "blaze-knights", title: "Blaze Knights", developer: "Cinderworks", publisher: "Cinderworks", genre: "Action", priceCents: 1999, discountPct: 55, releaseDaysAgo: 170, hue1: 15, hue2: 330, tags: ["Hack and Slash", "Fast-Paced", "Co-op", "Fantasy"], about: "Joust through burning skies in this co-op hack-and-slash. Lance charges, shield bashes, and dragonfire finishers for up to four knights." },
  { slug: "deep-current", title: "Deep Current", developer: "Tidepool Soft", publisher: "Tidepool", genre: "Indie", priceCents: 1799, discountPct: 25, releaseDaysAgo: 280, hue1: 195, hue2: 160, tags: ["Adventure", "Underwater", "Atmospheric", "Exploration"], about: "Pilot a bathyscaphe through a luminous trench. Catalog strange life, dodge pressure storms, and find what sank the Meridian." },
  { slug: "grand-circuit-2088", title: "Grand Circuit 2088", developer: "Voltline Studios", publisher: "Voltline", genre: "Racing", priceCents: 5999, discountPct: 10, releaseDaysAgo: 60, hue1: 190, hue2: 300, tags: ["Simulation", "Racing", "Multiplayer", "Customization"], about: "The definitive simcade racer of 2088: magnetic tracks, weather systems, and a career mode spanning forty years of motorsport." },
];

const ACH_POOL: { key: string; name: string; description: string; rarityPct: number }[] = [
  { key: "first-steps", name: "First Steps", description: "Begin the journey.", rarityPct: 92 },
  { key: "getting-warmer", name: "Getting Warmer", description: "Reach the second chapter.", rarityPct: 64 },
  { key: "halfway-there", name: "Halfway There", description: "Complete half of the campaign.", rarityPct: 41 },
  { key: "completionist", name: "Completionist", description: "Finish the main story.", rarityPct: 18 },
  { key: "secret-keeper", name: "Secret Keeper", description: "Discover a hidden ending.", rarityPct: 6 },
  { key: "flawless", name: "Flawless", description: "Clear a challenge without taking damage.", rarityPct: 11 },
  { key: "marathon", name: "Marathon", description: "Play for 10 hours total.", rarityPct: 23 },
  { key: "treasure-hunter", name: "Treasure Hunter", description: "Find 25 hidden collectibles.", rarityPct: 14 },
];
const REVIEW_BODIES = [
  "Exactly the kind of game I keep coming back to. The loop is simple to learn and quietly deep, and the art direction carries every scene.",
  "Strong recommend. Performance is solid, the soundtrack is superb, and the final act lands beautifully.",
  "Good bones, a few rough edges. Worth it on sale — the core systems are genuinely fun once they click.",
  "I went in skeptical and stayed up far too late. Clever design throughout, zero filler.",
  "Not perfect, but the highs are very high. The community guides helped a lot for the trickier systems.",
  "A calm, confident game that respects your time. Short, sweet, and memorable.",
  "The difficulty curve spikes in the middle, but pushing through is worth it. Would absolutely play a sequel.",
  "Charming from start to finish. My only complaint is that I finished it.",
  "Technical issues on my rig aside, this is a gem. Patch support has been excellent since launch.",
  "Recommended for genre fans. The systems interlock in ways that reward experimentation.",
  "I wanted to love it more than I did. Still an easy recommend at this price.",
  "Instant classic energy. Every session ends with 'one more run'.",
];
const USERS: { username: string; email: string; displayName: string; bio: string; privacy?: string; walletCents: number }[] = [
  { username: "demo", email: "demo@steamforge.test", displayName: "Demo Player", bio: "Reference account — try the store, library, backlog and bundles.", walletCents: 5000 },
  { username: "novafox", email: "novafox@example.test", displayName: "Nova Fox", bio: "RPG completionist. Currently deep in Starfall Odyssey.", walletCents: 3200 },
  { username: "pixelbard", email: "pixelbard@example.test", displayName: "Pixel Bard", bio: "Indie games and cozy sims. Reviews everything I finish.", walletCents: 1800 },
  { username: "quietforge", email: "quietforge@example.test", displayName: "Quiet Forge", bio: "Strategy nerd. Emberfall Tactics ladder regular.", walletCents: 6400 },
  { username: "glitchwitch", email: "glitchwitch@example.test", displayName: "Glitch Witch", bio: "Speedrunner and bug hunter. Neon Drift champion.", walletCents: 900 },
  { username: "mossandbone", email: "mossandbone@example.test", displayName: "Moss & Bone", bio: "Horror streams every Friday. Hollow Signal broke me.", walletCents: 2750 },
  { username: "captainloop", email: "captainloop@example.test", displayName: "Captain Loop", bio: "Roguelike enjoyer. One more run, always.", walletCents: 4100 },
  { username: "fernweh", email: "fernweh@example.test", displayName: "Fernweh", bio: "Slow games, long walks, quiet harbors.", walletCents: 1500 },
  { username: "octetdrift", email: "octetdrift@example.test", displayName: "Octet Drift", bio: "Racing sims and synthwave playlists.", walletCents: 5300 },
  { username: "sableworks", email: "sableworks@example.test", displayName: "Sable Works", bio: "Achievement hunter. 100% or nothing.", walletCents: 2200 },
  { username: "runebound", email: "runebound@example.test", displayName: "Runebound", bio: "Dark fantasy devotee. Voidborn Legends, day one.", walletCents: 3800 },
  { username: "tidecaller", email: "tidecaller@example.test", displayName: "Tidecaller", bio: "Deep Current diver. Ocean sounds, ocean games.", walletCents: 2600 },
  { username: "vesperline", email: "vesperline@example.test", displayName: "Vesper Line", bio: "Night-shift baker, midnight gamer.", walletCents: 1100 },
  { username: "ironpetal", email: "ironpetal@example.test", displayName: "Iron Petal", bio: "Mech Arena Forge clan lead.", walletCents: 4700 },
  { username: "hushsignal", email: "hushsignal@example.test", displayName: "Hush Signal", bio: "Private profile demo account.", privacy: "private", walletCents: 700 },
];

async function upsertBySeedKey(model: mongoose.Model<never>, seedKey: string, doc: Record<string, unknown>) {
  await (model as unknown as mongoose.Model<Record<string, unknown>>).updateOne({ seedKey }, { $setOnInsert: doc }, { upsert: true });
}
async function findBySeedKey(model: mongoose.Model<never>, seedKey: string) {
  return (model as unknown as mongoose.Model<Record<string, unknown>>).findOne({ seedKey }).lean() as Promise<{ _id: mongoose.Types.ObjectId } | null>;
}

async function main() {
  await connectDB();
  const dbName = mongoose.connection.db?.databaseName ?? "";
  if (!dbName.endsWith("_ref") || process.env.NODE_ENV === "production") {
    throw new Error(`Refusing to seed unexpected database: ${dbName}`);
  }
  const passwordHash = await hashPassword("Demo1234!");

  // Users
  for (const u of USERS) {
    await upsertBySeedKey(User as never, `user:${u.username}`, {
      seedKey: `user:${u.username}`, username: u.username, email: u.email, passwordHash,
      displayName: u.displayName, bio: u.bio, avatarColor: avatarHue(u.username),
      privacy: u.privacy ?? "public", walletCents: u.walletCents,
    });
  }
  const userId = new Map<string, mongoose.Types.ObjectId>();
  for (const u of USERS) {
    const doc = await findBySeedKey(User as never, `user:${u.username}`);
    if (doc) userId.set(u.username, doc._id);
  }

  // Games
  for (const g of GAMES) {
    const ach = ACH_POOL.slice(0, 5 + Math.floor(rand() * 3));
    const history: { date: Date; priceCents: number; discountPct: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const disc = i === 0 ? g.discountPct : Math.max(0, Math.min(80, g.discountPct + Math.round((rand() - 0.5) * 40)));
      history.push({ date: daysAgo(i * 25 + Math.floor(rand() * 10)), priceCents: g.priceCents, discountPct: disc });
    }
    history.sort((a, b) => a.date.getTime() - b.date.getTime());
    const screenshots = [0, 1, 2, 3].map((i) => ({ label: `${g.title} — Scene ${i + 1}`, hue1: (g.hue1 + i * 18) % 360, hue2: (g.hue2 + i * 24) % 360 }));
    await upsertBySeedKey(Game as never, `game:${g.slug}`, {
      seedKey: `game:${g.slug}`, slug: g.slug, title: g.title, developer: g.developer, publisher: g.publisher,
      releaseDate: daysAgo(g.releaseDaysAgo), priceCents: g.priceCents, discountPct: g.discountPct,
      genre: g.genre, tags: g.tags, categories: [g.genre, ...g.tags.slice(0, 2)], about: g.about,
      hue1: g.hue1, hue2: g.hue2, featured: !!g.featured, ratingPct: 0, reviewCount: 0,
      screenshots, achievements: ach, priceHistory: history,
      systemReq: { os: "Windows 10 64-bit", processor: "Quad-core 3.0 GHz", memory: "8 GB RAM", graphics: "GTX 1060 / RX 580", storage: "18 GB available space" },
    });
  }
  const gameId = new Map<string, mongoose.Types.ObjectId>();
  const gameBySlug = new Map<string, (typeof GAMES)[number]>();
  for (const g of GAMES) {
    const doc = await findBySeedKey(Game as never, `game:${g.slug}`);
    if (doc) { gameId.set(g.slug, doc._id); gameBySlug.set(g.slug, g); }
  }

  // Reviews (2-4 per game) + rating recompute
  const usernames = USERS.map((u) => u.username).filter((n) => n !== "hushsignal");
  for (const g of GAMES) {
    const gid = gameId.get(g.slug)!;
    const reviewers = [...usernames].sort(() => rand() - 0.5).slice(0, 2 + Math.floor(rand() * 3));
    for (const uname of reviewers) {
      const recommend = rand() > 0.18;
      await upsertBySeedKey(Review as never, `review:${g.slug}:${uname}`, {
        seedKey: `review:${g.slug}:${uname}`, userId: userId.get(uname), gameId: gid, username: uname,
        recommend, body: pick(REVIEW_BODIES), playtimeMinutes: 60 + Math.floor(rand() * 2400),
        helpfulCount: Math.floor(rand() * 40),
      });
    }
    const total = await Review.countDocuments({ gameId: gid });
    const pos = await Review.countDocuments({ gameId: gid, recommend: true });
    await Game.updateOne({ _id: gid }, { $set: { ratingPct: total ? Math.round((pos / total) * 100) : 0, reviewCount: total } });
  }

  // Helpful votes (a few)
  const someReviews = await Review.find({}).limit(10).lean() as unknown as { _id: mongoose.Types.ObjectId; userId: mongoose.Types.ObjectId }[];
  for (const r of someReviews) {
    const voter = pick(usernames);
    if (String(userId.get(voter)) === String(r.userId)) continue;
    await HelpfulVote.updateOne({ userId: userId.get(voter), reviewId: r._id }, { $setOnInsert: { userId: userId.get(voter), reviewId: r._id } }, { upsert: true });
  }

  // Library: demo partial + others subsets
  async function grant(username: string, slug: string, opts: { installed?: boolean; playtime?: number; ach?: string[]; source?: string; daysAgoPlayed?: number }) {
    const uid = userId.get(username)!; const gid = gameId.get(slug)!;
    const existing = await LibraryItem.findOne({ userId: uid, gameId: gid }).lean();
    if (existing) return;
    await LibraryItem.create({
      userId: uid, gameId: gid, installed: opts.installed ?? false, playtimeMinutes: opts.playtime ?? 0,
      lastPlayedAt: opts.daysAgoPlayed !== undefined ? daysAgo(opts.daysAgoPlayed) : null,
      unlockedAchievements: (opts.ach ?? []).map((k) => ({ key: k, unlockedAt: daysAgo(3) })),
      source: (opts.source ?? "seed") as "purchase" | "family" | "seed",
    });
  }
  await grant("demo", "starfall-odyssey", { installed: true, playtime: 2450, ach: ["first-steps", "getting-warmer", "halfway-there"], daysAgoPlayed: 1 });
  await grant("demo", "neon-drift-racing", { installed: true, playtime: 890, ach: ["first-steps"], daysAgoPlayed: 2 });
  await grant("demo", "the-quiet-harbor", { installed: false, playtime: 120, daysAgoPlayed: 20 });
  await grant("demo", "voidborn-legends", { installed: true, playtime: 3120, ach: ["first-steps", "getting-warmer", "flawless", "marathon"], daysAgoPlayed: 0 });
  await grant("demo", "pixel-farm-tycoon", { installed: true, playtime: 640, ach: ["first-steps", "getting-warmer"], daysAgoPlayed: 4 });
  await grant("demo", "hollow-signal", { installed: false, playtime: 45, daysAgoPlayed: 30 });
  await grant("demo", "turbo-noodle-delivery", { installed: true, playtime: 210, ach: ["first-steps"], daysAgoPlayed: 6 });
  await grant("demo", "garden-of-echoes", { installed: true, playtime: 380, ach: ["first-steps", "getting-warmer"], daysAgoPlayed: 3 });
  for (const uname of usernames) {
    if (uname === "demo") continue;
    const owned = [...gameId.keys()].sort(() => rand() - 0.5).slice(0, 3 + Math.floor(rand() * 4));
    for (const slug of owned) {
      await grant(uname, slug, { installed: rand() > 0.4, playtime: Math.floor(rand() * 2000), ach: rand() > 0.5 ? ["first-steps"] : [], daysAgoPlayed: Math.floor(rand() * 25) });
    }
  }
  // hushsignal (private demo) owns a couple games
  await grant("hushsignal", "shadow-circuit", { installed: true, playtime: 500, daysAgoPlayed: 2 });
  await grant("hushsignal", "mech-arena-forge", { installed: true, playtime: 150, daysAgoPlayed: 5 });

  // Wishlist for demo (one price-dropped)
  async function wish(username: string, slug: string, priceAtAddCents: number) {
    const uid = userId.get(username)!; const gid = gameId.get(slug)!;
    await WishlistItem.updateOne({ userId: uid, gameId: gid }, { $setOnInsert: { userId: uid, gameId: gid, priceAtAddCents } }, { upsert: true });
  }
  await wish("demo", "dragonbound-realms", 6999);
  await wish("demo", "shadow-circuit", 3999);
  await wish("demo", "ironwood-chronicles", effectivePrice(4499, 50));
  await wish("novafox", "voidborn-legends", 4999);
  await wish("pixelbard", "deep-current", 1799);

  // Cart for demo
  await CartItem.updateOne(
    { userId: userId.get("demo"), gameId: gameId.get("cartographers-guild") },
    { $setOnInsert: { userId: userId.get("demo"), gameId: gameId.get("cartographers-guild") } },
    { upsert: true },
  );

  // Backlog for demo
  async function backlog(slug: string, status: string, goalMinutes: number, note: string) {
    await BacklogItem.updateOne(
      { userId: userId.get("demo"), gameId: gameId.get(slug) },
      { $setOnInsert: { userId: userId.get("demo"), gameId: gameId.get(slug), status, goalMinutes, note } },
      { upsert: true },
    );
  }
  await backlog("starfall-odyssey", "playing", 3000, "Finish the Rim arc before the sale ends.");
  await backlog("dragonbound-realms", "want", 2400, "Weekend dragon flights.");
  await backlog("hollow-signal", "paused", 600, "Paused at the lighthouse chapter.");
  await backlog("voidborn-legends", "done", 2000, "All bosses down. Flawless run still pending.");

  // Saved bundle for demo
  const bundleGames = ["ironwood-chronicles", "blaze-knights", "deep-current"];
  const bundleIds = bundleGames.map((s) => gameId.get(s)!);
  const subtotal = bundleGames.reduce((s, slug) => { const g = gameBySlug.get(slug)!; return s + effectivePrice(g.priceCents, g.discountPct); }, 0);
  const pct = bundleDiscountPct(bundleGames.length);
  const total = subtotal - Math.round(subtotal * pct / 100);
  const existingBundle = await Bundle.findOne({ userId: userId.get("demo"), name: "Weekend Forge Pack" }).lean();
  if (!existingBundle) {
    await Bundle.create({ userId: userId.get("demo"), name: "Weekend Forge Pack", gameIds: bundleIds, subtotalCents: subtotal, discountPct: pct, totalCents: total });
  }

  // Family share: demo -> novafox (the-quiet-harbor)
  const shareExisting = await FamilyShare.findOne({ ownerId: userId.get("demo"), borrowerId: userId.get("novafox"), gameId: gameId.get("the-quiet-harbor") }).lean();
  if (!shareExisting) {
    await FamilyShare.create({ ownerId: userId.get("demo"), borrowerId: userId.get("novafox"), gameId: gameId.get("the-quiet-harbor"), status: "active" });
    await LibraryItem.updateOne(
      { userId: userId.get("novafox"), gameId: gameId.get("the-quiet-harbor") },
      { $setOnInsert: { userId: userId.get("novafox"), gameId: gameId.get("the-quiet-harbor"), source: "family", sharedFromUserId: userId.get("demo") } },
      { upsert: true },
    );
  }

  // Discussions
  const DISCUSSIONS: { user: string; game?: string; title: string; body: string }[] = [
    { user: "novafox", game: "starfall-odyssey", title: "Best Rim faction to side with?", body: "I went with the Drifting Guild on my first run and the late-game politics got spicy. Curious what others picked — no spoilers past chapter 3 please." },
    { user: "glitchwitch", game: "neon-drift-racing", title: "Drift chaining guide (beginner friendly)", body: "Chain drifts through corners to bank nitro instead of burning it on straights. Full breakdown with controller settings inside." },
    { user: "quietforge", game: "emberfall-tactics", title: "Emberfall ladder — week 12 meta", body: "Ash knights are everywhere this week. Terrain control beats raw damage almost every time on the canal maps." },
    { user: "mossandbone", game: "hollow-signal", title: "That last caller… (spoilers)", body: "Finished Hollow Signal last night and I am still thinking about the final broadcast. The sound design deserves an award." },
    { user: "captainloop", game: "crypt-of-the-ninth-king", title: "Seed sharing thread", body: "Post your favorite crypt seeds here. Found a ninth-floor layout with three treasure rooms yesterday." },
    { user: "fernweh", title: "Slow games Sunday — recommendations?", body: "Looking for more gentle games like The Quiet Harbor. What are you playing slowly this weekend?" },
    { user: "sableworks", game: "voidborn-legends", title: "Flawless achievement — route discussion", body: "Mapped a route for the Flawless unlock that avoids the worst RNG. Happy to share notes if people are hunting it." },
    { user: "vesperline", game: "midnight-bakery", title: "The ghost's favorite order?", body: "The midnight ghost keeps ordering the same thing. I think there is a story hiding in the order pattern." },
  ];
  for (let i = 0; i < DISCUSSIONS.length; i++) {
    const d = DISCUSSIONS[i];
    await upsertBySeedKey(DiscussionPost as never, `discussion:${i}`, {
      seedKey: `discussion:${i}`, userId: userId.get(d.user), username: d.user, title: d.title, body: d.body,
      gameId: d.game ? gameId.get(d.game) : null, gameTitle: d.game ? gameBySlug.get(d.game)?.title ?? "" : "",
    });
  }

  // Activity feed (backdated)
  const ACT_TEMPLATES: { user: string; type: string; text: (g: string) => string; game?: string }[] = [
    { user: "novafox", type: "achievement", text: (g) => `Unlocked "Halfway There" in ${g} (simulated)`, game: "starfall-odyssey" },
    { user: "glitchwitch", type: "play", text: (g) => `Played ${g} for 95m (simulated)`, game: "neon-drift-racing" },
    { user: "quietforge", type: "purchase", text: (g) => `Purchased ${g} (simulated)`, game: "emberfall-tactics" },
    { user: "mossandbone", type: "review", text: (g) => `Recommended ${g}`, game: "hollow-signal" },
    { user: "captainloop", type: "play", text: (g) => `Played ${g} for 140m (simulated)`, game: "crypt-of-the-ninth-king" },
    { user: "demo", type: "achievement", text: (g) => `Unlocked "Flawless" in ${g} (simulated)`, game: "voidborn-legends" },
    { user: "demo", type: "backlog", text: (g) => `Backlog: ${g} → playing (goal 3000m)`, game: "starfall-odyssey" },
    { user: "pixelbard", type: "review", text: (g) => `Recommended ${g}`, game: "the-quiet-harbor" },
    { user: "octetdrift", type: "play", text: (g) => `Played ${g} for 60m (simulated)`, game: "grand-circuit-2088" },
    { user: "runebound", type: "achievement", text: (g) => `Unlocked "Completionist" in ${g} (simulated)`, game: "voidborn-legends" },
    { user: "tidecaller", type: "purchase", text: (g) => `Purchased ${g} (simulated)`, game: "deep-current" },
    { user: "vesperline", type: "play", text: (g) => `Played ${g} for 45m (simulated)`, game: "midnight-bakery" },
    { user: "ironpetal", type: "install", text: (g) => `Installed ${g} (simulated)`, game: "mech-arena-forge" },
    { user: "sableworks", type: "achievement", text: (g) => `Unlocked "Secret Keeper" in ${g} (simulated)`, game: "ironwood-chronicles" },
    { user: "fernweh", type: "discussion", text: () => `Posted "Slow games Sunday — recommendations?"`, game: undefined },
  ];
  for (let i = 0; i < ACT_TEMPLATES.length; i++) {
    const a = ACT_TEMPLATES[i];
    const key = `activity:${i}`;
    const existing = await ActivityEvent.findOne({ seedKey: key }).lean();
    if (!existing) {
      const created = await ActivityEvent.create({
        seedKey: key, userId: userId.get(a.user), username: a.user, type: a.type as "purchase" | "family" | "achievement" | "play" | "review" | "backlog" | "install" | "discussion" | "bundle", text: a.text(a.game ? gameBySlug.get(a.game)?.title ?? "" : ""),
        gameId: a.game ? gameId.get(a.game) : null, gameTitle: a.game ? gameBySlug.get(a.game)?.title ?? "" : "",
      });
      await ActivityEvent.updateOne({ _id: created._id }, { $set: { createdAt: daysAgo(1 + Math.floor(rand() * 28)) } });
    }
  }

  // Counts
  const counts: Record<string, number> = {};
  for (const [name, model] of Object.entries({ users: User, games: Game, reviews: Review, helpfulVotes: HelpfulVote, libraryItems: LibraryItem, wishlistItems: WishlistItem, cartItems: CartItem, backlogItems: BacklogItem, bundles: Bundle, familyShares: FamilyShare, discussions: DiscussionPost, activityEvents: ActivityEvent })) {
    counts[name] = await (model as never as mongoose.Model<never>).countDocuments();
  }
  console.log("Seed complete:", JSON.stringify(counts, null, 2));
  console.log("Demo accounts: demo@steamforge.test / Demo1234! (demo), novafox@example.test / Demo1234!, hushsignal@example.test / Demo1234! (private profile)");
  await mongoose.disconnect();
}

main().catch(async (e) => { console.error(e); await mongoose.disconnect().catch(() => {}); process.exit(1); });
