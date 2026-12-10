import { describe, expect, it } from "vitest";
import { ocrLanguage, streetCandidatesFromOcr } from "./street-photo";

describe("lecture d’une plaque de rue", () => {
  it("fait passer la ligne contenant le type de voie avant les mentions administratives", () => {
    const found = streetCandidatesFromOcr("PARIS\n4e ARRONDISSEMENT\nRUE D’ARCOLE\n75004");
    expect(found[0]).toBe("RUE D’ARCOLE");
    expect(found).not.toContain("75004");
  });

  it("accepte les plaques anglaises et déduplique les lignes répétées", () => {
    const found = streetCandidatesFromOcr("Victor Hugo Street\nVICTOR HUGO STREET\nWelcome");
    expect(found[0]?.toLowerCase()).toBe("victor hugo street");
    expect(found.filter((name) => name.toLowerCase() === "victor hugo street")).toHaveLength(1);
  });

  it("charge les données OCR adaptées à la langue choisie", () => {
    expect(ocrLanguage("fr")).toBe("fra");
    expect(ocrLanguage("en")).toBe("eng");
    expect(ocrLanguage("local")).toBe("eng");
  });
});
