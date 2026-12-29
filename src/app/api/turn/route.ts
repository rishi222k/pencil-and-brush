import { HttpError, image, route } from "@/server/http";
import { stepOf } from "@/server/lesson";
import { switches } from "@/server/switches";
import { wayUp } from "@/server/turn";

/** Which way up their page lies, so that every photo after this one can be turned upright first. `ways` are the four turns that would fit the edges of the paper, in degrees. */
export const POST = route("turn", 8, async (b) => {
  stepOf(b); const seen = image(b.seen, "seen"), paper = image(b.paper, "paper"), ways = b.ways;
  if (!Array.isArray(ways) || ways.length !== 4 || !ways.every((w) => typeof w === "number" && w >= 0 && w < 360)) throw new HttpError(400, 'Check "ways"');
  return { way: switches.turn() ? await wayUp(seen, paper, ways) : null };
});
