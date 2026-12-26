import { open } from "@/server/http";
import { newPass } from "@/server/pass";

/** Gives this visitor a pass. Every route that spends credits asks for one. */
export const POST = open("pass", 30, async () => ({ pass: newPass() }));
