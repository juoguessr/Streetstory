import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { eventLabel, linkEntities, linkEvents, loadEvents, type EntityLink, type EventLink } from "@/lib/press/linking";
import { t } from "@/lib/press/i18n";
import { formatDateFr } from "@/lib/press/text";
import type { LangId, RoundData } from "@/lib/press/types";

/** Shown after the answer: events and people/places linked to the page. */
export function LinksPanel({ round, lang }: { round: RoundData; lang: LangId }) {
  const text = round.page.fullText;
  const [events, setEvents] = useState<EventLink[] | null>(null);
  const [entities, setEntities] = useState<EntityLink[] | null>(null);

  useEffect(() => {
    if (!text) return;
    let live = true;
    setEvents(null);
    setEntities(null);
    loadEvents()
      .then((all) => live && setEvents(linkEvents(text, round.page.date, all)))
      .catch(() => live && setEvents([]));
    linkEntities(text, round.page.year, lang)
      .then((e) => live && setEntities(e))
      .catch(() => live && setEntities([]));
    return () => { live = false; };
  }, [text, round.page.date, round.page.year, lang]);

  if (!text) return null;
  const loading = events === null || entities === null;
  return (
    <div className="space-y-2 border-t border-rule pt-2 text-sm">
      {loading && <p className="kicker">{t(lang, "linking")}</p>}
      {events && events.length > 0 && (
        <div>
          <p className="kicker">{t(lang, "linkedEvents")}</p>
          <ul className="space-y-1">
            {events.map((l) => (
              <li key={l.event.q}>
                <a href={`https://www.wikidata.org/wiki/${l.event.q}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold underline">
                  {eventLabel(l.event, lang)} <ExternalLink className="h-3 w-3" />
                </a>{" "}
                <span className="text-muted-foreground">({formatDateFr(l.event.d)}) — {l.evidence.slice(0, 5).join(", ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {entities && entities.length > 0 && (
        <div>
          <p className="kicker">{t(lang, "linkedEntities")}</p>
          <ul className="flex flex-wrap gap-1">
            {entities.map((e) => (
              <li key={e.qid}>
                <a href={`https://www.wikidata.org/wiki/${e.qid}`} target="_blank" rel="noreferrer" title={e.description} className="inline-block border border-rule px-2 py-0.5 hover:bg-muted">
                  {e.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!loading && !events?.length && !entities?.length && <p className="italic">{t(lang, "noLinks")}</p>}
    </div>
  );
}
