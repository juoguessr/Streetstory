import { fetchJson, fetchWithTimeout } from "./net";
import { norm } from "./text";
import type { LangId } from "./types";

/**
 * Light event & entity linking for OCR'd front pages.
 *
 * Events: a catalog of dated, notable events built from Wikidata
 * (scripts/build-events.py → public/data/events.json). A page is linked to an
 * event published up to {@link WINDOW_DAYS} days after it when its OCR text
 * contains the event's distinctive name words and context keywords
 * (places, participants, countries).
 *
 * Entities: recurring capitalised names of the OCR text, searched live on
 * Wikidata and kept only when temporally plausible (a person alive and adult
 * at the date of the issue).
 */

export interface HistEvent {
  q: string;
  d: string;
  n: number;
  en: string;
  fr: string;
  de: string;
  k: string[];
}

export interface EventLink {
  event: HistEvent;
  score: number;
  evidence: string[];
}

export interface EntityLink {
  qid: string;
  label: string;
  description: string;
  kind: "person" | "place" | "other";
  mention: string;
}

export const WINDOW_DAYS = 45;
/** Before the telegraph cable (1866) foreign news took weeks to cross the ocean. */
export const windowFor = (date: string) => (Number(date.slice(0, 4)) < 1866 ? 100 : WINDOW_DAYS);
const DAY = 86400000;

let eventsPromise: Promise<HistEvent[]> | null = null;
export function loadEvents(): Promise<HistEvent[]> {
  eventsPromise ??= fetchJson<HistEvent[]>("/data/events.json", 20000).catch((e) => {
    eventsPromise = null;
    throw e;
  });
  return eventsPromise;
}

/** Links precomputed by scripts/link-events.ts: ALTO file → event. */
export type EventPages = Record<string, { q: string; s: number; ev: string[] }>;
let pagesPromise: Promise<EventPages> | null = null;
export function loadEventPages(): Promise<EventPages> {
  pagesPromise ??= fetchJson<EventPages>("/data/event-pages.json", 20000).catch(() => ({}));
  return pagesPromise;
}

export const eventLabel = (e: HistEvent, lang: LangId) => e[lang] || e.en;

/** Words that say what kind of event it is, not which one. */
const GENERIC = new Set(norm(`
  the of and in on at to for de la le les des du et von der die das und im am
  battle war wars world first second third great revolution revolt rebellion uprising treaty
  peace conference congress election elections presidential general campaign siege crisis front
  civil national international assassination massacre expedition fire earthquake flood disaster
  sinking empire kingdom republic united states state government army navy royal declaration act
  movement independence occupation invasion offensive operation affair strike riot riots trial
  north south east west eastern western new old city river island islands sea ocean summer winter
  olympics games exposition exhibition universal century day days year period people party
  post office fort defense defence attack bombing coup incident escape transfer charter bloody
  spring autumn black white golden iron long night little march hundred thousand
  union soviet nazi communist liberation landing raid mutiny proclamation agreement pact
  january february march april june july august september october november december
  monday tuesday wednesday thursday friday saturday sunday
`).split(" "));
/** Nationalities and big countries: frequent in any news, weak evidence on their own. */
const WEAK = new Set(norm(`
  american americans french british english german germans russian italian spanish mexican
  chinese japanese irish austrian prussian turkish ottoman greek polish dutch belgian
  america france britain england germany russia italy spain mexico china japan ireland
  austria prussia turkey greece poland europe european europe africa asia
`).split(" "));

const tokens = (s: string) => norm(s).split(" ").filter((t) => t.length >= 4 && !/^\d+$/.test(t));

export function linkEvents(text: string, date: string, events: HistEvent[]): EventLink[] {
  const t = new Date(date).getTime();
  if (!text || Number.isNaN(t)) return [];
  // Count only proper-noun uses: a word also printed in lower case ("dead",
  // "light", "street") is ordinary vocabulary, not a name.
  const caps = new Map<string, number>();
  const lower = new Map<string, number>();
  for (const raw of text.split(/[^\p{L}]+/u)) {
    if (raw.length < 4) continue;
    const n = norm(raw);
    const m = /^\p{Lu}/u.test(raw) ? caps : lower;
    m.set(n, (m.get(n) ?? 0) + 1);
  }
  const words = new Map<string, number>();
  for (const [w, c] of caps) if ((lower.get(w) ?? 0) <= c / 5) words.set(w, c);
  const out: EventLink[] = [];
  const win = windowFor(date);
  for (const e of events) {
    const age = (t - new Date(e.d).getTime()) / DAY;
    if (age < 0 || age > win) continue;
    // Wikidata dates are sometimes wrong: "Paris Uprising of 1832" cannot be news in 1831.
    const labelYears = (e.en.match(/\b1[6-9]\d{2}\b/g) ?? []).map(Number);
    if (labelYears.length && !labelYears.some((y) => y <= Number(date.slice(0, 4)))) continue;
    const name = new Set([...tokens(e.en), ...tokens(e.fr), ...tokens(e.de)].filter((w) => !GENERIC.has(w) && !WEAK.has(w)));
    const ctx = new Set([...tokens(e.en), ...e.k.flatMap(tokens)].filter((w) => !GENERIC.has(w) && !name.has(w)));
    const evidence: string[] = [];
    let score = 0;
    let named = 0;
    for (const w of name) {
      const f = words.get(w) ?? 0;
      if (f) { score += 3 + Math.min(3, f - 1); named++; evidence.push(w); }
    }
    let context = 0;
    for (const w of ctx) {
      const f = words.get(w) ?? 0;
      if (!f) continue;
      score += WEAK.has(w) ? 0.5 : Math.min(2, f);
      if (!WEAK.has(w)) context++;
      evidence.push(w);
    }
    // Need the event's own name on the page, backed by context or repetition;
    // events named only by nationalities ("Mexican–American War") need 3 specific clues.
    if (name.size ? !named || score < 6 : context < 3) continue;
    out.push({ event: e, score, evidence });
  }
  return out.sort((a, b) => b.score - a.score || b.event.n - a.event.n).slice(0, 3);
}

/** Pages published shortly after a notable event: worth checking with OCR. */
export function eventsNear(date: string, events: HistEvent[], minLinks = 18): HistEvent[] {
  const t = new Date(date).getTime();
  const win = windowFor(date);
  return events.filter((e) => {
    const age = (t - new Date(e.d).getTime()) / DAY;
    return e.n >= minLinks && age >= 0 && age <= win;
  });
}

const STOP_START = new Set(["The", "A", "An", "In", "On", "At", "Of", "And", "For", "To", "By", "From", "With", "Le", "La", "Les", "Der", "Die", "Das", "Mr", "Mrs", "Dr", "Gen", "Col", "Capt", "Hon", "Rev", "St", "New"]);
const MONTH_WORDS = new Set(norm("January February March April May June July August September October November December Monday Tuesday Wednesday Thursday Friday Saturday Sunday").split(" "));

/** Recurring capitalised names ("Abraham Lincoln", "Port Arthur") in OCR text. */
export function candidateNames(text: string, max = 6): string[] {
  const counts = new Map<string, number>();
  const re = /\b([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){1,2})\b/g;
  for (const m of text.matchAll(re)) {
    const parts = (m[1] ?? "").split(/\s+/);
    while (parts.length && STOP_START.has(parts[0]!)) parts.shift();
    if (parts.length < 2 || parts.some((p) => MONTH_WORDS.has(p.toLowerCase()))) continue;
    const name = parts.join(" ");
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, max).map(([n]) => n);
}

interface WdClaimTime { mainsnak?: { datavalue?: { value?: { time?: string; id?: string } } } }
const claimYear = (c?: WdClaimTime[]) => {
  const t = c?.[0]?.mainsnak?.datavalue?.value?.time;
  return t ? Number(t.slice(1, 5)) * (t.startsWith("-") ? -1 : 1) : null;
};

/** Live Wikidata entity linking with a temporal plausibility check. */
export async function linkEntities(text: string, year: number, lang: LangId): Promise<EntityLink[]> {
  const names = candidateNames(text);
  if (!names.length) return [];
  const api = "https://www.wikidata.org/w/api.php?origin=*&format=json";
  const hits = await Promise.all(names.map(async (name) => {
    try {
      const r = await fetchWithTimeout(`${api}&action=wbsearchentities&type=item&limit=1&language=en&uselang=${lang}&search=${encodeURIComponent(name)}`, 10000);
      const j = (await r.json()) as { search?: { id: string; label?: string; description?: string; match?: { type?: string } }[] };
      const h = j.search?.[0];
      return h && h.match?.type !== "alias" ? { name, id: h.id } : null;
    } catch { return null; }
  }));
  const found = hits.filter((h): h is { name: string; id: string } => !!h);
  if (!found.length) return [];
  const r = await fetchWithTimeout(`${api}&action=wbgetentities&props=labels|descriptions|claims&languages=${lang}|en&ids=${[...new Set(found.map((f) => f.id))].join("|")}`, 12000);
  const j = (await r.json()) as { entities?: Record<string, { labels?: Record<string, { value: string }>; descriptions?: Record<string, { value: string }>; claims?: Record<string, WdClaimTime[]> }> };
  const out: EntityLink[] = [];
  for (const f of found) {
    const e = j.entities?.[f.id];
    if (!e || out.some((o) => o.qid === f.id)) continue;
    const claims = e.claims ?? {};
    const human = (claims["P31"] ?? []).some((c) => c.mainsnak?.datavalue?.value?.id === "Q5");
    const born = claimYear(claims["P569"]);
    const died = claimYear(claims["P570"]);
    const founded = claimYear(claims["P571"]);
    if (human && (born === null || born > year - 15 || (died !== null && died < year - 1))) continue;
    if (!human && founded !== null && founded > year) continue;
    const place = !human && !!claims["P625"];
    if (!human && !place && !claims["P571"]) continue;
    out.push({
      qid: f.id,
      label: e.labels?.[lang]?.value ?? e.labels?.["en"]?.value ?? f.name,
      description: e.descriptions?.[lang]?.value ?? e.descriptions?.["en"]?.value ?? "",
      kind: human ? "person" : place ? "place" : "other",
      mention: f.name,
    });
  }
  return out;
}
