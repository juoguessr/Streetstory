import type { Mask, OcrLine } from "./types";
import { MAX_POINTS } from "./types";

export type Rng = () => number;

export const stripDiacritics = (s: string) => s.normalize("NFD").replace(/\p{M}+/gu, "");
export const norm = (s: string) =>
  stripDiacritics(s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export function shuffle<T>(arr: T[], rng: Rng = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur: number[] = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (cur[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[n] ?? 0;
}

/** "Le Petit Journal - 1889-05-07" → "Le Petit Journal"; "Kaleva, nr: 82" → "Kaleva". */
export function cleanTitle(raw: string): string {
  let t = (raw || "").trim();
  t = t.replace(/\s+-\s+\d{4}.*$/, "");
  t = t.replace(/,\s*(nr|no|n°)\.?:?\s*\d+.*$/i, "");
  t = t.replace(/,\s*\d{4}\b.*$/, "");
  t = t.replace(/\s*\[[^\]]*\]\s*/g, " ");
  t = t.split(/\s+:\s+|\s*:\s+|\s*\/\s*|\s+;\s+/)[0] ?? t;
  t = t
    .replace(/[.;,:\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  return t || raw.trim();
}

export function extractYear(s: string | undefined | null): number | null {
  if (!s) return null;
  const m = String(s).match(/\b(1[5-9]\d{2}|20\d{2})\b/);
  return m ? Number(m[1]) : null;
}

const FR_MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

export function formatDateFr(date: string): string {
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return date;
  const d = Number(m[3]);
  return `${d === 1 ? "1er" : d} ${FR_MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/** Year guess: 5000 points when exact, decaying with distance. */
export function yearScore(guess: number, answer: number): number {
  const d = Math.abs(Math.round(guess) - answer);
  return Math.round(MAX_POINTS * Math.exp(-d / 12));
}

export function choiceScore(correct: boolean): number {
  return correct ? MAX_POINTS : 0;
}

/* ------------------------------------------------------------------ */
/* Word quality heuristics (language agnostic, OCR tolerant)           */
/* ------------------------------------------------------------------ */

const VOWELS =
  /[aeiouyàâäáãåæéèêëíìîïóòôöõøœúùûüýÿąęėįųūıаеёиоуыэюяαεηιουωάέήίόύώ]/i;

export const trimPunct = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

export function isGoodWord(w: string): boolean {
  if (!/^\p{L}{4,18}$/u.test(w)) return false;
  if (!VOWELS.test(w)) return false;
  if (/(.)\1\1/u.test(w)) return false;
  const upper = w === w.toUpperCase();
  const capOrLower = w.slice(1) === w.slice(1).toLowerCase();
  return upper || capOrLower;
}

export function wordFrequencies(text: string): Map<string, number> {
  const freq = new Map<string, number>();
  for (const raw of text.split(/\s+/)) {
    const w = trimPunct(raw);
    if (w.length < 2) continue;
    const k = w.toLowerCase();
    freq.set(k, (freq.get(k) ?? 0) + 1);
  }
  return freq;
}

function median(nums: number[]): number {
  if (!nums.length) return 0;
  const s = nums.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
}

const YEAR_RE = /\b(1[5-9]\d{2}|20[0-6]\d)\b/;

function titleTokens(title: string): string[] {
  const toks = norm(title)
    .split(" ")
    .filter((t) => t.length >= 4);
  return toks.length ? toks : norm(title).split(" ").filter((t) => t.length >= 3);
}

function tokenMatchesTitle(token: string, tTokens: string[]): boolean {
  // "PEOPLE'S" → "people s": compare each part, not only the joined form.
  return norm(token).split(" ").some((n) => n.length >= 3 && tTokens.some((t) => n === t || (t.length >= 5 && levenshtein(n, t) <= 1)));
}

function lineMatchesTitle(line: OcrLine, tTokens: string[]): boolean {
  return line.text.split(/\s+/).some((tok) => tokenMatchesTitle(tok, tTokens));
}

export interface HeadlinePick {
  line: OcrLine;
  answer: string;
  before: string;
  after: string;
  choices: string[];
}

function matchCase(word: string, model: string): string {
  if (model === model.toUpperCase()) return word.toUpperCase();
  const first = model.charAt(0);
  if (first && first === first.toUpperCase())
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  return word.toLowerCase();
}

/**
 * Find a large-type line (a headline) with clean OCR, hide one word and build
 * three distractors from other plausible words of the same page.
 */
/** Frequent headline filler: never the word to find. */
const COMMON_HEADLINE = new Set(norm(`
  says said will would could should have been were they their them there then than that this these those with from into over
  about after before more most much many make made takes take gets give given what when where which while also only just
  very some such other again first last next year years week weeks days today new news great big men man women
  dans pour avec sans sous entre contre leurs elles cette sont était être avoir plus tous toute après avant depuis
  nous vous mais comme aussi encore notre votre grand grande grands nouveau nouvelle hier demain jour
  nicht sind eine einer eines dass auch noch nach über unter wird werden wurde haben neue neuen großer heute gestern
`).split(/\s+/).filter(Boolean));

/**
 * Warmth of a typed guess, 0-100 (Cémantix-style thermometer). Spelling-based:
 * shared letter pairs, same start and similar length.
 */
/** Points for a typed answer found on try n (1-based). */
export const typedScore = (tries: number) => Math.max(1000, 5000 - (tries - 1) * 800);

export function wordProximity(guess: string, answer: string): number {
  const g = norm(guess).replace(/\s/g, ""), a = norm(answer).replace(/\s/g, "");
  if (!g || !a) return 0;
  if (g === a) return 100;
  const pairs = (w: string) => { const m = new Map<string, number>(); for (let i = 0; i < w.length - 1; i++) { const p = w.slice(i, i + 2); m.set(p, (m.get(p) ?? 0) + 1); } return m; };
  const pg = pairs(g), pa = pairs(a);
  let common = 0;
  for (const [p, c] of pg) common += Math.min(c, pa.get(p) ?? 0);
  const dice = (2 * common) / Math.max(1, g.length - 1 + a.length - 1);
  let prefix = 0;
  while (prefix < Math.min(g.length, a.length) && g[prefix] === a[prefix]) prefix++;
  const len = 1 - Math.min(1, Math.abs(g.length - a.length) / a.length);
  return Math.min(99, Math.round(100 * (0.6 * dice + 0.25 * Math.min(1, prefix / Math.min(4, a.length)) + 0.15 * len)));
}

export function pickHeadline(
  lines: OcrLine[],
  fullText: string,
  title: string,
  rng: Rng = Math.random,
): HeadlinePick | null {
  const textLines = lines.filter((l) => l.text.replace(/\s/g, "").length > 3);
  if (textLines.length < 10) return null;
  const med = median(textLines.map((l) => l.h));
  const freq = wordFrequencies(fullText);
  const tTokens = titleTokens(title);

  type Cand = { line: OcrLine; tokens: string[]; eligible: number[]; score: number };
  const cands: Cand[] = [];
  for (const line of textLines) {
    if (line.y < .1 || line.y > .65 || line.w < .18 || line.h < .012) continue;
    if (line.h < med * 1.45) continue;
    if (YEAR_RE.test(line.text)) continue;
    const tokens = line.text.split(/\s+/).filter(Boolean);
    if (tokens.length < 2 || tokens.length > 14) continue;
    if (/\b(goods|soap|oats|sale|prices?|store|remedy|shirts|grocery)\b/i.test(line.text)) continue;
    const compact = line.text.replace(/\s/g, "");
    const letters = (compact.match(/\p{L}/gu) ?? []).length;
    if (letters / compact.length < 0.78) continue;
    // Body text with a stray tall OCR box is not a headline.
    const capitals = (compact.match(/\p{Lu}/gu) ?? []).length;
    if (capitals / Math.max(1, letters) < .6) continue;
    if (lineMatchesTitle(line, tTokens) && line.y < 0.3) continue;
    let plausible = 0;
    let recurring = 0;
    let counted = 0;
    const eligible: number[] = [];
    tokens.forEach((tok, i) => {
      const w = trimPunct(tok);
      const f = freq.get(w.toLowerCase()) ?? 0;
      if (w.length >= 2) {
        counted++;
        if (f >= 2) recurring++;
      }
      if (isGoodWord(w)) {
        plausible++;
        // a word that appears elsewhere on the page is very likely real (not OCR noise)
        if (f >= 2) eligible.push(i);
      } else if (/^\p{L}{1,3}$/u.test(w)) {
        plausible++;
      }
    });
    // Never guess a missing word's rectangle: only use archive word coordinates.
    const located = eligible.filter(i => line.words?.some(w => norm(w.text) === norm(trimPunct(tokens[i] ?? ""))));
    eligible.splice(0, eligible.length, ...located);
    const clean = tokens.filter((tok) => {
      const w = trimPunct(tok);
      if (!/^\p{L}+(?:['’-]\p{L}+)?$/u.test(w)) return false;
      if (w !== w.toUpperCase() && w.slice(1) !== w.slice(1).toLowerCase()) return false;
      // real words are long, or short but repeated on the page
      return w.length >= 3 || (freq.get(w.toLowerCase()) ?? 0) >= 3;
    }).length;
    if (clean / tokens.length < 0.85) continue;
    if (plausible / tokens.length < 0.75 || !eligible.length) continue;
    if (!counted || recurring / counted < 0.6) continue;
    // favour multi-word headlines over isolated big words
    const score = line.h * plausible * (tokens.length >= 2 ? 1.6 : 1) * (line.y < 0.12 ? 0.6 : 1);
    cands.push({ line, tokens, eligible, score });
  }
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);

  for (const cand of cands.slice(0, 4)) {
    const tok = (i: number) => cand.tokens[i] ?? "";
    // A key word (name, place, strong noun), not filler like "SAYS" or "WILL".
    const keyWords = cand.eligible.filter((i) => !COMMON_HEADLINE.has(norm(trimPunct(tok(i)))) && trimPunct(tok(i)).length >= 4);
    const byLen = (keyWords.length ? keyWords : cand.eligible)
      .slice()
      .sort((a, b) => trimPunct(tok(b)).length - trimPunct(tok(a)).length);
    const idx = byLen[Math.min(byLen.length - 1, Math.floor(rng() * Math.min(2, byLen.length)))] ?? 0;
    const answer = trimPunct(tok(idx));
    const ans = norm(answer);

    let pool: { w: string; f: number }[] = [];
    for (const tol of [2, 4, 99]) {
      pool = [];
      for (const [w, f] of freq) {
        if (!isGoodWord(w)) continue;
        if (Math.abs(w.length - answer.length) > tol) continue;
        const n = norm(w);
        if (n === ans || levenshtein(n, ans) <= 2) continue;
        pool.push({ w, f });
      }
      if (pool.filter((p) => p.f >= 2).length >= 3) break;
    }
    const strong = shuffle(
      pool.filter((p) => p.f >= 2),
      rng,
    );
    const weak = shuffle(
      pool.filter((p) => p.f < 2),
      rng,
    );
    const picked: string[] = [];
    const seen = new Set<string>([ans]);
    for (const p of [...strong, ...weak]) {
      const n = norm(p.w);
      if (seen.has(n)) continue;
      seen.add(n);
      picked.push(matchCase(p.w, answer));
      if (picked.length === 3) break;
    }
    if (picked.length < 3) continue;

    const raw = tok(idx);
    const at = raw.indexOf(answer);
    const lead = raw.slice(0, at);
    const tail = raw.slice(at + answer.length);
    const beforeStr = cand.tokens.slice(0, idx).join(" ");
    const afterStr = cand.tokens.slice(idx + 1).join(" ");
    return {
      line: cand.line,
      answer,
      before: beforeStr + (beforeStr ? " " : "") + lead,
      after: tail + (afterStr ? ` ${afterStr}` : ""),
      choices: shuffle([answer, ...picked], rng),
    };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Masks                                                               */
/* ------------------------------------------------------------------ */

const MONTHS = norm(
  [
    "janvier février mars avril mai juin juillet août septembre octobre novembre décembre",
    "january february march april june july august september october november december",
    "januar februar märz juni juli oktober dezember",
    "januari februari maart mei augustus",
    "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre",
    "gennaio febbraio aprile maggio giugno luglio settembre ottobre dicembre",
    "stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia",
    "janvāris februāris marts aprīlis maijs jūnijs jūlijs augusts septembris oktobris novembris decembris",
    "tammikuuta helmikuuta maaliskuuta huhtikuuta toukokuuta kesäkuuta heinäkuuta elokuuta syyskuuta lokakuuta marraskuuta joulukuuta",
    "lundi mardi mercredi jeudi vendredi samedi dimanche monday tuesday wednesday thursday friday saturday sunday",
    "montag dienstag mittwoch donnerstag freitag samstag sonntag sonnabend",
    "lunes martes miércoles jueves viernes sábado domingo lunedì martedì mercoledì giovedì venerdì sabato domenica",
  ].join(" "),
)
  .split(" ")
  .filter(Boolean);
const MONTH_SET = new Set(MONTHS);

export function pad(m: Mask, px = 0.006, py = 0.004): Mask {
  const x = Math.max(0, m.x - px);
  const y = Math.max(0, m.y - py);
  return {
    ...m,
    x,
    y,
    w: Math.min(1 - x, m.w + px * 2),
    h: Math.min(1 - y, m.h + py * 2),
  };
}

const OCR_YEAR_SOURCE = "(?<![\\p{L}\\p{N}])(?:[1Il|]\\s*[5-9]\\s*[0-9OoIl|]\\s*[0-9OoIl|]|2\\s*[0Oo]\\s*[0-6]\\s*[0-9OoIl|])(?![\\p{L}\\p{N}])";
function hasOcrYear(text: string): boolean {
  return new RegExp(OCR_YEAR_SOURCE, "u").test(text);
}

function isYearText(text: string, year: number): boolean {
  if (hasOcrYear(text)) return true;
  return text.replace(/[Il|]/g, "1").replace(/[Oo]/g, "0").replace(/[^0-9]/g, "") === String(year);
}

/** Group lines printed on the same row (vertical centres close together). */
function rowsOf(lines: OcrLine[]): OcrLine[][] {
  const rows: OcrLine[][] = [];
  for (const l of lines.slice().sort((p, q) => p.y - q.y)) {
    const c = l.y + l.h / 2;
    const row = rows.find(r => r.some(o => Math.abs(o.y + o.h / 2 - c) < Math.max(o.h, l.h) * 0.6));
    if (row) row.push(l);
    else rows.push([l]);
  }
  return rows;
}

const wordsOf = (l: OcrLine): OcrLine[] => (l.words?.length ? l.words : [l]);
const isDateWord = (w: string) => {
  const n = norm(w);
  return n.length >= 3 && (MONTH_SET.has(n) || (n.length >= 6 && MONTHS.some(m => m.length >= 6 && levenshtein(m, n) <= 1)));
};
/** A token that looks like a printed year, even badly read ("1S31", "189G"). */
const looksLikeYear = (w: string) => {
  const c = w.replace(/[^\p{L}\p{N}|]/gu, "");
  // "15-NO" (issue number) is not a year: only digit look-alikes are allowed.
  return /^[1Il|][0-9OoIlSBGZ|]{3}$/.test(c) && (c.match(/[0-9]/g) ?? []).length >= 2;
};

/**
 * The dateline: the thin row printed just under the masthead
 * ("CHARLESTOWN, THURSDAY, NOVEMBER 24, 1831."). Found by position and
 * date words, so it is located even when OCR mangled the year itself.
 */
export function findDateline(lines: OcrLine[] | null, year: number): OcrLine[] | null {
  if (!lines?.length) return null;
  const text = lines.filter(l => l.text.replace(/\s/g, "").length > 1);
  const med = median(text.map(l => l.h));
  const top = text.filter(l => l.y < 0.32);
  const exact = (w: string) => w.replace(/[Il|]/g, "1").replace(/[Oo]/g, "0").replace(/[^0-9]/g, "") === String(year);
  const hasDate = (l: OcrLine) => l.text.split(/\s+/).some(t => isDateWord(t) || (exact(t) && t.replace(/\D/g, "").length === 4));
  const tail3 = (t: string) => t.length <= 6 && t.replace(/\D/g, "") === String(year).slice(1);
  const yearish = (l: OcrLine) => l.text.split(/\s+/).some(t => looksLikeYear(t) || exact(t) || tail3(t));
  // A tall line holding a date is a big dateline, not the masthead.
  const masthead = top.filter(l => l.y < 0.25 && l.h > med * 1.8 && !hasDate(l)).sort((p, q) => q.h - p.h)[0];
  const start = masthead ? masthead.y + masthead.h * 0.6 : 0;
  const end = masthead ? masthead.y + masthead.h + 0.07 : 0.2;
  // Inner pages carry a running header ("2—Hardin Tribune-Herald, Thursday, October 12")
  // above the name: dated rows are searched from the very top.
  const rows = rowsOf(top.filter(l => l.y <= end && (l.y >= start || hasDate(l)) && (l.h < med * 2.6 || hasDate(l) || yearish(l))));
  // The first row carrying a date in a wide piece (narrow body columns excluded)…
  let dated: OcrLine[] | null = null;
  // "Entered as second class matter, November 25th, 1910" also carries dates:
  // a row printing the answer year itself beats one with date words only.
  const fullYear = (l: OcrLine) => l.text.split(/\s+/).some(t => exact(t) || tail3(t));
  const withDate = rows.filter(r => r.some(l => l.w > 0.18 && hasDate(l)));
  const ordered = [...withDate.filter(r => r.some(fullYear)), ...withDate.filter(r => !r.some(fullYear))];
  for (const row of ordered) {
    const pieces = row.filter(l => l.w > 0.18 && hasDate(l));
    if (!pieces.length) continue;
    // Neighbours printed on the same row but just past the search window ("*837.").
    const same = (l: OcrLine) => pieces.some(p => Math.abs(p.y + p.h / 2 - l.y - l.h / 2) < Math.max(p.h, l.h) * 0.6);
    dated = [...new Set([...row, ...top.filter(same)])].filter(l => pieces.includes(l) || yearish(l));
    break;
  }
  // …or a full-width thin row whose OCR is unreadable (the date is still printed there).
  // It must sit right under the name and be one wide line (not two header ears),
  // otherwise it is just the first line of body text.
  const garbled = rows.find(r => r.length <= 3 && r[0]!.y >= start && r[0]!.y <= start + 0.05 && !r.some(hasDate) &&
    Math.max(...r.map(l => l.w)) > 0.6) ?? null;
  if (dated && garbled) return dated[0]!.y <= garbled[0]!.y + 0.03 ? dated : garbled;
  return dated ?? garbled;
}

/**
 * Year games: hide ONLY the printed year of the dateline (plus the exact
 * year when it is repeated in the header or in headline-size type).
 * Body text is never blacked out. When the year in the dateline cannot be
 * read, the date part of that row (or the whole thin row) is covered.
 */
export function dateMasks(lines: OcrLine[] | null, year: number): Mask[] {
  if (!lines?.length) return [];
  const row = findDateline(lines, year);
  if (!row) return [];
  const masks: Mask[] = [];
  const box = (ws: OcrLine[]): Mask => {
    const x = Math.min(...ws.map(w => w.x)), y = Math.min(...ws.map(w => w.y));
    return pad({ x, y, w: Math.max(...ws.map(w => w.x + w.w)) - x, h: Math.max(...ws.map(w => w.y + w.h)) - y }, 0.005, 0.003);
  };
  // A "word" box spanning half the page is an OCR artefact, not a year.
  const words = row.slice().sort((p, q) => p.x - q.x).flatMap(wordsOf).filter(w => w.w < 0.12 || !row.every(l => l.words?.length));
  const hasBoxes = row.every(l => l.words?.length);
  let found = false;
  for (let i = 0; hasBoxes && i < words.length; i++) {
    const w = words[i] as OcrLine;
    const n = words[i + 1];
    // "*837." — the first digit lost but the rest of the year intact.
    const tail = w.text.replace(/\D/g, "");
    if (isYearText(w.text, year) || looksLikeYear(w.text) || (tail.length === 3 && w.text.length <= 6 && tail === String(year).slice(1))) { masks.push(box([w])); found = true; continue; }
    if (n && /^\W*[0-9OoIl|]{2}\W*$/.test(w.text) && /^\W*[0-9OoIl|]{2}\W*$/.test(n.text)) {
      masks.push(box([w, n])); found = true; i++;
    }
  }
  if (!found) {
    const m = hasBoxes ? words.map(w => isDateWord(w.text)).lastIndexOf(true) : -1;
    // "NOVEMBER 24, 18?1" — the year follows the month: hide what follows it.
    const after = m >= 0 ? words.slice(m + 1, m + 4).filter(w => !/^(no|vol|n°|price|prix)\b/i.test(w.text)) : [];
    if (after.length) masks.push(box(after));
    else masks.push(...row.map(l => box([l])));
  }
  // The exact year printed again in big type or in the header ears.
  const med = median(lines.map(l => l.h));
  for (const l of lines) {
    // Header zone (down to the dateline) or headline type only: a year quoted in
    // small body print would just scatter black blocks over the columns.
    const rowBottom = Math.max(...row.map(r => r.y + r.h));
    if (row.includes(l) || !(l.y + l.h <= rowBottom + 0.01 || l.h > med * 1.8)) continue;
    for (const w of wordsOf(l)) {
      const digits = w.text.replace(/[Il|]/g, "1").replace(/[Oo]/g, "0").replace(/[^0-9]/g, "");
      if (digits === String(year) && w.w < 0.12 && (l.words?.length || w.text.length < 12)) masks.push(box([w]));
    }
  }
  return masks;
}

/** A year game is only playable when the dateline row was located. */
export function datelineHidden(lines: OcrLine[] | null, year: number): boolean {
  return findDateline(lines, year) !== null;
}

/**
 * Journal game: hide ONLY the newspaper's name — the masthead and title
 * words near the top. Returns [] when the name cannot be located.
 */
export function titleMasks(lines: OcrLine[] | null, title: string): Mask[] {
  if (!lines?.length) return [];
  const tTokens = titleTokens(title);
  const textLines = lines.filter((l) => l.text.replace(/\s/g, "").length > 1);
  const med = median(textLines.map((l) => l.h));
  const masks: Mask[] = [];
  const overlaps = (m: Mask) =>
    masks.some((o) => m.y < o.y + o.h && m.y + m.h > o.y && m.x < o.x + o.w && m.x + m.w > o.x);
  const masthead = textLines
    .filter((l) => l.y < 0.3 && l.h > med * 1.3 && lineMatchesTitle(l, tTokens))
    .sort((a, b) => b.h - a.h)[0];
  if (masthead) {
    // The whole name row in large type: fancy mastheads are OCR'd in fragments
    // ("F REPUBLICAN"), so cover every tall piece printed on that row — nothing below it.
    const boxes = textLines.filter(l =>
      l.h > masthead.h * .45 && l.y < masthead.y + masthead.h * .8 && l.y + l.h > masthead.y + masthead.h * .2);
    const x = Math.min(...boxes.map(l => l.x));
    const y = Math.min(...boxes.map(l => l.y));
    const right = Math.max(...boxes.map(l => l.x + l.w));
    const bottom = Math.max(...boxes.map(l => l.y + l.h));
    masks.push({ ...pad({ x, y, w: right - x, h: bottom - y }, 0.01, 0.006), label: "Titre masqué" });
  }
  // Repetitions of the name (running heads, "THE CALEDONIAN" boxes): words only, and
  // only where most of the title is printed — a lone common word stays visible.
  const need = tTokens.length <= 3 ? tTokens.length : Math.ceil(tTokens.length * .6);
  for (const l of textLines) {
    if (l.y > 0.4 || !lineMatchesTitle(l, tTokens)) continue;
    const found = new Set(norm(l.text).split(" ").flatMap(n => tTokens.filter(t => n === t || (t.length >= 5 && levenshtein(n, t) <= 1))));
    // A short line such as "THE SENTINEL" is a running name even with one title word.
    const short = l.text.split(/\s+/).filter(Boolean).length <= 4 && [...found].some(t => t.length >= 6);
    if (found.size < need && !short) continue;
    const parts = l.words?.length ? l.words.filter(w => tokenMatchesTitle(w.text, tTokens)) : [l];
    for (const part of parts) {
      const m = pad(part, 0.004, 0.003);
      if (!overlaps(m)) masks.push(m);
    }
  }
  return masks;
}

/**
 * Hide the missing word in the chosen headline and wherever it is printed
 * again in headline-size type. Small body text is never blacked out.
 */
export function headlineMasks(lines: OcrLine[], answer: string, headline?: OcrLine): Mask[] {
  const target = norm(answer);
  const med = median(lines.map(l => l.h));
  return lines.flatMap(line => {
    if (line !== headline && line.h < med * 1.6) return [];
    if (line.words?.length) return line.words.filter(w => norm(w.text) === target).map(w => pad(w, .003, .003));
    return line.text.split(/\s+/).some(w => norm(w) === target) ? [pad(line, .005, .004)] : [];
  });
}

/* ------------------------------------------------------------------ */
/* OCR text redaction                                                  */
/* ------------------------------------------------------------------ */

const block = (len: number) => "▇".repeat(Math.max(3, Math.min(len, 12)));

export function redactYears(text: string): string {
  return text.replace(new RegExp(OCR_YEAR_SOURCE, "gu"), m => block(m.length));
}

export function redactWords(text: string, matcher: (word: string) => boolean): string {
  return text.replace(/\p{L}+/gu, (w) => (matcher(w) ? block(w.length) : w));
}

export function redactTitle(text: string, title: string): string {
  const tTokens = titleTokens(title);
  return redactWords(text, (w) => tokenMatchesTitle(w, tTokens));
}

export function redactAnswer(text: string, answer: string): string {
  const a = norm(answer);
  return redactWords(text, (w) => norm(w) === a);
}

export function sameAnswer(a: string, b: string): boolean {
  return norm(a) === norm(b);
}
