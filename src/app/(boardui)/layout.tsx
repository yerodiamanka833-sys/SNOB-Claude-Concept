import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@/styles/globals.css";
import "./frame.css";

/*
 * BoardUI gets its own root layout (route group), exactly as `boardui init` asks:
 * its stylesheet imports Tailwind again and defines --color-chart-*, --font-sans and
 * html/body rules that would collide with shadcn's tokens in the lab. /ui-lab embeds
 * this page in a frame and posts the lab's theme + reduced-motion setting into it.
 */

export const metadata: Metadata = {
  title: "BoardUI frame — UI Lab",
  robots: { index: false },
};

const themeScript = `try{var t=localStorage.getItem('ui-lab-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function BoardUILayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning style={{ ["--font-inter" as string]: "'Inter Variable'" }}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-transparent">{children}</body>
    </html>
  );
}
