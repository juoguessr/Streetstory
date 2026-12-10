import { useEffect, useRef, useState } from "react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import type { Mask } from "@/lib/press/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { t, useLang } from "@/lib/press/i18n";

interface Props {
  imageUrl: string;
  aspect: number;
  masks: Mask[];
  revealed: boolean;
  highlight?: Mask | null;
}

export function FrontPageViewer({ imageUrl, aspect, masks, revealed, highlight }: Props) {
  const lang = useLang();
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [full, setFull] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const w = Math.min(cw, ch / aspect);
      setSize({ w, h: w * aspect });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspect, full]);

  return (
    <div
      className={cn(
        "viewer-surface relative overflow-hidden",
        full ? "fixed inset-0 z-50" : "h-full w-full",
      )}
    >
      <div ref={boxRef} className="absolute inset-2">
        {size.w > 0 && (
          <TransformWrapper
            key={`${imageUrl}-${full}`}
            minScale={1}
            maxScale={10}
            centerOnInit
            centerZoomedOut
            doubleClick={{ step: 1.2 }}
            wheel={{ step: 0.15 }}
          >
            {({ zoomIn, zoomOut, resetTransform }) => (
              <>
                <TransformComponent
                  wrapperStyle={{ width: "100%", height: "100%" }}
                  contentStyle={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <div className="relative shadow-2xl" style={{ width: size.w, height: size.h }}>
                    <img
                      src={imageUrl}
                      alt="Une de journal ancien"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="h-full w-full select-none bg-paper object-fill"
                    />
                    {masks.map((m, i) => (
                      <div
                        key={i}
                        className={cn(
                          "redaction absolute flex items-center justify-center transition-opacity duration-700",
                          revealed ? "pointer-events-none opacity-0" : "opacity-100",
                        )}
                        style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%`, width: `${m.w * 100}%`, height: `${m.h * 100}%` }}
                      >
                        {m.label && m.h > 0.06 && m.w > 0.5 && (
                          <span className="kicker animate-stamp border-2 border-accent bg-paper px-2 py-1 text-accent">
                            {m.label}
                          </span>
                        )}
                      </div>
                    ))}
                    {revealed && highlight && (
                      <div
                        className="pointer-events-none absolute border-4 border-accent animate-ink"
                        style={{ left: `${highlight.x * 100}%`, top: `${highlight.y * 100}%`, width: `${highlight.w * 100}%`, height: `${highlight.h * 100}%` }}
                      />
                    )}
                  </div>
                </TransformComponent>
                <div className="absolute right-1 top-1 z-10 flex flex-col gap-1">
                  {[
                    { icon: ZoomIn, fn: () => zoomIn(0.6), label: t(lang, "zoom") },
                    { icon: ZoomOut, fn: () => zoomOut(0.6), label: t(lang, "unzoom") },
                    { icon: RotateCcw, fn: () => resetTransform(), label: t(lang, "reset") },
                    { icon: full ? Minimize2 : Maximize2, fn: () => setFull((f) => !f), label: t(lang, "fullscreen") },
                  ].map(({ icon: Icon, fn, label }) => (
                    <Button
                      variant="paper"
                      size="icon"
                      key={label}
                      onClick={fn}
                      aria-label={label}
                      title={label}
                      className="flex h-9 w-9 items-center justify-center border border-rule bg-paper text-ink press-shadow"
                    >
                      <Icon className="h-4 w-4" />
                    </Button>
                  ))}
                </div>
              </>
            )}
          </TransformWrapper>
        )}
      </div>
    </div>
  );
}
