import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bodoni-moda/opsz-italic.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./globals.css";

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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#c9d8ec" },
    { media: "(prefers-color-scheme: dark)", color: "#070c1f" },
  ],
};

// Sets the theme attribute before first paint so there is no flash.
const themeScript = `try{var t=JSON.parse(localStorage.getItem('snob-v1')||'{}');t=t&&t.state&&t.state.theme||'system';if(t==='system'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
