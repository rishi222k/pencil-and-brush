import { connection } from "next/server";
import { Teacher } from "@/components/teacher";

/** Which services have a key can change without a new build, so this page is always made fresh. */
export const instant = false;

export default async function Page() {
  await connection(); // read the keys' presence when the page is asked for, not when it is built
  return <Teacher services={{ sarvam: !!process.env.SARVAM_API_KEY, openai: !!process.env.OPENAI_API_KEY }} />;
}
