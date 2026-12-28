import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { SHARE_ADDRESS } from "@/game/config";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "700"] });

const title = "Three Strikes";
const description = "Name the restaurant from the matchbook. How far can you get?";

/** The picture shown with a shared link is opengraph-image.png. */
export const metadata: Metadata = {
  metadataBase: new URL(`https://www.${SHARE_ADDRESS}`),
  title,
  description,
  openGraph: { title, description, url: "/", siteName: title, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#193c38" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={dmSans.className}>
        {children}
        {/* Counts visits, without cookies. Only on the live site, so testing on this computer isn't counted. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
