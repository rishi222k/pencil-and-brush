import type { Metadata, Viewport } from "next";
import { Google_Sans, Newsreader } from "next/font/google";
import "./globals.css";

// Google Sans also covers every script the app speaks in. The browser fetches only the ones it needs.
const sans = Google_Sans({ variable: "--font-app", subsets: ["latin"] });
const title = Newsreader({ variable: "--font-title", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: "Pencil and Brush: anyone can begin",
  description: "Progressively learn the techniques of sketching through real practice, with live guidance in your own language.",
  // From the home screen, the page runs under the notch, so the live window can grow out of it.
  appleWebApp: { capable: true, title: "Pencil and Brush", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#f5f5f5", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={`${sans.variable} ${title.variable} antialiased`}><body>{children}</body></html>;
}
