import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./lab.css";

export const metadata: Metadata = {
  title: "UI Lab — SNOB concept",
  description:
    "One working piece from each UI library installed in this project.",
};

const themeScript = `try{var t=localStorage.getItem('ui-lab-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark');document.documentElement.dataset.theme=document.documentElement.classList.contains('dark')?'dark':'light'}catch(e){}`;

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      style={{
        ["--font-sans" as string]:
          "'Inter Variable', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
