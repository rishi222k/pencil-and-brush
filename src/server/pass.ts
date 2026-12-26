import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const LASTS = 60 * 60_000;

/** The signing key comes from a key the server already has, so there is nothing new to set up. It never leaves the server. */
const secret = () => { const k = process.env.SARVAM_API_KEY || process.env.OPENAI_API_KEY; return k ? createHmac("sha256", k).update("pencil-and-brush pass").digest() : null; };
const sign = (what: string, key: Buffer) => createHmac("sha256", key).update(what).digest("base64url");

/** With no keys there is nothing to spend, so no pass is needed. */
export const needsPass = () => !!secret();

/** A pass for one visitor, good for an hour. It says nothing about who they are. */
export function newPass(now = Date.now()) {
  const key = secret(); if (!key) return "";
  const what = `${(now + LASTS).toString(36)}.${randomBytes(9).toString("base64url")}`;
  return `${what}.${sign(what, key)}`;
}

/** Whose pass this is, or null if we didn't make it or its hour is over. */
export function visitorOf(pass: string | null, now = Date.now()) {
  const key = secret(), [until, id, mark, more] = (pass || "").split("."); if (!key || !until || !id || !mark || more !== undefined) return null;
  const ours = Buffer.from(sign(`${until}.${id}`, key)), theirs = Buffer.from(mark);
  return ours.length === theirs.length && timingSafeEqual(ours, theirs) && parseInt(until, 36) > now ? id : null;
}
