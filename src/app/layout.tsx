import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Steamforge — Games, Backlog & Bundles",
  description: "Fictional game-store reference inspired by Steam. Simulated purchases, library, achievements, community.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
