import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SAT Hub — Digital SAT practice",
    short_name: "SAT Hub",
    description: "Question bank, practice tests, homework and group lessons for Digital SAT preparation.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f2f6fc",
    theme_color: "#1d5bd7",
    categories: ["education"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ],
    shortcuts: [
      { name: "Question Bank", url: "/question-bank" },
      { name: "Homework", url: "/homework" },
      { name: "Schedule", url: "/schedule" }
    ]
  };
}
