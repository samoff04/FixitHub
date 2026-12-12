import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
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
  themeColor: "#0a0b0f",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Resolving the session on the server means the navbar renders with the
  // right user on first paint instead of popping in after a client fetch.
  const session = await getServerSession(authOptions);

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-base font-sans text-ink antialiased">
        <Providers session={session}>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}