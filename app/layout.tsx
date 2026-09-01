import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Football Research Engine",
  description:
    "A personal evidence-first football research, probability and value workspace.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
