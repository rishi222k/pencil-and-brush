import type { Metadata, Viewport } from "next";
import { Google_Sans, Newsreader } from "next/font/google";
import "./globals.css";

// Google Sans also covers every script the teacher speaks in. The browser fetches only the ones it needs.
const sans = Google_Sans({ variable: "--font-app", subsets: ["latin"] });
const title = Newsreader({ variable: "--font-title", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: "Plainsight: learn to draw, one step at a time",
  description: "A drawing teacher that watches while you sketch and speaks your language.",
};
export const viewport: Viewport = { themeColor: "#f5f5f5", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={`${sans.variable} ${title.variable} antialiased`}><body>{children}</body></html>;
}
