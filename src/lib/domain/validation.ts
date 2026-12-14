import { z } from "zod";
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const slugRe = z.string().regex(/^[a-z0-9][a-z0-9-]{1,60}$/, "Invalid slug");
export const registerSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/, "Username may contain letters, numbers, underscore"),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().max(40).optional(),
}).strict();
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
}).strict();
export const patchMeSchema = z.object({
  displayName: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(280).optional(),
  avatarColor: z.coerce.number().int().min(0).max(359).optional(),
  privacy: z.enum(["public", "friends", "private"]).optional(),
}).strict().refine((v) => Object.keys(v).length > 0, { message: "No fields to update" });
export const walletTopupSchema = z.object({
  amountCents: z.coerce.number().int().min(100).max(100000),
}).strict();
export const gameListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  genre: z.string().trim().max(60).optional(),
  tag: z.string().trim().max(60).optional(),
  category: z.string().trim().max(60).optional(),
  sort: z.enum(["price_asc", "price_desc", "rating", "release", "title", "discount"]).default("rating"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();
export const reviewCreateSchema = z.object({
  recommend: z.boolean(),
  body: z.string().trim().min(1).max(2000),
}).strict();
export const cartAddSchema = z.object({ gameId: objectId }).strict();
export const checkoutSchema = z.object({
  method: z.enum(["wallet", "card"]),
  cardNumber: z.string().trim().max(24).optional(),
}).strict();
export const playSchema = z.object({ minutes: z.coerce.number().int().min(1).max(1440) }).strict();
export const backlogUpsertSchema = z.object({
  gameId: objectId,
  status: z.enum(["want", "playing", "paused", "done"]).default("want"),
  goalMinutes: z.coerce.number().int().min(0).max(100000).default(0),
  note: z.string().trim().max(280).default(""),
}).strict();
export const backlogPatchSchema = z.object({
  status: z.enum(["want", "playing", "paused", "done"]).optional(),
  goalMinutes: z.coerce.number().int().min(0).max(100000).optional(),
  note: z.string().trim().max(280).optional(),
}).strict().refine((v) => Object.keys(v).length > 0, { message: "No fields to update" });
export const bundleQuoteSchema = z.object({
  gameIds: z.array(objectId).min(1).max(20),
}).strict();
export const bundleCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  gameIds: z.array(objectId).min(1).max(20),
}).strict();
export const familyShareSchema = z.object({
  borrowerUsername: z.string().trim().min(3).max(24),
  gameId: objectId,
}).strict();
export const discussionCreateSchema = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(3000),
  gameId: objectId.optional(),
}).strict();
export const TEST_CARD = "4242424242424242";
export function isTestCard(n: string | undefined): boolean {
  if (!n) return false;
  return n.replace(/[\s-]/g, "") === TEST_CARD;
}
