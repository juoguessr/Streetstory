# PressGuessr — feuille de route

## Carte des rues — 8 décembre 2026
- [x] Prioriser l’article sur l’éponyme ou le terme plutôt que l’article consacré à la rue ; Arcole et Saint-Jacques vérifiés dans la page, Rama VIII conservé et testé.
- [x] Ajouter la reconnaissance d’une plaque de rue par photo, avec nom détecté modifiable avant recherche ; plaque Arcole lue et article ouvert.
- [x] Ajouter un quiz de révision fondé sur les rues, lieux et articles consultés, conservés localement ; réponse et persistance après rechargement vérifiées.
- [x] Accélérer les résolutions répétées et réduire l’attente des recherches parallèles ; 0,4–0,5 s sur Arcole et Saint-Jacques lors du parcours final.
- [x] Tester les règles et les parcours navigateur, puis fournir un ZIP complet autonome dans le chat ; 67 tests, mobile sans débordement, aucune erreur JS.

## Carte — 7 décembre 2026
- [x] Corriger les associations absentes avec les articles de rues et leurs éponymes géolocalisés ; vérifié sur Parcheminerie, Vauvenargues et Victor Hugo, en français et en anglais.
- [x] Ajouter quatre niveaux aux deux jeux de villes, avec sélection de villes et lieux adaptée ; 26 tests et huit variantes jouées, affichage mobile vérifié.

## Corrections demandées le 9 novembre 2026
- [x] Refaire le caviardage : coordonnées de mots ALTO/IIIF, protection du bandeau de publication, années OCR dégradées, répétitions de la réponse, refus des pages sans OCR. Tests et parcours navigateur.
- [x] Caricatures : identification parmi quatre réponses, explication et source ; six dessins vérifiés visuellement, partie de cinq manches testée.
- [x] Proposer d'autres modes : chronologie, journal-pays, article-journal, légende-image, même événement (paires à reconstruire).
- [x] Pistes sourcées : Bpi Numérique / Le Monde, Europresse, éditeurs, BnF et archives départementales ; distinguer consultation, téléchargement, automatisation et licence de réutilisation.

- [x] Choix de langue (Unes + interface) : français, anglais, allemand
- [x] Afficher le nombre de Unes disponibles (3 819 090 au total, par source)
- [x] Élargir les datasets : newspaper-navigator (caricatures LoC), headlines-semantic-similarity (1920-1939)
- [x] Corriger les masques : journal (bandeau), année (dates renforcées), une (seul le mot à deviner est masqué dans le titre)
- [x] Nouveau mode : deviner une année à partir de 5 Unes
- [x] Modes thématiques (guerres, sports, politique & scandales) via filtrage OCR — event linking version légère
- [x] Mode manchette (headlines semantic similarity) : dater un gros titre parmi 4 années
- [x] Mode caricature : identifier le sujet ; six annotations vérifiées parmi 2 500 détections Navigator.
- [x] Améliorer la frise (timeline 1700-1965 avec couverture des archives)
- [x] Zoom sur les Unes (pinch/molette/double-clic/plein écran — déjà en place, vérifié)

## Demandes du 13 novembre 2026
- [x] Caviardage : année cachée uniquement sur la ligne de date (même quand l'OCR l'a mal lue), plus de blocs noirs dans le corps ; gros titre masqué seulement en gros caractères.
- [x] Event linking : catalogue Wikidata d'événements datés 1780-1965, chaîne automatique de liaison Unes → événements, épreuve « Quel événement ? ».
- [x] Entity linking : personnes et lieux reliés à Wikidata après chaque réponse (contrôle des dates de vie).
- [ ] Impresso : nécessite un compte et un jeton personnel de l'utilisateur (API protégée) — en attente.

## Demandes du 13 novembre 2026
- [x] Liaison événements/entités : catalogue Wikidata (2 587 événements datés), liaison automatique des Unes (40 Unes liées sur 916 analysées, reprise possible), personnes/lieux liés après chaque réponse, épreuve « Quel événement ? ».
- [x] Dates et titres : ligne de date repérée même quand l'année est mal lue, plus de blocs dans le texte courant ; vérifié sur 7 Unes réelles et en partie test.
- [ ] Impresso : API soumise à un jeton personnel (compte Impresso) — non branchée.

## Demandes du 18 novembre 2026
- [x] Langues des Unes strictes (détection sur le texte) + 12 langues au choix, sélection multiple
- [x] Trois niveaux (grands quotidiens nationaux / tout / régional-local)
- [x] Manchette retirée ; « Quel journal ? » limité aux grands titres nationaux
- [x] Caricatures : distracteurs de même type et même époque
- [x] Chargement : 5 recherches en parallèle, manches suivantes prêtes, préchargement au survol
- [x] Une à trous : grands journaux, mot clé, QCM ou saisie (6 essais, thermomètre d'orthographe)
- [ ] Thermomètre de sens (vraie proximité sémantique façon Cémantix) : demande Lovable Cloud + IA
- [ ] Unes françaises pour « Quelle année ? »/« Une à trous » : Gallica ne fournit pas son texte OCR (accès bloqué)
- [ ] Caricatures françaises/britanniques : à vérifier une par une avant d'entrer dans le jeu
- [~] Liaison événements : 43 Unes liées sur 1 158 analysées, reprise possible

## Bloqué / à reprendre plus tard
- Presse française 1970-2000 : accès de consultation possibles (dont Bpi Numérique pour Le Monde), mais automatisation et réutilisation dans le jeu nécessitent confirmation des fournisseurs et ayants droit ; aucune licence obtenue.
- Event/entity linking avancé (Impresso, Transkribus, EACL 2023) : étude faite, version légère en place (mots-clés OCR). Une version riche demanderait un backend de traitement.

## Carte et jeux géographiques — 4 décembre 2026
- [x] Associations conservatrices : cas Vauvenargues et Rama VIII contextualisés ; Osmin Durand reste sans lien fiable plutôt que lié à une liste. Anglais et lien de traduction disponibles.
- [x] Origines des noms de lieux : sections Wikipédia attribuées, recherche mondiale et sélection cartographique, aucune étymologie inventée.
- [x] Reconnaissance satellite : 45 197 villes ; placement : 16 807 villes / 54 640 lieux préchargés, OSM en secours pour parcs/rivières.
- [x] ZIP autonome complet : sources, sept assets localisés, configuration Netlify/Node et guide ; inspection des entrées.
- [x] 18 tests ciblés, parcours navigateur réels et affichage desktop/mobile vérifiés.
- [ ] Publication réelle Netlify et GPS sur téléphone : nécessitent le compte d’hébergement et l’appareil de l’utilisateur ; non vérifiés.
