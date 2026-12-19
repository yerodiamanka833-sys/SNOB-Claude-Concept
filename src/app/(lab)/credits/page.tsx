import type { Metadata } from "next";
import fits from "@/data/fits.json";

export const metadata: Metadata = {
  title: "Photo credits — SNOB concept",
  description:
    "Sources and licences for the outfit photography used in the SNOB concept app.",
};

type Source = { file: string; flickr: string; license: string };
type Fit = { id: string; source?: Source };

const LICENCES: Record<string, { name: string; url: string }> = {
  "Attribution License": {
    name: "CC BY 2.0",
    url: "https://creativecommons.org/licenses/by/2.0/",
  },
  "Attribution-ShareAlike License": {
    name: "CC BY-SA 2.0",
    url: "https://creativecommons.org/licenses/by-sa/2.0/",
  },
  unsplash: { name: "Unsplash License", url: "https://unsplash.com/license" },
  pexels: { name: "Pexels License", url: "https://www.pexels.com/license/" },
};

/** Flickr static URLs carry the photo id; photo.gne resolves it to the photo page, which names the photographer. */
function sourceLink(src: Source): { href: string; label: string } {
  const m = src.flickr.match(/staticflickr\.com\/\d+\/(\d+)_/);
  if (m)
    return {
      href: `https://www.flickr.com/photo.gne?id=${m[1]}`,
      label: `Flickr photo ${m[1]}`,
    };
  if (src.flickr.includes("unsplash"))
    return { href: "https://unsplash.com", label: "Unsplash" };
  if (src.flickr.includes("pexels"))
    return { href: "https://www.pexels.com", label: "Pexels" };
  return { href: src.flickr, label: src.flickr };
}

export default function Credits() {
  const rows = (fits as Fit[]).filter((f) => f.source);
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 text-foreground">
      <a
        href="/"
        className="text-sm text-muted-foreground underline underline-offset-2"
      >
        ← Back to SNOB
      </a>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">
        Photo credits
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        SNOB is a concept prototype. Every person, score, vote and ranking in it
        is simulated, and the captions and critiques are fictional. The outfit
        photos come from the{" "}
        <a
          className="underline underline-offset-2"
          href="https://fashionpedia.github.io/home/"
        >
          Fashionpedia
        </a>{" "}
        dataset (images collected from Flickr, Unsplash and Pexels under the
        licences below; Fashionpedia annotations are CC BY 4.0). Each photo was{" "}
        <strong>modified</strong>: cropped from the collar down so no faces
        appear, and a background-removed cutout was derived from it.
        Photographers keep their rights under the licence shown; follow each
        source link for the photographer&apos;s name. Adapted CC BY-SA images
        are shared under the same licence. No photographer endorses this
        project.
      </p>
      <div className="mt-8 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Image</th>
              <th className="px-4 py-2.5 font-medium">Source</th>
              <th className="px-4 py-2.5 font-medium">Licence</th>
              <th className="px-4 py-2.5 font-medium">Changes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => {
              const s = f.source!;
              const lic = LICENCES[s.license] ?? { name: s.license, url: "" };
              const link = sourceLink(s);
              return (
                <tr key={f.id} className="border-t border-border">
                  <td className="px-4 py-2 font-mono text-xs">{f.id}</td>
                  <td className="px-4 py-2">
                    <a
                      className="underline underline-offset-2"
                      href={link.href}
                      rel="noopener noreferrer"
                    >
                      {link.label}
                    </a>
                  </td>
                  <td className="px-4 py-2">
                    {lic.url ? (
                      <a
                        className="underline underline-offset-2"
                        href={lic.url}
                        rel="noopener noreferrer"
                      >
                        {lic.name}
                      </a>
                    ) : (
                      lic.name
                    )}
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">
                    Cropped, background removed
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
