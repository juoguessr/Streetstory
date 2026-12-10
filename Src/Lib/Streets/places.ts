import { articleFor, cachedResolution, candidateMatches, getJson, type StreetArticle } from "./etymology";
export interface Place { name:string;lat:number;lon:number;kind:string;qid?:string;country?:string }
export async function searchPlaces(query:string):Promise<Place[]> {
 if(query.trim().length<3)return [];
 const rows=await getJson<{display_name:string;name?:string;lat:string;lon:string;type:string;category?:string;extratags?:{wikidata?:string};address?:{country_code?:string}}[]>(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=6&extratags=1&addressdetails=1&accept-language=fr`);
 return rows.map((r)=>({name:r.name ?? r.display_name.split(",")[0] ?? query,lat:Number(r.lat),lon:Number(r.lon),kind:r.category==="highway"?"highway":r.type,...(r.extratags?.wikidata?{qid:r.extratags.wikidata}:{}),...(r.address?.country_code?{country:r.address.country_code}:{})}));
}
/** Only quoted, attributable text from a named etymology/toponymy section is shown. */
export async function etymologySection(lang:string,title:string):Promise<string|null> {
 const base=`https://${lang}.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&format=json&origin=*`;
 const j=await getJson<{parse?:{sections?:{line:string;index:string}[]}}>(base+"&prop=sections");
 const section=j.parse?.sections?.find((s)=>/étymolog|etymolog|toponym|toph?onym|herkunft.*nam|namensherkunft|name origin|naming|origin.*name|onoma|etimolog|名称|ชื่อ/i.test(s.line));
 if(!section)return null;
 const html=await getJson<{parse?:{text?:{"*":string}}}>(base+`&prop=text&section=${section.index}`);
 const doc=new DOMParser().parseFromString(html.parse?.text?.["*"] ?? "","text/html");
 doc.querySelectorAll("sup,table,.mw-editsection,.navbox,style,script").forEach((el)=>el.remove());
 const text=[...doc.querySelectorAll("p")].map((el)=>el.textContent?.trim()).filter(Boolean).join("\n\n");
 return text ? text.slice(0,3500):null;
}
interface GeoPage {title:string;pageprops?:{wikibase_item?:string;disambiguation?:string}}
interface GeoResult {query?:{pages?:Record<string,GeoPage>}}
export async function resolvePlace(place:Place,langs:string[]):Promise<StreetArticle|null> {
 return cachedResolution(`place:${place.qid ?? place.name}:${place.lat.toFixed(3)},${place.lon.toFixed(3)}:${langs.join(",")}`,async()=>{
  let qid=place.qid ?? null;const links:Record<string,string>={};
  if(!qid){for(const lang of [...new Set([...langs,"en"])]){
   // Coordinate-bounded lookup avoids attributing a homonymous town in another country.
   const j=await getJson<GeoResult>(`https://${lang}.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${place.lat}|${place.lon}&ggsradius=10000&ggslimit=30&prop=pageprops&format=json&origin=*`).catch(()=>null);
   const hits=Object.values(j?.query?.pages ?? {}).filter((p)=>candidateMatches(place.name,p.title,true) && p.pageprops?.disambiguation===undefined);
   const hit=hits.length===1 ? hits[0]:undefined;if(hit){qid=hit.pageprops?.wikibase_item ?? null;links[lang]=hit.title;break;}
  }}
  if(!qid && !Object.keys(links).length)return null;
  const article=await articleFor(place.name,qid,links,langs,"guess");
  if(!article)return null;
  article.etymology=await etymologySection(article.lang,article.title).catch(()=>null);
  return article;
 });
}
