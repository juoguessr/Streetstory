import { expect, it } from "vitest";
import { findHeaderDateMasks } from "./masthead";

// Synthetic page: masthead name in the centre, a thin dateline row under it, body text lower.
function page() {
  const w = 360, h = 500, g = new Uint8Array(w * h).fill(230);
  const fill = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if ((x + y) % 3) g[y * w + x] = 20;
  };
  fill(80, 30, 280, 60); // name
  fill(20, 66, 340, 70); // dateline "Dimanche 3 mai 1885"
  for (let y = 120; y < 480; y += 8) fill(20, y, 340, y + 3); // body lines
  return { g, w, h };
}

it("pages without OCR hide the dateline under the name, never the name or the body", () => {
  const { g, w, h } = page();
  const masks = findHeaderDateMasks(g, w, h)!;
  expect(masks).not.toBeNull();
  const covers = (y: number, x = 0.5) => masks.some((m) => y >= m.y && y <= m.y + m.h && x >= m.x && x <= m.x + m.w);
  expect(covers(68 / h)).toBe(true);
  expect(covers(45 / h)).toBe(false);
  expect(covers(200 / h)).toBe(false);
});
