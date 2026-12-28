/** HTTP routes and live sockets can be bundled separately on the same
 * server. Keep one rolling minute of reservations per server instance. */
type Reservation = { at: number; count: number; visitor: string };
const server = globalThis as typeof globalThis & { drawingPhotos?: Reservation[] };
const recent = server.drawingPhotos ??= [];

/** Leave the last 15 of Sarvam's 50 photo questions for lesson checks.
 * Reserve both measurements together. A single box can't tell us a size.
 * As soon as someone else draws too, one visitor gets no more than 20 of them, and 14 with extras. Alone, they may have them all.
 * Return a refund for requests rejected locally before calling Sarvam. */
export function reservePhotos(count: number, priority: "lesson" | "extra", visitor = "") {
  const now = Date.now();
  while (recent.length && now - recent[0].at >= 60_000) recent.shift();
  if (recent.reduce((total, r) => total + r.count, count) > (priority === "lesson" ? 50 : 35)) return null;
  const mine = recent.reduce((total, r) => total + (r.visitor === visitor ? r.count : 0), count);
  if (mine > (priority === "lesson" ? 20 : 14) && recent.some((r) => r.visitor !== visitor)) return null;
  const reservation = { at: now, count, visitor };
  recent.push(reservation);
  return () => {
    const i = recent.indexOf(reservation);
    if (i >= 0) recent.splice(i, 1);
  };
}
