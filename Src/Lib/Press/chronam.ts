import { parseAlto } from "./alto";
import { fetchJson, fetchWithTimeout } from "./net";
import type { FrontPage } from "./types";

/**
 * Catalog of Chronicling America front pages (title + storage path only).
 * Images come live from the Library of Congress IIIF server (tile.loc.gov),
 * OCR (ALTO) from its storage service — both CORS-enabled.
 */
interface Catalog {
  titles: [string, string, string][]; // title, place, state
  pages: [number, string, string, string, number, number][]; // titleIdx, date, batch, file, w, h
}

export interface ChronamEntry {
  title: string;
  place: string;
  state: string;
  date: string;
  batch: string;
  file: string;
  w: number;
  h: number;
}

let catalogPromise: Promise<Catalog> | null = null;
export function loadChronamCatalog(): Promise<Catalog> {
  catalogPromise ??= fetchJson<Catalog>("/data/chronam.json", 20000).catch((e) => {
    catalogPromise = null;
    throw e;
  });
  return catalogPromise;
}

export function chronamEntries(c: Catalog): ChronamEntry[] {
  return c.pages.map(([ti, date, batch, file, w, h]) => {
    const [title, place, state] = c.titles[ti] ?? ["Journal inconnu", "", ""];
    return { title, place, state, date, batch, file, w, h };
  });
}

export function chronamTitles(c: Catalog): string[] {
  return Array.from(new Set(c.titles.map((t) => t[0])));
}

function awardee(batch: string) {
  return batch.split("_")[0];
}

export function chronamImageUrls(e: ChronamEntry): string[] {
  const id = `service:ndnp:${awardee(e.batch)}:batch_${e.batch}:data:${e.file.replace(/\//g, ":")}`;
  const base = `https://tile.loc.gov/image-services/iiif/${id}`;
  return [`${base}/full/1600,/0/default.jpg`, `${base}/full/1000,/0/default.jpg`];
}

export function chronamLink(e: ChronamEntry): string {
  const [lccn, , dateEd] = e.file.split("/");
  const ed = Number(dateEd?.slice(8, 10)) || 1;
  return `https://www.loc.gov/resource/${lccn}/${e.date}/ed-${ed}/?sp=1`;
}

export async function loadChronamPage(e: ChronamEntry, withOcr: boolean): Promise<FrontPage> {
  let lines = null;
  let text: string | null = null;
  if (withOcr) {
    try {
      const url = `https://tile.loc.gov/storage-services/service/ndnp/${awardee(e.batch)}/batch_${e.batch}/data/${e.file}.xml`;
      const res = await fetchWithTimeout(url, 20000);
      const parsed = parseAlto(await res.text());
      if (parsed.lines.length) {
        lines = parsed.lines;
        text = parsed.text;
      }
    } catch {
      /* OCR is optional */
    }
  }
  const year = Number(e.date.slice(0, 4));
  return {
    id: `loc:${e.file}`,
    source: "chronam",
    title: e.title,
    fullTitle: e.title,
    place: e.place || e.state,
    country: "États-Unis",
    provider: "Chronicling America — Library of Congress",
    date: e.date,
    year,
    imageUrls: chronamImageUrls(e),
    aspect: e.h && e.w ? e.h / e.w : 1.4,
    link: chronamLink(e),
    lines,
    fullText: text,
  };
}
