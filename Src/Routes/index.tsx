import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
const StreetMap=lazy(()=>import("@/components/streets/StreetMap"));
export const Route=createFileRoute("/")({
 head:()=>({meta:[{title:"Les rues racontent — Atlas des noms et des villes"},{name:"description",content:"Explorez les noms de rues et de lieux dans le monde, découvrez leurs articles Wikipédia et reconnaissez les villes par satellite."},{property:"og:title",content:"Les rues racontent — Atlas des noms et des villes"},{property:"og:description",content:"Une carte mondiale des rues et lieux, et des milliers de villes à reconnaître par satellite."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"}]}),
 component:()=> <ClientOnly fallback={<div className="p-8">Chargement de la carte…</div>}><Suspense fallback={<div className="p-8">Chargement de la carte…</div>}><StreetMap/></Suspense></ClientOnly>,
});
