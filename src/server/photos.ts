/** HTTP routes and live sockets can be bundled separately on the same
 * server. Keep one rolling minute of reservations per server instance. */
type Reservation = { at: number; count: number; visitor: string };
type Priority = "lesson" | "extra";
/** May so many photo questions more be asked in this minute? `plain`: they are for the look that moves the lesson on. */
export type More = (questions: number, plain?: boolean) => boolean;
const server = globalThis as typeof globalThis & { drawingPhotos?: Reservation[] };
const recent = server.drawingPhotos ??= [], MINUTE = 60_000;
const tidy = (now: number) => { while (recent.length && now - recent[0].at >= MINUTE) recent.shift(); };
const sum = (list: Reservation[], start: number) => list.reduce((total, r) => total + r.count, start);

/** Sarvam answers 50 photo questions a minute, for everybody together. The last 8 are only for the plain looks that move a lesson on.
 * As soon as someone else draws too, everybody gets the same share, but never less than 24, or 14 with extras. Alone, they may have them all. */
const MOST: Record<Priority, { all: number; least: number }> = { lesson: { all: 50, least: 24 }, extra: { all: 42, least: 14 } };
function fits(list: Reservation[], count: number, priority: Priority, visitor: string) {
  const { all, least } = MOST[priority], people = new Set([...list.map((r) => r.visitor), visitor]).size;
  if (sum(list, count) > all) return false;
  return people < 2 || sum(list.filter((r) => r.visitor === visitor), count) <= Math.max(least, Math.floor(all / people));
}

/** Reserve both measurements together. A single box can't tell us a size.
 * Returns how to give them back when Sarvam was never asked: all of them, or only so many. */
export function reservePhotos(count: number, priority: Priority, visitor = "") {
  const now = Date.now(); tidy(now);
  if (!fits(recent, count, priority, visitor)) return null;
  const reservation = { at: now, count, visitor };
  recent.push(reservation);
  return (some = reservation.count) => {
    reservation.count -= Math.min(some, reservation.count);
    const i = reservation.count ? -1 : recent.indexOf(reservation);
    if (i >= 0) recent.splice(i, 1);
  };
}
/** How many milliseconds until this many extras fit again. Asking before that would only use up plain looks. */
export function roomIn(count: number, visitor = "") {
  const now = Date.now(); tidy(now);
  for (let i = 0; i <= recent.length; i++) if (fits(recent.slice(i), count, "extra", visitor)) return i ? recent[i - 1].at + MINUTE - now : 0;
  return MINUTE;
}
/** From here on the minute is filling up. Three people together stay below it. */
const FULL = 36;
/** Somebody else has drawn in this minute too, and the photo questions have to last for both. */
export const sharing = (visitor = "") => { tidy(Date.now()); return sum(recent, 0) > FULL && recent.some((r) => r.visitor !== visitor); };
