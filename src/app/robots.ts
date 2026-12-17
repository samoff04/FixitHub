import type { MetadataRoute } from "next";

const base = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/login", "/register"], disallow: ["/api/", "/settings", "/messages"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
