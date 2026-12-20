import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bodoni-moda/opsz-italic.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./snob.css";

export const metadata: Metadata = {
  title: "SNOB — Everybody's a critic.",
  description:
    "One fit a day. Scored by a critic with opinions. Judged by strangers. Ranked against your friends.",
  appleWebApp: { capable: true, title: "SNOB", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#c9d8ec",
};

// SNOB is Powder, always. The Midnight theme was retired (Dec 2026); a few
// surfaces (the Judge tab, the shutter) still scope themselves dark locally.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light">
      <body>{children}</body>
    </html>
  );
}
