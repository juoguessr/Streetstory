import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
const CityGame=lazy(()=>import("@/components/streets/CityGame"));
export const Route=createFileRoute("/villes")({
 head:()=>({meta:[{title:"Villes vues du ciel — Les rues racontent"},{name:"description",content:"Reconnaissez des milliers de villes du monde par satellite, ou replacez leurs monuments, parcs et cours d’eau."},{property:"og:title",content:"Villes vues du ciel — Les rues racontent"},{property:"og:description",content:"Jeux de reconnaissance satellite et de placement des lieux urbains sur une carte mondiale."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"}]}),
 component:()=> <ClientOnly fallback={<div className="p-8">Chargement des villes…</div>}><Suspense fallback={<div className="p-8">Chargement des villes…</div>}><CityGame/></Suspense></ClientOnly>,
});
