import { FRENCH_CARTOONS, REVIEWED_CARTOONS, type FrenchCartoon, cartoonAspect, cartoonImageUrl, cartoonLink, loadCartoons, type CartoonEntry } from "./cartoons";
import {
  chronamEntries,
  chronamTitles,
  loadChronamCatalog,
  loadChronamPage,
  type ChronamEntry,
} from "./chronam";
import { loadEuropeanaPage, searchEuropeana, THEMES, type EuropeanaHit } from "./europeana";
import { detectLang, fitsLevel, majorTitlesFor, type Level, type PressLang } from "./press-lang";
import { eventLabel, eventsNear, linkEvents, loadEventPages, loadEvents, type HistEvent } from "./linking";
import { detectHeaderDateMasks, detectMasthead } from "./masthead";
import { firstLoadingImage } from "./net";
import {
  dateMasks,
  datelineHidden,
  headlineMasks,
  levenshtein,
  norm,
  pickHeadline,
  redactAnswer,
  redactTitle,
  redactYears,
  shuffle,
  titleMasks,
  type Rng,
} from "./text";
import type { Challenge, FrontPage, LangId, Mask, ModeId, RoundData, SourceId } from "./types";
import { YEAR_MAX, YEAR_MIN } from "./types";

type EuSource = "gallica" | "europeana";
interface PoolTitle {
  title: string;
  country: string;
}

export function pickTitleChoices(
  answer: string,
  pool: PoolTitle[],
  country: string,
  rng: Rng = Math.random,
): string[] | null {
  const a = norm(answer);
  const seen = new Set([a]);
  const ok = (t: string) => {
    const n = norm(t);
    if (!n || seen.has(n) || levenshtein(n, a) <= 3 || n.includes(a) || a.includes(n)) return false;
    return true;
  };
  const same = shuffle(
    pool.filter((p) => p.country === country),
    rng,
  );
  const other = shuffle(
    pool.filter((p) => p.country !== country),
    rng,
  );
  const picked: string[] = [];
  for (const p of [...same, ...other]) {
    if (!ok(p.title)) continue;
    seen.add(norm(p.title));
    picked.push(p.title);
    if (picked.length === 3) break;
  }
  if (picked.length < 3) return null;
  return shuffle([answer, ...picked], rng);
}

type CartoonItem = { kind: "us"; e: CartoonEntry } | { kind: "fr"; c: FrenchCartoon };
const cartoonKey = (c: CartoonItem) => (c.kind === "us" ? c.e.p : c.c.id);

export class RoundFactory {
  private euQueues: Record<EuSource, EuropeanaHit[]> = { gallica: [], europeana: [] };
  private euPool: Record<EuSource, PoolTitle[]> = { gallica: [], europeana: [] };
  private chronam: ChronamEntry[] | null = null;
  private chronamPool: PoolTitle[] = [];
  private cartoons: CartoonItem[] | null = null;
  private events: HistEvent[] | null = null;
  private used = new Set<string>();
  private ready: RoundData[] = [];
  private waiting: ((r: RoundData) => void)[] = [];
  private failures: Record<SourceId, number> = { gallica: 0, chronam: 0, europeana: 0 };

  constructor(
    private mode: ModeId,
    private sources: SourceId[],
    private rng: Rng = Math.random,
    private lang: LangId = "fr",
    private theme?: string,
    private langs: PressLang[] = ["fr", "en", "de"],
    private level: Level = "moyen",
  ) {
    // Name and missing-word games need famous titles the player can know.
    if (mode === "journal") this.level = "facile";
    if (mode === "une" && level !== "difficile") this.level = "facile";
  }

  /** Effective difficulty (some modes force famous titles). */
  get effectiveLevel(): Level {
    return this.level;
  }

  /**
   * Archive OCR and images are slow (seconds per page, many rejected): race
   * several builders and keep the runners-up as ready rounds for later.
   */
  next(): Promise<RoundData> {
    const r = this.ready.shift();
    if (r) return Promise.resolve(r);
    const parallel = this.mode === "cinq" || this.mode === "caricature" ? 1 : 5;
    return new Promise<RoundData>((resolve, reject) => {
      let failed = 0;
      let done = false;
      for (let i = 0; i < parallel; i++) {
        this.build().then(
          (round) => {
            if (!done) { done = true; resolve(round); }
            else this.ready.push(round);
          },
          (e) => { if (++failed === parallel && !done) { done = true; reject(e); } },
        );
      }
    });
  }

  private langOk(page: FrontPage): boolean {
    const l = detectLang(page.fullText);
    if (l) return this.langs.includes(l);
    // No readable text: Chronicling America is overwhelmingly English.
    return page.source !== "chronam" || this.langs.includes("en");
  }

  private async euNext(src: EuSource): Promise<EuropeanaHit> {
    for (let i = 0; i < 3 && !this.euQueues[src].length; i++) {
      const include = this.level === "facile" ? majorTitlesFor(this.langs) : undefined;
      if (include && !include.length) throw new Error("Aucun grand journal dans ces langues");
      const hits = (await searchEuropeana(src, this.mode === "une", 40, this.langs, this.theme, { include }))
        .filter((h) => fitsLevel(h.title, this.level));
      this.euQueues[src].push(...hits.filter((h) => !this.used.has(`eu:${h.id}`)));
      for (const h of hits) {
        if (h.title) this.euPool[src].push({ title: h.title, country: h.country });
      }
    }
    const hit = this.euQueues[src].shift();
    if (!hit) throw new Error("Aucun résultat");
    return hit;
  }

  private async chronamNext(): Promise<ChronamEntry> {
    if (!this.chronam) {
      const cat = await loadChronamCatalog();
      this.chronam = shuffle(chronamEntries(cat), this.rng);
      this.chronamPool = chronamTitles(cat).map((title) => ({ title, country: "États-Unis" }));
    }
    const e = this.chronam.find((x) => !this.used.has(`loc:${x.file}`) && fitsLevel(x.title, this.level));
    if (!e) throw new Error("Catalogue épuisé");
    this.used.add(`loc:${e.file}`);
    return e;
  }

  private pickSource(): SourceId {
    // Chronicling America is American (English, some Spanish/German titles).
    const usable = this.sources.filter((s) => s !== "chronam" || this.langs.some((l) => l === "en" || l === "es" || l === "de"));
    // Gallica records reach us without OCR: unusable when the target must be located in the text.
    // Year game also works without OCR (header masked from the scan); the missing-word game cannot.
    const needOcr = this.mode === "une";
    usable.splice(0, usable.length, ...usable.filter((s) => !(needOcr && s === "gallica")));
    if (needOcr && this.langs.every((l) => l === "fr")) throw new Error("Les Unes françaises n'ont pas de texte lisible pour masquer un mot : ajoutez l'anglais ou l'allemand.");
    if (!usable.length) throw new Error("Aucune archive pour ces langues");
    const live = usable.filter((s) => this.failures[s] < 6);
    const list = live.length ? live : usable;
    return list[Math.floor(this.rng() * list.length)] ?? "chronam";
  }

  private async build(): Promise<RoundData> {
    if (this.mode === "caricature") return this.buildCaricature();
    if (this.mode === "cinq") return this.buildCinq();
    if (this.mode === "evenement") return this.buildEvenement();
    let lastErr: unknown = null;
    // Thematic dossiers need full-text search: only Chronicling America pages
    // ship OCR text we can match keywords against.
    const themeTerms = this.theme ? (THEMES[this.theme]?.["en"] ?? null) : null;
    for (let attempt = 0; attempt < 24; attempt++) {
      const src = themeTerms ? "chronam" : this.pickSource();
      try {
        let page: FrontPage;
        let pool: PoolTitle[];
        if (src === "chronam") {
          page = await loadChronamPage(await this.chronamNext(), true);
          pool = this.chronamPool;
        } else {
          const hit = await this.euNext(src);
          this.used.add(`eu:${hit.id}`);
          page = await loadEuropeanaPage(hit, true);
          pool = this.euPool[src];
        }
        if (!this.langOk(page)) continue;
        if (themeTerms) {
          const text = norm(page.fullText ?? "");
          if (!text || !themeTerms.some((kw) => text.includes(norm(kw)))) continue;
        }
        if (this.mode === "annee" && !page.lines?.length) {
          // No OCR: hide the whole date zone of the header, located on the scan.
          if (page.year < YEAR_MIN || page.year > YEAR_MAX) continue;
          const img = await firstLoadingImage(page.imageUrls);
          const masks = await detectHeaderDateMasks(img);
          if (!masks) continue;
          this.failures[src] = 0;
          return { page, imageUrl: img, challenge: { kind: "annee", answer: page.year, min: YEAR_MIN, max: YEAR_MAX }, masks, ocrText: null };
        }
        const built = this.challengeFor(page, pool);
        if (!built) continue;
        const imageUrl = await firstLoadingImage(page.imageUrls);
        if (this.mode === "journal") {
          // Locate the name on the scan (OCR often skips decorative mastheads) and
          // keep any OCR-located masthead too, so one wrong detector never leaks the name.
          const band = await detectMasthead(imageUrl);
          if (!band && !built.masks.some((m) => m.label)) continue;
          if (band) {
            const hit = (m: Mask) => m.x < band.x + band.w && m.x + m.w > band.x && m.y < band.y + band.h && m.y + m.h > band.y;
            built.masks = [{ ...band, label: "Titre masqué" }, ...built.masks.filter((m) => !hit(m)).map(({ label: _l, ...m }) => m)];
          }
        }
        this.failures[src] = 0;
        return { page, imageUrl, ...built };
      } catch (e) {
        lastErr = e;
        this.failures[src]++;
      }
    }
    throw lastErr instanceof Error
      ? lastErr
      : new Error("Aucune Une jouable trouvée dans ces langues à ce niveau.");
  }

  /** Five front pages from different newspapers, all published the same year. */
  private async buildCinq(): Promise<RoundData> {
    if (!this.chronam) {
      const cat = await loadChronamCatalog();
      this.chronam = shuffle(chronamEntries(cat), this.rng);
      this.chronamPool = chronamTitles(cat).map((title) => ({ title, country: "États-Unis" }));
    }
    const byYear = new Map<number, ChronamEntry[]>();
    for (const e of this.chronam) {
      const y = Number(e.date.slice(0, 4));
      if (this.used.has(`loc:${e.file}`)) continue;
      const arr = byYear.get(y) ?? [];
      arr.push(e);
      byYear.set(y, arr);
    }
    const years = shuffle(
      [...byYear.entries()].filter(([, v]) => new Set(v.map((e) => e.title)).size >= 5),
      this.rng,
    );
    if (!years.length) throw new Error("Catalogue épuisé");
    for (const [year, entries] of years.slice(0, 6)) {
      const seenTitles = new Set<string>();
      const pages: { imageUrl: string; aspect: number; masks: Mask[] }[] = [];
      let first: FrontPage | null = null;
      for (const e of shuffle(entries, this.rng).slice(0, 14)) {
        if (pages.length === 5) break;
        if (seenTitles.has(e.title)) continue;
        this.used.add(`loc:${e.file}`);
        try {
          const page = await loadChronamPage(e, true);
          if (!this.langOk(page)) continue;
          // Skip pages whose printed year OCR could not locate: it would stay visible.
          if (!datelineHidden(page.lines, year)) continue;
          const imageUrl = await firstLoadingImage(page.imageUrls);
          seenTitles.add(e.title);
          pages.push({ imageUrl, aspect: page.aspect, masks: dateMasks(page.lines, year) });
          first ??= page;
        } catch {
          /* try another page of the same year */
        }
      }
      if (pages.length < 5) continue;
      const firstImage = pages[0];
      if (!first || !firstImage) continue;
      return {
        page: first,
        imageUrl: firstImage.imageUrl,
        challenge: { kind: "cinq", answer: year, min: YEAR_MIN, max: YEAR_MAX, pages },
        masks: [],
        ocrText: null,
      };
    }
    throw new Error("Impossible de charger cinq Unes de la même année.");
  }

  /** A front page automatically linked to a Wikidata event: which one is it? */
  private async buildEvenement(): Promise<RoundData> {
    this.events ??= await loadEvents();
    const events = this.events;
    if (!this.chronam) {
      const cat = await loadChronamCatalog();
      this.chronam = shuffle(chronamEntries(cat), this.rng);
      this.chronamPool = chronamTitles(cat).map((title) => ({ title, country: "États-Unis" }));
    }
    const linked = await loadEventPages();
    const byQ = new Map(events.map((e) => [e.q, e]));
    const fresh = this.chronam.filter((e) => !this.used.has(`loc:${e.file}`));
    // Pages already linked by the pipeline first, then live linking of pages near an event.
    const queue = [...fresh.filter((e) => linked[e.file] && byQ.has(linked[e.file]!.q)), ...fresh.filter((e) => !linked[e.file] && eventsNear(e.date, events).length).slice(0, 8)];
    for (const entry of queue.slice(0, 14)) {
      this.used.add(`loc:${entry.file}`);
      let page: FrontPage;
      try {
        page = await loadChronamPage(entry, true);
      } catch {
        continue;
      }
      if (!page.fullText || !this.langOk(page)) continue;
      const pre = linked[entry.file];
      const preEvent = pre ? byQ.get(pre.q) : undefined;
      const links = preEvent && pre ? [{ event: preEvent, score: pre.s, evidence: pre.ev }, ...linkEvents(page.fullText, page.date, events).filter((l) => l.event.q !== preEvent.q)] : linkEvents(page.fullText, page.date, events);
      const top = links[0];
      if (!top) continue;
      const year = Number(top.event.d.slice(0, 4));
      const t = new Date(top.event.d).getTime();
      const label = eventLabel(top.event, this.lang);
      const taken = new Set([norm(label), ...links.map((l) => norm(eventLabel(l.event, this.lang)))]);
      const decoys = shuffle(
        events.filter((e) => {
          if (e.n < 30 || Math.abs(Number(e.d.slice(0, 4)) - year) > 25) return false;
          if (Math.abs(new Date(e.d).getTime() - t) < 400 * 86400000) return false;
          return !taken.has(norm(eventLabel(e, this.lang)));
        }),
        this.rng,
      ).slice(0, 3).map((e) => eventLabel(e, this.lang));
      if (decoys.length < 3) continue;
      try {
        const imageUrl = await firstLoadingImage(page.imageUrls);
        return {
          page,
          imageUrl,
          challenge: { kind: "evenement", answer: label, choices: shuffle([label, ...decoys], this.rng), eventDate: top.event.d, qid: top.event.q, evidence: top.evidence },
          masks: datelineHidden(page.lines, page.year) ? dateMasks(page.lines, page.year) : [],
          ocrText: redactYears(page.fullText),
        };
      } catch {
        /* image failed, try another page */
      }
    }
    throw new Error("Aucune Une reliée à un événement pour le moment.");
  }

  /** Identification quiz using reviewed subjects, not guesses from noisy OCR. */
  private async buildCaricature(): Promise<RoundData> {
    // Reviewed drawings: American cartoons (English captions) and French satirical press.
    const en = this.langs.includes("en"), fr = this.langs.includes("fr");
    if (!en && !fr) throw new Error("Pas encore de caricature vérifiée dans ces langues (anglais ou français).");
    if (!this.cartoons) {
      const us = en ? (await loadCartoons()).filter((e) => REVIEWED_CARTOONS[e.p]) : [];
      const items: CartoonItem[] = [
        ...us.map((e): CartoonItem => ({ kind: "us", e })),
        ...(fr ? FRENCH_CARTOONS.map((c): CartoonItem => ({ kind: "fr", c })) : []),
      ];
      this.cartoons = shuffle(items, this.rng);
    }
    for (let attempt = 0; attempt < 12; attempt++) {
      const item = this.cartoons.find((c) => !this.used.has(`cartoon:${cartoonKey(c)}`));
      if (!item) throw new Error("Catalogue épuisé");
      this.used.add(`cartoon:${cartoonKey(item)}`);
      const a = item.kind === "us" ? REVIEWED_CARTOONS[item.e.p] : item.c;
      if (!a) continue;
      const answer = a.answer[this.lang];
      const choices = shuffle([answer, ...a.decoys[this.lang]], this.rng);
      try {
        const imageUrl = await firstLoadingImage([item.kind === "us" ? cartoonImageUrl(item.e) : item.c.img]);
        const page: FrontPage = item.kind === "us"
          ? { id: `cartoon:${item.e.p}`, source: "chronam", title: item.e.n, fullTitle: item.e.n, place: item.e.pl, country: "États-Unis", provider: "Newspaper Navigator — Library of Congress", date: item.e.d, year: Number(item.e.d.slice(0, 4)), imageUrls: [imageUrl], aspect: cartoonAspect(item.e), link: cartoonLink(item.e), lines: null, fullText: null }
          : { id: `cartoon:${item.c.id}`, source: "gallica", title: item.c.paper, fullTitle: item.c.paper, place: "Paris", country: "France", provider: "Paris Musées — Wikimedia Commons", date: item.c.date, year: Number(item.c.date.slice(0, 4)), imageUrls: [imageUrl], aspect: item.c.aspect, link: item.c.link, lines: null, fullText: null };
        return {
          page,
          imageUrl,
          challenge: { kind: "caricature", answer, choices, explanation: a.explanation[this.lang] },
          masks: a.masks,
          ocrText: null,
        };
      } catch {
        /* image failed, try another */
      }
    }
    throw new Error("Aucune caricature disponible");
  }

  private challengeFor(
    page: FrontPage,
    pool: PoolTitle[],
  ): { challenge: Challenge; masks: Mask[]; ocrText: string | null } | null {
    if (this.mode === "annee") {
      if (!page.lines?.length) return null;
      if (page.year < YEAR_MIN || page.year > YEAR_MAX) return null;
      if (!datelineHidden(page.lines, page.year)) return null;
      return {
        challenge: { kind: "annee", answer: page.year, min: YEAR_MIN, max: YEAR_MAX },
        masks: dateMasks(page.lines, page.year),
        ocrText: page.fullText ? redactYears(page.fullText) : null,
      };
    }
    if (this.mode === "une") {
      if (!page.lines || !page.fullText) return null;
      const pick = pickHeadline(page.lines, page.fullText, page.title, this.rng);
      if (!pick) return null;
      return {
        challenge: {
          kind: "une",
          answer: pick.answer,
          choices: pick.choices,
          before: pick.before,
          after: pick.after,
          line: pick.line,
        },
        masks: headlineMasks(page.lines, pick.answer, pick.line),
        ocrText: redactAnswer(page.fullText, pick.answer),
      };
    }
    const titleMask = titleMasks(page.lines, page.title);
    const choices = pickTitleChoices(page.title, pool, page.country, this.rng);
    if (!choices) return null;
    return {
      challenge: { kind: "journal", answer: page.title, choices },
      masks: titleMask,
      ocrText: page.fullText ? redactTitle(page.fullText, page.title) : null,
    };
  }
}

export interface FactoryArgs {
  mode: ModeId;
  sources: SourceId[];
  lang: LangId;
  theme?: string | undefined;
  langs: PressLang[];
  level: Level;
}

const warm = new Map<string, { factory: RoundFactory; first: Promise<RoundData> | null }>();
const keyOf = (a: FactoryArgs) => JSON.stringify([a.mode, a.sources, a.lang, a.theme ?? "", a.langs, a.level]);

/**
 * Start building the first round before the game screen opens (hovering
 * "Play" on the home page): archive pages take seconds to fetch and check.
 */
export function warmFactory(a: FactoryArgs) {
  const key = keyOf(a);
  let w = warm.get(key);
  if (!w) {
    const factory = new RoundFactory(a.mode, a.sources, Math.random, a.lang, a.theme, a.langs, a.level);
    const first = factory.next();
    first.catch(() => warm.delete(key));
    w = { factory, first };
    warm.set(key, w);
  }
  return w;
}

/** Take the warmed factory and its first round (once); later games start fresh. */
export function takeFactory(a: FactoryArgs): { factory: RoundFactory; first: Promise<RoundData> } {
  const w = warmFactory(a);
  warm.delete(keyOf(a));
  return { factory: w.factory, first: w.first ?? w.factory.next() };
}
