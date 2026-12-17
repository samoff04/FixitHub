import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { CommandPalette } from "@/components/command-palette";
import { SpotlightEffect } from "@/components/spotlight-effect";
import { themeScript } from "@/components/theme";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F6FA" },
    { media: "(prefers-color-scheme: dark)", color: "#080A12" },
  ],
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <a
          href="#main"
          className="sr-only z-[100] rounded-lg bg-ink px-4 py-2 text-sm font-medium text-ink-on focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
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