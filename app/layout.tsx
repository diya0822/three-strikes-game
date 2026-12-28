import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: "Three Strikes",
  description: "Name the restaurant from the matchbook. How far can you get?",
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
