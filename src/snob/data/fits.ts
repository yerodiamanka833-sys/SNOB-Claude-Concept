import raw from "@/data/fits.json";

export type Garment = { label: string; detail: string; box: [number, number, number, number] };
export type Fit = {
  id: string;
  src: string;
  thumb: string;
  cutout: string | null;
  w: number;
  h: number;
  palette: string[];
  garments: Garment[];
  description: string;
  styleTags: string[];
  standout: string;
  weakness: string;
  fix?: string;
  destination?: string;
  standoutIdx?: number | null;
  weaknessIdx?: number | null;
  quality: number;
  suggestedScore: number;
  season: string;
  nc?: boolean;
  source?: { file: string; flickr: string; license: string };
  /** true for user uploads / camera captures */
  user?: boolean;
};

export const FITS: Fit[] = (raw as unknown as Fit[]).filter((f) => f && f.id && f.src);
export const FIT: Record<string, Fit> = Object.fromEntries(FITS.map((f) => [f.id, f]));

/** Registry for user-captured fits (data URLs live in the store). */
const extra: Record<string, Fit> = {};
export function registerFit(f: Fit) {
  extra[f.id] = f;
}
export function getFit(id: string): Fit {
  return FIT[id] ?? extra[id] ?? FITS[0];
}
