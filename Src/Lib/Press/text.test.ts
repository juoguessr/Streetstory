import { describe, expect, it } from "vitest";
import { cleanTitle, dateMasks, pickHeadline, titleMasks, yearScore, wordProximity } from "./text";
import { pickTitleChoices } from "./rounds";
import type { OcrLine } from "./types";

describe("yearScore", () => {
  it("gives the full 5000 points for the exact year", () => {
    expect(yearScore(1914, 1914)).toBe(5000);
  });
  it("decays with distance", () => {
    expect(yearScore(1904, 1914)).toBe(2173);
    expect(yearScore(1864, 1914)).toBe(78);
  });
});

describe("cleanTitle", () => {
  it("strips dates, issue numbers and subtitles", () => {
    expect(cleanTitle("Le Petit Journal - 1889-05-07")).toBe("Le Petit Journal");
    expect(cleanTitle("Kaleva, nr: 82")).toBe("Kaleva");
    expect(cleanTitle("Słowo, 1923, R. 2, nr 213")).toBe("Słowo");
    expect(cleanTitle("Het nieuws van den dag : kleine courant - 1884-06-01")).toBe("Het nieuws van den dag");
  });
});

const rng = () => 0.1;
function page(): { lines: OcrLine[]; text: string } {
  const body = "La guerre est déclarée. La mobilisation générale commence aujourd'hui dans toute la France. ";
  const lines: OcrLine[] = [
    { text: "LE PETIT JOURNAL", x: 0.1, y: 0.02, w: 0.8, h: 0.06 },
    { text: "Mardi 4 août 1914", x: 0.3, y: 0.09, w: 0.4, h: 0.01 },
    { text: "LA MOBILISATION GÉNÉRALE EST DÉCRÉTÉE", x: 0.1, y: 0.15, w: 0.8, h: 0.03 },
  ];
  for (let i = 0; i < 20; i++) lines.push({ text: body.slice(0, 40), x: 0.1, y: 0.2 + i * 0.02, w: 0.3, h: 0.01 });
  const headline = lines[2];
  if (headline) headline.words = headline.text.split(" ").map((text, i) => ({ text, x: .1 + i * .16, y: .15, w: .15, h: .03 }));
  const text = [
    ...lines.map((l) => l.text),
    body.repeat(4),
    "décrétée décrétée générale générale armées armées frontière frontière nouvelles nouvelles",
  ].join("\n");
  return { lines, text };
}

describe("pickHeadline", () => {
  it("hides a word of the large-type headline and offers 4 distinct choices", () => {
    const { lines, text } = page();
    const pick = pickHeadline(lines, text, "Le Petit Journal", rng);
    expect(pick).not.toBeNull();
    expect(pick!.line.text).toBe("LA MOBILISATION GÉNÉRALE EST DÉCRÉTÉE");
    expect(pick!.choices).toHaveLength(4);
    expect(new Set(pick!.choices.map((c) => c.toLowerCase())).size).toBe(4);
    expect(pick!.choices).toContain(pick!.answer);
  });
});

describe("masks", () => {
  it("covers the date line", () => {
    const { lines } = page();
    const masks = dateMasks(lines, 1914);
    expect(masks.some((m) => m.y <= 0.09 && m.y + m.h >= 0.1)).toBe(true);
  });
  it("covers the masthead lines tightly, not the whole top band", () => {
    const { lines } = page();
    const masks = titleMasks(lines, "Le Petit Journal");
    expect(masks.length).toBeGreaterThan(0);
    for (const m of masks) {
      expect(m.h).toBeLessThan(0.15);
    }
    const masthead = lines.find((l) => l.text.includes("PETIT JOURNAL"));
    if (masthead) {
      expect(masks.some((m) => m.y <= masthead.y + 0.001 && m.y + m.h >= masthead.y + masthead.h)).toBe(true);
    }
  });
  it("returns no mask without OCR so the page is rejected", () => {
    expect(dateMasks(null, 1900)).toEqual([]);
    expect(titleMasks(null, "Le Petit Journal")).toEqual([]);
  });
});

describe("pickTitleChoices", () => {
  it("returns the answer plus three different newspapers", () => {
    const pool = ["Le Temps", "Le Figaro", "Le Petit Journal", "Le Gaulois", "L'Humanité"].map((title) => ({ title, country: "France" }));
    const c = pickTitleChoices("Le Petit Journal", pool, "France", rng)!;
    expect(c).toHaveLength(4);
    expect(c.filter((x) => x === "Le Petit Journal")).toHaveLength(1);
  });
});

describe("wordProximity", () => {
  it("is 100 for the answer, warmer for close spellings, cold for unrelated words", () => {
    expect(wordProximity("Lusitania", "LUSITANIA")).toBe(100);
    expect(wordProximity("LUSITANA", "LUSITANIA")).toBeGreaterThan(70);
    expect(wordProximity("TRAIN", "LUSITANIA")).toBeLessThan(30);
    expect(wordProximity("LUSITANA", "LUSITANIA")).toBeLessThan(100);
  });
});
