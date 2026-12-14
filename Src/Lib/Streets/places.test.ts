import {describe,it,expect,vi,afterEach} from "vitest";
import {placeLocation,deduplicatePlaces,isEtymologyHeading,resolvePlace} from "./places";
afterEach(()=>vi.unstubAllGlobals());
describe("geographic results",()=>{
 it("includes the city and region of a French street",()=>{expect(placeLocation({city:"Toulouse",state:"Occitanie",country:"France"})).toBe("Toulouse · Occitanie · France");});
 it("keeps identically named streets in different towns",()=>{expect(deduplicatePlaces([{name:"Rue Rinaldi",lat:43.6,lon:1.44,kind:"highway",location:"Toulouse"},{name:"Rue Rinaldi",lat:43.6,lon:1.44,kind:"highway",location:"Toulouse"},{name:"Rue Rinaldi",lat:44,lon:2,kind:"highway",location:"Autre ville"}])).toHaveLength(2);});
 it("recognizes the Russian etymology section in Novosibirsk",()=>{expect(isEtymologyHeading("Этимология")).toBe(true);expect(isEtymologyHeading("История")).toBe(false);});
 it("loads Novosibirsk etymology in Russian when absent in French",async()=>{
  vi.stubGlobal("fetch",vi.fn(async(input:string)=>{
   const u=new URL(input);let data:unknown={};
   if(u.hostname==="www.wikidata.org")data={entities:{Q883:{sitelinks:{frwiki:{title:"Novossibirsk"},ruwiki:{title:"Новосибирск"}}}}};
   else if(u.pathname.includes("summary"))data={title:"Novossibirsk",extract:"Ville de Russie."};
   else if(u.searchParams.get("prop")==="sections")data={parse:{sections:u.hostname.startsWith("ru.")?[{line:"Этимология",index:"1",anchor:"Этимология"}]:[]}};
   else data={parse:{text:{"*":"<p>Название Новосибирск означает новый сибирский город.</p>"}}};
   return new Response(JSON.stringify(data),{status:200});
  }));
  const a=await resolvePlace({name:"Novossibirsk",lat:55.03,lon:82.92,kind:"city",qid:"Q883",country:"ru"},["fr"]);
  expect(a?.etymology_lang).toBe("ru");expect(a?.etymology).toContain("Название Новосибирск");expect(a?.etymology_url).toContain("ru.wikipedia.org");
 });
});
