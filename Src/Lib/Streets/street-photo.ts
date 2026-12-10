const STREET_WORD = /\b(rue|ruelle|avenue|av|boulevard|bd|place|impasse|allée|allee|chemin|quai|cours|passage|square|route|pont|calle|avenida|plaza|paseo|carrer|via|viale|piazza|corso|rua|praça|strada|straat|laan|plein|street|road|lane|drive|bridge|way|straße|strasse|gasse|weg|platz)\b/i;
const NOISE = /\b(arrondissement|département|departement|ville de|mairie|téléphone|telephone|www\.|https?)\b/i;

/** Rank plausible sign lines while leaving the final choice to the user. */
export function streetCandidatesFromOcr(text: string): string[] {
  const seen = new Set<string>();
  const candidates: { name: string; score: number; index: number }[] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const name = raw.replace(/[|_]+/g, " ").replace(/\s+/g, " ").trim();
    const key = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    if (name.length < 3 || name.length > 90 || !/\p{L}/u.test(name) || seen.has(key)) return;
    if ((name.match(/\d/g) ?? []).length > 6) return;
    seen.add(key);
    let score = STREET_WORD.test(name) ? 8 : 0;
    if (name.length <= 50) score += 2;
    if (name === name.toLocaleUpperCase() && /[A-ZÀ-Þ]/.test(name)) score += 1;
    if (NOISE.test(name)) score -= 5;
    if (/^\d{5}$/.test(name)) score -= 10;
    candidates.push({ name, score, index });
  });
  return candidates.sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 6).map((candidate) => candidate.name);
}

export function ocrLanguage(lang: "fr" | "en" | "local"): string {
  return lang === "fr" ? "fra" : "eng";
}
