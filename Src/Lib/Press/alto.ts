import type { OcrLine } from "./types";

/** Parse an ALTO XML document into lines (fractional coordinates) + plain text. */
export function parseAlto(xml: string): { lines: OcrLine[]; text: string } {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const page = doc.getElementsByTagNameNS("*", "Page")[0];
  const pw = Number(page?.getAttribute("WIDTH")) || 0;
  const ph = Number(page?.getAttribute("HEIGHT")) || 0;
  if (!pw || !ph) return { lines: [], text: "" };

  const lines: OcrLine[] = [];
  const blocks: string[] = [];
  const textBlocks = doc.getElementsByTagNameNS("*", "TextBlock");
  for (const tb of Array.from(textBlocks)) {
    const blockLines: string[] = [];
    for (const tl of Array.from(tb.getElementsByTagNameNS("*", "TextLine"))) {
      const visual: string[] = [];
      const reading: string[] = [];
      const words: OcrLine[] = [];
      for (const s of Array.from(tl.getElementsByTagNameNS("*", "String"))) {
        const content = s.getAttribute("CONTENT") ?? "";
        visual.push(content);
        const w = Number(s.getAttribute("WIDTH")) / pw;
        const h = Number(s.getAttribute("HEIGHT")) / ph;
        if (content && w > 0 && h > 0) words.push({ text: content, x: Number(s.getAttribute("HPOS")) / pw, y: Number(s.getAttribute("VPOS")) / ph, w, h });
        const subsType = s.getAttribute("SUBS_TYPE");
        if (subsType === "HypPart1") reading.push(s.getAttribute("SUBS_CONTENT") ?? content);
        else if (subsType !== "HypPart2") reading.push(content);
      }
      const text = visual.join(" ").trim();
      if (!text) continue;
      blockLines.push(reading.join(" "));
      lines.push({
        text,
        x: Number(tl.getAttribute("HPOS")) / pw,
        y: Number(tl.getAttribute("VPOS")) / ph,
        w: Number(tl.getAttribute("WIDTH")) / pw,
        h: Number(tl.getAttribute("HEIGHT")) / ph,
        words,
      });
    }
    if (blockLines.length) blocks.push(blockLines.join("\n"));
  }
  return { lines, text: blocks.join("\n\n") };
}
