import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPin, ArrowRight, RotateCcw, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mapStyle } from "@/lib/streets/map-style";
import { chooseCity, cityAnswerMatches, cityOptions, landmarkIsAccurate, landmarkPoints, loadCities, loadLandmarks, loadTargetCatalog, citiesForLevel, CITY_LEVELS, type CityLevel, type City, type Landmark } from "@/lib/streets/cities";
export default function CityGame(){
 const box=useRef<HTMLDivElement>(null);const map=useRef<maplibregl.Map|null>(null);const markers=useRef<maplibregl.Marker[]>([]);
 const [cities,setCities]=useState<City[]>([]);const [city,setCity]=useState<City|null>(null);const [country,setCountry]=useState("");const [mode,setMode]=useState<"name"|"landmarks">("name");
 const [options,setOptions]=useState<City[]>([]);const [entry,setEntry]=useState("");const [inputMode,setInputMode]=useState<"choices"|"text">("choices");
  const [level,setLevel]=useState<CityLevel>("easy");const [targetCatalog,setTargetCatalog]=useState<Record<string,Landmark[]>|undefined>();
 const [answered,setAnswered]=useState(false);const [correct,setCorrect]=useState(false);const [score,setScore]=useState(0);const [round,setRound]=useState(0);const [error,setError]=useState("");const [busy,setBusy]=useState(true);
 const [landmarks,setLandmarks]=useState<Landmark[]>([]);const [targetIndex,setTargetIndex]=useState(0);const [distance,setDistance]=useState<number|null>(null);
 const active=useRef<{mode:string;target:Landmark|undefined;answered:boolean;busy:boolean}>({mode,target:undefined,answered,busy});active.current={mode,target:landmarks[targetIndex],answered,busy};
 const job=useRef(0);const initialized=useRef(false);
 function clearMarkers(){markers.current.forEach((marker)=>marker.remove());markers.current=[];}
 useEffect(()=>{
  if(!box.current)return;const instance=new maplibregl.Map({container:box.current,style:mapStyle(true),center:[2.35,48.85],zoom:12,maxZoom:19,attributionControl:{compact:true}});map.current=instance;
  instance.addControl(new maplibregl.NavigationControl(),"top-right");instance.addControl(new maplibregl.ScaleControl({unit:"metric"}),"bottom-right");
  instance.on("click",(e)=>{
   const state=active.current;if(state.mode!=="landmarks" || !state.target || state.answered || state.busy)return;
   const target=state.target;const metres=new maplibregl.LngLat(target.lon,target.lat).distanceTo(e.lngLat);
   active.current.answered=true;setDistance(metres);setCorrect(landmarkIsAccurate(metres));setAnswered(true);setScore((s)=>s+landmarkPoints(metres));setRound((r)=>r+1);
   const css=getComputedStyle(document.documentElement);
   markers.current=[new maplibregl.Marker({color:css.getPropertyValue("--map-selected").trim()}).setLngLat(e.lngLat).addTo(instance),new maplibregl.Marker({color:css.getPropertyValue("--map-place").trim()}).setLngLat([target.lon,target.lat]).addTo(instance)];
   instance.fitBounds(new maplibregl.LngLatBounds(e.lngLat,e.lngLat).extend([target.lon,target.lat]),{padding:110,maxZoom:16});
  });
  loadCities().then(setCities).catch(()=>{setError("Le catalogue des villes n’a pas pu être chargé.");setBusy(false);});
  return()=>{job.current++;clearMarkers();map.current=null;instance.remove();};
 },[]);
  async function start(newCity?:City|null,nextMode=mode,nextLevel=level,nextCountry=country){
   const id=++job.current;setBusy(true);setError("");setAnswered(false);clearMarkers();
   let pool=citiesForLevel(cities,nextLevel,"name");
  if(nextMode==="landmarks"){
    const catalog=await loadTargetCatalog().catch(()=>null);if(id!==job.current)return;
    if(catalog){setTargetCatalog(catalog);pool=citiesForLevel(cities,nextLevel,"landmarks",catalog);}
  }
   const selected=pool.filter((c)=>!nextCountry || c.country===nextCountry);
   const candidate=(newCity && selected.some((c)=>c.id===newCity.id)?newCity:null) ?? chooseCity(selected,"",city?.id) ?? selected[0];if(!candidate){setCity(null);setError("Aucune ville disponible pour ce niveau dans ce pays. Choisissez un autre pays ou niveau.");setBusy(false);return;}
   setCity(candidate);setEntry("");setDistance(null);setLandmarks([]);setTargetIndex(0);setBusy(nextMode==="landmarks");setOptions(cityOptions(candidate,pool));
  map.current?.flyTo({center:[candidate.lon,candidate.lat],zoom:nextMode==="name"?12:13,duration:800});
  if(nextMode==="landmarks"){
    try{const locations=await loadLandmarks(candidate,nextLevel);if(id!==job.current)return;setLandmarks(locations);if(!locations.length)setError("Aucun lieu de ce niveau disponible ici. Essayez une autre ville.");}
   catch{if(id===job.current)setError("Les lieux de cette ville sont temporairement indisponibles. Essayez une autre ville.");}
   finally{if(id===job.current)setBusy(false);}
  }
 }
 useEffect(()=>{if(cities.length && !initialized.current){initialized.current=true;void start(chooseCity(cities,""));}},[cities]);
 function answer(value:string){if(!city || answered)return;const result=cityAnswerMatches(city,value);setCorrect(result);setAnswered(true);setScore((s)=>s+(result?1000:0));setRound((r)=>r+1);}
 function next(){if(mode==="landmarks" && targetIndex<landmarks.length-1){clearMarkers();setTargetIndex(targetIndex+1);setAnswered(false);setDistance(null);if(city)map.current?.flyTo({center:[city.lon,city.lat],zoom:13});}else void start();}
  const eligible=citiesForLevel(cities,level,mode,targetCatalog);const countries=[...new Set(cities.map((c)=>c.country))].sort();const countryNames=new Intl.DisplayNames(["fr"],{type:"region"});const available=eligible.filter((c)=>!country || c.country===country).length;const target=landmarks[targetIndex];
 return <main className="relative h-dvh w-full overflow-hidden">
  <div className="absolute inset-0"><div ref={box} className="h-full w-full" aria-label="Ville vue par satellite, sans noms affichés"/></div>
   <header className="absolute left-3 top-3 z-10 max-h-[45dvh] w-80 max-w-[calc(100%-4.5rem)] overflow-auto border border-rule bg-card/95 p-3 text-card-foreground shadow-lg">
   <div className="flex items-start justify-between gap-2"><h1 className="font-headline text-xl font-black">Villes vues du ciel</h1><Button asChild variant="ghost" size="icon" title="Retour à la carte"><Link to="/rues" aria-label="Retour à la carte"><MapPin/></Link></Button></div>
   <div className="mt-3 flex flex-wrap gap-2">{([ ["name","Nommer la ville"],["landmarks","Replacer les lieux"] ] as const).map(([id,label])=><Button key={id} variant={mode===id?"press":"paper"} size="sm" aria-pressed={mode===id} onClick={()=>{setMode(id);setScore(0);setRound(0);void start(city,id);}}>{label}</Button>)}</div>
    <label className="mt-3 block text-xs font-bold" htmlFor="level">Niveau</label><select id="level" value={level} onChange={(e)=>{const selected=CITY_LEVELS.find((l)=>l.id===e.target.value);if(!selected)return;setLevel(selected.id);setScore(0);setRound(0);void start(null,mode,selected.id);}} className="mt-1 w-full border border-input bg-background p-1.5 text-sm">{CITY_LEVELS.map((l)=><option key={l.id} value={l.id}>{l.label} · {mode==="name"?({easy:"Villes célèbres",medium:"Grandes villes",hard:"Villes régionales",expert:"Petites villes"})[l.id]:({easy:"Lieux célèbres",medium:"Musées et monuments",hard:"Parcs et infrastructures",expert:"Lieux locaux"})[l.id]}</option>)}</select>
    <label className="mt-3 block text-xs font-bold" htmlFor="country">Pays</label><select id="country" value={country} onChange={(e)=>{const cc=e.target.value;setCountry(cc);setScore(0);setRound(0);void start(null,mode,level,cc);}} className="mt-1 w-full border border-input bg-background p-1.5 text-sm"><option value="">Tous les pays</option>{countries.map((cc)=><option key={cc} value={cc}>{countryNames.of(cc) ?? cc}</option>)}</select>
   <div className="kicker mt-3 flex flex-wrap justify-between gap-1"><span>{available.toLocaleString("fr")} villes</span><span>{score.toLocaleString("fr")} pts · {round} réponses</span></div>
   {mode==="name" && <div className="mt-3 flex gap-2"><Button size="sm" variant={inputMode==="choices"?"press":"paper"} onClick={()=>setInputMode("choices")}>QCM</Button><Button size="sm" variant={inputMode==="text"?"press":"paper"} onClick={()=>setInputMode("text")}>Saisie libre</Button></div>}
  </header>
   <section className="absolute bottom-9 left-3 right-3 z-10 max-h-[43dvh] overflow-auto border border-rule bg-card/95 p-4 text-card-foreground shadow-xl sm:left-auto sm:right-14 sm:w-96" aria-label="Réponse à la manche">
   {busy?<p role="status" className="italic">{cities.length?"Recherche des lieux urbains…":"Chargement des villes…"}</p>:error?<div><p role="alert">{error}</p><Button variant="paper" className="mt-3" onClick={()=>{if(!cities.length){setBusy(true);loadCities().then(setCities).catch(()=>setBusy(false));}else void start();}}><RotateCcw/>Réessayer ailleurs</Button></div>:city && <>
    <p className="kicker text-accent">{mode==="name"?"Reconnaissance satellite":`${city.name} · ${targetIndex+1}/${landmarks.length}`}</p>
    <h2 className="mt-1 font-headline text-2xl font-black">{mode==="name"?"Quelle est cette ville ?":target?.name}</h2>
    {mode==="landmarks" && target && <p className="mt-2 text-sm text-muted-foreground">{target.kind}{answered?` · point de référence ${target.source ?? "OpenStreetMap"}`:""}</p>}
    {mode==="name" && inputMode==="choices" && <div className="mt-4 grid grid-cols-2 gap-2">{options.map((option)=><Button key={option.id} variant={answered && option.id===city.id?"press":"paper"} disabled={answered} className="h-auto min-h-11 whitespace-normal py-2 text-center" onClick={()=>answer(option.name)}>{option.name}</Button>)}</div>}
    {mode==="name" && inputMode==="text" && <form className="mt-4 flex gap-2" onSubmit={(e)=>{e.preventDefault();answer(entry);}}><input aria-label="Nom de la ville" className="min-w-0 flex-1 border border-input bg-background px-2 py-2" value={entry} onChange={(e)=>setEntry(e.target.value)} disabled={answered} autoComplete="off"/><Button variant="press" disabled={answered || !entry.trim()} aria-label="Valider"><Check/></Button></form>}
    {answered && <div className="mt-4 border-t border-rule pt-3" role="status"><p className={correct?"font-bold text-success":"font-bold text-accent"}>{correct?<Check className="mr-1 inline size-4"/>:<X className="mr-1 inline size-4"/>}{mode==="name"?(correct?"Bonne réponse !":"Ce n’est pas cette ville."):`${Math.round(distance ?? 0).toLocaleString("fr")} m · ${landmarkPoints(distance ?? 0)} points`}</p><p className="mt-1 font-headline text-xl font-bold">{city.name} · {countryNames.of(city.country)}</p>{mode==="landmarks" && <p className="mt-2 text-xs text-muted-foreground">Vert : point de référence ; rouge : votre réponse. Pour un parc ou une rivière, ce point ne représente pas toute son étendue.</p>}<Button variant="press" className="mt-3 w-full" onClick={next}>Suivant <ArrowRight/></Button></div>}
   </>}
  </section>
 </main>;
}
