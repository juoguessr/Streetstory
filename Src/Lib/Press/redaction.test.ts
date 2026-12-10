import { expect, it } from "vitest";
import { dateMasks, datelineHidden, headlineMasks, redactYears, titleMasks } from "./text";
import type { OcrLine } from "./types";
import { findMastheadBand } from "./masthead";

it("hides an OCR-damaged dateline year but never blacks out years in the body", () => {
  const lines: OcrLine[] = [
    { text: "LUNDI 8 NOVEMBRE I9I4", x: .3, y: .18, w: .4, h: .012 },
    ...Array.from({ length: 8 }, (_, i) => ({ text: "en 1914 la guerre", x: .1, y: .4 + i * .05, w: .2, h: .01 })),
  ];
  const masks = dateMasks(lines, 1914);
  expect(masks.some(m => m.y <= .18 && m.y + m.h >= .192)).toBe(true);
  expect(masks.every(m => m.y < .3)).toBe(true);
});

it("covers an unreadable full-width dateline under the masthead, not the body", () => {
  const lines: OcrLine[] = [
    { text: "FARMERS REPOSITORY", x: .3, y: .12, w: .4, h: .027 },
    { text: "XXIV~ aummira. jeftemon culntv. tiv w.._", x: .05, y: .147, w: .85, h: .013 },
    ...Array.from({ length: 30 }, (_, i) => ({ text: "on Monday the 31st day of October", x: .1 + (i % 5) * .17, y: .17 + Math.floor(i / 5) * .01, w: .15, h: .006 })),
  ];
  const masks = dateMasks(lines, 1831);
  expect(masks).toHaveLength(1);
  expect(masks[0]!.y).toBeLessThan(.147);
  expect(masks[0]!.y + masks[0]!.h).toBeLessThan(.17);
});

it("headline game never masks the answer in small body text", () => {
  const head: OcrLine = { text: "DE PALMA WINS", x: .1, y: .2, w: .5, h: .03, words: [{ text: "PALMA", x: .2, y: .2, w: .1, h: .03 }] };
  const body = Array.from({ length: 10 }, (_, i) => ({ text: "Palma said", x: .1, y: .4 + i * .02, w: .2, h: .008, words: [{ text: "Palma", x: .1, y: .4 + i * .02, w: .05, h: .008 }] }));
  const masks = headlineMasks([head, ...body], "PALMA", head);
  expect(masks).toHaveLength(1);
  expect(masks[0]!.y).toBeLessThan(.25);
});

it("hides only the missing headline word and every printed repetition", () => {
  const lines: OcrLine[] = [{ text: "LA GUERRE COMMENCE", x: .1, y: .2, w: .8, h: .04, words: [
    { text: "LA", x: .1, y: .2, w: .1, h: .04 },
    { text: "GUERRE", x: .24, y: .2, w: .25, h: .04 },
    { text: "COMMENCE", x: .52, y: .2, w: .38, h: .04 },
  ] }];
  const masks = headlineMasks(lines, "GUERRE", lines[0]);
  expect(masks).toHaveLength(1);
  expect(masks[0]?.x).toBeGreaterThan(.2);
  expect((masks[0]?.x ?? 0) + (masks[0]?.w ?? 0)).toBeLessThan(.52);
});

it("redacts modern and OCR-damaged years in the text drawer", () => {
  expect(redactYears("1914 I9I4 19 14 2000")).not.toMatch(/1914|I9I4|19 14|2000/);
});
it("year game hides only the year word, not the masthead, day or month", () => {
  const lines: OcrLine[] = [
    { text: "The Caledonian", x: .25, y: .03, w: .5, h: .05, words: [
      { text: "The", x: .25, y: .03, w: .1, h: .05 }, { text: "Caledonian", x: .37, y: .03, w: .38, h: .05 }] },
    { text: "SATURDAY, AUG. 14, 1858.", x: .4, y: .09, w: .3, h: .01, words: [
      { text: "SATURDAY,", x: .4, y: .09, w: .1, h: .01 }, { text: "AUG.", x: .52, y: .09, w: .04, h: .01 },
      { text: "14,", x: .57, y: .09, w: .03, h: .01 }, { text: "1858.", x: .62, y: .09, w: .06, h: .01 }] },
  ];
  const masks = dateMasks(lines, 1858);
  expect(masks).toHaveLength(1);
  expect(masks[0]!.x).toBeGreaterThan(.6);
  expect(masks[0]!.w).toBeLessThan(.08);
  expect(datelineHidden(lines, 1858)).toBe(true);
  expect(datelineHidden(lines.slice(0, 1), 1858)).toBe(false);
});

it("journal game hides only the newspaper name, not the dateline", () => {
  const lines: OcrLine[] = [
    { text: "The Caledonian", x: .25, y: .03, w: .5, h: .05, words: [
      { text: "The", x: .25, y: .03, w: .1, h: .05 }, { text: "Caledonian", x: .37, y: .03, w: .38, h: .05 }] },
    ...Array.from({ length: 10 }, (_, i) => ({ text: "body text line", x: .1, y: .2 + i * .02, w: .3, h: .01 })),
  ];
  const masks = titleMasks(lines, "The Caledonian");
  expect(masks.length).toBeGreaterThan(0);
  for (const m of masks) { expect(m.y + m.h).toBeLessThan(.09); expect(m.h).toBeLessThan(.07); }
});


it("finds the masthead ink band on the scan, above a smaller headline", () => {
  const w = 200, h = 300;
  const g = new Uint8Array(w * h).fill(200);
  const ink = (x0: number, x1: number, y0: number, y1: number) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if ((x + y) % 3 === 0) g[y * w + x] = 30;
  };
  ink(30, 170, 10, 30); // masthead: 20 rows of big type
  for (let y = 40; y < 300; y += 4) ink(10, 190, y, y + 2); // body text lines
  const band = findMastheadBand(g, w, h)!;
  expect(band.y).toBeLessThan(10 / h);
  expect(band.y + band.h).toBeLessThan(40 / h);
  expect(band.x).toBeGreaterThan(.1);
  expect(band.x + band.w).toBeLessThan(.9);
});

it("journal game also hides a short running name like THE SENTINEL", () => {
  const lines: OcrLine[] = [{ text: "THE SENTINEL", x: .05, y: .1, w: .12, h: .008, words: [
    { text: "THE", x: .05, y: .1, w: .03, h: .008 }, { text: "SENTINEL", x: .09, y: .1, w: .08, h: .008 },
  ] }];
  const masks = titleMasks(lines, "Pickens Sentinel");
  expect(masks).toHaveLength(1);
  expect(masks[0]!.x).toBeGreaterThan(.08);
});

it("masks a year printed past the dateline window and leaves body mentions alone", () => {
  const lines: OcrLine[] = [
    { text: "Der Vaterlandsfreund", x: .1, y: .06, w: .8, h: .05 },
    { text: "Samstag, den 19ten August,", x: .29, y: .1685, w: .28, h: .02, words: [
      { text: "Samstag,", x: .29, y: .1685, w: .08, h: .02 }, { text: "August,", x: .51, y: .1685, w: .06, h: .02 }] },
    { text: "*837.", x: .585, y: .172, w: .055, h: .016, words: [{ text: "*837.", x: .585, y: .172, w: .055, h: .016 }] },
    { text: "as stipulated in 1837 the", x: .3, y: .22, w: .15, h: .004, words: [{ text: "1837", x: .35, y: .22, w: .02, h: .004 }] },
    ...Array.from({ length: 20 }, (_, i) => ({ text: "body text here", x: .1, y: .3 + i * .01, w: .15, h: .005 })),
  ];
  const masks = dateMasks(lines, 1837);
  expect(masks).toHaveLength(1);
  expect(masks[0]!.x).toBeGreaterThan(.57);
});

it("prefers the dateline printing the answer year over a postal notice with other dates", () => {
  const lines: OcrLine[] = [
    { text: "La Gaceta", x: .3, y: .08, w: .4, h: .05 },
    { text: "ENTERED AS SECOND CLASS MATTER, NOVEMBER 25th, 1910, AT THE POST OFFICE", x: .2, y: .145, w: .6, h: .006, words: [
      { text: "NOVEMBER", x: .3, y: .145, w: .05, h: .006 }, { text: "1910,", x: .4, y: .145, w: .03, h: .006 }] },
    { text: "TAMPA, FLA., SABADO 8 DE JULIO DE 1939", x: .3, y: .155, w: .35, h: .006, words: [
      { text: "JULIO", x: .45, y: .155, w: .03, h: .006 }, { text: "1939", x: .6, y: .155, w: .03, h: .006 }] },
    ...Array.from({ length: 20 }, (_, i) => ({ text: "body text here", x: .1, y: .3 + i * .01, w: .15, h: .005 })),
  ];
  const masks = dateMasks(lines, 1939);
  expect(masks).toHaveLength(1);
  expect(masks[0]!.x).toBeGreaterThan(.59);
});
