# StreetStory — Les rues racontent

Carte mondiale, étymologie des rues et des lieux, et lecture photo des plaques. Aucun quiz, PressGuessr ou jeu de villes à deviner.

## Publier sur GitHub Pages — méthode simple, sans compilation

Ce ZIP inclut le site **déjà compilé dans `docs`**. Le fichier `index.html` à la racine sert au développement : GitHub Pages doit publier **`docs`**, pas la racine.

1. Décompressez le ZIP sur votre ordinateur : **ne téléversez pas le ZIP lui-même**.
2. Dans votre dépôt GitHub, cliquez sur **Add file → Upload files**. Glissez les fichiers et dossiers décompressés à la racine du dépôt, puis cliquez sur **Commit changes**. Le dossier `docs` doit se trouver directement à la racine, et non dans un dossier `streetstory/docs`.
3. Dans **Settings → Pages → Build and deployment**, choisissez **Source : Deploy from a branch**.
4. Choisissez votre branche (`main`, ou `master` si c’est son nom), puis le dossier **`/docs`**, et cliquez sur **Save**.
5. Attendez la fin de la publication. L’adresse officielle apparaît dans **Settings → Pages → Visit site**, généralement `https://votre-compte.github.io/nom-du-depot/`.

Cette méthode n’a besoin ni de Node.js sur votre ordinateur, ni de fichiers cachés `.github`. Vous pouvez publier uniquement le dossier `docs` si vous ne voulez pas envoyer les sources. Il contient peu de fichiers, tous inférieurs à la limite de téléversement web de GitHub de 25 Mo par fichier.

### Si le site ne s’affiche pas

- **Page 404** : vérifiez que Pages est activé sur la bonne branche et **`/docs`**, et que `docs/index.html` est bien à la racine du dépôt. Attendez le résultat de la publication avant de réessayer.
- **Page blanche ou erreur `/src/main.tsx`** : Pages publie probablement la racine au lieu de `/docs`.
- **Ancienne version** : actualisez sans cache ; remplacez tout le contenu de `docs` à chaque nouvelle livraison.
- **Pas de rubrique Pages ou option indisponible** : vérifiez les droits sur le dépôt et les conditions GitHub Pages pour votre offre ; un dépôt public permet la publication avec GitHub Free.
- Ne mélangez pas les méthodes : pour la méthode ci-dessus, gardez **Deploy from a branch**. Utilisez **GitHub Actions** uniquement pour la méthode automatique ci-dessous.

## Alternative : publication automatique des sources

Le ZIP contient aussi `.github/workflows/deploy.yml`. Pour cette méthode, envoyez tous les fichiers, **y compris `.github`**, à la racine du dépôt. Dans **Settings → Pages**, choisissez **GitHub Actions**. Un envoi sur `main` ou `master` déclenche les tests, la compilation et la publication ; sinon **Actions → Publier StreetStory sur GitHub Pages → Run workflow**.

La publication automatique nécessite que GitHub Actions soit autorisé dans le dépôt. Le dépôt doit autoriser le workflow à publier sur Pages. Les deux méthodes publient la même application ; choisissez-en une seule.

## Dossier des données simplifié

Les six fichiers sont désormais directement dans **`public/assets`**, sans les six sous-dossiers aux noms techniques :

- `cities_1.geojson` et `cities_2.geojson`
- `mountains_1.geojson` et `mountains_2.geojson`
- `poi_1.geojson` et `poi_2.geojson`

Les chemins dans le code et `ASSET-MANIFEST.json` ont été actualisés. `docs/assets` contient la copie nécessaire au site publié, ainsi que les fichiers JavaScript et CSS compilés : ne les supprimez pas.

## Modifier le site en local

Prérequis : Node.js 22 et npm.

```sh
npm ci
npm run dev
```

Après avoir modifié les sources, actualisez le site précompilé avant de publier par la branche :

```sh
npm test -- --maxWorkers=2
npm run build
```

Remplacez ensuite `docs` par une copie du contenu de `dist` (avec `.nojekyll`), puis lancez `npm run test:deployment`. Envoyez le nouveau dossier `docs` dans GitHub. Ne publiez pas `node_modules`.

## Photo d’une plaque

Le bouton « Photo d’une plaque » ouvre la caméra ou permet de choisir une image. La lecture se fait sur votre appareil ; le nom détecté reste modifiable avant la recherche de l’article. Le GPS actif est utilisé, sinon le centre de la carte sert de référence. La première lecture télécharge le modèle français ou anglais et nécessite une connexion. La caméra nécessite HTTPS, fourni par GitHub Pages, ou localhost.

## Données et services en ligne

Les six données géographiques sont locales. Les images satellite Esri, les routes VersaTiles, Nominatim, OpenStreetMap, Wikipédia, Wikidata et les modèles de reconnaissance photo nécessitent une connexion et dépendent de la disponibilité de ces services. Ce site n’est pas une copie hors ligne du monde.

L’étymologie provient de sources attribuées ; en l’absence d’association fiable, StreetStory n’invente pas d’explication. Wikipédia : CC BY-SA (consulter l’article et son historique). GeoNames : CC BY 4.0. OpenStreetMap : ODbL. Vérifier les conditions et quotas des fournisseurs avant une diffusion à grande échelle.

`ASSET-MANIFEST.json` conserve les tailles et empreintes SHA-256 des six fichiers géographiques.
