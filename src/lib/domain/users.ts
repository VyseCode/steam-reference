import { connectDB } from "../db";
import { User, type UserDoc } from "../../models";
import { hashPassword, verifyPassword, signToken, type SessionUser } from "../auth";
import { badRequest, conflict, notFound, unauthorized } from "../errors";
import { avatarHue, type PublicUser } from "./types";
import { iso } from "../serialize";
import { publish } from "../events";

export function toPublic(u: UserDoc): PublicUser {
  return {
    id: String(u._id), username: u.username, email: u.email, displayName: u.displayName || u.username,
    bio: u.bio, avatarColor: u.avatarColor, privacy: u.privacy, walletCents: u.walletCents, createdAt: iso(u.createdAt),
  };
}
export async function registerUser(input: { username: string; email: string; password: string; displayName?: string }) {
  await connectDB();
  const username = input.username.toLowerCase();
  const existing = await User.findOne({ $or: [{ email: input.email }, { username }] }).select("_id").lean();
  if (existing) throw conflict("Email or username already registered");
  const passwordHash = await hashPassword(input.password);
  const user = await User.create({
    username, email: input.email, passwordHash,
    displayName: (input.displayName ?? "").trim() || username,
    avatarColor: avatarHue(username), walletCents: 5000,
  });
  publish({ type: "user.registered", entity: "user", entityId: String(user._id), actorId: String(user._id) });
  const pub = toPublic(user as unknown as UserDoc);
  const token = await signToken({ id: pub.id, username: pub.username, email: pub.email });
  return { user: pub, token };
}
export async function loginUser(input: { email: string; password: string }) {
  await connectDB();
  const user = await User.findOne({ email: input.email }).select("+passwordHash").lean() as (UserDoc & { passwordHash: string }) | null;
  if (!user) throw unauthorized("Invalid email or password");
  const okPw = await verifyPassword(input.password, user.passwordHash);
  if (!okPw) throw unauthorized("Invalid email or password");
  const pub = toPublic(user);
  const token = await signToken({ id: pub.id, username: pub.username, email: pub.email });
  return { user: pub, token };
}
export async function getMe(session: SessionUser | null): Promise<PublicUser | null> {
  if (!session) return null;
  await connectDB();
  const user = await User.findById(session.id).lean();
  if (!user) return null;
  return toPublic(user as unknown as UserDoc);
}
export async function patchMe(session: SessionUser, patch: { displayName?: string; bio?: string; avatarColor?: number; privacy?: string }) {
  await connectDB();
  const user = await User.findByIdAndUpdate(session.id, { $set: patch }, { new: true }).lean();
  if (!user) throw notFound("User not found");
  return toPublic(user as unknown as UserDoc);
}
export async function topupWallet(session: SessionUser, amountCents: number) {
  await connectDB();
  const user = await User.findByIdAndUpdate(session.id, { $inc: { walletCents: amountCents } }, { new: true }).lean();
  if (!user) throw notFound("User not found");
  publish({ type: "wallet.topped_up", entity: "user", entityId: session.id, actorId: session.id, payload: { amountCents } });
  return toPublic(user as unknown as UserDoc);
}
export async function getUserByUsername(username: string) {
  await connectDB();
  const user = await User.findOne({ username: username.toLowerCase() }).lean();
  if (!user) throw notFound("User not found");
  return user as unknown as UserDoc;
}
export async function hydrateUsers(ids: string[]) {
  await connectDB();
  if (!ids.length) return new Map<string, UserDoc>();
  const docs = await User.find({ _id: { $in: ids } }).select("username displayName avatarColor privacy").lean();
  const m = new Map<string, UserDoc>();
  for (const d of docs as unknown as UserDoc[]) m.set(String(d._id), d);
  return m;
}
export { badRequest };
