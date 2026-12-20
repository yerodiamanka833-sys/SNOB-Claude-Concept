"use client";

export const img = (fit: string) => `/fits/${fit}.webp`;
export const thumb = (fit: string) => `/fits/thumbs/${fit}.webp`;

/** Share a PNG if the device can, else download it. Returns what happened. */
export async function sharePng(url: string, filename: string, text: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const res = await fetch(url);
  const blob = await res.blob();
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return "shared";
    } catch {
      return "cancelled";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}

export async function shareLink(url: string, text: string): Promise<"shared" | "copied" | "cancelled"> {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch {
      return "cancelled";
    }
  }
  await navigator.clipboard?.writeText(`${text} ${url}`);
  return "copied";
}
