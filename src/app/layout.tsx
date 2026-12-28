import type { Metadata, Viewport } from "next";
import { Google_Sans, Newsreader, Noto_Serif_Bengali, Noto_Serif_Devanagari, Noto_Serif_Gujarati, Noto_Serif_Gurmukhi, Noto_Serif_Kannada, Noto_Serif_Malayalam, Noto_Serif_Oriya, Noto_Serif_Tamil, Noto_Serif_Telugu } from "next/font/google";
import "./globals.css";

// Two typefaces, and each one means something. The serif is the app: titles, and what it says to you.
// Google Sans is you: your own words, and everything you tap. It covers every script the app speaks in.
const sans = Google_Sans({ variable: "--font-app", subsets: ["latin"] });
const title = Newsreader({ variable: "--font-title", subsets: ["latin"], axes: ["opsz"] });
// Newsreader only has Latin letters, so every other script gets a serif of its own. The browser fetches only the one on the page.
const hindi = Noto_Serif_Devanagari({ variable: "--serif-deva", subsets: ["devanagari"], preload: false, adjustFontFallback: false });
const bengali = Noto_Serif_Bengali({ variable: "--serif-beng", subsets: ["bengali"], preload: false, adjustFontFallback: false });
const gujarati = Noto_Serif_Gujarati({ variable: "--serif-gujr", subsets: ["gujarati"], preload: false, adjustFontFallback: false });
const punjabi = Noto_Serif_Gurmukhi({ variable: "--serif-guru", subsets: ["gurmukhi"], preload: false, adjustFontFallback: false });
const kannada = Noto_Serif_Kannada({ variable: "--serif-knda", subsets: ["kannada"], preload: false, adjustFontFallback: false });
const malayalam = Noto_Serif_Malayalam({ variable: "--serif-mlym", subsets: ["malayalam"], preload: false, adjustFontFallback: false });
const odia = Noto_Serif_Oriya({ variable: "--serif-orya", subsets: ["oriya"], preload: false, adjustFontFallback: false });
const tamil = Noto_Serif_Tamil({ variable: "--serif-taml", subsets: ["tamil"], preload: false, adjustFontFallback: false });
const telugu = Noto_Serif_Telugu({ variable: "--serif-telu", subsets: ["telugu"], preload: false, adjustFontFallback: false });
const fonts = [sans, title, hindi, bengali, gujarati, punjabi, kannada, malayalam, odia, tamil, telugu].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Pencil and Brush: learn to sketch, live",
  metadataBase: new URL("https://pencil-and-brush.vercel.app"),
  description: "A multimodal, full-duplex agent that sees your page, hears you and talks you through a drawing, in 11 languages. Built entirely on Sarvam.",
  openGraph: { title: "Pencil and Brush: learn to sketch, live", description: "It watches your page, listens and talks, all while you draw on real paper, in 11 languages.", url: "/", siteName: "Pencil and Brush", type: "website" },
  twitter: { card: "summary_large_image" },
  // From the home screen, the page runs under the notch, so the live window can grow out of it.
  appleWebApp: { capable: true, title: "Pencil and Brush", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#f5f5f5", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={`${fonts} antialiased`}><body>{children}</body></html>;
}
