const BASE = process.env.BASE_URL || "http://127.0.0.1:4013";
let cookie = "";
let failures = 0;
function check(name, cond, extra = "") {
  if (cond) console.log(`  ok ${name}`);
  else { failures++; console.log(`  FAIL ${name} ${extra}`); }
}
async function req(method, path, body, useCookie = true) {
  const headers = { "Content-Type": "application/json" };
  if (useCookie && cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: "manual" });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* html */ }
  return { status: res.status, json, text, headers: res.headers };
}
function noLeak(name, r) {
  const s = JSON.stringify(r.json ?? r.text);
  check(`${name}: no secret leakage`, !/passwordHash|JWT_SECRET|MONGODB_URI|at \w+ \(/.test(s));
  if (r.json && r.json.ok === false) {
    check(`${name}: error envelope shape`, typeof r.json.error?.code === "string" && typeof r.json.error?.message === "string");
  }
}

console.log("== health ==");
let r = await req("GET", "/api/health", null, false);
check("health 200", r.status === 200 && r.json?.data?.status === "ok", `got ${r.status}`);

console.log("== auth ==");
r = await req("GET", "/api/auth/me", null, false);
check("me anon 200 {user:null}", r.status === 200 && r.json?.data?.user === null, `got ${r.status}`);
r = await req("POST", "/api/auth/login", { email: "demo@steamforge.test", password: "wrong-password" }, false);
check("login wrong pw 401", r.status === 401, `got ${r.status}`); noLeak("login-wrong", r);
r = await req("POST", "/api/auth/login", { email: "demo@steamforge.test", password: "Demo1234!" }, false);
check("login 200 + cookie", r.status === 200 && cookie.startsWith("sf_session="), `got ${r.status} cookie=${cookie.slice(0, 20)}`);
check("cookie httpOnly", (r.headers.get("set-cookie") ?? "").includes("HttpOnly"));
const demoCookie = cookie;
r = await req("GET", "/api/auth/me");
check("me authed", r.status === 200 && r.json?.data?.user?.username === "demo");
const SUFFIX = String(Date.now()).slice(-6);
const smokeUser = `smoke${SUFFIX}`;
const smokeEmail = `smoke${SUFFIX}@example.test`;
r = await req("POST", "/api/auth/register", { username: smokeUser, email: smokeEmail, password: "Smoke1234!" }, false);
check("register 201", r.status === 201, `got ${r.status} ${JSON.stringify(r.json)}`);
const smokeCookie = cookie;
r = await req("POST", "/api/auth/register", { username: smokeUser, email: smokeEmail, password: "Smoke1234!" }, false);
check("duplicate register 409", r.status === 409, `got ${r.status}`);
r = await req("POST", "/api/auth/register", { username: "weakling", email: "weak@example.test", password: "short" }, false);
check("weak password 400", r.status === 400, `got ${r.status}`);
cookie = demoCookie;

console.log("== store ==");
r = await req("GET", "/api/games/featured?limit=6", null, false);
check("featured", r.status === 200 && Array.isArray(r.json?.data?.featured) && r.json.data.featured.length >= 3, `got ${r.status}`);
check("genres present", Array.isArray(r.json?.data?.genres) && r.json.data.genres.length >= 5);
r = await req("GET", "/api/games?q=starfall&limit=5", null, false);
check("search hit", r.status === 200 && r.json.data.length >= 1 && r.json.data[0].title.includes("Starfall"), `got ${r.status} ${JSON.stringify(r.json?.data?.[0]?.title)}`);
r = await req("GET", "/api/games?q=.*&limit=5", null, false);
check("search regex escaped (no wildcard dump)", r.status === 200 && r.json.data.length === 0, `got ${r.json?.data?.length}`);
r = await req("GET", "/api/games?sort=discount&limit=3", null, false);
check("sort discount desc", r.status === 200 && r.json.data[0].discountPct >= r.json.data[1].discountPct);
r = await req("GET", "/api/games?limit=500", null, false);
check("limit>100 rejected 400 (server clamp)", r.status === 400, `got ${r.status}`);
r = await req("GET", "/api/games?limit=100", null, false);
check("limit=100 meta ok", r.status === 200 && r.json.meta?.limit === 100, `meta=${JSON.stringify(r.json.meta)}`);
r = await req("GET", "/api/games?sort=bogus", null, false);
check("bad sort 400", r.status === 400, `got ${r.status}`);
r = await req("GET", "/api/games/starfall-odyssey", null, false);
check("game detail", r.status === 200 && r.json.data.slug === "starfall-odyssey" && r.json.data.achievements.length >= 3, `got ${r.status}`);
check("price history seeded", Array.isArray(r.json.data.priceHistory) && r.json.data.priceHistory.length >= 5);
r = await req("GET", "/api/games/does-not-exist", null, false);
check("unknown slug 404", r.status === 404, `got ${r.status}`);

console.log("== reviews ==");
r = await req("GET", "/api/games/starfall-odyssey/reviews?limit=5");
check("reviews list", r.status === 200 && Array.isArray(r.json.data), `got ${r.status}`);
r = await req("POST", "/api/games/starfall-odyssey/reviews", { recommend: true, body: "Smoke review: lovely game." });
check("create review 201", r.status === 201, `got ${r.status} ${JSON.stringify(r.json)}`);
const myReviewId = r.json?.data?.id;
r = await req("POST", `/api/reviews/${myReviewId}/helpful`, {});
check("helpful vote", r.status === 200 && r.json.data.voted === true, `got ${r.status}`);
r = await req("POST", `/api/reviews/${myReviewId}/helpful`, {});
check("helpful unvote", r.status === 200 && r.json.data.voted === false);
r = await req("POST", "/api/games/starfall-odyssey/reviews", { recommend: true, body: "" });
check("empty review 400", r.status === 400, `got ${r.status}`);

console.log("== cart/checkout -> library ==");
// Pick a game demo does not own (seeded cart game may already be purchased on reruns)
r = await req("GET", "/api/library?sort=title");
const ownedSlugs = new Set((r.json?.data ?? []).map((g) => g.slug));
r = await req("GET", "/api/games?limit=100&sort=title", null, false);
const buyable = r.json.data.find((g) => !ownedSlugs.has(g.slug) && g.priceCents > 0) ?? r.json.data[0];
const cartoId = buyable.id;
const cartoSlug = buyable.slug;
r = await req("POST", "/api/cart/items", { gameId: cartoId });
check("add to cart 201", r.status === 201, `got ${r.status} ${JSON.stringify(r.json)}`);
r = await req("GET", "/api/cart");
check("cart view", r.status === 200 && r.json.data.items.length >= 1, `items=${r.json?.data?.items?.length}`);
r = await req("POST", "/api/cart/checkout", { method: "card", cardNumber: "1234" });
check("bad test card 400", r.status === 400, `got ${r.status}`);
r = await req("POST", "/api/cart/checkout", { method: "card", cardNumber: "4242 4242 4242 4242" });
check("checkout 201", r.status === 201 && !!r.json.data.orderId, `got ${r.status} ${JSON.stringify(r.json)}`);
r = await req("GET", `/api/library?q=${encodeURIComponent(buyable.title.split(" ")[0])}`);
check("library granted after purchase", r.status === 200 && r.json.data.some((g) => g.slug === cartoSlug), `got ${JSON.stringify(r.json?.data?.map((g) => g.slug))}`);

console.log("== library actions ==");
r = await req("POST", `/api/library/${cartoId}/play`, { minutes: 30 });
check("play before install 400", r.status === 400, `got ${r.status}`);
r = await req("POST", `/api/library/${cartoId}/install`, {});
check("install simulated", r.status === 200 && r.json.data.installed === true, `got ${r.status}`);
r = await req("POST", `/api/library/${cartoId}/play`, { minutes: 30 });
check("play session", r.status === 200 && r.json.data.playtimeMinutes >= 30, `got ${r.status}`);
r = await req("GET", `/api/library/${cartoId}/achievements`);
check("achievement list", r.status === 200 && r.json.data.achievements.length >= 3, `got ${r.status}`);
const achKey = r.json.data.achievements.find((a) => !a.unlocked)?.key;
r = await req("POST", `/api/library/${cartoId}/achievements/${achKey}/unlock`, {});
check("achievement unlock", r.status === 200 && r.json.data.unlockedKeys.includes(achKey), `got ${r.status} ${JSON.stringify(r.json)}`);
r = await req("POST", `/api/library/${cartoId}/achievements/${achKey}/unlock`, {});
check("double unlock 409", r.status === 409, `got ${r.status}`);
r = await req("POST", `/api/library/${"f".repeat(24)}/install`, {});
check("not-owned install 404 (hiding)", r.status === 404, `got ${r.status}`);

console.log("== wishlist ==");
r = await req("GET", "/api/games/dragonbound-realms", null, false);
const dragonId = r.json.data.id;
r = await req("POST", "/api/wishlist/items", { gameId: dragonId });
check("wishlist add (201 or 409 seeded)", [201, 409].includes(r.status), `got ${r.status}`);
r = await req("GET", "/api/wishlist");
check("wishlist list", r.status === 200 && Array.isArray(r.json.data) && r.json.data.length >= 1);
check("price-drop flag present", r.json.data.every((w) => typeof w.priceDropped === "boolean"));

console.log("== community/profile ==");
r = await req("GET", "/api/community/feed?limit=5", null, false);
check("feed", r.status === 200 && r.json.data.length >= 1, `got ${r.status}`);
const cursor = r.json.meta?.nextCursor;
if (cursor) {
  r = await req("GET", `/api/community/feed?limit=5&cursor=${encodeURIComponent(cursor)}`, null, false);
  check("feed cursor page 2", r.status === 200 && Array.isArray(r.json.data));
}
r = await req("GET", "/api/community/discussions?limit=5", null, false);
check("discussions", r.status === 200 && r.json.data.length >= 1);
r = await req("POST", "/api/community/discussions", { title: "Smoke thread", body: "Hello from smoke test." });
check("create discussion 201", r.status === 201, `got ${r.status}`);
r = await req("GET", "/api/users/demo", null, false);
check("profile demo", r.status === 200 && r.json.data.user.username === "demo" && r.json.data.stats.gamesOwned >= 5, `got ${r.status} ${JSON.stringify(r.json?.data?.stats)}`);
check("showcase present", Array.isArray(r.json.data.showcase));
r = await req("GET", "/api/users/hushsignal", null, false);
check("private profile limited", r.status === 200 && r.json.data.limited === true, `got ${r.status}`);
r = await req("GET", "/api/users/nobody-here", null, false);
check("unknown user 404", r.status === 404, `got ${r.status}`);

console.log("== creative: backlog/bundles/family ==");
r = await req("GET", "/api/backlog");
check("backlog list", r.status === 200 && r.json.data.length >= 1, `got ${r.status} n=${r.json?.data?.length}`);
r = await req("POST", "/api/backlog", { gameId: dragonId, status: "want", goalMinutes: 1200, note: "smoke" });
check("backlog upsert", r.status === 201, `got ${r.status}`);
r = await req("GET", "/api/games?limit=3&sort=title", null, false);
const threeIds = r.json.data.map((g) => g.id);
r = await req("POST", "/api/bundles/quote", { gameIds: threeIds });
check("bundle quote tier", r.status === 200 && r.json.data.discountPct >= 0, `got ${r.status} ${JSON.stringify(r.json?.data?.discountPct)}`);
r = await req("POST", "/api/bundles", { name: "Smoke Bundle", gameIds: threeIds });
check("bundle create (201 or 400 all-owned)", [201, 400].includes(r.status), `got ${r.status} ${JSON.stringify(r.json)}`);
if (r.status === 201) {
  const bid = r.json.data.id;
  r = await req("POST", `/api/bundles/${bid}/checkout`, { method: "card", cardNumber: "4242 4242 4242 4242" });
  check("bundle checkout (201 or 409)", [201, 409].includes(r.status), `got ${r.status}`);
}
r = await req("GET", "/api/games/the-quiet-harbor", null, false);
const harborId = r.json.data.id;
r = await req("POST", "/api/family", { borrowerUsername: "novafox", gameId: harborId });
check("family share (201 or 409 seeded)", [201, 409].includes(r.status), `got ${r.status} ${JSON.stringify(r.json)}`);
r = await req("GET", "/api/family");
check("family list", r.status === 200 && typeof r.json.data.slotsUsed === "number");

console.log("== authz edges ==");
cookie = "";
r = await req("GET", "/api/cart", null, false);
check("anon cart 401", r.status === 401, `got ${r.status}`);
r = await req("GET", "/api/library", null, false);
check("anon library 401", r.status === 401, `got ${r.status}`);
cookie = "sf_session=tampered.token.value";
r = await req("GET", "/api/cart");
check("tampered token 401", r.status === 401, `got ${r.status}`);
cookie = smokeCookie;
r = await req("POST", "/api/auth/me", {});
check("POST /me 405-ish (not 200 ok)", r.status !== 200 || r.json?.ok !== true, `got ${r.status}`);

console.log(failures === 0 ? "\nSMOKE PASS" : `\nSMOKE FAIL (${failures} failures)`);
process.exit(failures === 0 ? 0 : 1);
