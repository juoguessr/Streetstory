import { articleFor, cachedResolution, candidateMatches, countryToLang, getJson, type StreetArticle } from "./etymology";
export interface Place { name:string;lat:number;lon:number;kind:string;qid?:string;country?:string;location?:string;wikipedia?:string }
export interface PlaceAddress { suburb?:string;city?:string;town?:string;village?:string;municipality?:string;hamlet?:string;county?:string;state?:string;region?:string;country?:string;country_code?:string }
export function placeLocation(a:PlaceAddress={},displayName=""):string {
 const parts=[a.suburb,a.city ?? a.town ?? a.village ?? a.municipality ?? a.hamlet,a.state ?? a.region ?? a.county,a.country].filter((v):v is string=>!!v);
 return [...new Set(parts)].join(" · ") || displayName.split(",").slice(1).map((s)=>s.trim()).filter(Boolean).join(" · ");
}
export function deduplicatePlaces(rows:Place[]):Place[] {
 const seen=new Set<string>();return rows.filter((p)=>{const key=`${p.name}:${p.location || `${p.lat.toFixed(2)}:${p.lon.toFixed(2)}`}`;if(seen.has(key))return false;seen.add(key);return true;});
}
export async function searchPlaces(query:string):Promise<Place[]> {
 if(query.trim().length<3)return [];
 const rows=await getJson<{display_name:string;name?:string;lat:string;lon:string;type:string;category?:string;extratags?:{wikidata?:string;wikipedia?:string};address?:PlaceAddress}[]>(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=10&extratags=1&addressdetails=1&accept-language=fr`);
 return deduplicatePlaces(rows.map((r)=>({name:r.name ?? r.display_name.split(",")[0] ?? query,lat:Number(r.lat),lon:Number(r.lon),kind:r.category==="highway"?"highway":r.type,location:placeLocation(r.address,r.display_name),...(r.extratags?.wikidata?{qid:r.extratags.wikidata}:{}),...(r.extratags?.wikipedia?{wikipedia:r.extratags.wikipedia}:{}),...(r.address?.country_code?{country:r.address.country_code}:{})}))).slice(0,8);
}
/** Recognize named source sections, never invent an origin from a geographic name. */
export function isEtymologyHeading(line:string):boolean {
 return /étymolog|etymolog|toponym|toph?onym|herkunft.*nam|namensherkunft|name origin|naming|origin.*name|etimolog|onoma|этимолог|етимолог|топоним|названи|походження назви|名稱|名称|地名|語源|语源|어원|유래|ชื่อ|تسمية|أصل الاسم|اصل نام|وجه تسمیه|מקור השם|etimoloji|adın köken|nimen alkuper|namnets ursprung|navnets opprinnelse|navnets oprindelse|pochodzenie nazwy|původ názvu|pôvod názvu|nevének eredete|etümoloog|etimoloģ|etimologij|етимологи|नाम की उत्पत्ति|ব্যুৎপত্তি|பெயர்க்காரண|പേരിന്റെ ഉത്ഭവ/i.test(line);
}
interface EtymologyExcerpt {text:string;url:string}
async function fetchEtymology(lang:string,title:string):Promise<EtymologyExcerpt|null> {
 const base=`https://${lang}.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&format=json&origin=*`;
 const j=await getJson<{parse?:{sections?:{line:string;index:string;anchor?:string}[]}}>(base+"&prop=sections");
 const section=j.parse?.sections?.find((s)=>isEtymologyHeading(s.line));
 if(!section)return null;
 const html=await getJson<{parse?:{text?:{"*":string}}}>(base+`&prop=text&section=${section.index}`);
 const doc=new DOMParser().parseFromString(html.parse?.text?.["*"] ?? "","text/html");
 doc.querySelectorAll("sup,table,.mw-editsection,.navbox,.reflist,.references,.mw-references-wrap,style,script").forEach((el)=>el.remove());
 const text=[...doc.querySelectorAll("p,li")].map((el)=>el.textContent?.trim()).filter(Boolean).join("\n\n");
 return text ? {text:text.slice(0,3500),url:`https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g,"_"))}#${encodeURIComponent(section.anchor ?? section.line.replace(/ /g,"_"))}`} : null;
}
export async function etymologySection(lang:string,title:string):Promise<string|null> {return (await fetchEtymology(lang,title))?.text ?? null;}
interface GeoPage {title:string;pageprops?:{wikibase_item?:string;disambiguation?:string}}
interface GeoResult {query?:{pages?:Record<string,GeoPage>}}
export async function resolvePlace(place:Place,langs:string[]):Promise<StreetArticle|null> {
 return cachedResolution(`place:${place.qid ?? place.name}:${place.lat.toFixed(3)},${place.lon.toFixed(3)}:${langs.join(",")}`,async()=>{
  let qid=place.qid ?? null;const links:Record<string,string>={};
  const tagged=/^([a-z-]+):(.+)$/.exec(place.wikipedia ?? "");if(tagged?.[1] && tagged[2])links[tagged[1]]=tagged[2];
  if(!qid && !Object.keys(links).length){for(const lang of [...new Set([...langs,countryToLang(place.country),"en"])]){
   const j=await getJson<GeoResult>(`https://${lang}.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${place.lat}|${place.lon}&ggsradius=10000&ggslimit=30&prop=pageprops&format=json&origin=*`).catch(()=>null);
   const hits=Object.values(j?.query?.pages ?? {}).filter((p)=>candidateMatches(place.name,p.title,true) && p.pageprops?.disambiguation===undefined);
   const hit=hits.length===1 ? hits[0]:undefined;if(hit){qid=hit.pageprops?.wikibase_item ?? null;links[lang]=hit.title;break;}
  }}
  if(!qid && !Object.keys(links).length)return null;
  const article=await articleFor(place.name,qid,links,langs,"guess");if(!article)return null;
  const titles={...article.sitelinks,...links,[article.lang]:article.title};
  const order=[...new Set([article.lang,countryToLang(place.country),...langs,"en","fr",...Object.keys(titles)])].filter((l)=>titles[l]);
  // Local Wikipedia comes immediately after the displayed language; try all actual sitelinks in bounded batches.
  for(let i=0;i<order.length;i+=4){
   const results=await Promise.all(order.slice(i,i+4).map(async(lang)=>{const title=titles[lang];if(!title)return null;const excerpt=await fetchEtymology(lang,title).catch(()=>null);return excerpt?{...excerpt,lang}:null;}));
   const found=results.find((r)=>r!==null);if(found){article.etymology=found.text;article.etymology_lang=found.lang;article.etymology_url=found.url;return article;}
  }
  article.etymology=null;return article;
 });
}
