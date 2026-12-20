import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "RankForge — PageRank & Random Surfer Lab",
  description: "See how search engines rank the web: build a link graph, animate PageRank iterations to convergence, tune the damping factor, and race a random surfer against the maths — all in your browser.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="bg-[#070b18] text-slate-100 antialiased">{children}</body></html>);
}
