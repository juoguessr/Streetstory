import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import press from "@/assets/printing-press.jpg";
import { getLang, t, useLang } from "@/lib/press/i18n";
import { COUNTS, MODES, SOURCES, YEAR_MAX, YEAR_MIN, type ModeId, type SourceId } from "@/lib/press/types";
import { cn } from "@/lib/utils";
import { warmFactory } from "@/lib/press/rounds";
import { LEVELS, PRESS_LANGS, isPressLang, type Level, type PressLang } from "@/lib/press/press-lang";

export const Route = createFileRoute("/presse")({
  head: () => ({
    meta: [
      { title: "PressGuessr — Le jeu des Unes d'archives" },
      { name: "description", content: "Datez une Une, complétez son gros titre, reconnaissez le journal. Archives Gallica, Library of Congress et Europeana en direct." },
      { property: "og:title", content: "PressGuessr — Le jeu des Unes d'archives" },
      { property: "og:description", content: "Six épreuves, trois niveaux, douze langues de presse sur de vraies Unes de journaux anciens chargées en direct des bibliothèques." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function today(locale: string) {
  return new Date().toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** Decade ticks for the archive timeline. */
const DECADES = [1700, 1750, 1800, 1850, 1900, 1950];

function Home() {
  const lang = useLang();
  const locale = lang === "fr" ? "fr-FR" : lang === "de" ? "de-DE" : "en-US";
  const [sources, setSources] = useState<SourceId[]>(["gallica", "chronam", "europeana"]);
  const [best, setBest] = useState<Record<string, number>>({});
  const [date, setDate] = useState("");
  const [langs, setLangs] = useState<PressLang[]>(["fr"]);
  const [level, setLevel] = useState<Level>("moyen");
  useEffect(() => {
    const saved = (localStorage.getItem("pressguessr:langs") ?? "").split(",").filter(isPressLang);
    setLangs(saved.length ? saved : [getLang()]);
    const lv = localStorage.getItem("pressguessr:level");
    if (lv === "facile" || lv === "moyen" || lv === "difficile") setLevel(lv);
  }, []);
  const toggleLang = (l: PressLang) => setLangs((cur) => {
    const next = cur.includes(l) ? (cur.length > 1 ? cur.filter((x) => x !== l) : cur) : [...cur, l];
    localStorage.setItem("pressguessr:langs", next.join(","));
    return next;
  });
  const pickLevel = (l: Level) => { setLevel(l); localStorage.setItem("pressguessr:level", l); };
  useEffect(() => {
    setDate(today(locale));
    const b: Record<string, number> = {};
    (Object.keys(MODES) as ModeId[]).forEach((m) => {
      b[m] = Number(localStorage.getItem(`pressguessr:best:${m}`) || 0);
    });
    setBest(b);
  }, [locale]);
  const toggle = (s: SourceId) =>
    setSources((cur) => (cur.includes(s) ? (cur.length > 1 ? cur.filter((x) => x !== s) : cur) : [...cur, s]));

  const fmt = (n: number) => n.toLocaleString(locale);
  const totalUnes = COUNTS.gallica + COUNTS.chronam + COUNTS.europeana.total;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-8">
      <div className="kicker flex justify-between gap-2 border-b border-rule pb-1 text-muted-foreground">
        <span>N° 1 · {t(lang, "daily")}</span>
        <span className="hidden sm:inline capitalize">{date}</span>
        <span>{t(lang, "price")}</span>
      </div>
      <header className="py-4 text-center">
        <h1 className="font-masthead text-6xl leading-none sm:text-8xl md:text-9xl">PressGuessr</h1>
        <p className="mt-2 font-headline text-lg italic sm:text-xl">{t(lang, "tagline")}</p>
      </header>
      <div className="rule-masthead kicker flex flex-wrap justify-center gap-x-4 gap-y-1 py-1.5 text-center">
        <span>Gallica</span>·<span>Library of Congress</span>·<span>Europeana</span>·
        <span>{fmt(totalUnes)} {t(lang, "pagesAvailable")}</span>
      </div>

      <section className="grid gap-6 py-8 md:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="kicker text-accent">{t(lang, "breaking")}</p>
          <h2 className="mt-1 text-4xl font-black leading-[0.95] sm:text-5xl">{t(lang, "heroTitle")}</h2>
          <p className="dropcap mt-4 text-base leading-relaxed">{t(lang, "heroBody")}</p>
        </div>
        <img src={press} alt="Gravure d'une salle d'imprimerie" width={1536} height={768} className="halftone w-full border border-rule" />
      </section>

      <section className="rule-thick pt-4">
        <p className="kicker mb-3">{t(lang, "archives")} · {t(lang, "pagesAvailable")}</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SOURCES) as SourceId[]).map((s) => {
            const count =
              s === "gallica" ? COUNTS.gallica
              : s === "chronam" ? COUNTS.chronam
              : COUNTS.europeana.total;
            return (
              <button
                key={s}
                onClick={() => toggle(s)}
                aria-pressed={sources.includes(s)}
                className={cn(
                  "border border-rule px-3 py-2 text-left transition-colors",
                  sources.includes(s) ? "bg-primary text-primary-foreground" : "bg-card",
                )}
              >
                <span className="block font-headline font-bold">{SOURCES[s].label}</span>
                <span className="kicker opacity-80">{SOURCES[s].country} · {fmt(count)}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <p className="kicker mb-2">{t(lang, "pressLangs")}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PRESS_LANGS) as PressLang[]).map((l) => (
              <button key={l} onClick={() => toggleLang(l)} aria-pressed={langs.includes(l)}
                className={cn("border border-rule px-2.5 py-1 font-headline text-sm font-bold transition-colors", langs.includes(l) ? "bg-primary text-primary-foreground" : "bg-card")}>
                {PRESS_LANGS[l]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="kicker mb-2">{t(lang, "level")}</p>
          <div className="flex flex-col gap-1.5">
            {LEVELS.map((l) => (
              <button key={l} onClick={() => pickLevel(l)} aria-pressed={level === l}
                className={cn("border border-rule px-3 py-1.5 text-left font-headline text-sm font-bold transition-colors", level === l ? "bg-primary text-primary-foreground" : "bg-card")}>
                {t(lang, l === "facile" ? "levelFacile" : l === "moyen" ? "levelMoyen" : "levelDifficile")}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-0 border-y-4 border-rule md:grid-cols-3 md:divide-x md:divide-rule">
        {(Object.keys(MODES) as ModeId[]).filter((m) => m !== "cinq").map((m) => {
          const mode = MODES[m];
          const usable = mode.sources.length
            ? sources.filter((s) => mode.sources.includes(s))
            : [];
          const playable = mode.sources.length === 0 || usable.length > 0;
          return (
            <article key={m} className="flex flex-col gap-3 border-b border-rule py-6 md:border-b-0 md:px-5">
              <p className="kicker text-accent">{mode.kicker}</p>
              <h3 className="text-3xl font-black leading-none">{mode.label}</h3>
              <p className="flex-1 leading-relaxed">{mode.pitch}</p>
              {m === "une" && sources.includes("gallica") && (
                <p className="kicker text-muted-foreground">Gallica exclu : pas de texte OCR disponible.</p>
              )}
              {(best[m] ?? 0) > 0 && <p className="kicker">{t(lang, "record")} : {(best[m] ?? 0).toLocaleString(locale)} pts</p>}
              {playable ? (
                <Button asChild variant={m === "une" ? "stamp" : "press"} size="lg">
                  <Link to="/jouer/$mode" params={{ mode: m }} search={{ sources: usable.join(","), lang: getLang(), theme: "", langs: langs.join(","), level }}
                    onPointerEnter={() => warmFactory({ mode: m, sources: usable.length ? usable : MODES[m].sources, lang: getLang(), theme: undefined, langs, level })}
                    onFocus={() => warmFactory({ mode: m, sources: usable.length ? usable : MODES[m].sources, lang: getLang(), theme: undefined, langs, level })}>
                    {t(lang, "play")}
                  </Link>
                </Button>
              ) : (
                <Button variant="paper" size="lg" disabled>{t(lang, "pickOther")}</Button>
              )}
            </article>
          );
        })}
      </section>

      <section className="mt-8">
        <p className="kicker mb-3">{t(lang, "themes")}</p>
        <div className="flex flex-wrap gap-2">
          {(["guerre", "sport", "politique"] as const).map((th) => (
            <Button key={th} asChild variant="paper" size="lg">
              <Link
                to="/jouer/$mode"
                params={{ mode: "annee" }}
                search={{ sources: sources.join(","), lang: getLang(), theme: th, langs: langs.join(","), level }}
              >
                {th === "guerre" ? t(lang, "themeGuerre") : th === "sport" ? t(lang, "themeSport") : t(lang, "themePolitique")}
              </Link>
            </Button>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <p className="kicker text-accent">{t(lang, "timeline")}</p>
        <p className="mt-1 max-w-2xl leading-relaxed">{t(lang, "timelineBody")}</p>
        <div className="relative mt-6 h-16">
          <div className="absolute left-0 right-0 top-1/2 border-t-4 border-rule" />
          {DECADES.map((d) => {
            const left = ((d - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * 100;
            return (
              <div key={d} className="absolute top-0 flex h-full flex-col items-center" style={{ left: `${left}%` }}>
                <span className="kicker">{d}</span>
                <span className="mt-1 h-4 w-px bg-rule" />
              </div>
            );
          })}
          <div
            className="absolute top-1/2 h-3 -translate-y-1/2 bg-accent/70"
            style={{ left: "14%", right: "8%" }}
            title="Chronicling America · 1770-1963"
          />
          <div
            className="absolute top-1/2 h-3 translate-y-1 bg-primary/60"
            style={{ left: "30%", right: "20%" }}
            title="Gallica · 1780-1950"
          />
        </div>
        <div className="kicker mt-1 flex justify-between text-muted-foreground">
          <span>{YEAR_MIN}</span>
          <span>{YEAR_MAX}</span>
        </div>
      </section>

      <p className="mt-8 text-center"><Link to="/rues" className="font-headline font-bold underline">Nouveau : Les rues racontent, la carte des noms de rues →</Link></p>
      <footer className="kicker mt-8 text-center text-muted-foreground">
        Images servies en direct par Gallica (BnF), Chronicling America (LoC) et Europeana · 5 manches · 5 000 pts par manche
      </footer>
    </main>
  );
}
