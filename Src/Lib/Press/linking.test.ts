import { expect, it } from "vitest";
import { candidateNames, linkEvents, type HistEvent } from "./linking";

const titanic: HistEvent = { q: "Q1", d: "1912-04-14", n: 39, en: "sinking of the RMS Titanic", fr: "naufrage du Titanic", de: "Untergang der Titanic", k: ["North Atlantic Ocean", "White Star Line", "Edward Smith"] };
const verdun: HistEvent = { q: "Q2", d: "1916-02-21", n: 71, en: "Battle of Verdun", fr: "bataille de Verdun", de: "Schlacht um Verdun", k: ["German Empire", "France"] };

it("links a page to an event reported in the following weeks", () => {
  const text = "TITANIC SINKS. The Titanic of the White Star line struck an iceberg. Captain Smith went down with the Titanic.";
  const links = linkEvents(text, "1912-04-16", [titanic, verdun]);
  expect(links.map(l => l.event.q)).toEqual(["Q1"]);
});

it("does not link before the event or long after it", () => {
  const text = "Titanic Titanic White Star";
  expect(linkEvents(text, "1912-04-10", [titanic])).toEqual([]);
  expect(linkEvents(text, "1912-08-01", [titanic])).toEqual([]);
});

it("needs the event's own name, not just generic words", () => {
  expect(linkEvents("The battle in France was fierce. France battle France.", "1916-03-01", [verdun])).toEqual([]);
});

it("ignores ordinary words that happen to be in an event name", () => {
  const dead: HistEvent = { q: "Q3", d: "1915-08-06", n: 30, en: "Attack of the Dead Men", fr: "Attaque des morts", de: "Angriff der Toten", k: ["Osowiec Fortress"] };
  expect(linkEvents("Dead or alive. Two men found dead. The dead were buried.", "1915-09-13", [dead])).toEqual([]);
});

it("rejects events whose name dates them after the issue", () => {
  const paris: HistEvent = { q: "Q4", d: "1831-06-05", n: 30, en: "Paris Uprising of 1832", fr: "insurrection de 1832", de: "Juniaufstand 1832", k: ["Paris", "France"] };
  expect(linkEvents("Paris Paris Paris France France", "1831-06-07", [paris])).toEqual([]);
});

it("extracts recurring capitalised names", () => {
  expect(candidateNames("Mr Woodrow Wilson spoke. Woodrow Wilson left. The Monday Paper.")).toContain("Woodrow Wilson");
});
