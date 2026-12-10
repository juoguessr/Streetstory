import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Camera, LocateFixed, Search, X, Globe2, MapPin, ExternalLink, Languages, ChevronUp, ChevronDown, ListChecks } from "lucide-react";
import { countryAt, countryToLang, englishTranslationUrl, resolveStreet, type StreetArticle } from "@/lib/streets/etymology";
import { historyId, markArticleRead, readStreetHistory, rememberArticle, writeStreetHistory, type StreetHistoryEntry } from "@/lib/streets/history";
import { resolvePlace, searchPlaces, type Place } from "@/lib/streets/places";
import { mapStyle } from "@/lib/streets/map-style";
import cities1 from "@/assets/carte/cities_1.geojson.asset.json";
import cities2 from "@/assets/carte/cities_2.geojson.asset.json";
import mtn1 from "@/assets/carte/mountains_1.geojson.asset.json";
import mtn2 from "@/assets/carte/mountains_2.geojson.asset.json";
import poi1 from "@/assets/carte/poi_1.geojson.asset.json";
import poi2 from "@/assets/carte/poi_2.geojson.asset.json";
import { Button } from "@/components/ui/button";
import PhotoStreetLookup from "./PhotoStreetLookup";
import StreetQuiz from "./StreetQuiz";

const GEO = [["cities1",cities1.url,0,"--map-city"],["cities2",cities2.url,7,"--map-city"],["mtn1",mtn1.url,0,"--map-mountain"],["mtn2",mtn2.url,7,"--map-mountain"],["poi1",poi1.url,6,"--map-place"],["poi2",poi2.url,10,"--map-place"]] as const;
type State={status:"idle"}|{status:"loading"|"none";name:string}|{status:"ok";article:StreetArticle};
type Selection={kind:"street";name:string;lat:number;lon:number}|{kind:"place";place:Place};
type Lang="fr"|"en"|"local";

export default function StreetMap(){
 const box=useRef<HTMLDivElement>(null);const mapRef=useRef<maplibregl.Map|null>(null);
 const [state,setState]=useState<State>({status:"idle"});const [lang,setLang]=useState<Lang>("fr");const [mode,setMode]=useState<"streets"|"places">("streets");
 const [follow,setFollow]=useState(false);const [compact,setCompact]=useState(false);const [query,setQuery]=useState("");const [results,setResults]=useState<Place[]>([]);const [searching,setSearching]=useState(false);const [searchError,setSearchError]=useState("");
 const [photoOpen,setPhotoOpen]=useState(false);const [quizOpen,setQuizOpen]=useState(false);
 const [history,setHistory]=useState<{loaded:boolean;items:StreetHistoryEntry[]}>({loaded:false,items:[]});
 const langRef=useRef(lang);langRef.current=lang;const modeRef=useRef(mode);modeRef.current=mode;
 const request=useRef(0);const selection=useRef<Selection|null>(null);const lastStreet=useRef("");const lastPosition=useRef<{lat:number;lon:number}|null>(null);const [gpsError,setGpsError]=useState("");

 useEffect(()=>{setHistory({loaded:true,items:readStreetHistory(window.localStorage)});},[]);
 useEffect(()=>{if(history.loaded)writeStreetHistory(window.localStorage,history.items);},[history]);

 async function lookup(sel:Selection){
  const id=++request.current;selection.current=sel;
  const name=sel.kind==="street"?sel.name:sel.place.name;const lat=sel.kind==="street"?sel.lat:sel.place.lat;const lon=sel.kind==="street"?sel.lon:sel.place.lon;
  lastStreet.current=name;mapRef.current?.setFilter("street-sel",["==",["get","name"],sel.kind==="street"?name:"__none__"]);
  setState({status:"loading",name});
  const cc=sel.kind==="place" && sel.place.country ? sel.place.country:langRef.current==="local"?await countryAt(lat,lon):undefined;
  const first=langRef.current==="local"?countryToLang(cc):langRef.current;
  const langs=[...new Set([first,"en","fr"])];
  const article=await (sel.kind==="street"?resolveStreet(name,lat,lon,langs):resolvePlace(sel.place,langs)).catch(()=>null);
  if(id!==request.current)return;
  if(article)setHistory((current)=>({...current,items:rememberArticle(current.items,article)}));
  setState(article?{status:"ok",article}:{status:"none",name});
 }
 function streetAtPoint(pt:maplibregl.PointLike):string|null{
  const map=mapRef.current;if(!map)return null;const p=maplibregl.Point.convert(pt);
  const features=map.queryRenderedFeatures([[p.x-12,p.y-12],[p.x+12,p.y+12]],{layers:["road-label","street-sel"]});
  const named=features.find((f)=>typeof f.properties?.["name"]==="string");return named?String(named.properties["name"]):null;
 }
 useEffect(()=>{
  if(!box.current)return;
  const map=new maplibregl.Map({container:box.current,style:mapStyle(),center:[2.3488,48.8534],zoom:15,maxZoom:19,hash:"carte",attributionControl:{compact:true}});mapRef.current=map;
  map.addControl(new maplibregl.NavigationControl(),"top-right");map.addControl(new maplibregl.ScaleControl({unit:"metric"}),"bottom-right");
  let disposed=false;const loaded=new Set<string>();
  const ensure=()=>{for(const [id,url,minz,token] of GEO){if(map.getZoom()<minz || loaded.has(id))continue;loaded.add(id);
   fetch(url).then((r)=>{if(!r.ok)throw Error("Données indisponibles");return r.json();}).then((data)=>{
    if(disposed)return;const color=getComputedStyle(document.documentElement).getPropertyValue(token).trim();const halo=getComputedStyle(document.documentElement).getPropertyValue("--map-halo").trim();
    map.addSource(id,{type:"geojson",data});
    map.addLayer({id:id+"-pt",type:"circle",source:id,minzoom:minz,maxzoom:14,paint:{"circle-color":color,"circle-radius":3,"circle-stroke-color":halo,"circle-stroke-width":.8}},"road-label");
    map.addLayer({id:id+"-lbl",type:"symbol",source:id,minzoom:minz,maxzoom:14,layout:{"text-field":["get","n"],"text-font":["noto_sans_regular"],"text-size":12,"text-offset":[0,.9],"text-anchor":"top","text-optional":true},paint:{"text-color":color,"text-halo-color":halo,"text-halo-width":1.5}});
   }).catch(()=>loaded.delete(id));}};
  map.on("load",ensure);map.on("zoomend",ensure);
  map.on("click",(e)=>{
   const geoLayers=[...GEO.flatMap(([id])=>[id+"-pt",id+"-lbl"]),"place-label"].filter((id)=>map.getLayer(id));
   const features=map.queryRenderedFeatures([[e.point.x-10,e.point.y-10],[e.point.x+10,e.point.y+10]],{layers:geoLayers});
   const feature=features[0];
   if(feature && (modeRef.current==="places" || map.getZoom()<13)){
    const props=feature.properties;const name=String(props?.["n"] ?? props?.["name"] ?? "");if(!name)return;
    const coords=feature.geometry.type==="Point"?feature.geometry.coordinates:[e.lngLat.lng,e.lngLat.lat];const lon=coords[0];const lat=coords[1];if(lon===undefined || lat===undefined)return;
    void lookup({kind:"place",place:{name,lat,lon,kind:feature.layer.id.startsWith("mtn")?"Sommet":"Lieu",...(props?.["c"]?{country:String(props["c"])}:{})}});return;
   }
   if(modeRef.current==="streets"){const name=streetAtPoint(e.point);if(name)void lookup({kind:"street",name,lat:e.lngLat.lat,lon:e.lngLat.lng});}
  });
  map.on("mousemove",(e)=>{const layers=["road-label","place-label",...GEO.map(([id])=>id+"-lbl")].filter((id)=>map.getLayer(id));map.getCanvas().style.cursor=map.queryRenderedFeatures(e.point,{layers}).length?"pointer":"";});
  return()=>{disposed=true;request.current++;mapRef.current=null;map.remove();};
 },[]);
 useEffect(()=>{if(selection.current)void lookup(selection.current);},[lang]);
 useEffect(()=>{
  if(!follow)return;if(!navigator.geolocation){setGpsError("La localisation n’est pas disponible sur cet appareil.");setFollow(false);return;}
  const marker=new maplibregl.Marker({color:getComputedStyle(document.documentElement).getPropertyValue("--map-selected").trim()});
  const watch=navigator.geolocation.watchPosition((pos)=>{const map=mapRef.current;if(!map)return;const ll:[number,number]=[pos.coords.longitude,pos.coords.latitude];lastPosition.current={lat:ll[1],lon:ll[0]};marker.setLngLat(ll).addTo(map);map.easeTo({center:ll,zoom:Math.max(map.getZoom(),16)});map.once("idle",()=>{const name=streetAtPoint(map.project(ll));if(name && name!==lastStreet.current)void lookup({kind:"street",name,lat:ll[1],lon:ll[0]});});},()=>{setGpsError("Localisation refusée ou indisponible.");setFollow(false);},{enableHighAccuracy:true});
  return()=>{navigator.geolocation.clearWatch(watch);marker.remove();};
 },[follow]);
 async function search(){setSearching(true);setSearchError("");try{const found=await searchPlaces(query);setResults(found);if(!found.length)setSearchError("Aucun lieu trouvé.");}catch{setSearchError("La recherche est indisponible. Réessayez.");}finally{setSearching(false);}}
 function photoLookup(name:string){
  setPhotoOpen(false);const center=mapRef.current?.getCenter();const position=lastPosition.current ?? (center?{lat:center.lat,lon:center.lng}:{lat:48.8534,lon:2.3488});
  void lookup({kind:"street",name,lat:position.lat,lon:position.lon});
 }
 return <main className="relative h-dvh w-full overflow-hidden">
  <div className="absolute inset-0"><div ref={box} className="h-full w-full" aria-label="Carte satellite mondiale" /></div>
  <section className="absolute left-3 top-3 z-10 max-h-[calc(100dvh-1.5rem)] w-80 max-w-[calc(100%-4.5rem)] overflow-y-auto border border-rule bg-card/95 p-3 text-card-foreground shadow-lg">
   <div className="flex items-center justify-between gap-2"><h1 className="font-headline text-xl font-black leading-tight">Les rues racontent</h1><Button variant="ghost" size="icon" aria-label={compact?"Déplier":"Réduire"} onClick={()=>setCompact(!compact)}>{compact?<ChevronDown/>:<ChevronUp/>}</Button></div>
   <nav className="mt-2 flex gap-2"><Button variant={mode==="streets"?"press":"paper"} size="sm" onClick={()=>setMode("streets")}><MapPin/>Rues</Button><Button variant={mode==="places"?"press":"paper"} size="sm" onClick={()=>setMode("places")}><Globe2/>Lieux</Button></nav>
   {!compact && <>
    <form className="mt-3 flex gap-1" onSubmit={(e)=>{e.preventDefault();void search();}}><input aria-label="Rechercher une rue ou un lieu" placeholder={mode==="streets"?"Rue Vauvenargues, Paris…":"Ville, pays, rivière, sommet…"} value={query} onChange={(e)=>setQuery(e.target.value)} className="min-w-0 flex-1 border border-input bg-background px-2 py-1.5 text-sm"/><Button variant="paper" size="icon" disabled={searching || query.trim().length<3} aria-label="Rechercher"><Search/></Button></form>
    {searchError && <p role="status" className="mt-2 text-xs text-accent">{searchError}</p>}
    {!!results.length && <ul className="mt-2 max-h-36 overflow-y-auto">{results.map((place,i)=><li key={i}><Button variant="ghost" className="h-auto w-full justify-start whitespace-normal py-2 text-left" onClick={()=>{setResults([]);mapRef.current?.flyTo({center:[place.lon,place.lat],zoom:place.kind==="highway"?16:place.kind==="country"?5:12});void lookup(place.kind==="highway"?{kind:"street",name:place.name,lat:place.lat,lon:place.lon}:{kind:"place",place});}}>{place.name} · {place.country?.toUpperCase()}</Button></li>)}</ul>}
    <p className="kicker mb-1 mt-3">Article</p><div className="flex flex-wrap gap-1">{([ ["fr","Français"],["en","English"],["local","Langue locale"] ] as const).map(([id,label])=><Button key={id} size="sm" variant={lang===id?"press":"paper"} aria-pressed={lang===id} onClick={()=>setLang(id)}>{label}</Button>)}</div>
    <div className="mt-3 flex flex-wrap gap-2"><Button variant={follow?"stamp":"paper"} size="sm" onClick={()=>{setGpsError("");setFollow(!follow);}}><LocateFixed/>{follow?"Arrêter le GPS":"Ma rue actuelle"}</Button><Button variant="paper" size="sm" onClick={()=>setPhotoOpen(true)}><Camera/>Photo d’une plaque</Button></div>
    <div className="mt-2 flex flex-wrap gap-2"><Button variant="paper" size="sm" onClick={()=>setQuizOpen(true)}><ListChecks/>Quiz · {history.items.length}</Button><Button asChild variant="paper" size="sm"><Link to="/villes">Villes à reconnaître →</Link></Button></div>
    {gpsError && <p role="status" className="mt-2 text-xs text-accent">{gpsError}</p>}
   </>}
  </section>
  {state.status!=="idle" && <aside aria-label="Article du lieu sélectionné" className="absolute bottom-9 left-3 right-3 z-20 max-h-[43dvh] overflow-auto border border-rule bg-card text-card-foreground shadow-xl sm:bottom-auto sm:left-auto sm:right-14 sm:top-3 sm:max-h-[calc(100dvh-4rem)] sm:w-96">
   <div className="flex items-start justify-between gap-2 border-b border-rule p-3"><div><p className="kicker text-accent">{selection.current?.kind==="place"?"Le lieu":"La rue"}</p><p className="font-headline text-base font-bold">{state.status==="ok"?state.article.street:state.name}</p></div><Button variant="ghost" size="icon" aria-label="Fermer" onClick={()=>{request.current++;selection.current=null;setState({status:"idle"});mapRef.current?.setFilter("street-sel",["==",["get","name"],"__none__"]);}}><X/></Button></div>
   {state.status==="loading" && <p role="status" className="p-3 text-sm italic text-muted-foreground">Recherche d’un article correspondant…</p>}
   {state.status==="none" && <div className="p-3"><p className="text-sm">Aucune association suffisamment fiable trouvée.</p><p className="mt-2 text-xs text-muted-foreground">Ce nom peut être ambigu ou ne pas avoir d’article dédié. Aucun résultat sans rapport n’est proposé.</p><Button asChild variant="paper" size="sm" className="mt-3"><a href={`https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(state.name)}`} target="_blank" rel="noopener noreferrer">Rechercher en anglais <ExternalLink/></a></Button></div>}
   {state.status==="ok" && <>
    {state.article.image && <img src={state.article.image} alt={state.article.title} className="max-h-60 w-full bg-muted object-contain" referrerPolicy="no-referrer" onError={(e)=>{e.currentTarget.hidden=true;}}/>}
    <div className="p-3"><h2 className="font-headline text-2xl font-black leading-tight">{state.article.title}</h2><p className="kicker mt-2 text-muted-foreground">Wikipédia · {state.article.lang} · {selection.current?.kind==="place"?"lieu identifié":state.article.method==="osm"?"origine renseignée dans OpenStreetMap":state.article.method==="wikidata"?"origine renseignée dans Wikidata":state.article.method==="street"?"article sur la rue, éponyme non trouvé":"article sur le terme ou l’éponyme"}</p>
     <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{state.article.extract}</p>
     {selection.current?.kind==="place" && <section className="mt-4 border-t border-rule pt-3"><h3 className="font-headline text-lg font-bold">Étymologie du nom</h3><p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{state.article.etymology ?? "Aucune section d’étymologie dédiée dans cet article. L’origine du nom n’est pas extrapolée."}</p>{state.article.etymology && <p className="mt-2 text-xs text-muted-foreground">Extrait de Wikipédia, CC BY-SA · voir l’article et son historique pour les auteurs.</p>}</section>}
     <div className="mt-4 flex flex-wrap gap-2"><Button asChild variant="press" size="sm"><a href={state.article.url} target="_blank" rel="noopener noreferrer" onClick={()=>setHistory((current)=>({...current,items:markArticleRead(current.items,historyId(state.article))}))}>Lire l’article entier <ExternalLink/></a></Button><Button asChild variant="paper" size="sm"><a href={englishTranslationUrl(state.article.url)} target="_blank" rel="noopener noreferrer"><Languages/>Traduction anglaise</a></Button></div>
     {lang==="en" && state.article.lang!=="en" && <p className="mt-2 text-xs text-muted-foreground">Pas d’article anglais pour ce sujet ; la traduction automatique est accessible ci-dessus.</p>}
    </div>
   </>}
  </aside>}
  {photoOpen && <PhotoStreetLookup lang={lang} onResolve={photoLookup} onClose={()=>setPhotoOpen(false)}/>}
  {quizOpen && <StreetQuiz entries={history.items} onClose={()=>setQuizOpen(false)}/>}
 </main>;
}
