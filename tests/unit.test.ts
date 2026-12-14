import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { registerSchema, loginSchema, patchMeSchema, gameListQuery, reviewCreateSchema, checkoutSchema, backlogUpsertSchema, bundleQuoteSchema, familyShareSchema, isTestCard, TEST_CARD } from "../src/lib/domain/validation";
import { effectivePrice, bundleDiscountPct, avatarHue } from "../src/lib/domain/types";
import { escapeRegex, encodeCursor, decodeCursor, clampLimit, clampPage } from "../src/lib/pagination";
import { toPublic } from "../src/lib/domain/users";

describe("validation schemas", () => {
  it("register valid + normalization", () => {
    const r = registerSchema.parse({ username: "NovaFox", email: "  NOVA@Example.TEST ", password: "Demo1234!" });
    assert.equal(r.email, "nova@example.test");
  });
  it("register rejects weak password and unknown fields", () => {
    assert.throws(() => registerSchema.parse({ username: "abc", email: "a@b.co", password: "short" }));
    assert.throws(() => registerSchema.parse({ username: "abc", email: "a@b.co", password: "longenough1", role: "admin" }));
  });
  it("login rejects bad email", () => {
    assert.throws(() => loginSchema.parse({ email: "nope", password: "x" }));
  });
  it("patchMe rejects empty and locked fields", () => {
    assert.throws(() => patchMeSchema.parse({}));
    assert.throws(() => patchMeSchema.parse({ walletCents: 999999 }));
    assert.throws(() => patchMeSchema.parse({ id: "x" }));
    const ok = patchMeSchema.parse({ bio: "hello", privacy: "private" });
    assert.equal(ok.privacy, "private");
  });
  it("gameListQuery defaults and clamps via schema bounds", () => {
    const q = gameListQuery.parse({});
    assert.equal(q.sort, "rating");
    assert.equal(q.page, 1);
    assert.throws(() => gameListQuery.parse({ sort: "bogus" }));
    assert.throws(() => gameListQuery.parse({ limit: 101 }));
  });
  it("review schema bounds", () => {
    assert.throws(() => reviewCreateSchema.parse({ recommend: true, body: "" }));
    assert.throws(() => reviewCreateSchema.parse({ recommend: true, body: "x".repeat(2001) }));
    assert.ok(reviewCreateSchema.parse({ recommend: false, body: "meh" }));
  });
  it("checkout + test card", () => {
    assert.ok(checkoutSchema.parse({ method: "wallet" }));
    assert.ok(isTestCard(TEST_CARD));
    assert.ok(isTestCard("4242 4242 4242 4242"));
    assert.ok(!isTestCard("1234"));
    assert.ok(!isTestCard(undefined));
  });
  it("backlog/bundle/family schemas", () => {
    assert.ok(backlogUpsertSchema.parse({ gameId: "a".repeat(24), status: "playing", goalMinutes: 600, note: "" }));
    assert.throws(() => bundleQuoteSchema.parse({ gameIds: [] }));
    assert.throws(() => familyShareSchema.parse({ borrowerUsername: "ab", gameId: "a".repeat(24) }));
  });
});

describe("domain math", () => {
  it("effectivePrice integer cents", () => {
    assert.equal(effectivePrice(5999, 40), 3599);
    assert.equal(effectivePrice(1000, 0), 1000);
    assert.equal(effectivePrice(0, 50), 0);
    assert.equal(effectivePrice(999, 70), 300);
  });
  it("bundle tiers", () => {
    assert.equal(bundleDiscountPct(0), 0);
    assert.equal(bundleDiscountPct(2), 0);
    assert.equal(bundleDiscountPct(3), 10);
    assert.equal(bundleDiscountPct(5), 15);
    assert.equal(bundleDiscountPct(8), 25);
    assert.equal(bundleDiscountPct(20), 25);
  });
  it("avatarHue deterministic in range", () => {
    assert.equal(avatarHue("demo"), avatarHue("demo"));
    const h = avatarHue("someone-else");
    assert.ok(h >= 0 && h < 360);
  });
});

describe("pagination + search safety", () => {
  it("escapeRegex neutralizes metachars", () => {
    assert.equal(escapeRegex(".*"), "\\.\\*");
    assert.equal(escapeRegex("a+b?"), "a\\+b\\?");
    const rx = new RegExp(escapeRegex(".*"), "i");
    assert.ok(rx.test("literal .* here"));
    assert.ok(!rx.test("anything"));
  });
  it("clamps", () => {
    assert.equal(clampLimit(500), 100);
    assert.equal(clampLimit(0), 1);
    assert.equal(clampLimit(undefined), 20);
    assert.equal(clampPage(0), 1);
    assert.equal(clampPage(999999), 10000);
  });
  it("cursor round-trip and tamper rejection", () => {
    const c = encodeCursor(new Date("2026-01-01T00:00:00.000Z"), "abc123");
    const d = decodeCursor(c);
    assert.ok(d);
    assert.equal(d!.id, "abc123");
    assert.equal(decodeCursor("!!!not-base64!!!"), null);
    assert.equal(decodeCursor(Buffer.from(JSON.stringify({ x: 1 })).toString("base64url")), null);
  });
});

describe("serialization", () => {
  it("toPublic never leaks passwordHash", () => {
    const fake = {
      _id: "507f1f77bcf86cd799439011", username: "demo", email: "demo@steamforge.test",
      displayName: "Demo", bio: "", avatarColor: 205, privacy: "public", walletCents: 5000,
      passwordHash: "$2a$12$secretsecretsecret", createdAt: new Date("2026-01-01"),
    } as never;
    const pub = toPublic(fake);
    assert.ok(!("passwordHash" in pub));
    assert.equal(pub.username, "demo");
    assert.equal(pub.createdAt, "2026-01-01T00:00:00.000Z");
  });
});
