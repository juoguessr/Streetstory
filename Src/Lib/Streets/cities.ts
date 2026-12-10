import cities1 from "@/assets/carte/cities_1.geojson.asset.json";
import cities2 from "@/assets/carte/cities_2.geojson.asset.json";
import landmarkAsset from "@/assets/carte/city-landmarks.json.asset.json";
import { getJson, normalizeName, overpass } from "./etymology";
export interface City {id:number;name:string;country:string;population:number;lon:number;lat:number}
export interface Landmark {id:string;name:string;kind:string;lon:number;lat:number;source?:"GeoNames"|"OpenStreetMap"}
export type CityLevel = "easy" | "medium" | "hard" | "expert";
export const CITY_LEVELS: {id:CityLevel;label:string}[] = [
 {id:"easy",label:"Facile"},{id:"medium",label:"Intermédiaire"},{id:"hard",label:"Difficile"},{id:"expert",label:"Expert"},
];
// Curated globally recognizable cities; population is only a proxy for the other tiers.
const FAMOUS_CITIES = new Set([2988507,2643743,5128581,1850147,2950159,3169070,3128760,1816670,3117735,292223,1880252,2147714,2158177,6167865,6077243,3435910,3448439,3451190,3369157,360630,1275339,1273294,1609350,1835848,1796236,1795565,738377,2332459,5368361,5391959,4887398,4140963,2643123,6542283,2759794,2800866,2673730,2761369,3067696,2618425,3173435,3176959]);
export function cityLevel(city:City):CityLevel {
 if(FAMOUS_CITIES.has(city.id))return "easy";
 if(city.population>=1000000)return "medium";
 if(city.population>=100000)return "hard";
 return "expert";
}
const FAMOUS_LANDMARKS = new Set([
 "Panthéon","Centre Georges Pompidou","La Conciergerie","Conciergerie","Luxembourg Palace","Palais du Luxembourg",
 "National Gallery","National Portrait Gallery","Nelson's Column","Churchill War Rooms","National 9/11 Memorial","Brooklyn Bridge",
 "Berliner Fernsehturm","Museumsinsel","Pergamon museum","Alte Nationalgalerie","Altes Museum","Neues Museum",
 "Casa Batlló","Palau de la Música Catalana","La Rambla","Gugong Bowuguan","Guojia Bowuguan",
].map(normalizeName));
export function landmarkLevel(landmark:Landmark):CityLevel {
 if(FAMOUS_LANDMARKS.has(normalizeName(landmark.name)))return "easy";
 if(["Musée","Monument","Château","Palais","Tour"].includes(landmark.kind))return "medium";
 if(["Parc","Cours d’eau","Pont","Stade","Gare"].includes(landmark.kind))return "hard";
 return "expert";
}
export function citiesForLevel(cities:City[],level:CityLevel,mode:"name"|"landmarks",targets?:Record<string,Landmark[]>):City[] {
 return cities.filter((c)=>mode==="name"?cityLevel(c)===level:targets?.[String(c.id)]?.some((l)=>landmarkLevel(l)===level));
}
interface Collection { features:{properties:{n:string;c:string;p:number;g:number};geometry:{coordinates:number[]}}[] }
let catalog:Promise<City[]>|undefined;
export function loadCities():Promise<City[]> {
 catalog ??= Promise.all([getJson<Collection>(cities1.url,20000),getJson<Collection>(cities2.url,20000)]).then((collections)=>{
  const seen=new Set<number>();const result:City[]=[];
  for(const row of collections.flatMap((c)=>c.features)){const [lon,lat]=row.geometry.coordinates;const p=row.properties;
   if(lon===undefined || lat===undefined || seen.has(p.g) || p.p<10000)continue;
   seen.add(p.g);result.push({id:p.g,name:p.n,country:p.c,population:p.p,lat,lon});
  }return result;
 }).catch((err)=>{catalog=undefined;throw err;});
 return catalog;
}
export function cityAnswerMatches(city:City,input:string):boolean {return normalizeName(city.name)===normalizeName(input);}
export function landmarkPoints(metres:number):number { return Math.max(0,Math.round(1000*Math.exp(-Math.max(0,metres)/500))); }
export function landmarkIsAccurate(metres:number):boolean {return metres<=150;}
export function chooseCity(cities:City[],country:string,previousId?:number):City|null {
 const pool=cities.filter((c)=>(!country || c.country===country) && c.id!==previousId);
 return pool[Math.floor(Math.random()*pool.length)] ?? null;
}
export function cityOptions(city:City,cities:City[]):City[] {
 const pool=cities.filter((c)=>c.id!==city.id && c.name!==city.name && c.population>city.population/5 && c.population<city.population*5);
 const shuffled=[...pool].sort(()=>Math.random()-.5);
 return [city,...shuffled.slice(0,3)].sort(()=>Math.random()-.5);
}
let targets:Promise<Record<string,Landmark[]>>|undefined;
export function loadTargetCatalog():Promise<Record<string,Landmark[]>> {
 targets ??= getJson<Record<string,Landmark[]>>(landmarkAsset.url,20000).catch((err)=>{targets=undefined;throw err;});
 return targets;
}
export async function loadLandmarks(city:City,level?:CityLevel):Promise<Landmark[]> {
 const stored=(await loadTargetCatalog().catch(()=>({} as Record<string,Landmark[]>)))[String(city.id)];
 if(stored?.length)return stored.filter((l)=>!level || landmarkLevel(l)===level).sort(()=>Math.random()-.5).slice(0,5);
 const j=await overpass<{elements:{type:string;id:number;lat?:number;lon?:number;center?:{lat:number;lon:number};tags?:{name?:string;tourism?:string;leisure?:string;waterway?:string;historic?:string}}[]}>(`[out:json][timeout:8];(nwr(around:5000,${city.lat},${city.lon})[tourism~"^(attraction|museum)$"][name];nwr(around:5000,${city.lat},${city.lon})[historic=monument][name];nwr(around:5000,${city.lat},${city.lon})[leisure=park][name];way(around:5000,${city.lat},${city.lon})[waterway=river][name];);out center 100;`,12000);
 const seen=new Set<string>();const out:Landmark[]=[];
 for(const e of j.elements){const lat=e.lat ?? e.center?.lat;const lon=e.lon ?? e.center?.lon;const name=e.tags?.name;
  if(lat===undefined || lon===undefined || !name || seen.has(name) || Math.abs(lat-city.lat)>.09 || Math.abs(lon-city.lon)>.15)continue;
  seen.add(name);out.push({id:`${e.type}/${e.id}`,name,lat,lon,source:"OpenStreetMap",kind:e.tags?.leisure ? "Parc":e.tags?.waterway ? "Cours d’eau":e.tags?.historic ? "Monument":e.tags?.tourism==="museum" ? "Musée":"Lieu remarquable"});
 }
  return out.filter((l)=>!level || landmarkLevel(l)===level).sort(()=>Math.random()-.5).slice(0,5);
}
