import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Bloge Social Publisher",
  description: "Automate cross-platform social media publishing for every blog post."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-midnight-950 text-midnight-50 min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
