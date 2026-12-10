import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FrontPageViewer } from "@/components/press/FrontPageViewer";
import { LinksPanel } from "@/components/press/LinksPanel";
import { takeFactory, type RoundFactory } from "@/lib/press/rounds";
import { t, useLang } from "@/lib/press/i18n";
import { choiceScore, formatDateFr, sameAnswer, typedScore, wordProximity, yearScore } from "@/lib/press/text";
import { isLevel, parsePressLangs, type Level } from "@/lib/press/press-lang";
import {
  MAX_POINTS,
  MODES,
  ROUNDS_PER_GAME,
  type LangId,
  type ModeId,
  type RoundData,
  type RoundResult,
  type SourceId,
} from "@/lib/press/types";

export const Route = createFileRoute("/jouer/$mode")({
  validateSearch: (s: Record<string, unknown>) => ({
    sources: typeof s["sources"] === "string" ? s["sources"] : "gallica,chronam,europeana",
    lang: typeof s["lang"] === "string" ? s["lang"] : "fr",
    theme: typeof s["theme"] === "string" ? s["theme"] : "",
    langs: typeof s["langs"] === "string" ? s["langs"] : "",
    level: typeof s["level"] === "string" ? s["level"] : "moyen",
  }),
  head: ({ params }) => {
    const label = MODES[params.mode as ModeId]?.label ?? "Partie";
    return {
      meta: [
        { title: `${label} — PressGuessr` },
        { name: "description", content: `Épreuve « ${label} » sur de vraies Unes d'archives.` },
        { property: "og:title", content: `${label} — PressGuessr` },
        { property: "og:description", content: "Une partie de PressGuessr sur des Unes historiques." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: Game,
});

function Game() {
  const { mode: rawMode } = Route.useParams();
  const { sources: rawSources, lang: rawLang, theme, langs: rawLangs, level: rawLevel } = Route.useSearch();
  const level: Level = isLevel(rawLevel) ? rawLevel : "moyen";
  const uiLang = useLang();
  const lang = (["fr", "en", "de"].includes(rawLang) ? rawLang : uiLang) as LangId;
  const locale = lang === "fr" ? "fr-FR" : lang === "de" ? "de-DE" : "en-US";
  const mode = (rawMode in MODES ? rawMode : "annee") as ModeId;
  const sources = rawSources
    .split(",")
    .filter((s): s is SourceId => MODES[mode].sources.includes(s as SourceId));

  const factory = useRef<RoundFactory | null>(null);
  const pending = useRef<Promise<RoundData> | null>(null);
  const [round, setRound] = useState<RoundData | null>(null);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState(1880);
  const [picked, setPicked] = useState<string | null>(null);
  const [gameKey, setGameKey] = useState(0);

  const load = useCallback(async () => {
    setRound(null);
    setError(null);
    try {
      const activeFactory = factory.current;
      if (!activeFactory) return;
      const p = pending.current ?? activeFactory.next();
      pending.current = null;
      const r = await p;
      setRound(r);
      setRevealed(false);
      setPicked(null);
      setYear(1880);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    const taken = takeFactory({ mode, sources: sources.length ? sources : MODES[mode].sources, lang, theme: theme || undefined, langs: parsePressLangs(rawLangs, [lang]), level });
    factory.current = taken.factory;
    pending.current = taken.first;
    setResults([]);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, rawSources, lang, theme, rawLangs, level, gameKey]);

  // prefetch next round while playing
  useEffect(() => {
    if (round && !pending.current && factory.current && results.length < ROUNDS_PER_GAME - 1) {
      pending.current = factory.current.next();
      pending.current.catch(() => (pending.current = null));
    }
  }, [round, results.length]);

  const submit = (guess: string | number, typedTries?: number) => {
    if (!round || revealed) return;
    const c = round.challenge;
    let correct: boolean;
    let points: number;
    if (c.kind === "annee" || c.kind === "cinq") {
      points = yearScore(Number(guess), c.answer);
      correct = Number(guess) === c.answer;
    } else if (typedTries !== undefined) {
      correct = sameAnswer(String(guess), c.kind === "une" ? c.answer : "");
      // Typed answers: full points first try, less for each extra try.
      points = correct ? typedScore(typedTries) : 0;
      setPicked(String(guess));
    } else {
      correct = sameAnswer(String(guess), c.answer);
      points = choiceScore(correct);
      setPicked(String(guess));
    }
    setResults((r) => [...r, { round, guess, correct, points }]);
    setRevealed(true);
  };

  const total = results.reduce((s, r) => s + r.points, 0);
  const finished = results.length >= ROUNDS_PER_GAME && revealed;
  const isLast = results.length >= ROUNDS_PER_GAME;
  const k = round?.challenge.kind;

  useEffect(() => {
    if (!finished) return;
    const key = `pressguessr:best:${mode}`;
    if (total > Number(localStorage.getItem(key) || 0)) localStorage.setItem(key, String(total));
  }, [finished, total, mode]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-2 border-b-4 border-double border-rule px-3 py-2">
        <Link to="/" className="font-masthead text-2xl leading-none sm:text-3xl">PressGuessr</Link>
        <span className="kicker hidden sm:inline">{MODES[mode].label}</span>
        <span className="kicker">
          {t(lang, "round")} {Math.min(results.length + (revealed ? 0 : 1), ROUNDS_PER_GAME)}/{ROUNDS_PER_GAME} ·{" "}
          <b>{total.toLocaleString(locale)}</b> {t(lang, "pts")}
        </span>
      </header>

      {error ? (
        <Centered>
          <h2 className="text-3xl font-black">{t(lang, "errorTitle")}</h2>
          <p className="max-w-md">{t(lang, "errorBody")} ({error})</p>
          <Button variant="press" onClick={load}>{t(lang, "retry")}</Button>
        </Centered>
      ) : !round ? (
        <Centered>
          <div className="animate-press h-2 w-48" />
          <p className="kicker">{t(lang, "loading")}</p>
        </Centered>
      ) : (
        <div className="flex flex-1 flex-col md:flex-row">
          <div className="h-[58dvh] md:h-auto md:flex-1">
            {k === "cinq" && round.challenge.kind === "cinq" ? (
              <div className="grid h-full grid-cols-2 gap-1 overflow-y-auto bg-muted p-1 md:grid-cols-3">
                {round.challenge.pages.map((p, i) => (
                  <div key={i} className={i === 0 ? "col-span-2 row-span-2 md:col-span-2" : ""}>
                    <FrontPageViewer imageUrl={p.imageUrl} aspect={p.aspect} masks={p.masks} revealed={revealed} />
                  </div>
                ))}
              </div>
            ) : (
              <FrontPageViewer
                imageUrl={round.imageUrl}
                aspect={round.page.aspect}
                masks={round.masks}
                revealed={revealed}
                highlight={round.challenge.kind === "une" ? round.challenge.line : null}
              />
            )}
          </div>
          <aside className="flex flex-col gap-4 border-t-4 border-rule bg-card p-4 md:w-[380px] md:border-l-4 md:border-t-0">
            <p className="kicker text-accent">{MODES[mode].label}</p>
            {k === "cinq" && <p className="text-sm italic">{t(lang, "fiveHint")}</p>}
            {k === "caricature" && <p className="text-sm italic">{t(lang, "cartoonHint")}</p>}
            {k === "evenement" && <p className="text-sm italic">{t(lang, "eventHint")}</p>}

            {(round.challenge.kind === "annee" || round.challenge.kind === "cinq") && (
              <div className="space-y-4">
                <p className="text-center font-headline text-6xl font-black">{year}</p>
                <Slider min={round.challenge.min} max={round.challenge.max} step={1} value={[year]} onValueChange={(v) => setYear(v[0] ?? 1880)} disabled={revealed} />
                <div className="flex justify-between gap-2">
                  {[-10, -1, 1, 10].map((d) => (
                    <Button key={d} variant="paper" size="sm" disabled={revealed} onClick={() => setYear((y) => Math.max(1700, Math.min(1965, y + d)))}>
                      {d > 0 ? `+${d}` : d}
                    </Button>
                  ))}
                </div>
                {!revealed && <Button variant="stamp" size="lg" className="w-full" onClick={() => submit(year)}>{t(lang, "validateYear")}</Button>}
              </div>
            )}

            {round.challenge.kind === "une" && (
              <div className="space-y-3">
                <p className="font-headline text-xl font-bold leading-snug">
                  {round.challenge.before}
                  <span className="mx-1 inline-block min-w-16 border-b-2 border-accent text-accent">
                    {revealed ? round.challenge.answer : " "}
                  </span>
                  {round.challenge.after}
                </p>
                <WordGuess key={round.page.id} answer={round.challenge.answer} choices={round.challenge.choices} picked={picked} revealed={revealed} lang={lang} onSubmit={submit} />
              </div>
            )}

            {(round.challenge.kind === "journal" || round.challenge.kind === "caricature" || round.challenge.kind === "evenement") && (
              <Choices choices={round.challenge.choices} answer={round.challenge.answer} picked={picked} revealed={revealed} onPick={submit} />
            )}

            {round.ocrText && (
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="paper" size="sm"><FileText /> {t(lang, "readOcr")}</Button>
                </SheetTrigger>
                <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-lg">
                  <SheetHeader><SheetTitle className="font-headline">{t(lang, "ocrTitle")}</SheetTitle></SheetHeader>
                  <pre className="mt-4 whitespace-pre-wrap font-serif text-sm leading-relaxed">{revealed ? round.page.fullText : round.ocrText}</pre>
                </SheetContent>
              </Sheet>
            )}

            <RevealBlock round={round} results={results} revealed={revealed} isLast={isLast} total={total} locale={locale} lang={lang} onNext={load} onReplay={() => setGameKey((g) => g + 1)} />
          </aside>
        </div>
      )}
    </div>
  );
}

function RevealBlock({ round, results, revealed, isLast, total, locale, lang, onNext, onReplay }: {
  round: RoundData;
  results: RoundResult[];
  revealed: boolean;
  isLast: boolean;
  total: number;
  locale: string;
  lang: LangId;
  onNext: () => void;
  onReplay: () => void;
}) {
  if (!revealed) return null;
  return (
    <div className="animate-ink w-full max-w-md space-y-2 border-t-2 border-rule pt-3">
      <p className="font-headline text-3xl font-black">+{results.at(-1)?.points.toLocaleString(locale)} {t(lang, "pts")}</p>
      {round.challenge.kind === "caricature" && <div className="space-y-2"><p className="font-headline text-xl font-bold">{round.challenge.answer}</p><p>{round.challenge.explanation}</p></div>}
      <p className="font-headline text-xl font-bold">{round.page.fullTitle}</p>
      <p>{formatDateFr(round.page.date)} · {round.page.place ? `${round.page.place}, ` : ""}{round.page.country}</p>
      <a href={round.page.link} target="_blank" rel="noreferrer" className="kicker inline-flex items-center gap-1 underline">
        {round.page.provider} <ExternalLink className="h-3 w-3" />
      </a>
      {round.challenge.kind === "evenement" && (
        <p className="text-sm">
          <b>{round.challenge.answer}</b> ({formatDateFr(round.challenge.eventDate)}) — {t(lang, "evidence")} : {round.challenge.evidence.slice(0, 6).join(", ")}
        </p>
      )}
      <LinksPanel round={round} lang={lang} />
      {isLast ? (
        <Summary results={results} total={total} locale={locale} lang={lang} onReplay={onReplay} />
      ) : (
        <Button variant="press" size="lg" className="w-full" onClick={onNext}>{t(lang, "next")}</Button>
      )}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">{children}</div>;
}

function Choices({ choices, answer, picked, revealed, onPick }: { choices: string[]; answer: string; picked: string | null; revealed: boolean; onPick: (c: string) => void }) {
  return (
    <div className="grid gap-2">
      {choices.map((c) => {
        const state = !revealed ? undefined : sameAnswer(c, answer) ? "correct" : c === picked ? "wrong" : "dim";
        return (
          <Button key={c} variant="choice" data-state={state} disabled={revealed} onClick={() => onPick(c)} className="disabled:opacity-100">
            {c}
          </Button>
        );
      })}
    </div>
  );
}

function Summary({ results, total, locale, lang, onReplay }: { results: RoundResult[]; total: number; locale: string; lang: LangId; onReplay: () => void }) {
  const ratio = total / (MAX_POINTS * ROUNDS_PER_GAME);
  const grade = ratio > 0.8 ? "Rédacteur en chef" : ratio > 0.55 ? "Grand reporter" : ratio > 0.3 ? "Pigiste" : "Petit crieur de journaux";
  return (
    <div className="space-y-3 border-4 border-double border-rule p-3">
      <p className="kicker">{t(lang, "summary")}</p>
      <p className="font-headline text-4xl font-black">{total.toLocaleString(locale)} {t(lang, "pts")}</p>
      <p className="font-headline italic">« {grade} »</p>
      <ul className="space-y-1 text-sm">
        {results.map((r, i) => (
          <li key={i} className="flex justify-between gap-2 border-b border-border">
            <span className="truncate">{r.round.page.title} ({r.round.page.year})</span>
            <b>{r.points}</b>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button variant="stamp" className="flex-1" onClick={onReplay}>{t(lang, "replay")}</Button>
        <Button variant="paper" asChild className="flex-1"><Link to="/">{t(lang, "home")}</Link></Button>
      </div>
    </div>
  );
}

const MAX_TRIES = 6;

/** "La Une à trous": multiple choice, or typing with a warmth thermometer. */
function WordGuess({ answer, choices, picked, revealed, lang, onSubmit }: {
  answer: string; choices: string[]; picked: string | null; revealed: boolean; lang: LangId;
  onSubmit: (guess: string, typedTries?: number) => void;
}) {
  const [typing, setTyping] = useState(false);
  const [value, setValue] = useState("");
  const [tries, setTries] = useState<{ w: string; p: number }[]>([]);
  const send = () => {
    const w = value.trim();
    if (!w || revealed) return;
    const next = [...tries, { w, p: wordProximity(w, answer) }];
    setTries(next);
    setValue("");
    if (sameAnswer(w, answer) || next.length >= MAX_TRIES) onSubmit(w, next.length);
  };
  return (
    <div className="space-y-3">
      {!revealed && tries.length === 0 && (
        <div className="flex gap-2">
          <Button variant={typing ? "paper" : "press"} size="sm" onClick={() => setTyping(false)}>{t(lang, "choiceMode")}</Button>
          <Button variant={typing ? "press" : "paper"} size="sm" onClick={() => setTyping(true)}>{t(lang, "typeMode")}</Button>
        </div>
      )}
      {!typing ? (
        <Choices choices={choices} answer={answer} picked={picked} revealed={revealed} onPick={(c) => onSubmit(c)} />
      ) : (
        <div className="space-y-2">
          {!revealed && (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={t(lang, "typePlaceholder")} aria-label={t(lang, "typePlaceholder")}
                className="min-w-0 flex-1 border-2 border-rule bg-background px-3 py-2 font-headline text-lg uppercase" autoFocus />
              <Button type="submit" variant="stamp">{t(lang, "tryBtn")}</Button>
            </form>
          )}
          <p className="kicker">{t(lang, "triesLeft")} : {MAX_TRIES - tries.length}</p>
          <ul className="space-y-1">
            {tries.slice().sort((a, b) => b.p - a.p).map((tr, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-28 truncate font-headline font-bold uppercase">{tr.w}</span>
                <span className="h-3 flex-1 border border-rule bg-background"><span className="block h-full bg-accent" style={{ width: `${tr.p}%` }} /></span>
                <span className="w-10 text-right font-headline">{tr.p}°</span>
              </li>
            ))}
          </ul>
          <p className="text-xs italic text-muted-foreground">{t(lang, "warmthHint")}</p>
        </div>
      )}
    </div>
  );
}
