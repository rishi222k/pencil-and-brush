/** HTTP routes and live sockets can be bundled separately on the same
 * server. Keep one rolling minute of reservations per server instance. */
type Reservation = { at: number; count: number };
const server = globalThis as typeof globalThis & { drawingPhotos?: Reservation[] };
const recent = server.drawingPhotos ??= [];

/** Leave the last 15 of Sarvam's 50 photo questions for lesson checks.
 * Reserve both measurements together. A single box can't tell us a size.
 * Return a refund for requests rejected locally before calling Sarvam. */
export function reservePhotos(count: number, priority: "lesson" | "extra") {
  const now = Date.now();
  while (recent.length && now - recent[0].at >= 60_000) recent.shift();
  if (recent.reduce((total, r) => total + r.count, count) > (priority === "lesson" ? 50 : 35)) return null;
  const reservation = { at: now, count };
  recent.push(reservation);
  return () => {
    const i = recent.indexOf(reservation);
    if (i >= 0) recent.splice(i, 1);
  };
}
