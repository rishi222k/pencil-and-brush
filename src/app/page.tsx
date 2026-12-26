import { connection } from "next/server";
import { DrawingApp } from "@/components/drawing-app";

/** Which services have a key can change without a new build, so this page is always made fresh. */
export const instant = false;

export default async function Page({ searchParams }: { searchParams: Promise<{ practice?: string }> }) {
  await connection(); // read the keys' presence when the page is asked for, not when it is built
  // Only Vercel can hold the open connection inside the app. On our own computers `npm run live` starts one beside it.
  const talk = process.env.SARVAM_API_KEY ? process.env.TALK_URL || (process.env.VERCEL ? "/api/talk" : undefined) : undefined;
  return <DrawingApp practice={(await searchParams).practice !== undefined} services={{ sarvam: !!process.env.SARVAM_API_KEY, openai: !!process.env.OPENAI_API_KEY, talk }} />;
}
