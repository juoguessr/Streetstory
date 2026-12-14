/** Browser-only live resolution. A search rank is never evidence of a namesake. */
export type WikiLang = string;
export interface StreetArticle {
  street: string; title: string; extract: string; image: string | null;
  url: string; lang: string; qid: string | null; method: "osm" | "wikidata" | "street" | "guess" | "term";
  etymology?: string | null;
  etymology_lang?: string; etymology_url?: string; sitelinks?: Record<string,string>;
}
const FR_PREFIX = /^(rue|ruelle|avenue|av\.?|boulevard|bd|place|placette|impasse|allée|allee|chemin|quai|cours|passage|square|route|villa|cité|cite|sentier|rond-point|esplanade|promenade|parvis|voie|faubourg|montée|montee|traverse|venelle|carrefour|pont|port|galerie|hameau|lotissement|résidence|residence|jardin|parc|cour|carré)\s+/i;
const ROMANCE_PREFIX = /^(calle|avenida|plaza|paseo|carrer|plaça|via|viale|piazza|piazzale|corso|largo|vicolo|rua|praça|travessa|strada|ulica|ulitsa|straat|laan|plein|bridge|brücke|puente|ponte)\s+|^(สะพาน|ถนน)\s*/i;
const LINK_WORDS = /^(?:de l['’]|d['’]|l['’])\s*|^(?:de la|des|du|de|di|del|della|dello|dei|degli|delle|do|da|dos|das|van|von|der|la|le|les)\s+/i;
const EN_SUFFIX = /\s+(street|st\.?|avenue|ave\.?|road|rd\.?|lane|ln\.?|drive|dr\.?|boulevard|blvd\.?|place|pl\.?|square|sq\.?|court|ct\.?|terrace|crescent|close|way|row|parkway|highway|gardens|grove|mews|walk|hill|bridge)$/i;
const DE_SUFFIX = /[-\s]?(straße|strasse|str\.|weg|platz|allee|gasse|ring|damm|ufer|steig|markt|brücke|chaussee|pfad)$/i;
const GENERIC_ONLY = /^(nord|sud|est|ouest|north|south|east|west|main|high|church|mill|station|gare|église|eglise|mairie|école|ecole|château|chateau|centrale|principale|grande|neuve|haute|basse)$/i;
export function extractEponym(name: string): string | null {
  let s = name.trim().replace(/\s+/g, " ");
  s = s.replace(FR_PREFIX, "").replace(ROMANCE_PREFIX, "").replace(EN_SUFFIX, "").replace(DE_SUFFIX, "").replace(LINK_WORDS, "");
  s = s.replace(/^(commandant|capitaine|colonel|général|general|maréchal|marechal|docteur|doctor|professeur|professor)\s+/i, "");
  s = s.replace(/([\p{Lu}][\p{Ll}]+)-(?=[\p{Lu}])/gu, "$1 ").trim();
  return s.length < 3 || GENERIC_ONLY.test(s) || /^\d+$/.test(s) ? null : s;
}
export function isStreetTitle(title: string): boolean {
  const clean = title.replace(/\s*\(.*\)$/, "");
  return FR_PREFIX.test(clean + " ") || ROMANCE_PREFIX.test(clean + " ") || EN_SUFFIX.test(clean) || DE_SUFFIX.test(clean);
}
export function isListTitle(title: string): boolean {
  return /^(liste\b|list\b|lists\b|liste[nr]?\b|lista\b|listado\b|elenco\b|список\b|รายชื่อ|一覧|قائمة)|\b(disambiguation|homonymie|begriffsklärung)\b/i.test(title);
}
export const normalizeName = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** All meaningful query tokens must be in the title, not somewhere in its body. */
export function candidateMatches(query: string, title: string, allowPlace = false): boolean {
  if (isListTitle(title) || (!allowPlace && isStreetTitle(title))) return false;
  const q = normalizeName(query); const t = normalizeName(title.replace(/\s*\(.*\)$/, ""));
  if (!q) return false;
  if (q === t) return true;
  const tokens = q.split(" ").filter((v) => !["de", "du", "des", "la", "le", "of", "the", "von", "van"].includes(v));
  return tokens.length >= 2 && tokens.every((v) => t.split(" ").includes(v));
}
const COUNTRY_LANG: Record<string, string> = {
 fr:"fr",be:"fr",lu:"fr",mc:"fr",ch:"de",de:"de",at:"de",li:"de",it:"it",sm:"it",va:"it",es:"es",ad:"ca",pt:"pt",br:"pt",nl:"nl",gb:"en",ie:"en",us:"en",ca:"en",au:"en",nz:"en",pl:"pl",cz:"cs",sk:"sk",hu:"hu",ro:"ro",bg:"bg",gr:"el",tr:"tr",ru:"ru",ua:"uk",by:"be",se:"sv",no:"no",dk:"da",fi:"fi",is:"is",ee:"et",lv:"lv",lt:"lt",si:"sl",hr:"hr",rs:"sr",ba:"bs",mk:"mk",al:"sq",jp:"ja",cn:"zh",tw:"zh",kr:"ko",in:"hi",ir:"fa",il:"he",mx:"es",ar:"es",cl:"es",co:"es",pe:"es",ve:"es",cu:"es",ma:"ar",dz:"ar",tn:"ar",eg:"ar",sa:"ar",vn:"vi",th:"th",id:"id",za:"en",ng:"en",ke:"en",pk:"ur",bd:"bn",np:"ne",lk:"si",kh:"km",la:"lo",my:"ms",ph:"tl",et:"am",ge:"ka",am:"hy",az:"az",kz:"kk",uz:"uz",mn:"mn",mt:"mt",cy:"el",gt:"es",bo:"es",ec:"es",uy:"es",py:"es",cr:"es",pa:"es",hn:"es",ni:"es",sv:"es",do:"es",ht:"fr",sn:"fr",ci:"fr",cm:"fr",cd:"fr",mg:"fr",ml:"fr",bf:"fr",ne:"fr",td:"fr",ga:"fr",cg:"fr",bj:"fr",tg:"fr",gn:"fr",mz:"pt",ao:"pt",cv:"pt",st:"pt",tl:"pt",mm:"my",af:"ps",iq:"ar",sy:"ar",lb:"ar",jo:"ar",kw:"ar",qa:"ar",ae:"ar",om:"ar",ye:"ar",bh:"ar",ly:"ar",sd:"ar",so:"so",tz:"sw",ug:"en",gh:"en",zm:"en",zw:"en",bw:"en",na:"en",mw:"en",sl:"en",lr:"en",gm:"en",rw:"rw",bi:"fr",ss:"en",mu:"en",sc:"en",bt:"dz",mv:"dv",sg:"en",bn:"ms",fj:"en",pg:"en",sb:"en",vu:"fr",ws:"sm",to:"to",fm:"en",mh:"en",pw:"en",ki:"en",tv:"en",nr:"en",bs:"en",jm:"en",tt:"en",bb:"en",gy:"en",sr:"nl",bz:"en",pr:"es",fo:"fo",gl:"kl",xk:"sq",me:"sr",md:"ro",tm:"tk",tj:"tg",kg:"ky",er:"ti",dj:"fr",km:"fr",gq:"es",gw:"pt",ls:"en",sz:"en",
};
export const countryToLang = (cc: string | undefined) => cc ? COUNTRY_LANG[cc.toLowerCase()] ?? "en" : "en";
export async function getJson<T>(url: string, ms = 8000, init?: RequestInit): Promise<T> {
 const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
 try { const r = await fetch(url, { ...init, signal: ctrl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json() as T; } finally { clearTimeout(t); }
}
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
export interface OsmTags { name?: string; "name:etymology:wikidata"?: string; "name:etymology"?: string; wikidata?: string }
export async function overpass<T>(q: string, ms = 4500): Promise<T> {
 return Promise.any(OVERPASS.map((base) => getJson<T>(base, ms, { method: "POST", body: new URLSearchParams({ data:q }) })));
}
export async function osmStreetsAt(lat: number, lon: number, radius = 35): Promise<OsmTags[]> {
 try { const j = await overpass<{ elements: { tags: OsmTags }[] }>(`[out:json][timeout:5];way(around:${radius},${lat},${lon})[highway][name];out tags 30;`, 6000); return j.elements.map((e) => e.tags); } catch { return []; }
}
export function matchingStreetTags(tags: OsmTags[], street: string): OsmTags | undefined {
 return tags.find((t) => t.name && normalizeName(t.name) === normalizeName(street));
}
const countryCache = new Map<string, string | undefined>();
export async function countryAt(lat: number, lon: number): Promise<string | undefined> {
 const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
 if (countryCache.has(key)) return countryCache.get(key);
 try { const j = await getJson<{ address?: { country_code?: string } }>(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=3&lat=${lat}&lon=${lon}`,3000); countryCache.set(key,j.address?.country_code); return j.address?.country_code; } catch { return undefined; }
}
export async function sitelinks(qid: string): Promise<Record<string,string>> {
 const j = await getJson<{ entities: Record<string,{ sitelinks?: Record<string,{title:string}> }> }>(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=sitelinks&format=json&origin=*`);
 const out: Record<string,string> = {};
 for (const [site,v] of Object.entries(j.entities[qid]?.sitelinks ?? {})) { const m = /^([a-z-]+)wiki$/.exec(site); if (m?.[1] && !["commons","species","sources","meta","mediawiki","wikidata"].includes(m[1])) out[m[1]]=v.title; }
 return out;
}
interface WikiSearchPage { title:string; index:number; pageprops?:{wikibase_item?:string;disambiguation?:string} }
interface WikiSearchResult { query?:{pages?:Record<string,WikiSearchPage>} }
export function selectWikiHit(query:string,pages:WikiSearchPage[],allowPlace=false):WikiSearchPage|null {
 const single=normalizeName(query).split(" ").length===1;
 const hits=pages.filter((p)=>candidateMatches(query,p.title,allowPlace) && p.pageprops?.disambiguation===undefined && (allowPlace || !single || normalizeName(p.title)===normalizeName(query)));
 // A unique literal title is evidence; museums/books merely containing a person's name are not ambiguity.
 const exact=hits.filter((p)=>normalizeName(p.title)===normalizeName(query));
 if(exact.length===1)return exact[0] ?? null;
 return hits.length===1 ? hits[0] ?? null:null;
}
export async function searchWiki(lang: string, query: string, allowPlace = false): Promise<{title:string;qid:string|null}|null> {
 const j = await getJson<WikiSearchResult>(`https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent('"'+query+'"')}&gsrlimit=8&prop=pageprops&format=json&origin=*`);
 const pages = Object.values(j.query?.pages ?? {}).sort((a,b)=>a.index-b.index);
 const hit=selectWikiHit(query,pages,allowPlace);return hit ? {title:hit.title,qid:hit.pageprops?.wikibase_item ?? null}:null;
}
interface Summary { title:string;extract:string;thumbnail?:{source:string};originalimage?:{source:string};content_urls?:{desktop?:{page?:string}};type?:string }
export async function articleFor(street:string, qid:string|null, links:Record<string,string>, langs:string[], method:StreetArticle["method"]):Promise<StreetArticle|null> {
 if(qid && !langs.every((lang)=>links[lang])) links={...(await sitelinks(qid).catch(()=>({}))),...links};
 const order=[...new Set([...langs,"en","fr",...Object.keys(links)])];
 for(const l of order){const title=links[l]; if(!title || isListTitle(title)) continue;
  try {const s=await getJson<Summary>(`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g,"_"))}`);
   if(s.type==="disambiguation" || !s.extract) continue;
   return {street,title:s.title,extract:s.extract,lang:l,qid,method,sitelinks:links,image:s.thumbnail?.source ?? s.originalimage?.source ?? null,url:s.content_urls?.desktop?.page ?? `https://${l}.wikipedia.org/wiki/${encodeURIComponent(title)}`};
  } catch { /* Try the next actual sitelink. */ }
 }
 return null;
}
const REVIEWED_LINKS:Record<string,Record<string,string>>={
 Q551730:{fr:"Luc de Clapiers, marquis de Vauvenargues",en:"Luc de Clapiers, marquis de Vauvenargues"},
 Q248893:{fr:"Rama VIII",en:"Ananda Mahidol",th:"พระบาทสมเด็จพระปรเมนทรมหาอานันทมหิดล พระอัฐมรามาธิบดินทร"},
 Q776609:{fr:"Bataille du pont d'Arcole",en:"Battle of Arcole"},
 Q43999:{fr:"Jacques de Zébédée",en:"James the Great"},
};
/** These contextual matches are identified namesakes, NOT official OSM assertions. */
export function knownNamesake(street:string,lat:number,lon:number):string|null {
 const name=normalizeName(extractEponym(street) ?? "");
 if(name==="vauvenargues" && lat>48.8 && lat<48.95 && lon>2.2 && lon<2.45) return "Q551730";
 if((name==="rama viii" || name==="พระราม 8" || name==="พระราม viii") && lat>13 && lat<14.5 && lon>100 && lon<101) return "Q248893";
 if(name==="arcole" && lat>48.84 && lat<48.87 && lon>2.33 && lon<2.37) return "Q776609";
 if(name==="saint jacques" && lat>48.83 && lat<48.87 && lon>2.32 && lon<2.36) return "Q43999";
 return null;
}
const cache=new Map<string,{until:number;value:Promise<StreetArticle|null>}>();
const PERSIST_PREFIX="streetstory:resolution:v2:";
function persistentResolution(key:string):StreetArticle|null {
 try {
  if(typeof window==="undefined")return null;
  const raw=window.localStorage.getItem(PERSIST_PREFIX+key);if(!raw)return null;
  const saved=JSON.parse(raw) as {until?:unknown;value?:unknown};
  if(typeof saved.until!=="number" || saved.until<Date.now() || !saved.value || typeof saved.value!=="object"){window.localStorage.removeItem(PERSIST_PREFIX+key);return null;}
  return saved.value as StreetArticle;
 } catch {return null;}
}
function persistResolution(key:string,value:StreetArticle):void {
 try {
  if(typeof window==="undefined")return;
  const storage=window.localStorage;
  if(storage.length>400){for(let i=0;i<storage.length;i++){const old=storage.key(i);if(old?.startsWith(PERSIST_PREFIX)){storage.removeItem(old);break;}}}
  storage.setItem(PERSIST_PREFIX+key,JSON.stringify({until:Date.now()+604800000,value}));
 } catch { /* Storage can be disabled or full; the in-memory cache still works. */ }
}
export function cachedResolution(key:string,load:()=>Promise<StreetArticle|null>):Promise<StreetArticle|null> {
 const existing=cache.get(key); if(existing && existing.until>Date.now()) return existing.value;
 const saved=persistentResolution(key);
 if(saved){const item={until:Date.now()+1800000,value:Promise.resolve<StreetArticle|null>(saved)};cache.set(key,item);return item.value;}
 const item={until:Date.now()+1800000,value:Promise.resolve<StreetArticle|null>(null)};
 item.value=load().catch(()=>null).then((result)=>{if(result)persistResolution(key,result);else item.until=Date.now()+60000;return result;});
 if(cache.size>=256) {const first=cache.keys().next().value;if(first)cache.delete(first);} cache.set(key,item);return item.value;
}
export interface WdClaims { claims?: Record<string, { mainsnak?: { datavalue?: { value?: unknown } } }[]> }
const claimValues=(e:WdClaims,p:string)=>(e.claims?.[p] ?? []).map((c)=>c.mainsnak?.datavalue?.value).filter((v)=>v!==undefined);
export function kmBetween(lat1:number,lon1:number,lat2:number,lon2:number):number{
 const r=Math.PI/180;const a=Math.sin((lat2-lat1)*r/2)**2+Math.cos(lat1*r)*Math.cos(lat2*r)*Math.sin((lon2-lon1)*r/2)**2;return 12742*Math.asin(Math.sqrt(a));
}
/** The street's own Wikidata item (same name, located within 3 km) and its "named after" (P138) values. */
export function pickStreetEntity(entities:Record<string,WdClaims>,lat:number,lon:number):{qid:string;namesakes:string[]}|null{
 let best:{qid:string;namesakes:string[];d:number}|null=null;
 for(const [qid,e] of Object.entries(entities)){
  for(const v of claimValues(e,"P625")){const c=v as {latitude?:number;longitude?:number};if(c.latitude===undefined || c.longitude===undefined)continue;
   const d=kmBetween(lat,lon,c.latitude,c.longitude);if(d>3 || (best && best.d<=d))continue;
   best={qid,d,namesakes:claimValues(e,"P138").map((n)=>(n as {id?:string}).id).filter((id):id is string=>!!id)};
  }
 }
 return best?{qid:best.qid,namesakes:best.namesakes}:null;
}
export async function wikidataStreet(street:string,lat:number,lon:number,langs:string[]):Promise<{qid:string;namesakes:string[]}|null>{
 const ids=new Set<string>();
 await Promise.all([...new Set([...langs,"fr","en"])].map(async(l)=>{
  const j=await getJson<{search?:{id:string;label?:string}[]}>(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(street)}&language=${l}&uselang=${l}&limit=20&format=json&origin=*`).catch(()=>null);
  for(const r of j?.search ?? [])if(!r.label || normalizeName(r.label)===normalizeName(street))ids.add(r.id);
 }));
 if(!ids.size)return null;
 const j=await getJson<{entities?:Record<string,WdClaims>}>(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${[...ids].slice(0,50).join("|")}&props=claims&format=json&origin=*`);
 return pickStreetEntity(j.entities ?? {},lat,lon);
}
export interface NamesakeHit { id:string; label?:string; description?:string; aliases?:string[]; match?:{text?:string} }
/** Exact labels and attested aliases only; never accept search rank or substring matches. */
export function selectWikidataNamesake(query:string,rows:NamesakeHit[]):NamesakeHit|null {
 const hits=rows.filter((r)=>/^Q\d+$/.test(r.id) && !/scientific article|scholarly article|article scientifique|Wikimedia disambiguation|homonymie/i.test(r.description ?? "") &&
  [r.label,...(r.aliases ?? []),r.match?.text].some((v)=>v && normalizeName(v)===normalizeName(query)));
 const unique=[...new Map(hits.map((r)=>[r.id,r])).values()];
 return unique.length===1 ? unique[0] ?? null : null;
}
async function wikidataNamesake(query:string,langs:string[]):Promise<string|null> {
 const results=await Promise.all(langs.map(async(lang)=>{
  const j=await getJson<{search?:NamesakeHit[]}>(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(query)}&language=${lang}&uselang=${lang}&limit=20&format=json&origin=*`).catch(()=>null);
  return j?.search ?? [];
 }));
 const hit=selectWikidataNamesake(query,results.flat());if(!hit)return null;
 // Additional alias-based fallback is limited to humans. Concepts and works require a literal Wikipedia title or a sourced street P138.
 const j=await getJson<{entities?:Record<string,WdClaims>}>(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${hit.id}&props=claims&format=json&origin=*`).catch(()=>null);
 const entity=j?.entities?.[hit.id];return entity && claimValues(entity,"P31").some((v)=>(v as {id?:string}).id==="Q5") ? hit.id : null;
}
async function disambiguationArticle(street:string,query:string,langs:string[]):Promise<StreetArticle|null> {
 for(const lang of langs){
  try {
   const j=await getJson<{query?:{pages?:Record<string,{title:string;extract?:string;pageprops?:{disambiguation?:string};fullurl?:string}>}}>(`https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(query)}&redirects=1&prop=extracts|pageprops|info&explaintext=1&exchars=2200&inprop=url&format=json&origin=*`);
   const p=Object.values(j.query?.pages ?? {}).find((p)=>normalizeName(p.title)===normalizeName(query) && p.pageprops?.disambiguation!==undefined);
   if(p?.extract)return {street,title:p.title,extract:p.extract,image:null,url:p.fullurl ?? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.title)}`,lang,qid:null,method:"term"};
  } catch { /* Try another language without choosing an arbitrary namesake. */ }
 }
 return null;
}
async function resolveEponym(street:string,eponym:string,langs:string[]):Promise<StreetArticle|null>{
 const order=[...new Set([...langs,"en","fr"])];
 const qid=await wikidataNamesake(eponym,order);
 if(qid){const article=await articleFor(street,qid,{},langs,"guess");if(article)return article;}
 const hits=await Promise.all(order.map((lang)=>searchWiki(lang,eponym).catch(()=>null)));
 const index=hits.findIndex((hit)=>hit!==null);const hit=hits[index];const lang=order[index];
 if(hit && lang){
  const article=await articleFor(street,hit.qid,{[lang]:hit.title},[lang,...langs],"guess");
  // Search redirects are not evidence: Dominion must not become Minion (cannon).
  if(article && candidateMatches(eponym,article.title))return article;
 }
 return disambiguationArticle(street,eponym,order);
}
export async function resolveStreet(street:string,lat:number,lon:number,langs:string[]):Promise<StreetArticle|null> {
 return cachedResolution(`street:${normalizeName(street)}:${lat.toFixed(3)},${lon.toFixed(3)}:${langs.join(",")}`,async()=>{
  const known=knownNamesake(street,lat,lon);
  if(known){const a=await articleFor(street,known,REVIEWED_LINKS[known] ?? {},langs,"guess");if(a)return a;}
  const streetEponym=extractEponym(street);
  const [tags,wd,literal]=await Promise.all([
   osmStreetsAt(lat,lon),
   wikidataStreet(street,lat,lon,langs).catch(()=>null),
   streetEponym?resolveEponym(street,streetEponym,langs):Promise.resolve(null),
  ]);
  const match=matchingStreetTags(tags,street);
  const ety=match?.["name:etymology:wikidata"]?.split(";").map((v)=>v.trim()).filter((v)=>/^Q\d+$/.test(v));
  // Multiple namesakes require editorial choice: never silently use the first one.
  if(ety?.length===1 && ety[0]){const a=await articleFor(street,ety[0],{},langs,"osm");if(a)return a;}
  if(wd?.namesakes.length===1 && wd.namesakes[0]){const a=await articleFor(street,wd.namesakes[0],{},langs,"wikidata");if(a)return a;}
  // The article about the term or namesake comes before the street's own article.
  if(literal)return literal;
  const taggedEponym=extractEponym(match?.["name:etymology"] ?? "");
  if(taggedEponym && normalizeName(taggedEponym)!==normalizeName(streetEponym ?? "")){
   const a=await resolveEponym(street,taggedEponym,langs);if(a)return a;
  }
  // Fallback only: the street article can describe the road, but is not its namesake.
  if(wd){const a=await articleFor(street,wd.qid,{},langs,"street");if(a)return a;}
  return null;
 });
}
/** A real English article is preferred; this explicit external fallback is machine translation. */
export function englishTranslationUrl(url:string):string {
 return `https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(url)}`;
}
