/**
 * Event-linking pipeline: for every Chronicling America front page of the
 * catalog published shortly after a notable event, download its OCR (ALTO),
 * link it with linkEvents() and store confident links in
 * public/data/event-pages.json. Resumable: re-run to continue / refresh.
 *   bun scripts/link-events.ts [maxPages]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { chronamEntries } from "../src/lib/press/chronam";
import { eventsNear, linkEvents, type HistEvent } from "../src/lib/press/linking";

const OUT = "public/data/event-pages.json";
const DONE = "scripts/.link-events-done.json";
const events: HistEvent[] = JSON.parse(readFileSync("public/data/events.json", "utf8"));
const cat = JSON.parse(readFileSync("public/data/chronam.json", "utf8"));
const out: Record<string, { q: string; s: number; ev: string[] }> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const done = new Set<string>(existsSync(DONE) ? JSON.parse(readFileSync(DONE, "utf8")) : []);
// Re-validate stored links with the current rules (evidence words, capitalised and repeated).
const byQ = new Map(events.map((e) => [e.q, e]));
for (const [file, l] of Object.entries(out)) {
  const ev = byQ.get(l.q);
  const date = chronamEntries(cat).find((e) => e.file === file)?.date ?? "";
  const pseudo = l.ev.map((w) => `${w[0]!.toUpperCase()}${w.slice(1)} `.repeat(4)).join(" ");
  if (!ev || !linkEvents(pseudo, date, [ev]).length) delete out[file];
}
console.log("kept after re-validation:", Object.keys(out).length);
const max = Number(process.argv[2] ?? 1e9);

const altoText = (xml: string) =>
  [...xml.matchAll(/<TextLine\b[\s\S]*?<\/TextLine>/g)]
    .map((l) => [...l[0].matchAll(/CONTENT="([^"]*)"/g)].map((m) => m[1]).join(" "))
    .join("\n")
    .replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

// Most notable nearby events first: they are the likeliest to make the front page.
const best = (d: string) => Math.max(0, ...eventsNear(d, events, Number(process.env["MIN_LINKS"] ?? 8)).map((x) => x.n));
const todo = chronamEntries(cat).filter((e) => !done.has(e.file) && best(e.date) > 0).sort((a, b) => best(b.date) - best(a.date)).slice(0, max);
console.log("to check:", todo.length);
let n = 0;
for (let i = 0; i < todo.length; i += 6) {
  await Promise.all(todo.slice(i, i + 6).map(async (e) => {
    const aw = e.batch.split("_")[0];
    try {
      const r = await fetch(`https://tile.loc.gov/storage-services/service/ndnp/${aw}/batch_${e.batch}/data/${e.file}.xml`, { signal: AbortSignal.timeout(60000) });
      if (!r.ok) return;
      const top = linkEvents(altoText(await r.text()), e.date, events)[0];
      done.add(e.file);
      if (top) { out[e.file] = { q: top.event.q, s: top.score, ev: top.evidence.slice(0, 8) }; n++; console.log(e.date, e.title, "→", top.event.en, top.evidence.join(",")); }
    } catch { /* retry on next run */ }
  }));
  writeFileSync(OUT, JSON.stringify(out));
  writeFileSync(DONE, JSON.stringify([...done]));
}
console.log("new links:", n, "total:", Object.keys(out).length, "checked:", done.size);
