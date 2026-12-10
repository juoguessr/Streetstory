import { expect, it } from "vitest";
import { detectLang, fitsLevel, isMajorTitle } from "./press-lang";

const rep = (s: string) => Array.from({ length: 12 }, () => s).join(" ");

it("detects the language of a front page from its OCR text", () => {
  expect(detectLang(rep("le gouvernement a décidé que la loi sur les impôts est pour les citoyens dans une ville"))).toBe("fr");
  expect(detectLang(rep("the president said that the bill was passed with the votes of his party from this state"))).toBe("en");
  expect(detectLang(rep("il governo della città ha detto che per una volta non sono contenti del sindaco"))).toBe("it");
  expect(detectLang("too short")).toBeNull();
});

it("easy level keeps only major national dailies, hard level only the others", () => {
  expect(isMajorTitle("Le Figaro")).toBe(true);
  expect(isMajorTitle("L'Humanité - 1914-08-02")).toBe(true);
  expect(isMajorTitle("Evening Star")).toBe(true);
  expect(fitsLevel("Le Petit Journal", "facile")).toBe(true);
  expect(fitsLevel("L'Écho de la Vallée de Tarentaise", "facile")).toBe(false);
  expect(fitsLevel("The Hardin Tribune-herald", "difficile")).toBe(true);
  expect(fitsLevel("Le Figaro", "difficile")).toBe(false);
});
