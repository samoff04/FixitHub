import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { CommandPalette } from "@/components/command-palette";
import { SpotlightEffect } from "@/components/spotlight-effect";
import "./globals.css";

const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "FixitHub — Find your team",
  description:
    "Match with teammates for hackathons, projects and events by skills, roles and goals. Form teams, join events and chat in real time.",
  openGraph: {
    title: "FixitHub — Find your team",
    description: "Match with teammates for hackathons, projects and events by skills, roles and goals.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F6FA",
  colorScheme: "light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <Providers session={session}>
          <Navbar />
          {children}
          <CommandPalette />
          <SpotlightEffect />
        </Providers>
      </body>
    </html>
  );
}