import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe2,
  Languages,
  LocateFixed,
  MapPin,
  Search,
  X,
} from "lucide-react";
import {
  countryAt,
  countryToLang,
  englishTranslationUrl,
  resolveStreet,
  type StreetArticle,
} from "@/lib/streets/etymology";
import { resolvePlace, searchPlaces, type Place } from "@/lib/streets/places";
import { mapStyle } from "@/lib/streets/map-style";
import { mapColor } from "@/lib/streets/map-color";
import { Button } from "@/components/ui/button";
import PhotoStreetLookup from "./PhotoStreetLookup";

const publicAsset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const GEO = [
  ["cities1", publicAsset("assets/cities_1.geojson"), 0, "--map-city"],
  ["cities2", publicAsset("assets/cities_2.geojson"), 7, "--map-city"],
  ["mtn1", publicAsset("assets/mountains_1.geojson"), 0, "--map-mountain"],
  ["mtn2", publicAsset("assets/mountains_2.geojson"), 7, "--map-mountain"],
  ["poi1", publicAsset("assets/poi_1.geojson"), 6, "--map-place"],
  ["poi2", publicAsset("assets/poi_2.geojson"), 10, "--map-place"],
] as const;

type State =
  | { status: "idle" }
  | { status: "loading" | "none"; name: string }
  | { status: "ok"; article: StreetArticle };
type Selection =
  | { kind: "street"; name: string; lat: number; lon: number }
  | { kind: "place"; place: Place };
type Lang = "fr" | "en" | "local";

export default function StreetMap() {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [state, setState] = useState<State>({ status: "idle" });
  const [lang, setLang] = useState<Lang>("fr");
  const [mode, setMode] = useState<"streets" | "places">("streets");
  const [follow, setFollow] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const lastPosition = useRef<{ lat: number; lon: number } | null>(null);
  const [compact, setCompact] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [gpsError, setGpsError] = useState("");
  const langRef = useRef(lang);
  langRef.current = lang;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const request = useRef(0);
  const selection = useRef<Selection | null>(null);
  const lastStreet = useRef("");

  async function lookup(sel: Selection) {
    const id = ++request.current;
    selection.current = sel;
    const name = sel.kind === "street" ? sel.name : sel.place.name;
    const lat = sel.kind === "street" ? sel.lat : sel.place.lat;
    const lon = sel.kind === "street" ? sel.lon : sel.place.lon;
    lastStreet.current = name;
    const map = mapRef.current;
    if (map?.isStyleLoaded()) {
      map.setFilter("street-sel", [
        "==",
        ["get", "name"],
        sel.kind === "street" ? name : "__none__",
      ]);
    }
    setState({ status: "loading", name });
    const countryCode =
      sel.kind === "place" && sel.place.country
        ? sel.place.country
        : langRef.current === "local"
          ? await countryAt(lat, lon)
          : undefined;
    const first = langRef.current === "local" ? countryToLang(countryCode) : langRef.current;
    const langs = [...new Set([first, "en", "fr"])];
    const article = await (sel.kind === "street"
      ? resolveStreet(name, lat, lon, langs)
      : resolvePlace(sel.place, langs)
    ).catch(() => null);
    if (id !== request.current) return;
    setState(article ? { status: "ok", article } : { status: "none", name });
  }

  function streetAtPoint(point: maplibregl.PointLike): string | null {
    const map = mapRef.current;
    if (!map?.isStyleLoaded()) return null;
    const p = maplibregl.Point.convert(point);
    const features = map.queryRenderedFeatures(
      [
        [p.x - 12, p.y - 12],
        [p.x + 12, p.y + 12],
      ],
      { layers: ["road-label", "street-sel"] },
    );
    const named = features.find((feature) => typeof feature.properties?.["name"] === "string");
    return named ? String(named.properties["name"]) : null;
  }

  useEffect(() => {
    if (!box.current) return;
    const map = new maplibregl.Map({
      container: box.current,
      style: mapStyle(),
      center: [2.3488, 48.8534],
      zoom: 15,
      maxZoom: 19,
      hash: "carte",
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");
    let disposed = false;
    const loaded = new Set<string>();

    const ensure = () => {
      for (const [id, url, minZoom, token] of GEO) {
        if (map.getZoom() < minZoom || loaded.has(id)) continue;
        loaded.add(id);
        fetch(url)
          .then((response) => {
            if (!response.ok) throw new Error("Données indisponibles");
            return response.json();
          })
          .then((data) => {
            if (disposed) return;
            const color = mapColor(token);
            const halo = mapColor("--map-halo");
            map.addSource(id, { type: "geojson", data });
            map.addLayer(
              {
                id: `${id}-pt`,
                type: "circle",
                source: id,
                minzoom: minZoom,
                maxzoom: 14,
                paint: {
                  "circle-color": color,
                  "circle-radius": 3,
                  "circle-stroke-color": halo,
                  "circle-stroke-width": 0.8,
                },
              },
              "road-label",
            );
            map.addLayer({
              id: `${id}-lbl`,
              type: "symbol",
              source: id,
              minzoom: minZoom,
              maxzoom: 14,
              layout: {
                "text-field": ["get", "n"],
                "text-font": ["noto_sans_regular"],
                "text-size": 12,
                "text-offset": [0, 0.9],
                "text-anchor": "top",
                "text-optional": true,
              },
              paint: {
                "text-color": color,
                "text-halo-color": halo,
                "text-halo-width": 1.5,
              },
            });
          })
          .catch(() => loaded.delete(id));
      }
    };

    map.on("load", ensure);
    map.on("zoomend", ensure);
    map.on("click", (event) => {
      if (!map.isStyleLoaded()) return;
      const geoLayers = [...GEO.flatMap(([id]) => [`${id}-pt`, `${id}-lbl`]), "place-label"].filter(
        (id) => map.getLayer(id),
      );
      const features = map.queryRenderedFeatures(
        [
          [event.point.x - 10, event.point.y - 10],
          [event.point.x + 10, event.point.y + 10],
        ],
        { layers: geoLayers },
      );
      const feature = features[0];
      if (feature && (modeRef.current === "places" || map.getZoom() < 13)) {
        const props = feature.properties;
        const name = String(props?.["n"] ?? props?.["name"] ?? "");
        if (!name) return;
        const coordinates =
          feature.geometry.type === "Point"
            ? feature.geometry.coordinates
            : [event.lngLat.lng, event.lngLat.lat];
        const lon = coordinates[0];
        const lat = coordinates[1];
        if (lon === undefined || lat === undefined) return;
        void lookup({
          kind: "place",
          place: {
            name,
            lat,
            lon,
            kind: feature.layer.id.startsWith("mtn") ? "Sommet" : "Lieu",
            ...(props?.["c"] ? { country: String(props["c"]) } : {}),
          },
        });
        return;
      }
      if (modeRef.current === "streets") {
        const name = streetAtPoint(event.point);
        if (name) {
          void lookup({ kind: "street", name, lat: event.lngLat.lat, lon: event.lngLat.lng });
        }
      }
    });
    map.on("mousemove", (event) => {
      if (!map.isStyleLoaded()) return;
      const layers = ["road-label", "place-label", ...GEO.map(([id]) => `${id}-lbl`)].filter((id) =>
        map.getLayer(id),
      );
      map.getCanvas().style.cursor = map.queryRenderedFeatures(event.point, { layers }).length
        ? "pointer"
        : "";
    });

    return () => {
      disposed = true;
      request.current++;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    if (selection.current) void lookup(selection.current);
  }, [lang]);

  useEffect(() => {
    if (!follow) return;
    if (!navigator.geolocation) {
      setGpsError("La localisation n’est pas disponible sur cet appareil.");
      setFollow(false);
      return;
    }
    const marker = new maplibregl.Marker({
      color: mapColor("--map-selected"),
    });
    const watch = navigator.geolocation.watchPosition(
      (position) => {
        const map = mapRef.current;
        if (!map) return;
        const lngLat: [number, number] = [position.coords.longitude, position.coords.latitude];
        lastPosition.current = { lat: lngLat[1], lon: lngLat[0] };
        marker.setLngLat(lngLat).addTo(map);
        map.easeTo({ center: lngLat, zoom: Math.max(map.getZoom(), 16) });
        map.once("idle", () => {
          const name = streetAtPoint(map.project(lngLat));
          if (name && name !== lastStreet.current) {
            void lookup({
              kind: "street",
              name,
              lat: lngLat[1],
              lon: lngLat[0],
            });
          }
        });
      },
      () => {
        setGpsError("Localisation refusée ou indisponible.");
        setFollow(false);
      },
      { enableHighAccuracy: true },
    );
    return () => {
      navigator.geolocation.clearWatch(watch);
      marker.remove();
    };
  }, [follow]);

  function photoLookup(name: string) {
    setPhotoOpen(false);
    const center = mapRef.current?.getCenter();
    const position = lastPosition.current ?? { lat: center?.lat ?? 48.8534, lon: center?.lng ?? 2.3488 };
    void lookup({ kind: "street", name, ...position });
  }

  async function search() {
    setSearching(true);
    setSearchError("");
    try {
      const found = await searchPlaces(query);
      setResults(found);
      if (!found.length) setSearchError("Aucun lieu trouvé.");
    } catch {
      setSearchError("La recherche est indisponible. Réessayez.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <div className="absolute inset-0">
        <div ref={box} className="h-full w-full" aria-label="Carte satellite mondiale" />
      </div>

      <section className="absolute left-3 top-3 z-10 max-h-[calc(100dvh-1.5rem)] w-80 max-w-[calc(100%-4.5rem)] overflow-y-auto border border-rule bg-card/95 p-3 text-card-foreground shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-headline text-2xl font-black leading-tight">StreetStory</h1>
            <p className="kicker mt-1 text-muted-foreground">Les rues racontent</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={compact ? "Déplier" : "Réduire"}
            onClick={() => setCompact(!compact)}
          >
            {compact ? <ChevronDown /> : <ChevronUp />}
          </Button>
        </div>
        <nav className="mt-3 flex gap-2" aria-label="Type de nom à explorer">
          <Button
            variant={mode === "streets" ? "press" : "paper"}
            size="sm"
            onClick={() => setMode("streets")}
          >
            <MapPin /> Rues
          </Button>
          <Button
            variant={mode === "places" ? "press" : "paper"}
            size="sm"
            onClick={() => setMode("places")}
          >
            <Globe2 /> Lieux
          </Button>
        </nav>

        {!compact && (
          <>
            <form
              className="mt-3 flex gap-1"
              onSubmit={(event) => {
                event.preventDefault();
                void search();
              }}
            >
              <input
                aria-label="Rechercher une rue ou un lieu"
                placeholder={mode === "streets" ? "Rue Vauvenargues, Paris…" : "Ville, pays, rivière, sommet…"}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="min-w-0 flex-1 border border-input bg-background px-2 py-1.5 text-sm"
              />
              <Button
                variant="paper"
                size="icon"
                disabled={searching || query.trim().length < 3}
                aria-label="Rechercher"
              >
                <Search />
              </Button>
            </form>
            {searchError && (
              <p role="status" className="mt-2 text-xs text-accent">
                {searchError}
              </p>
            )}
            {!!results.length && (
              <ul className="mt-2 max-h-36 overflow-y-auto">
                {results.map((place, index) => (
                  <li key={`${place.name}-${place.lat}-${place.lon}-${index}`}>
                    <Button
                      variant="ghost"
                      className="h-auto w-full justify-start whitespace-normal py-2 text-left"
                      onClick={() => {
                        setResults([]);
                        mapRef.current?.flyTo({
                          center: [place.lon, place.lat],
                          zoom: place.kind === "highway" ? 16 : place.kind === "country" ? 5 : 12,
                        });
                        void lookup(
                          place.kind === "highway"
                            ? { kind: "street", name: place.name, lat: place.lat, lon: place.lon }
                            : { kind: "place", place },
                        );
                      }}
                    >
                      <span className="min-w-0 break-words"><span className="block font-semibold">{place.name}</span><span className="mt-0.5 block text-xs text-muted-foreground">{place.location || place.country?.toUpperCase()}</span></span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <p className="kicker mb-1 mt-3">Article</p>
            <div className="flex flex-wrap gap-1">
              {([
                ["fr", "Français"],
                ["en", "English"],
                ["local", "Langue locale"],
              ] as const).map(([id, label]) => (
                <Button
                  key={id}
                  size="sm"
                  variant={lang === id ? "press" : "paper"}
                  aria-pressed={lang === id}
                  onClick={() => setLang(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant={follow ? "stamp" : "paper"}
                size="sm"
                onClick={() => {
                  setGpsError("");
                  setFollow(!follow);
                }}
              >
                <LocateFixed /> {follow ? "Arrêter le GPS" : "Ma rue actuelle"}
              </Button>
              <Button variant="paper" size="sm" onClick={() => setPhotoOpen(true)}>
                <Camera /> Photo d’une plaque
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Cliquez sur une rue ou un lieu pour découvrir l’origine de son nom.
            </p>
            {gpsError && (
              <p role="status" className="mt-2 text-xs text-accent">
                {gpsError}
              </p>
            )}
          </>
        )}
      </section>

      {state.status !== "idle" && (
        <aside
          aria-label="Article du lieu sélectionné"
          className="absolute bottom-9 left-3 right-3 z-20 max-h-[43dvh] overflow-auto border border-rule bg-card text-card-foreground shadow-xl sm:bottom-auto sm:left-auto sm:right-14 sm:top-3 sm:max-h-[calc(100dvh-4rem)] sm:w-96"
        >
          <div className="flex items-start justify-between gap-2 border-b border-rule p-3">
            <div>
              <p className="kicker text-accent">{selection.current?.kind === "place" ? "Le lieu" : "La rue"}</p>
              <p className="font-headline text-base font-bold">
                {state.status === "ok" ? state.article.street : state.name}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Fermer"
              onClick={() => {
                request.current++;
                selection.current = null;
                setState({ status: "idle" });
                const map = mapRef.current;
                if (map?.isStyleLoaded()) {
                  map.setFilter("street-sel", ["==", ["get", "name"], "__none__"]);
                }
              }}
            >
              <X />
            </Button>
          </div>
          {state.status === "loading" && (
            <p role="status" className="p-3 text-sm italic text-muted-foreground">
              Recherche de l’étymologie et d’un article correspondant…
            </p>
          )}
          {state.status === "none" && (
            <div className="p-3">
              <p className="text-sm">Aucune association suffisamment fiable trouvée.</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Ce nom peut être ambigu ou ne pas avoir d’article dédié. Aucun résultat sans rapport n’est proposé.
              </p>
              <Button asChild variant="paper" size="sm" className="mt-3">
                <a
                  href={`https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(state.name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Rechercher en anglais <ExternalLink />
                </a>
              </Button>
            </div>
          )}
          {state.status === "ok" && (
            <>
              {state.article.image && (
                <img
                  src={state.article.image}
                  alt={state.article.title}
                  className="max-h-60 w-full bg-muted object-contain"
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                  }}
                />
              )}
              <div className="p-3">
                <h2 className="font-headline text-2xl font-black leading-tight">{state.article.title}</h2>
                <p className="kicker mt-2 text-muted-foreground">
                  Wikipédia · {state.article.lang} · {selection.current?.kind === "place"
                    ? "lieu identifié"
                    : state.article.method === "osm"
                      ? "origine renseignée dans OpenStreetMap"
                      : state.article.method === "wikidata"
                        ? "origine renseignée dans Wikidata"
                        : state.article.method === "street"
                          ? "article sur la rue, éponyme non trouvé"
                          : state.article.method === "term"
                            ? "page d’homonymie du nom · éponyme non déterminé"
                            : "article sur le terme ou l’éponyme"}
                </p>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{state.article.extract}</p>
                {selection.current?.kind === "place" && (
                  <section className="mt-4 border-t border-rule pt-3">
                    <h3 className="font-headline text-lg font-bold">Étymologie du nom{state.article.etymology_lang ? ` · ${state.article.etymology_lang}` : ""}</h3>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">
                      {state.article.etymology ??
                        "Aucune section d’étymologie dédiée trouvée dans les versions linguistiques consultées. L’origine du nom n’est pas extrapolée."}
                    </p>
                    {state.article.etymology && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        <a href={state.article.etymology_url ?? state.article.url} target="_blank" rel="noopener noreferrer" className="underline">Section source · Wikipédia {state.article.etymology_lang ?? state.article.lang}, CC BY-SA</a>
                      </p>
                    )}
                  </section>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="press" size="sm">
                    <a href={state.article.url} target="_blank" rel="noopener noreferrer">
                      Lire l’article entier <ExternalLink />
                    </a>
                  </Button>
                  <Button asChild variant="paper" size="sm">
                    <a href={englishTranslationUrl(state.article.url)} target="_blank" rel="noopener noreferrer">
                      <Languages /> Traduction anglaise
                    </a>
                  </Button>
                </div>
                {lang === "en" && state.article.lang !== "en" && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Pas d’article anglais pour ce sujet ; la traduction automatique est accessible ci-dessus.
                  </p>
                )}
              </div>
            </>
          )}
        </aside>
      )}
      {photoOpen && <PhotoStreetLookup lang={lang} onResolve={photoLookup} onClose={() => setPhotoOpen(false)} />}
    </main>
  );
}
