import { fetchJson, fetchWithTimeout } from "./net";
import { cleanTitle, extractYear } from "./text";
import type { FrontPage, OcrLine, SourceId } from "./types";

/** Public, browser-safe key. Set VITE_EUROPEANA_API_KEY for a personal (higher quota) key. */
export const EUROPEANA_KEY =
  (import.meta.env?.["VITE_EUROPEANA_API_KEY"] as string | undefined) || "api2demo";

const SEARCH = "https://api.europeana.eu/record/v2/search.json";
const BNF = "National Library of France";

/** Providers whose IIIF manifests ship line-level OCR (needed for "La Une à trous"). */
export const OCR_PROVIDERS = [
  "Berlin State Library",
  "State and University Library Hamburg Carl von Ossietzky",
  "National Library of Latvia",
  "University of Belgrade",
  "Austrian National Library",
  "The National Library of Poland",
  "KB, National Library of the Netherlands",
  "National Library of Estonia",
  "Teßmann Library",
  "National Library of Luxembourg",
];

const EXCLUDED = [BNF, "National Library of Spain", "National Library of Wales", "Greater Digital Library"];

const COUNTRY_FR: Record<string, string> = {
  France: "France",
  Germany: "Allemagne",
  Netherlands: "Pays-Bas",
  Austria: "Autriche",
  Finland: "Finlande",
  Poland: "Pologne",
  Latvia: "Lettonie",
  Serbia: "Serbie",
  Estonia: "Estonie",
  Italy: "Italie",
  Luxembourg: "Luxembourg",
  Slovenia: "Slovénie",
  Greece: "Grèce",
  "United Kingdom": "Royaume-Uni",
  Belgium: "Belgique",
  Spain: "Espagne",
};

const PROVIDER_FR: Record<string, string> = {
  [BNF]: "Gallica — Bibliothèque nationale de France",
  "Berlin State Library": "Staatsbibliothek zu Berlin",
  "State and University Library Hamburg Carl von Ossietzky": "SUB Hamburg",
  "Austrian National Library": "Österreichische Nationalbibliothek",
  "KB, National Library of the Netherlands": "KB — Delpher",
  "National Library of Finland": "Bibliothèque nationale de Finlande",
};

export interface EuropeanaHit {
  id: string;
  title: string;
  fullTitle: string;
  provider: string;
  country: string;
  isShownBy?: string | undefined;
  isShownAt?: string | undefined;
  dateHint?: string | undefined;
  language?: string | undefined;
}

interface SearchResponse {
  success: boolean;
  items?: Array<{
    id: string;
    title?: string[];
    dataProvider?: string[];
    country?: string[];
    edmIsShownBy?: string[];
    edmIsShownAt?: string[];
    edmTimespanLabel?: { def: string }[];
    year?: string[];
    language?: string[];
  }>;
}

/** Thematic keyword sets (event linking, light version) per language. */
export const THEMES: Record<string, Record<string, string[]>> = {
  guerre: {
    fr: ["guerre", "bataille", "armée", "front"],
    en: ["war", "battle", "army", "troops"],
    de: ["Krieg", "Schlacht", "Armee", "Front"],
  },
  sport: {
    fr: ["match", "championnat", "course", "sport"],
    en: ["match", "championship", "race", "sport"],
    de: ["Spiel", "Meisterschaft", "Rennen", "Sport"],
  },
  politique: {
    fr: ["élection", "président", "gouvernement", "scandale"],
    en: ["election", "president", "government", "scandal"],
    de: ["Wahl", "Präsident", "Regierung", "Skandal"],
  },
};

export async function searchEuropeana(
  source: Extract<SourceId, "gallica" | "europeana">,
  needOcr: boolean,
  rows = 40,
  langs: string[] = [],
  theme?: string,
  titles?: { include?: string[] | undefined },
): Promise<EuropeanaHit[]> {
  const lang = langs.find((l) => l === "fr" || l === "en" || l === "de");
  const p = new URLSearchParams({
    wskey: EUROPEANA_KEY,
    theme: "newspaper",
    rows: String(rows),
    sort: `random_${Math.floor(Math.random() * 1e9)}`,
  });
  p.append("qf", "TYPE:TEXT");
  if (langs.length) p.append("qf", `LANGUAGE:(${langs.join(" OR ")})`);
  const q = (t: string) => `"${t.replace(/"/g, "")}"`;
  if (titles?.include?.length) p.append("qf", `title:(${titles.include.map(q).join(" OR ")})`);
  const terms = theme ? THEMES[theme]?.[lang ?? "fr"] : undefined;
  const themeQuery = terms?.length ? `(${terms.join(" OR ")})` : "*";
  if (source === "gallica") {
    p.set("query", themeQuery);
    p.append("qf", `DATA_PROVIDER:"${BNF}"`);
  } else if (needOcr) {
    p.set("query", themeQuery);
    p.append("qf", `DATA_PROVIDER:(${OCR_PROVIDERS.map((x) => `"${x}"`).join(" OR ")})`);
  } else {
    const excl = EXCLUDED.map((x) => `NOT DATA_PROVIDER:"${x}"`).join(" AND ");
    p.set("query", themeQuery === "*" ? excl : `${themeQuery} AND ${excl}`);
  }
  const data = await fetchJson<SearchResponse>(`${SEARCH}?${p.toString()}`);
  // The LANGUAGE facet is per record and sometimes broad: keep only records
  // whose own language is one of the chosen ones.
  const items = (data.items ?? []).filter((it) => !langs.length || (it.language ?? []).some((l) => langs.includes(l.slice(0, 2))));
  return items.map((it): EuropeanaHit => {
    const full = it.title?.[0] ?? "";
    return {
      id: it.id,
      fullTitle: full,
      title: cleanTitle(full),
      provider: it.dataProvider?.[0] ?? "",
      country: it.country?.[0] ?? "",
      isShownBy: it.edmIsShownBy?.[0],
      isShownAt: it.edmIsShownAt?.[0],
      dateHint: it.edmTimespanLabel?.[0]?.def ?? it.year?.[0],
      language: it.language?.[0]?.slice(0, 2),
    };
  });
}

type Svc = { id?: string; "@id"?: string } | Array<{ id?: string; "@id"?: string }>;
interface Manifest {
  navDate?: string;
  items?: Array<{
    width: number;
    height: number;
    items: Array<{
      items: Array<{ body: { id: string; width?: number; height?: number; service?: Svc } }>;
    }>;
    annotations?: Array<{ id: string }>;
  }>;
}

const https = (u: string) => u.replace(/^http:\/\//, "https://");

function serviceId(s?: Svc): string | undefined {
  if (!s) return undefined;
  const one = Array.isArray(s) ? s[0] : s;
  return one?.id ?? one?.["@id"];
}

function imageCandidates(bodyId: string, svc: string | undefined, isShownBy?: string): string[] {
  const out: string[] = [];
  const body = https(bodyId);
  if (body.includes("gallica.bnf.fr")) {
    const m = body.match(/ark:\/12148\/([^/]+)\/f(\d+)/);
    if (m) {
      out.push(`https://gallica.bnf.fr/iiif/ark:/12148/${m[1]}/f${m[2]}/full/1600,/0/native.jpg`);
      out.push(`https://gallica.bnf.fr/ark:/12148/${m[1]}/f${m[2]}.highres`);
      out.push(`https://gallica.bnf.fr/iiif/ark:/12148/${m[1]}/f${m[2]}/full/1000,/0/native.jpg`);
    }
  } else if (svc) {
    out.push(`${https(svc)}/full/1600,/0/default.jpg`);
    out.push(`${https(svc)}/full/1000,/0/default.jpg`);
  } else if (body.includes("imageviewer.kb.nl")) {
    out.push(`${body}&w=1600`);
  }
  // The Rome national library image server never answers in time: go straight to the thumbnail.
  if (!body.includes("digitale.bnc.roma.sbn.it")) out.push(body);
  const thumbSrc = isShownBy ?? bodyId;
  out.push(
    `https://api.europeana.eu/thumbnail/v2/url.json?uri=${encodeURIComponent(thumbSrc)}&type=TEXT&size=w400`,
  );
  return Array.from(new Set(out));
}

interface AnnoPage {
  resources?: Array<{ resource: { "@id": string }; on: string | string[] }>;
  items?: Array<{ body: { id: string }; target: string | { id: string } }>;
}

async function loadEuropeanaOcr(
  annoUrl: string,
  width: number,
  height: number,
): Promise<{ lines: OcrLine[]; text: string } | null> {
  const sep = annoUrl.includes("?") ? "&" : "?";
  const page = await fetchJson<AnnoPage>(`${annoUrl}${sep}textGranularity=word`, 20000);
  const raw: Array<{ ref: string; target: string }> = [];
  for (const r of page.resources ?? []) {
    raw.push({ ref: r.resource["@id"], target: (Array.isArray(r.on) ? r.on[0] : r.on) ?? "" });
  }
  for (const r of page.items ?? []) {
    raw.push({ ref: r.body.id, target: typeof r.target === "string" ? r.target : r.target.id });
  }
  const textUrl = raw[0]?.ref.split("#")[0];
  if (!textUrl) return null;
  const res = await fetchWithTimeout(textUrl, 15000);
  const ft = (await res.json()) as { value?: string };
  const full = ft.value ?? "";
  const words: OcrLine[] = [];
  for (const r of raw) {
    const c = r.ref.match(/#char=(\d+),(\d+)/);
    const b = r.target.match(/#xywh=(\d+),(\d+),(\d+),(\d+)/);
    if (!c || !b) continue;
    const text = full.slice(Number(c[1]), Number(c[2])).replace(/\s+/g, " ").trim();
    if (!text) continue;
    words.push({
      text,
      x: Number(b[1]) / width,
      y: Number(b[2]) / height,
      w: Number(b[3]) / width,
      h: Number(b[4]) / height,
    });
  }
  // Reassemble physical lines without estimating word positions from character counts.
  const lines: OcrLine[] = [];
  for (const word of words.sort((a, b) => a.y - b.y || a.x - b.x)) {
    const line = lines.find(l => Math.abs((l.y + l.h / 2) - (word.y + word.h / 2)) < Math.min(l.h, word.h) * .45 && word.x >= l.x && word.x - (l.x + l.w) < Math.max(word.h * 3, .025));
    if (!line) { lines.push({ ...word, words: [word] }); continue; }
    const right = Math.max(line.x + line.w, word.x + word.w);
    const bottom = Math.max(line.y + line.h, word.y + word.h);
    line.y = Math.min(line.y, word.y);
    line.w = right - line.x;
    line.h = bottom - line.y;
    line.text += ` ${word.text}`;
    line.words?.push(word);
  }
  return { lines, text: full };
}

export async function loadEuropeanaPage(hit: EuropeanaHit, withOcr: boolean): Promise<FrontPage> {
  const m = await fetchJson<Manifest>(
    `https://iiif.europeana.eu/presentation${hit.id}/manifest?format=3&wskey=${EUROPEANA_KEY}`,
  );
  const canvas = m.items?.[0];
  if (!canvas) throw new Error("Manifeste sans page");
  const body = canvas.items?.[0]?.items?.[0]?.body;
  if (!body?.id) throw new Error("Pas d'image");
  const width = body.width || canvas.width;
  const height = body.height || canvas.height;
  if (!width || !height) throw new Error("Dimensions inconnues");

  const date = (m.navDate ?? hit.dateHint ?? "").slice(0, 10);
  const year = extractYear(date) ?? extractYear(hit.fullTitle);
  if (!year) throw new Error("Date inconnue");

  let ocr: { lines: OcrLine[]; text: string } | null = null;
  const anno = canvas.annotations?.[0]?.id;
  if (withOcr && anno) {
    try {
      ocr = await loadEuropeanaOcr(anno, width, height);
    } catch {
      ocr = null;
    }
  }

  const isGallica = hit.provider === BNF;
  return {
    id: `eu:${hit.id}`,
    source: isGallica ? "gallica" : "europeana",
    title: hit.title,
    fullTitle: hit.fullTitle.replace(/\s+-\s+\d{4}.*$/, ""),
    country: COUNTRY_FR[hit.country] ?? hit.country,
    provider: PROVIDER_FR[hit.provider] ?? hit.provider,
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : String(year),
    year,
    imageUrls: imageCandidates(body.id, serviceId(body.service), hit.isShownBy),
    aspect: height / width,
    link: https(hit.isShownAt ?? `https://www.europeana.eu/item${hit.id}`),
    lines: ocr?.lines.length ? ocr.lines : null,
    fullText: ocr?.text || null,
  };
}
