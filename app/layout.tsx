import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "katex/dist/katex.min.css";
import "./globals.css";
import { getSiteUrl } from "@/lib/siteUrl";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: "SAT Practice Hub", template: "%s · SAT Practice Hub" },
  description: "Digital SAT practice: question bank, full-length practice tests, score calculator and progress tracking.",
  applicationName: "SAT Hub",
  appleWebApp: { capable: true, title: "SAT Hub", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    siteName: "SAT Hub",
    title: "SAT Hub — Digital SAT practice",
    description: "Digital SAT practice: question bank, full-length practice tests, score calculator and progress tracking."
  },
  twitter: { card: "summary_large_image", title: "SAT Hub — Digital SAT practice", description: "Digital SAT practice: question bank, full-length practice tests, score calculator and progress tracking." }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1d5bd7" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1b33" }
  ]
};

const themeScript = `
(() => {
  try {
    const storedTheme = localStorage.getItem("sat-practice-theme");
    const theme = storedTheme === "dark" ? "dark" : "light";

    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  } catch {
    document.documentElement.style.colorScheme = "light";
  }
})();
`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          id="theme-script"
          strategy="beforeInteractive"
        />
        {children}
      </body>
    </html>
  );
}
