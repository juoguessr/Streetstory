# StreetStory — Les rues racontent

StreetStory est une carte mondiale consacrée à l’étymologie des rues et des lieux. Cliquez sur un nom pour retrouver le sujet Wikipédia correspondant, son résumé et, lorsque l’article le permet, la section expliquant l’origine du nom.

Cette version contient la carte, l’étymologie et **la lecture photo des plaques**. Elle ne contient ni PressGuessr, ni villes à deviner, ni quiz.

## Photo d’une plaque

Le bouton « Photo d’une plaque » ouvre la caméra ou permet de choisir une image. La lecture se fait sur votre appareil ; le nom détecté reste modifiable avant la recherche de l’article. Le GPS actif est utilisé, sinon le centre de la carte sert de référence. La première lecture télécharge le modèle français ou anglais et nécessite une connexion. La caméra nécessite HTTPS (fourni par GitHub Pages) ou localhost.

## Ouvrir le site en local

Prérequis : Node.js 22 et npm.

```sh
npm ci
npm run dev
```

L’adresse affichée par Vite ouvre StreetStory dans le navigateur.

## Publier sur GitHub Pages

Le fichier `.github/workflows/deploy.yml` construit et publie automatiquement le site.

1. Décompressez le ZIP, puis envoyez **tout le contenu du dossier `streetstory`**, fichiers cachés compris, dans un dépôt GitHub, sur la branche `main`.
2. Dans le dépôt GitHub, ouvrez **Settings → Pages**.
3. Dans **Build and deployment → Source**, choisissez **GitHub Actions**.
4. Ouvrez l’onglet **Actions**, sélectionnez **Publier StreetStory sur GitHub Pages**, puis **Run workflow** si le premier envoi n’a pas déjà lancé la publication.
5. À la fin, l’adresse du site apparaît dans **Settings → Pages**.

Les chemins du site sont relatifs : il fonctionne aussi bien sur `nom.github.io/streetstory/` que sur un domaine personnalisé. Aucun serveur Node n’est nécessaire après la compilation.

## Vérifications avant publication

```sh
npm run typecheck
npm test -- --maxWorkers=2
npm run build
npm run preview
```

## Données et services en ligne

- Les points affichés sur la carte sont fournis localement dans `public/assets/`.
- Les images satellite Esri, les routes VersaTiles, la recherche Nominatim, OpenStreetMap, Wikipédia et Wikidata nécessitent une connexion.
- Le ZIP n’est pas une copie hors ligne des images satellite ou du réseau routier mondial.
- L’étymologie affichée provient de sources attribuées ; en l’absence d’association fiable, StreetStory n’invente pas d’explication.
- Les articles Wikipédia restent sous licence CC BY-SA ; consulter chaque article et son historique pour les auteurs.
- GeoNames : CC BY 4.0. OpenStreetMap : ODbL. Vérifier les conditions et quotas des fournisseurs avant une diffusion à grande échelle.

`ASSET-MANIFEST.json` donne les tailles et empreintes SHA-256 des données géographiques conservées.
