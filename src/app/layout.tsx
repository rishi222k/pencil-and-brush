import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Google_Sans, Google_Sans_Flex, Instrument_Serif } from "next/font/google";
import "./globals.css";

// Bricolage Grotesque is what the app says: titles and instructions. Google Sans Flex is everything you tap or look up.
// Both only have Latin letters. Google Sans follows them for every other script the app speaks in, so a sentence that mixes two scripts still looks like one.
const sans = Google_Sans({ variable: "--font-app", subsets: ["latin"] });
const flex = Google_Sans_Flex({ variable: "--font-flex", subsets: ["latin"], axes: ["ROND"], adjustFontFallback: false });
const title = Bricolage_Grotesque({ variable: "--font-title", subsets: ["latin"], axes: ["opsz"], adjustFontFallback: false });
const accent = Instrument_Serif({ variable: "--font-accent", subsets: ["latin"], weight: "400", style: ["normal", "italic"], adjustFontFallback: false });
const fonts = [sans, flex, title, accent].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Pencil and Brush: learn to sketch, live",
  metadataBase: new URL("https://pencil-and-brush.vercel.app"),
  description: "A multimodal, full-duplex agent that sees your page, hears you and talks you through a drawing, in 11 languages. Built entirely on Sarvam.",
  openGraph: { title: "Pencil and Brush: learn to sketch, live", description: "It watches your page, listens and talks, all while you draw on real paper, in 11 languages.", url: "/", siteName: "Pencil and Brush", type: "website" },
  twitter: { card: "summary_large_image" },
  // From the home screen, the page runs under the notch, so the live window can grow out of it.
  appleWebApp: { capable: true, title: "Pencil and Brush", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#f8f9fc", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={`${fonts} antialiased`}><body>{children}</body></html>;
}
