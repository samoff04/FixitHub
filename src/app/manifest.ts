import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FixitHub",
    short_name: "FixitHub",
    description: "Find teammates for hackathons and student projects.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#F5F6FA",
    theme_color: "#4F46E5",
    icons: [{ src: "/logo.png", sizes: "any", type: "image/png" }],
  };
}
