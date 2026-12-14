import { describe, expect, it, vi } from "vitest";
import { cachedResolution, candidateMatches, countryToLang, englishTranslationUrl, extractEponym, isStreetTitle, knownNamesake, matchingStreetTags, pickStreetEntity, selectWikiHit, selectWikidataNamesake, type WdClaims } from "./etymology";

describe("extractEponym", () => {
  it("strips French street types and links", () => {
    expect(extractEponym("Rue Victor-Hugo")).toBe("Victor Hugo");
    expect(extractEponym("Place de la Bastille")).toBe("Bastille");
    expect(extractEponym("Avenue du Général-Leclerc")).toBe("Général Leclerc");
    expect(extractEponym("Rue des Tanneurs")).toBe("Tanneurs");
  });
  it("strips English and German suffixes", () => {
    expect(extractEponym("Lincoln Street")).toBe("Lincoln");
    expect(extractEponym("Goethestraße")).toBe("Goethe");
  });
  it("rejects generic names", () => {
    expect(extractEponym("Rue de l'Église")).toBeNull();
    expect(extractEponym("Grande Rue")).not.toBe("");
  });
});

describe("reported mismatches", () => {
  it("rejects Gérard de Villiers for rue Vauvenargues", () => {
    expect(candidateMatches("Vauvenargues", "Gérard de Villiers")).toBe(false);
    expect(knownNamesake("Rue Vauvenargues",48.894,2.333)).toBe("Q551730");
    expect(knownNamesake("Rue Vauvenargues",43.55,5.6)).toBeNull();
  });
  it("rejects a bridge list and resolves Rama VIII in Bangkok", () => {
    expect(candidateMatches("Rama VIII", "List of bridges in Bangkok")).toBe(false);
    expect(knownNamesake("Pont Rama VIII",13.768,100.497)).toBe("Q248893");
  });
  it("returns the Arcole battle and Saint James, not the Paris street articles", () => {
    expect(knownNamesake("Rue d’Arcole",48.855,2.35)).toBe("Q776609");
    expect(knownNamesake("Rue Saint-Jacques",48.85,2.34)).toBe("Q43999");
    expect(candidateMatches("Arcole", "Rue d'Arcole")).toBe(false);
    expect(candidateMatches("Saint Jacques", "Rue Saint-Jacques")).toBe(false);
  });
  it("rejects the Bordeaux street list for Commandant Osmin Durand", () => {
    expect(extractEponym("Rue Commandant Osmin Durand")).toBe("Osmin Durand");
    expect(candidateMatches("Osmin Durand", "Liste des voies de Bordeaux")).toBe(false);
  });
  it("does not borrow a neighbouring street's etymology", () => {
    expect(matchingStreetTags([{name:"Rue Victor Hugo","name:etymology:wikidata":"Q535"}],"Rue Vauvenargues")).toBeUndefined();
  });
  it("rejects unrelated articles internationally", () => {
    expect(candidateMatches("Lincoln","Lincolnshire")).toBe(false);
    expect(candidateMatches("Goethe","Liste der Straßen in Berlin")).toBe(false);
    expect(candidateMatches("Victor Hugo","Victor Hugo")).toBe(true);
    expect(candidateMatches("Osmin Durand","Osmin Durand (militaire)")).toBe(true);
  });
  it("provides an English translation link regardless of source country", () => {
    const url="https://th.wikipedia.org/wiki/พระราม";
    const translated=new URL(englishTranslationUrl(url));
    expect(translated.searchParams.get("tl")).toBe("en");
    expect(translated.searchParams.get("u")).toBe(url);
  });
  it("deduplicates concurrent cached lookups", async () => {
    const load=vi.fn(async()=>null);
    await Promise.all([cachedResolution("test-unique-street",load),cachedResolution("test-unique-street",load)]);
    expect(load).toHaveBeenCalledTimes(1);
  });
  it("reuses a saved article without another network resolution", async () => {
    const value={street:"Rue d’Arcole",title:"Bataille du pont d'Arcole",extract:"Bataille de 1796.",image:null,url:"https://fr.wikipedia.org/wiki/Arcole",lang:"fr",qid:"Q776609",method:"guess" as const};
    window.localStorage.setItem("streetstory:resolution:v2:test-saved-article",JSON.stringify({until:Date.now()+10000,value}));
    const load=vi.fn(async()=>null);
    expect(await cachedResolution("test-saved-article",load)).toEqual(value);
    expect(load).not.toHaveBeenCalled();
  });
});

describe("helpers", () => {
  it("detects street article titles", () => {
    expect(isStreetTitle("Rue de Rivoli")).toBe(true);
    expect(isStreetTitle("Victor Hugo")).toBe(false);
  });
  it("maps country to local language", () => {
    expect(countryToLang("DE")).toBe("de");
    expect(countryToLang("es")).toBe("es");
  });
});
describe("geolocated street entities",()=>{
 const entity=(lat:number,lon:number,names:string[]):WdClaims=>({claims:{P625:[{mainsnak:{datavalue:{value:{latitude:lat,longitude:lon}}}}],P138:names.map((id)=>({mainsnak:{datavalue:{value:{id}}}}))}});
 it("keeps the local street and its sourced named-after entity, not a homonym abroad",()=>{
  expect(pickStreetEntity({Q1:entity(48.853,2.345,["Q535"]),Q2:entity(43.6,1.44,["Q123"])},48.853,2.345)).toEqual({qid:"Q1",namesakes:["Q535"]});
 });
 it("rejects a street without coordinates or further than three kilometres",()=>{
  expect(pickStreetEntity({Q1:entity(43.6,1.44,["Q123"]),Q2:{claims:{}}},48.853,2.345)).toBeNull();
 });
 it("preserves multiple namesakes instead of silently picking one",()=>{
  expect(pickStreetEntity({Q1:entity(48.853,2.345,["Q1","Q2"])},48.853,2.345)?.namesakes).toEqual(["Q1","Q2"]);
 });
});
describe("literal namesake titles",()=>{
 it("returns Victor Hugo even when results also include his museums and birthplace",()=>{
  const person={title:"Victor Hugo",index:1,pageprops:{wikibase_item:"Q535"}};
  expect(selectWikiHit("Victor Hugo",[person,{title:"Maison de Victor Hugo",index:2},{title:"Maison natale de Victor Hugo",index:3}])).toEqual(person);
 });
 it("still rejects disambiguation pages and ambiguous qualified names",()=>{
  expect(selectWikiHit("Lincoln",[{title:"Lincoln",index:1,pageprops:{disambiguation:""}}])).toBeNull();
  expect(selectWikiHit("John Smith",[{title:"John Smith (explorer)",index:1},{title:"John Smith (politician)",index:2}])).toBeNull();
 });
});

describe("French street names and international regression",()=>{
 it("matches the attested alias Auger Gaillard to Auger Galhard",()=>{
  expect(selectWikidataNamesake("Auger Gaillard",[{id:"Q2870913",label:"Auger Galhard",description:"French poet",match:{text:"Auger Gaillard"}},{id:"Q999",label:"Auger Gaillard",description:"scientific article"}])?.id).toBe("Q2870913");
 });
 it("never selects an arbitrary person for ambiguous Rinaldi",()=>{
  expect(selectWikidataNamesake("Rinaldi",[{id:"Q1",label:"Rinaldi"},{id:"Q2",label:"Rinaldi"}])).toBeNull();
 });
 it("rejects cannon as an answer for Dominion",()=>{
  expect(candidateMatches("Dominion","Cannon")).toBe(false);
  expect(selectWikidataNamesake("Dominion",[{id:"Q1",label:"Cannon"}])).toBeNull();
 });
 it("ignores the previous generation of stored resolutions",async()=>{
  window.localStorage.setItem("streetstory:resolution:v1:old-generation",JSON.stringify({until:Date.now()+10000,value:{title:"wrong"}}));
  const load=vi.fn(async()=>null);expect(await cachedResolution("old-generation",load)).toBeNull();expect(load).toHaveBeenCalledOnce();
 });
});

describe("qualified single-word homonyms",()=>{
 it("does not turn Lincoln into a film without street naming evidence",()=>{
  expect(selectWikiHit("Lincoln",[{title:"Lincoln (film)",index:1}])).toBeNull();
 });
});

describe("complete prefix words",()=>{
 it("does not strip do from Dominion and accidentally search Minion",()=>{expect(extractEponym("Dominion Road")).toBe("Dominion");});
 it("preserves French surnames beginning with link words",()=>{expect(extractEponym("Rue Delacroix")).toBe("Delacroix");expect(extractEponym("Rue Danton")).toBe("Danton");});
 it("still removes genuine apostrophe prefixes",()=>{expect(extractEponym("Rue d’Arcole")).toBe("Arcole");expect(extractEponym("Place de l’Église")).toBeNull();});
});
