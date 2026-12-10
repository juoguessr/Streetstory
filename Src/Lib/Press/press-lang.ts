import { norm } from "./text";

/** Languages of the front pages themselves (independent of the interface language). */
export const PRESS_LANGS = {
  fr: "Français",
  en: "English",
  de: "Deutsch",
  it: "Italiano",
  es: "Español",
  nl: "Nederlands",
  pl: "Polski",
  fi: "Suomi",
  sv: "Svenska",
  lv: "Latviešu",
  et: "Eesti",
  sr: "Srpski",
} as const;
export type PressLang = keyof typeof PRESS_LANGS;
export const isPressLang = (s: string): s is PressLang => s in PRESS_LANGS;
export const parsePressLangs = (s: string, fallback: PressLang[]): PressLang[] => {
  const l = s.split(",").filter(isPressLang);
  return l.length ? l : fallback;
};

export type Level = "facile" | "moyen" | "difficile";
export const LEVELS: Level[] = ["facile", "moyen", "difficile"];
export const isLevel = (s: string): s is Level => (LEVELS as string[]).includes(s);

const STOP: Record<PressLang, string[]> = {
  fr: ["le", "la", "les", "des", "est", "une", "dans", "pour", "qui", "que", "sur", "avec", "par", "pas", "aux", "du"],
  en: ["the", "and", "of", "to", "is", "that", "for", "was", "with", "his", "from", "this", "have", "which"],
  de: ["der", "die", "das", "und", "nicht", "mit", "sich", "des", "auf", "ist", "dem", "ein", "eine", "zu", "von"],
  it: ["il", "della", "che", "di", "per", "una", "sono", "del", "nel", "alla", "gli", "non", "con", "dei"],
  es: ["el", "los", "las", "que", "del", "por", "una", "con", "para", "como", "pero", "sus", "fue", "muy"],
  nl: ["de", "het", "een", "van", "en", "niet", "voor", "zijn", "met", "dat", "wordt", "ook", "aan", "bij"],
  pl: ["nie", "się", "jest", "na", "że", "do", "jak", "przez", "dla", "przy", "tak", "już", "oraz", "jego"],
  fi: ["ja", "on", "että", "oli", "hän", "ei", "se", "ovat", "joka", "mutta", "kun", "myös", "sen", "tai"],
  sv: ["och", "att", "det", "som", "en", "är", "för", "med", "den", "till", "har", "inte", "av", "på"],
  lv: ["un", "ir", "par", "no", "kas", "ar", "uz", "lai", "bet", "tas", "kā", "arī", "vai", "jau"],
  et: ["ja", "on", "ei", "et", "see", "oli", "kui", "ka", "mis", "aga", "nii", "veel", "siis", "oma"],
  sr: ["је", "и", "да", "се", "на", "у", "за", "од", "не", "са", "su", "je", "da", "se"],
};
const STOP_SETS = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v)])) as Record<PressLang, Set<string>>;

/** Language of an OCR text by function-word counts; null when unsure. */
export function detectLang(text: string | null): PressLang | null {
  if (!text) return null;
  const words = text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean).slice(0, 4000);
  if (words.length < 60) return null;
  const scores = (Object.keys(STOP_SETS) as PressLang[]).map((l) => [l, words.filter((w) => STOP_SETS[l].has(w)).length] as const);
  scores.sort((a, b) => b[1] - a[1]);
  const [best, second] = scores;
  if (!best || best[1] < words.length * 0.03) return null;
  return second && best[1] < second[1] * 1.3 ? null : best[0];
}

/**
 * Large-circulation national dailies of varied leanings: the "easy" pool, the
 * only titles of "Quel journal ?" and the preferred titles of "La Une à trous".
 */
export const MAJOR_TITLES: Partial<Record<PressLang, string[]>> = {
  fr: ["Le Figaro", "Le Petit Journal", "Le Petit Parisien", "Le Matin", "Le Journal", "Le Temps", "L'Humanité", "La Croix",
    "L'Intransigeant", "Le Gaulois", "Paris-soir", "L'Action française", "Le Populaire", "L'Aurore", "Le Siècle", "La Presse",
    "Le Radical", "Excelsior", "L'Écho de Paris", "La Lanterne", "Le Rappel", "Le Monde", "France-soir", "Le Constitutionnel",
    "Journal des débats politiques et littéraires", "L'Univers", "Le XIXe siècle", "Le Petit Marseillais", "La Dépêche"],
  en: ["Evening Star", "The New York Herald", "New-York Daily Tribune", "New-York Tribune", "The Sun", "The Evening World",
    "The Washington Times", "The Washington Herald", "The Daily Worker", "Public Ledger", "Daily National Intelligencer",
    "National Intelligencer", "The San Francisco Call", "Los Angeles Herald", "The Times Dispatch", "Richmond Enquirer",
    "The Times", "New York Tribune", "The Indianapolis Times", "Omaha Daily Bee", "Chicago Daily Tribune"],
  de: ["Berliner Tageblatt", "Vossische Zeitung", "Neue Freie Presse", "Wiener Zeitung", "Neues Wiener Tagblatt",
    "Kölnische Zeitung", "Hamburger Nachrichten", "Hamburgischer Correspondent", "Vorwärts", "Deutscher Reichsanzeiger",
    "Allgemeine Zeitung", "Frankfurter Zeitung", "Norddeutsche Allgemeine Zeitung", "Die Presse", "Arbeiter-Zeitung", "Reichspost"],
  nl: ["Algemeen Handelsblad", "De Telegraaf", "Nieuwe Rotterdamsche Courant", "Het Volk", "De Tijd", "De Standaard", "Het nieuws van den dag"],
  pl: ["Kurier Warszawski", "Gazeta Warszawska", "Robotnik", "Czas", "Gazeta Polska", "Ilustrowany Kuryer Codzienny"],
  lv: ["Rigasche Zeitung", "Jaunākās Ziņas", "Latvis", "Brīvā Zeme", "Pēdējā Brīdī"],
  et: ["Postimees", "Päevaleht", "Waba Maa", "Rahvaleht"],
  fi: ["Helsingin Sanomat", "Uusi Suometar", "Hufvudstadsbladet", "Päivälehti"],
  it: ["Corriere della Sera", "La Stampa", "Il Secolo", "L'Avanti!", "Il Messaggero"],
  es: ["La Vanguardia", "ABC", "El Imparcial", "La Correspondencia de España", "El Sol", "La Opinión", "La Prensa"],
  sr: ["Politika", "Pravda", "Vreme", "Srpske novine"],
};

const MAJOR_NORM = new Map<string, PressLang>();
for (const [l, ts] of Object.entries(MAJOR_TITLES)) for (const t of ts ?? []) MAJOR_NORM.set(norm(t).replace(/^(le|la|les|l|the|der|die|das|de|het|il|el)\s+/, ""), l as PressLang);

const core = (t: string) => norm(t.replace(/\s+[-–—]\s+\d{4}.*$/, "").replace(/[([].*$/, "")).replace(/^(le|la|les|l|the|der|die|das|de|het|il|el)\s+/, "");
export const isMajorTitle = (title: string) => MAJOR_NORM.has(core(title));
export const majorTitlesFor = (langs: PressLang[]) => langs.flatMap((l) => MAJOR_TITLES[l] ?? []);

/** Does a page of this title fit the level? */
export const fitsLevel = (title: string, level: Level) =>
  level === "moyen" ? true : level === "facile" ? isMajorTitle(title) : !isMajorTitle(title);
