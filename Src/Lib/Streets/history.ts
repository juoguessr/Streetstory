import type { StreetArticle } from "./etymology";

const STORAGE_KEY = "les-rues-racontent:history:v1";
const MAX_ENTRIES = 60;

export interface StreetHistoryEntry {
  id: string;
  street: string;
  title: string;
  extract: string;
  url: string;
  lang: string;
  qid: string | null;
  viewedAt: number;
  read: boolean;
}

export interface QuizQuestion {
  entryId: string;
  prompt: string;
  context?: string;
  options: string[];
  answer: string;
}

const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function historyId(article: Pick<StreetArticle, "street" | "url" | "qid">): string {
  return `${article.qid ?? article.url}:${normalize(article.street)}`;
}

export function rememberArticle(
  entries: StreetHistoryEntry[],
  article: StreetArticle,
  now = Date.now(),
): StreetHistoryEntry[] {
  const id = historyId(article);
  const previous = entries.find((entry) => entry.id === id);
  const next: StreetHistoryEntry = {
    id,
    street: article.street,
    title: article.title,
    extract: article.extract,
    url: article.url,
    lang: article.lang,
    qid: article.qid,
    viewedAt: now,
    read: previous?.read ?? false,
  };
  return [next, ...entries.filter((entry) => entry.id !== id)].slice(0, MAX_ENTRIES);
}

export function markArticleRead(entries: StreetHistoryEntry[], id: string): StreetHistoryEntry[] {
  return entries.map((entry) => entry.id === id ? { ...entry, read: true } : entry);
}

export function readStreetHistory(storage: Storage | null): StreetHistoryEntry[] {
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is StreetHistoryEntry => {
      if (!entry || typeof entry !== "object") return false;
      const value = entry as Partial<StreetHistoryEntry>;
      return typeof value.id === "string" && typeof value.street === "string" &&
        typeof value.title === "string" && typeof value.extract === "string" &&
        typeof value.url === "string" && typeof value.lang === "string" &&
        typeof value.viewedAt === "number" && typeof value.read === "boolean";
    }).slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function writeStreetHistory(storage: Storage | null, entries: StreetHistoryEntry[]): void {
  if (!storage) return;
  try { storage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES))); } catch { /* Private browsing or full storage. */ }
}

function shuffled<T>(values: T[], random: () => number): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a !== undefined && b !== undefined) { result[i] = b; result[j] = a; }
  }
  return result;
}

function optionsFor(correct: string, pool: string[], random: () => number): string[] {
  const seen = new Set([normalize(correct)]);
  const decoys: string[] = [];
  for (const value of shuffled(pool, random)) {
    const key = normalize(value);
    if (!value || seen.has(key)) continue;
    seen.add(key);
    decoys.push(value);
    if (decoys.length === 3) break;
  }
  return shuffled([correct, ...decoys], random);
}

/** Elementary recall questions use only articles the player actually opened. */
export function buildQuiz(entries: StreetHistoryEntry[], random: () => number = Math.random, count = 5): QuizQuestion[] {
  if (entries.length < 2) return [];
  const selected = shuffled(entries, random).slice(0, Math.max(1, count));
  return selected.map((entry, index) => {
    const others = entries.filter((candidate) => candidate.id !== entry.id);
    if (index % 3 === 2) {
      const excerpt = entry.extract.split(/(?<=[.!?])\s+/)[0]?.slice(0, 260) ?? entry.extract.slice(0, 260);
      return {
        entryId: entry.id,
        prompt: "Quel article commence par cet extrait ?",
        context: excerpt,
        options: optionsFor(entry.title, others.map((candidate) => candidate.title), random),
        answer: entry.title,
      };
    }
    if (index % 2 === 1) {
      return {
        entryId: entry.id,
        prompt: `Quelle rue ou quel lieu est associé à « ${entry.title} » ?`,
        options: optionsFor(entry.street, others.map((candidate) => candidate.street), random),
        answer: entry.street,
      };
    }
    return {
      entryId: entry.id,
      prompt: `Quel article explique le nom « ${entry.street} » ?`,
      options: optionsFor(entry.title, others.map((candidate) => candidate.title), random),
      answer: entry.title,
    };
  });
}
