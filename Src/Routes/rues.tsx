import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const StreetMap = lazy(() => import("@/components/streets/StreetMap"));

export const Route = createFileRoute("/rues")({
  head: () => ({
    meta: [
      { title: "Les rues racontent — l'origine des noms de rues" },
      { name: "description", content: "Carte mondiale : cliquez sur une rue pour voir la personnalité, l'événement ou le métier qui lui a donné son nom, avec l'article Wikipédia." },
      { property: "og:title", content: "Les rues racontent — l'origine des noms de rues" },
      { property: "og:description", content: "Cliquez sur n'importe quelle rue du monde et découvrez l'histoire de son nom sur Wikipédia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientOnly fallback={<div className="p-8">Chargement de la carte…</div>}>
      <Suspense fallback={<div className="p-8">Chargement de la carte…</div>}>
        <StreetMap />
      </Suspense>
    </ClientOnly>
  ),
});
