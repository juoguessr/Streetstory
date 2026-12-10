import type { StyleSpecification } from "maplibre-gl";
/** Resolve semantic palette on hydration; neither CSS nor DOM is read during SSR. */
export function mapStyle(satelliteOnly=false):StyleSpecification {
 const css=getComputedStyle(document.documentElement);
 const col=(token:string)=>css.getPropertyValue(token).trim();
 return {version:8,glyphs:"https://tiles.versatiles.org/assets/glyphs/{fontstack}/{range}.pbf",sources:{
  sat:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19,attribution:"Imagerie © Esri, Maxar, Earthstar Geographics"},
  ...(satelliteOnly?{}:{osm:{type:"vector" as const,tiles:["https://tiles.versatiles.org/tiles/osm/{z}/{x}/{y}"],maxzoom:14,attribution:"© OpenStreetMap · VersaTiles · GeoNames (CC BY 4.0) · Wikipédia"}}),
 },layers:[{id:"bg",type:"background",paint:{"background-color":col("--map-background")}},{id:"sat",type:"raster",source:"sat"},...(satelliteOnly?[]:[
  {id:"road",type:"line" as const,source:"osm","source-layer":"streets",minzoom:5,filter:["all",["!=",["get","rail"],true],["in",["get","kind"],["literal",["motorway","trunk","primary","secondary","tertiary","unclassified","residential","living_street","pedestrian","track","service","road"]]]] as never,paint:{"line-color":col("--map-road"),"line-width":["interpolate",["exponential",1.5],["zoom"],5,.5,10,1,16,5] as never}},
  {id:"street-sel",type:"line" as const,source:"osm","source-layer":"street_labels",filter:["==",["get","name"],"__none__"] as never,paint:{"line-color":col("--map-selected"),"line-width":6,"line-opacity":.8}},
  {id:"road-label",type:"symbol" as const,source:"osm","source-layer":"street_labels",minzoom:13,layout:{"symbol-placement":"line" as const,"text-field":["get","name"] as never,"text-font":["noto_sans_regular"],"text-size":12},paint:{"text-color":col("--map-road"),"text-halo-color":col("--map-halo"),"text-halo-width":1.4}},
  {id:"place-label",type:"symbol" as const,source:"osm","source-layer":"place_labels",layout:{"text-field":["get","name"] as never,"text-font":["noto_sans_regular"],"text-size":14},paint:{"text-color":col("--map-city"),"text-halo-color":col("--map-halo"),"text-halo-width":1.5}},
 ])]};
}
