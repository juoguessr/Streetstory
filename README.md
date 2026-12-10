# Les rues racontent

Atlas des rues et des noms de lieux, reconnaissance satellite et placement de lieux urbains.
Le jeu précédent PressGuessr est conservé à `/presse` ; l’atlas est à `/` et `/rues`, les jeux géographiques à `/villes`.

## Contenu du ZIP complet

Toutes les sources React/TypeScript, routes TanStack Start, styles, tests, scripts, configurations,
`package.json`, verrou de dépendances, données de presse et **copies locales de toutes les données de carte**.
Les pointeurs d’assets du ZIP pointent vers `public/assets/` : aucun accès à l’asset proxy de Lovable n’est requis.
`ASSET-MANIFEST.json` donne les tailles et empreintes SHA-256 des données locales.
Les dépendances installées et fichiers compilés ne sont pas livrés : ils sont produits lors de l’installation et compilation.

## Installation

Node.js 22 ou version ultérieure compatible, et npm (ou Bun).

```sh
npm install
npm run dev:standalone
```

## Netlify (déploiement depuis les sources, pas glisser-déposer du ZIP)

1. Extraire le ZIP et envoyer le contenu du dossier `les-rues-racontent` dans un dépôt Git.
2. Dans Netlify, importer ce dépôt ; `netlify.toml` fournit les réglages.
3. Commande : `npm run build:netlify` ; dossier public : `dist/client` ; Node 22.
4. Nitro produit les fonctions Netlify dans `.netlify/functions-internal` et les règles de routage.
5. Le site doit utiliser HTTPS pour la localisation GPS.

Aucune clé privée, aucun compte Lovable et aucune base de données ne sont nécessaires à cette version.
La configuration portable est `vite.hosting.config.ts` ; `vite.config.ts` reste celle de l’éditeur Lovable.
Un déploiement réel sur un compte Netlify n’a pas été effectué : il nécessite votre compte.

## Autre hébergement Node (Render, Railway, VPS…)

```sh
npm install
npm run build:node
node .output/server/index.mjs
```

Le serveur doit disposer des fichiers de sortie `.output/`. Pour un autre hébergeur supporté par Nitro,
adaptez `NITRO_PRESET` dans la commande de compilation portable.
Ce projet TanStack Start n’est pas un simple dossier HTML à déposer sur un hébergeur statique.

## Données et limites

- 45 197 villes d’au moins 10 000 habitants dans le catalogue fourni, dédupliquées par identifiant GeoNames.
- 16 807 villes avec 54 640 lieux urbains pré-catalogués : musées, monuments, châteaux, temples,
  stades, gares, ponts, aéroports, universités. Jusqu’à cinq cibles sont proposées par manche.
- Les parcs et rivières sont récupérables par OpenStreetMap lorsque les services Overpass répondent ;
  ils ne sont pas encore dans le catalogue préchargé. Le catalogue ne certifie pas l’importance touristique de chaque lieu.
- Une cible est un point GeoNames/OSM : pour un objet étendu, il ne représente pas toute sa géométrie.
- Les images satellite Esri, rues VersaTiles, Wikipédia, Wikidata et recherches Nominatim restent des services en ligne :
  **le ZIP n’est pas une copie hors ligne des images satellite ni du réseau routier mondial**.
- Les textes Wikipédia sont attribués et liés à leur source ; consulter CC BY-SA et l’historique des articles.
- GeoNames : CC BY 4.0, https://www.geonames.org/ ; OpenStreetMap : ODbL, https://www.openstreetmap.org/copyright.
- Vérifier les conditions et quotas des fournisseurs avant diffusion à grande échelle ; la couverture mondiale des tuiles
  n’implique pas un droit de télécharger en masse ou de redistribuer leurs images.

## Photo de plaque et quiz de révision

- **Photo d’une plaque** ouvre l’appareil photo ou le sélecteur d’image. Tesseract.js réduit puis lit l’image
  dans le navigateur ; la photo n’est envoyée à aucun serveur du site. Le nom détecté reste modifiable avant recherche.
  La position GPS active est utilisée, sinon le centre actuel de la carte sert à lever les ambiguïtés géographiques.
- **Quiz** transforme le carnet local des articles consultés en questions d’association et de reconnaissance d’extraits.
  Deux articles suffisent ; le carnet conserve au maximum 60 sujets sur l’appareil, sans compte ni base distante.
- La première utilisation du lecteur photo télécharge le modèle OCR français ou anglais : cette opération peut prendre
  un peu de temps et nécessite une connexion. Les alphabets non latins ne sont pas encore reconnus par cette commande.

## Comment une rue est associée

1. Chercher les tags d’étymologie OSM de **la même rue**, jamais ceux d’une rue voisine.
2. Un seul identifiant `name:etymology:wikidata` explicite prime. Plusieurs identifiants ne sont pas réduits au premier.
3. Des noms vérifiés contextuellement (Arcole et Saint-Jacques à Paris, Vauvenargues, Rama VIII à Bangkok) résolvent certains cas sans prétendre être des tags officiels.
4. Extraire ensuite le sujet du nom et accepter seulement un titre Wikipédia correspondant sans ambiguïté.
   Les listes, homonymies, noms de rues et résultats contenant seulement le mot dans leur texte sont rejetés.
5. **L’article consacré à la rue elle-même n’est qu’un dernier recours** si aucun éponyme ou article sur le terme n’est fiable.
6. Wikidata fournit les versions linguistiques du **même sujet**. English préfère la version anglaise ;
   un bouton ouvre une traduction automatique externe si elle manque.

La rue Commandant Osmin Durand n’est plus reliée à une liste des voies : sans article dédié fiable,
elle reste sans association plutôt que d’en inventer une. Les associations probables portent cette mention.
La détection reste conservatrice, pas une preuve universelle de la décision historique de nommer une rue.

## Peut-on tout stocker ?

Oui : un catalogue partagé `identifiant OSM → sujet Wikidata → articles`, avec coordonnées, provenance,
confiance et date de vérification, permettrait de pré-calculer les associations et de les servir rapidement.
Il faut le construire par région, respecter les quotas Wikipédia/OSM et ne pas télécharger toutes les images.
Cette version combine un cache en mémoire (30 minutes, 256 recherches), un cache local des articles trouvés
(sept jours sur l’appareil) et les cibles urbaines pré-calculées. **Aucune base partagée des rues du monde n’a été créée**.
Les origines des lieux sont des extraits de sections Wikipédia dédiées ; absence de section = absence d’étymologie,
jamais une explication inventée à partir du seul nom.

## Tests et régénération

```sh
npm test -- --maxWorkers=2
python3 scripts/build-city-landmarks.py /chemin/carte.zip /tmp/city-landmarks.json
```

Pour exporter depuis l’éditeur (assets accessibles à localhost:8080) :

```sh
python3 scripts/export-source.py prepare
# Inspecter tout le dossier /tmp/les-rues-racontent-source, fichiers cachés compris.
python3 scripts/export-source.py pack
```

Vérifications réalisées : 67 tests automatisés ; Arcole et Saint-Jacques reliés à leur éponyme en français,
Arcole vérifié en anglais ; lecture OCR réelle d’une plaque Arcole et ouverture de l’article ; bonne réponse au quiz,
carnet conservé après rechargement ; affichage mobile sans débordement et aucune erreur JavaScript.
Les cas testés ont affiché leur article en 0,4–0,5 s après le clic sur le résultat de recherche.
GPS et appareil photo sur téléphone réel, ainsi que publication sur un hébergeur externe, non vérifiés.
