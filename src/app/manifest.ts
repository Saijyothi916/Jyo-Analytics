import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jyo Analytics",
    short_name: "Jyo",
    description: "Your One-Path Gateway to a Stronger Career. Career comeback, skill development and job readiness.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#fbf9f7",
    theme_color: "#5b3e96",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
