import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk } from "next/font/google";
import "./globals.css";

const font = Familjen_Grotesk({ variable: "--font-app", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Plainsight: draw what you see",
  description: "A drawing teacher that watches while you sketch and speaks your language.",
};
export const viewport: Viewport = { themeColor: "#0a0a0a", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={`${font.variable} dark antialiased`}><body>{children}</body></html>;
}
