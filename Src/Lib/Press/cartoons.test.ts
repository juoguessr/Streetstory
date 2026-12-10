import { describe, expect, it } from "vitest";
import { RoundFactory } from "./rounds";
import { REVIEWED_CARTOONS } from "./cartoons";

it("offers identification answers, never years, with enough reviewed drawings for five rounds", () => {
  expect(Object.keys(REVIEWED_CARTOONS).length).toBeGreaterThanOrEqual(5);
  for (const annotation of Object.values(REVIEWED_CARTOONS)) {
    expect(annotation.answer.fr).not.toMatch(/^\d{4}$/);
    expect(annotation.explanation.fr.length).toBeGreaterThan(30);
    // Three distinct decoys per drawing, never the answer itself.
    expect(new Set(annotation.decoys.fr).size).toBe(3);
    expect(annotation.decoys.fr).not.toContain(annotation.answer.fr);
  }
  expect(new RoundFactory("caricature", [])).toBeDefined();
});
import { FRENCH_CARTOONS } from "./cartoons";
describe("French cartoons", () => {
  it("have three decoys distinct from the answer and a caption mask", () => {
    for (const c of FRENCH_CARTOONS) {
      expect(new Set([c.answer.fr, ...c.decoys.fr]).size).toBe(4);
      expect(c.masks.length).toBeGreaterThan(0);
    }
  });
});
