import { describe, expect, it } from "vitest";
import type { StreetArticle } from "./etymology";
import { buildQuiz, historyId, markArticleRead, readStreetHistory, rememberArticle, writeStreetHistory } from "./history";

const article = (street: string, title: string, qid: string): StreetArticle => ({
  street, title, extract: `${title} est le sujet de cet article.`, image: null,
  url: `https://fr.wikipedia.org/wiki/${encodeURIComponent(title)}`, lang: "fr", qid, method: "guess",
});

const entries = () => [
  rememberArticle([], article("Rue d’Arcole", "Bataille du pont d'Arcole", "Q776609"), 1)[0]!,
  rememberArticle([], article("Rue Saint-Jacques", "Jacques de Zébédée", "Q43999"), 2)[0]!,
  rememberArticle([], article("Rue Victor-Hugo", "Victor Hugo", "Q535"), 3)[0]!,
];

describe("carnet d’articles", () => {
  it("conserve une seule entrée par rue et par sujet, même après une nouvelle visite", () => {
    const value = article("Rue d’Arcole", "Bataille du pont d'Arcole", "Q776609");
    const first = markArticleRead(rememberArticle([], value, 10), historyId(value));
    const second = rememberArticle(first, value, 20);
    expect(second).toHaveLength(1);
    expect(second[0]?.viewedAt).toBe(20);
    expect(second[0]?.read).toBe(true);
  });

  it("retrouve le carnet après un rechargement", () => {
    writeStreetHistory(window.localStorage, entries());
    expect(readStreetHistory(window.localStorage).map((entry) => entry.street)).toEqual(entries().map((entry) => entry.street));
  });
});

describe("quiz de révision", () => {
  it("exige deux articles consultés", () => {
    expect(buildQuiz(entries().slice(0, 1))).toEqual([]);
  });

  it("utilise uniquement les rues et articles du carnet et une seule bonne réponse", () => {
    const history = entries();
    const questions = buildQuiz(history, () => 0.25, 5);
    expect(questions).toHaveLength(3);
    for (const question of questions) {
      expect(question.options.filter((option) => option === question.answer)).toHaveLength(1);
      expect(question.options.length).toBeGreaterThanOrEqual(2);
      expect(history.some((entry) => entry.title === question.answer || entry.street === question.answer)).toBe(true);
    }
  });
});
