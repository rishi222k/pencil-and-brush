import { route } from "@/server/http";
import { noteOf } from "@/server/note";

/** What went wrong in a lesson, as one line in the server's log. Read them with `npm run notes`. */
export const POST = route("note", 12, async (b) => { console.log(`lesson-note ${JSON.stringify(noteOf(b))}`); return {}; });
