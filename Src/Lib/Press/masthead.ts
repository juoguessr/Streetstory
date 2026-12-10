import type { Mask } from "./types";
import { fetchWithTimeout } from "./net";

/**
 * Locate the newspaper's name on the scan itself. Archive OCR often skips the
 * decorative masthead, but its ink is unmistakable: the topmost band of very
 * tall continuous ink rows in the centre of the page.
 * `gray` is row-major luminance (0-255) of a downscaled page.
 */
export function findMastheadBand(gray: ArrayLike<number>, w: number, h: number): Mask | null {
  if (w < 50 || h < 50) return null;
  const sorted = Array.from(gray).filter((_, i) => i % 7 === 0).sort((a, b) => a - b);
  const paper = sorted[Math.floor(sorted.length * 0.6)] ?? 200;
  const dark = paper * 0.62;
  const isInk = (x: number, y: number) => (gray[y * w + x] ?? 255) < dark;
  const x0 = Math.floor(w * 0.2), x1 = Math.ceil(w * 0.8);
  const maxY = Math.floor(h * 0.3);

  const rowInk: boolean[] = [];
  for (let y = 0; y < maxY; y++) {
    let n = 0;
    for (let x = x0; x < x1; x++) if (isInk(x, y)) n++;
    const f = n / (x1 - x0);
    // > 80 % is a dark scan border, < 4 % only column rules or specks.
    rowInk.push(f > 0.04 && f < 0.8);
  }
  type Run = { y: number; h: number };
  const runs: Run[] = [];
  let start = -1, gap = 0;
  const tol = Math.max(1, Math.round(h * 0.002));
  for (let y = 0; y <= maxY; y++) {
    if (y < maxY && rowInk[y]) {
      if (start < 0) start = y;
      gap = 0;
    } else if (start >= 0 && ++gap > tol) {
      runs.push({ y: start, h: y - gap + 1 - start });
      start = -1;
      gap = 0;
    }
  }
  const tallest = Math.max(0, ...runs.map(r => r.h));
  if (tallest < h * 0.016) return null;
  // Topmost of the tall runs: a big headline below the masthead must not win.
  const band = runs.filter(r => r.h >= Math.max(h * 0.016, tallest * 0.55)).sort((a, b) => a.y - b.y)[0];
  if (!band || band.h > h * 0.15) return null;

  // Horizontal extent: the ink cluster around the centre, ignoring side "ears".
  const colInk: boolean[] = [];
  for (let x = 0; x < w; x++) {
    let n = 0;
    for (let y = band.y; y < band.y + band.h; y++) if (isInk(x, y)) n++;
    colInk.push(n / band.h > 0.04 && n / band.h < 0.9);
  }
  const maxGap = Math.round(w * 0.02);
  const clusters: { a: number; b: number; ink: number }[] = [];
  let cur: { a: number; b: number; ink: number } | null = null;
  for (let x = 0; x < w; x++) {
    if (!colInk[x]) continue;
    if (cur && x - cur.b <= maxGap) { cur.b = x; cur.ink++; }
    else { cur = { a: x, b: x, ink: 1 }; clusters.push(cur); }
  }
  const mid = w / 2;
  const main = clusters
    .filter(c => c.b - c.a > w * 0.06 && c.a >= w * 0.08 && c.b <= w * 0.92)
    .sort((p, q) => (q.ink - (q.a > mid || q.b < mid ? q.ink / 2 : 0)) - (p.ink - (p.a > mid || p.b < mid ? p.ink / 2 : 0)))[0];
  if (!main) return null;
  // Wide letter spacing ("L ' I N T R A N S …") splits the name: absorb nearby
  // ink, but never side boxes reaching the page edges.
  let a = main.a, b = main.b;
  for (let grew = true; grew; ) {
    grew = false;
    for (const c of clusters) {
      if (c.a >= a && c.b <= b) continue;
      if (c.a < w * 0.08 || c.b > w * 0.92) continue;
      if (c.b < a && a - c.b <= w * 0.08) { a = c.a; grew = true; }
      else if (c.a > b && c.a - b <= w * 0.08) { b = c.b; grew = true; }
    }
  }
  const px = 0.008, py = 0.005;
  const x = Math.max(0, a / w - px);
  const y = Math.max(0, band.y / h - py);
  return { x, y, w: Math.min(1 - x, (b - a) / w + 2 * px), h: Math.min(1 - y, band.h / h + 2 * py) };
}

/**
 * Pages without OCR (Gallica, many Europeana titles): hide the header zone
 * where the date is printed — the line(s) above the name, the side "ears"
 * beside it and the thin dateline rows right under it — keeping the name and
 * the body visible. Null when no masthead is found (page rejected).
 */
export function findHeaderDateMasks(gray: ArrayLike<number>, w: number, h: number): Mask[] | null {
  const band = findMastheadBand(gray, w, h);
  if (!band) return null;
  const sorted = Array.from(gray).filter((_, i) => i % 7 === 0).sort((a, b) => a - b);
  const paper = sorted[Math.floor(sorted.length * 0.6)] ?? 200;
  const dark = paper * 0.62;
  const x0 = Math.floor(w * 0.03), x1 = Math.ceil(w * 0.97);
  const ink = (y: number) => {
    let n = 0;
    for (let x = x0; x < x1; x++) if ((gray[y * w + x] ?? 255) < dark) n++;
    const f = n / (x1 - x0);
    return f > 0.01 && f < 0.8;
  };
  const bottom = Math.round((band.y + band.h) * h);
  const limit = Math.min(h - 1, bottom + Math.round(h * 0.07));
  // Thin text rows under the name; stop at the first tall run (a headline) or after three lines.
  let end = bottom, lines = 0, y = bottom;
  while (y < limit && lines < 3) {
    while (y < limit && !ink(y)) y++;
    const s0 = y;
    while (y < limit && ink(y)) y++;
    if (y <= s0) break;
    if (y - s0 > h * 0.022) break;
    end = y;
    lines++;
  }
  const pad = 0.004;
  const masks: Mask[] = [];
  if (band.y > 0.008) masks.push({ x: 0, y: 0, w: 1, h: band.y });
  if (band.x > 0.02) masks.push({ x: 0, y: band.y, w: band.x, h: band.h });
  const right = band.x + band.w;
  if (right < 0.98) masks.push({ x: right, y: band.y, w: 1 - right, h: band.h });
  const by = band.y + band.h;
  masks.push({ x: 0, y: by, w: 1, h: Math.max(0.02, end / h - by + pad) });
  return masks;
}

async function loadGray(imageUrl: string): Promise<{ gray: Uint8Array; w: number; h: number } | null> {
  try {
    const res = await fetchWithTimeout(imageUrl, 20000, { referrerPolicy: "no-referrer" });
    const bmp = await createImageBitmap(await res.blob());
    const w = 360;
    const h = Math.round((bmp.height / bmp.width) * w);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const gray = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) gray[i] = (data[i * 4]! * 0.3 + data[i * 4 + 1]! * 0.59 + data[i * 4 + 2]! * 0.11) | 0;
    return { gray, w, h };
  } catch {
    return null;
  }
}

/** Browser-only: downscale the scan and run {@link findMastheadBand}. */
export async function detectMasthead(imageUrl: string): Promise<Mask | null> {
  const g = await loadGray(imageUrl);
  return g ? findMastheadBand(g.gray, g.w, g.h) : null;
}

/** Browser-only: {@link findHeaderDateMasks} on the scan. */
export async function detectHeaderDateMasks(imageUrl: string): Promise<Mask[] | null> {
  const g = await loadGray(imageUrl);
  return g ? findHeaderDateMasks(g.gray, g.w, g.h) : null;
}
