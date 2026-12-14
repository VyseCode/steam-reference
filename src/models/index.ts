import { model, models, Schema, type InferSchemaType, type Model, type Types } from "mongoose";

function reg<T>(name: string, schema: Schema<T>): Model<T> {
  return (models[name] as Model<T> | undefined) ?? model<T>(name, schema);
}
const oid = { type: Schema.Types.ObjectId, ref: "User", required: true } as const;
const oidGame = { type: Schema.Types.ObjectId, ref: "Game", required: true } as const;

// ---------- User ----------
const userSchema = new Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 24 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  displayName: { type: String, trim: true, maxlength: 40, default: "" },
  bio: { type: String, trim: true, maxlength: 280, default: "" },
  avatarColor: { type: Number, min: 0, max: 359, default: 205 },
  privacy: { type: String, enum: ["public", "friends", "private"], default: "public" },
  walletCents: { type: Number, default: 0, min: 0 },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
export type UserDoc = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };
export const User = reg<UserDoc>("User", userSchema);

// ---------- Game ----------
const achievementSchema = new Schema({
  key: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String, default: "" },
  rarityPct: { type: Number, default: 50, min: 0, max: 100 },
}, { _id: false });
const pricePointSchema = new Schema({
  date: { type: Date, required: true },
  priceCents: { type: Number, required: true, min: 0 },
  discountPct: { type: Number, default: 0, min: 0, max: 95 },
}, { _id: false });
const shotSchema = new Schema({
  label: { type: String, default: "" },
  hue1: { type: Number, default: 210 },
  hue2: { type: Number, default: 260 },
}, { _id: false });
const gameSchema = new Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  developer: { type: String, default: "", trim: true },
  publisher: { type: String, default: "", trim: true },
  releaseDate: { type: Date, required: true },
  priceCents: { type: Number, required: true, min: 0 },
  discountPct: { type: Number, default: 0, min: 0, max: 95 },
  genre: { type: String, required: true, trim: true },
  tags: { type: [String], default: [] },
  categories: { type: [String], default: [] },
  about: { type: String, default: "", maxlength: 4000 },
  hue1: { type: Number, default: 210 },
  hue2: { type: Number, default: 260 },
  featured: { type: Boolean, default: false },
  ratingPct: { type: Number, default: 0, min: 0, max: 100 },
  reviewCount: { type: Number, default: 0, min: 0 },
  screenshots: { type: [shotSchema], default: [] },
  achievements: { type: [achievementSchema], default: [] },
  priceHistory: { type: [pricePointSchema], default: [] },
  systemReq: {
    os: { type: String, default: "Windows 10 64-bit" },
    processor: { type: String, default: "Quad-core 3.0 GHz" },
    memory: { type: String, default: "8 GB RAM" },
    graphics: { type: String, default: "GTX 1060 / RX 580" },
    storage: { type: String, default: "20 GB available space" },
  },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
gameSchema.index({ title: "text", genre: "text", tags: "text" });
gameSchema.index({ featured: 1, discountPct: -1 });
gameSchema.index({ genre: 1, priceCents: 1 });
export type GameDoc = InferSchemaType<typeof gameSchema> & { _id: Types.ObjectId };
export const Game = reg<GameDoc>("Game", gameSchema);

// ---------- Review ----------
const reviewSchema = new Schema({
  userId: { ...oid },
  gameId: { ...oidGame },
  username: { type: String, required: true },
  recommend: { type: Boolean, required: true },
  body: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  playtimeMinutes: { type: Number, default: 0, min: 0 },
  helpfulCount: { type: Number, default: 0, min: 0 },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
reviewSchema.index({ gameId: 1, createdAt: -1, _id: -1 });
reviewSchema.index({ userId: 1, gameId: 1 }, { unique: true });
export type ReviewDoc = InferSchemaType<typeof reviewSchema> & { _id: Types.ObjectId };
export const Review = reg<ReviewDoc>("Review", reviewSchema);

// ---------- Helpful vote ----------
const voteSchema = new Schema({
  userId: { ...oid },
  reviewId: { type: Schema.Types.ObjectId, ref: "Review", required: true },
}, { timestamps: true, strict: true });
voteSchema.index({ userId: 1, reviewId: 1 }, { unique: true });
export type VoteDoc = InferSchemaType<typeof voteSchema> & { _id: Types.ObjectId };
export const HelpfulVote = reg<VoteDoc>("HelpfulVote", voteSchema);

// ---------- Cart ----------
const cartSchema = new Schema({
  userId: { ...oid },
  gameId: { ...oidGame },
}, { timestamps: true, strict: true });
cartSchema.index({ userId: 1, gameId: 1 }, { unique: true });
cartSchema.index({ userId: 1, createdAt: -1 });
export type CartDoc = InferSchemaType<typeof cartSchema> & { _id: Types.ObjectId };
export const CartItem = reg<CartDoc>("CartItem", cartSchema);

// ---------- Order ----------
const orderItemSchema = new Schema({
  gameId: { type: Schema.Types.ObjectId, ref: "Game", required: true },
  title: { type: String, required: true },
  priceCents: { type: Number, required: true, min: 0 },
}, { _id: false });
const orderSchema = new Schema({
  userId: { ...oid },
  items: { type: [orderItemSchema], required: true },
  subtotalCents: { type: Number, required: true, min: 0 },
  discountCents: { type: Number, default: 0, min: 0 },
  totalCents: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, enum: ["wallet", "card"], required: true },
  status: { type: String, enum: ["completed"], default: "completed" },
}, { timestamps: true, strict: true });
orderSchema.index({ userId: 1, createdAt: -1, _id: -1 });
export type OrderDoc = InferSchemaType<typeof orderSchema> & { _id: Types.ObjectId };
export const Order = reg<OrderDoc>("Order", orderSchema);

// ---------- Library ----------
const unlockedSchema = new Schema({
  key: { type: String, required: true },
  unlockedAt: { type: Date, default: Date.now },
}, { _id: false });
const librarySchema = new Schema({
  userId: { ...oid },
  gameId: { ...oidGame },
  installed: { type: Boolean, default: false },
  playtimeMinutes: { type: Number, default: 0, min: 0 },
  lastPlayedAt: { type: Date, default: null },
  unlockedAchievements: { type: [unlockedSchema], default: [] },
  source: { type: String, enum: ["purchase", "family", "seed"], default: "purchase" },
  sharedFromUserId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  hidden: { type: Boolean, default: false },
}, { timestamps: true, strict: true });
librarySchema.index({ userId: 1, gameId: 1 }, { unique: true });
librarySchema.index({ userId: 1, lastPlayedAt: -1 });
librarySchema.index({ userId: 1, hidden: 1 });
export type LibraryDoc = InferSchemaType<typeof librarySchema> & { _id: Types.ObjectId };
export const LibraryItem = reg<LibraryDoc>("LibraryItem", librarySchema);

// ---------- Wishlist ----------
const wishlistSchema = new Schema({
  userId: { ...oid },
  gameId: { ...oidGame },
  priceAtAddCents: { type: Number, required: true, min: 0 },
}, { timestamps: true, strict: true });
wishlistSchema.index({ userId: 1, gameId: 1 }, { unique: true });
wishlistSchema.index({ userId: 1, createdAt: -1 });
export type WishlistDoc = InferSchemaType<typeof wishlistSchema> & { _id: Types.ObjectId };
export const WishlistItem = reg<WishlistDoc>("WishlistItem", wishlistSchema);

// ---------- Activity ----------
const activitySchema = new Schema({
  userId: { ...oid },
  username: { type: String, required: true },
  type: { type: String, enum: ["purchase", "achievement", "review", "play", "install", "discussion", "backlog", "bundle", "family"], required: true },
  text: { type: String, required: true, maxlength: 300 },
  gameId: { type: Schema.Types.ObjectId, ref: "Game", default: null },
  gameTitle: { type: String, default: "" },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
activitySchema.index({ createdAt: -1, _id: -1 });
activitySchema.index({ userId: 1, createdAt: -1, _id: -1 });
export type ActivityDoc = InferSchemaType<typeof activitySchema> & { _id: Types.ObjectId };
export const ActivityEvent = reg<ActivityDoc>("ActivityEvent", activitySchema);

// ---------- Discussion ----------
const discussionSchema = new Schema({
  userId: { ...oid },
  username: { type: String, required: true },
  gameId: { type: Schema.Types.ObjectId, ref: "Game", default: null },
  gameTitle: { type: String, default: "" },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
  body: { type: String, required: true, trim: true, minlength: 1, maxlength: 3000 },
  seedKey: { type: String, unique: true, sparse: true },
}, { timestamps: true, strict: true });
discussionSchema.index({ gameId: 1, createdAt: -1, _id: -1 });
discussionSchema.index({ createdAt: -1, _id: -1 });
export type DiscussionDoc = InferSchemaType<typeof discussionSchema> & { _id: Types.ObjectId };
export const DiscussionPost = reg<DiscussionDoc>("DiscussionPost", discussionSchema);

// ---------- Backlog (creative) ----------
const backlogSchema = new Schema({
  userId: { ...oid },
  gameId: { ...oidGame },
  status: { type: String, enum: ["want", "playing", "paused", "done"], default: "want" },
  goalMinutes: { type: Number, default: 0, min: 0, max: 100000 },
  note: { type: String, trim: true, maxlength: 280, default: "" },
}, { timestamps: true, strict: true });
backlogSchema.index({ userId: 1, gameId: 1 }, { unique: true });
backlogSchema.index({ userId: 1, status: 1 });
export type BacklogDoc = InferSchemaType<typeof backlogSchema> & { _id: Types.ObjectId };
export const BacklogItem = reg<BacklogDoc>("BacklogItem", backlogSchema);

// ---------- Bundle (creative) ----------
const bundleSchema = new Schema({
  userId: { ...oid },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  gameIds: { type: [{ type: Schema.Types.ObjectId, ref: "Game" }], default: [] },
  subtotalCents: { type: Number, required: true, min: 0 },
  discountPct: { type: Number, required: true, min: 0, max: 50 },
  totalCents: { type: Number, required: true, min: 0 },
}, { timestamps: true, strict: true });
bundleSchema.index({ userId: 1, createdAt: -1 });
export type BundleDoc = InferSchemaType<typeof bundleSchema> & { _id: Types.ObjectId };
export const Bundle = reg<BundleDoc>("Bundle", bundleSchema);

// ---------- Family share (creative, simulated) ----------
const familySchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  borrowerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  gameId: { ...oidGame },
  status: { type: String, enum: ["active", "revoked"], default: "active" },
}, { timestamps: true, strict: true });
familySchema.index({ ownerId: 1, borrowerId: 1, gameId: 1 }, { unique: true });
familySchema.index({ borrowerId: 1, status: 1 });
familySchema.index({ ownerId: 1, status: 1 });
export type FamilyDoc = InferSchemaType<typeof familySchema> & { _id: Types.ObjectId };
export const FamilyShare = reg<FamilyDoc>("FamilyShare", familySchema);
