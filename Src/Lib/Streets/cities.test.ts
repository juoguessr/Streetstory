import { describe, expect, it } from "vitest";
import { chooseCity, cityAnswerMatches, landmarkIsAccurate, landmarkPoints, cityLevel, landmarkLevel, citiesForLevel, type City } from "./cities";
const paris:City={id:1,name:"Paris",country:"FR",population:2100000,lat:48.85,lon:2.35};
const tokyo:City={id:2,name:"Tokyo",country:"JP",population:13000000,lat:35.68,lon:139.69};
describe("city game rules",()=>{
 it("only draws from selected countries",()=>{expect(chooseCity([paris,tokyo],"JP")).toEqual(tokyo);});
 it("does not repeat the current city",()=>{expect(chooseCity([paris,tokyo],"",1)).toEqual(tokyo);});
 it("checks the actual city, ignoring accents and case",()=>{
  expect(cityAnswerMatches({...paris,name:"São Paulo"},"sao paulo")).toBe(true);
  expect(cityAnswerMatches(paris,"Tokyo")).toBe(false);
 });
 it("gives full points at the target and less points further away",()=>{
  expect(landmarkPoints(0)).toBe(1000);expect(landmarkPoints(500)).toBe(368);expect(landmarkPoints(1000)).toBe(135);
 });
 it("sets the precise-placement boundary at 150 metres",()=>{expect(landmarkIsAccurate(150)).toBe(true);expect(landmarkIsAccurate(151)).toBe(false);});
});
describe("four difficulty levels",()=>{
 const famousParis={...paris,id:2988507};
 it("keeps famous cities in easy and progressively smaller cities in other levels",()=>{
  expect(cityLevel(famousParis)).toBe("easy");
  expect(cityLevel({...paris,id:100,population:1500000})).toBe("medium");
  expect(cityLevel({...paris,id:101,population:200000})).toBe("hard");
  expect(cityLevel({...paris,id:102,population:20000})).toBe("expert");
 });
 it("draws easy city questions only from the curated famous cities",()=>{
  expect(citiesForLevel([famousParis,{...tokyo,id:100}],"easy","name")).toEqual([famousParis]);
 });
 it("places famous landmarks in easy, notable sites in medium, infrastructure in hard and local institutions in expert",()=>{
  const base={id:"x",name:"Panthéon",kind:"Monument",lat:0,lon:0};
  expect(landmarkLevel(base)).toBe("easy");
  expect(landmarkLevel({...base,name:"Musée local",kind:"Musée"})).toBe("medium");
  expect(landmarkLevel({...base,name:"Gare centrale",kind:"Gare"})).toBe("hard");
  expect(landmarkLevel({...base,name:"Université locale",kind:"Université"})).toBe("expert");
 });
 it("only offers cities with targets of the selected landmark level",()=>{
  const targets={"1":[{id:"p",name:"Panthéon",kind:"Monument",lat:0,lon:0}],"2":[{id:"t",name:"Université",kind:"Université",lat:0,lon:0}]};
  expect(citiesForLevel([paris,tokyo],"easy","landmarks",targets)).toEqual([paris]);
  expect(citiesForLevel([paris,tokyo],"expert","landmarks",targets)).toEqual([tokyo]);
 });
});