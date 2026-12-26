# Déclic · Clairière 4.0

Application de révision du DEES sans compte, pour téléphone et tablette.

## Préparer une séance

« Aujourd’hui » donne priorité aux cartes dues selon leur retard et leur difficulté, puis aux nouveautés. « Mes difficultés » reprend les erreurs et les hésitations du calendrier. « Libre » permet de travailler sans attendre une échéance. « Examen blanc » réserve les corrections des QCM au bilan. Seul « Aujourd’hui » modifie le calendrier. Les filtres restent en place lors des changements d’objectif ou de taille. Le réglage « Affiner » permet de combiner les politiques et de limiter les nouveautés.

Le tirage privilégie les cartes absentes de la séance précédente à priorité égale, espace les variantes et équilibre les formats et les thèmes. Une sélection restreinte peut imposer des répétitions. La reprise conserve les questions et les options dans leur ordre initial.

## Comprendre ses progrès

Les graphiques sur 7 ou 30 jours comptent les réponses dans tous les modes. Les états de mémoire et les arbres dépendent des révisions espacées. Un retour réussi sans hésitation au moins 24 h après une difficulté est compté une fois par exercice sur la période. Les confusions répétées reposent sur au moins deux sélections de la même mauvaise réponse pour la même version d’un exercice. Une lecture est enregistrée avec « Marquer comme lue » dans le recueil.

Le catalogue reste celui de la version 3. La mise à jour conserve les données locales. Publier ensemble les fichiers de docs, y compris les deux adresses versionnées et le service worker. Le lien declic-4-0-0.html permet de charger la version 4 même si une ancienne page est en cache.

## Comprendre et mémoriser

Le [recueil](recueil.json) rassemble 1 000 notices réparties entre 16 politiques sociales et six types. Une notion commune peut figurer dans plusieurs politiques. Les références précisent la page d’origine et donnent accès aux sources. La recherche accepte les mots sans accents. Dans « Recueil », choisir une politique, filtrer par type ou enregistrer une notice en favori. « Lire la fiche » ouvre le passage correspondant.

Les 574 exercices intégrés ont une seule réponse correcte. Ils portent sur les missions, les sigles, les dates et les situations concrètes. Les autres notices restent disponibles en lecture. « Défi libre » lance une sélection et « Séance libre » reprend les filtres. En cas d’erreur, déplier la comparaison pour comprendre la différence entre les deux propositions. Le bilan permet de retravailler les erreurs et les hésitations.

### Passage à la version 3

Les 1 183 anciennes cartes officielles inchangées passent dans les archives sur les appareils déjà équipés. Les cartes modifiées et les créations personnelles restent disponibles, y compris les questions ouvertes. Une séance commencée avant la mise à jour reste accessible avec ses anciennes questions. Les favoris des cartes et ceux du recueil sont distincts. L’historique est conservé et les nouveaux exercices commencent avec leur propre calendrier.

## Version 2.0 · Lecture indépendante

« Fiches » propose 16 cours en lecture mobile. Recherche dans les titres, le texte et les notes, menu des rubriques, favoris, historique et reprise à la dernière rubrique. Le crayon surligne un passage entier. Les notes et marque-pages sont associés au numéro de rubrique. En cas de réorganisation du texte personnel, vérifier leur emplacement. Le mode immersif et la taille du texte se règlent depuis le lecteur.

« Original » reconstitue la fiche PDF à partir de docs/originaux.bin. Les 16 PDF partagent les mêmes ressources graphiques. Les pages et liens ont été comparés avec le recueil de 142 pages. Le zoom, l’impression et le partage dépendent du lecteur de l’appareil. Les liens externes nécessitent un accès réseau. En mode autonome, utiliser le site complet hébergé avec ses images et son fichier binaire pour profiter des originaux.

« Ajouter » permet de rédiger une fiche ou d’importer PDF, PNG, JPEG, texte, Markdown simple ou JSON avec title, body et un dossier facultatif folder. Les pièces jointes restent locales et sont consultables dans leur format original. Ajouter un résumé pour la recherche. Le texte utilise un sous-ensemble de Markdown avec des rubriques commençant par # et des intertitres par ##. Les originaux intégrés sont en lecture seule.

La sauvegarde complète inclut les pièces jointes personnelles. Conserver ce fichier en lieu sûr. Les sauvegardes de la version précédente restent importables. Le premier démarrage sépare les cartes, les documents et la progression dans IndexedDB et conserve l’ancien instantané sous before2. La version 1 ne sait pas lire la nouvelle structure. Avant tout retour à la version 1, exporter les données et utiliser un profil isolé avec une sauvegarde de la version 1. Ne pas écraser le profil de la version 2.

## Tri et illustrations

Dans Recueil → Mes cartes, choisir « Contenu A–Z » pour regrouper les cartes par type ou sélectionner un seul type. Le groupe, le format d’exercice, la recherche et la progression peuvent être combinés. La révision et l’export portent sur tous les résultats.

Dans Séances, plusieurs types peuvent être choisis ensemble et mémorisés. Le classement automatique suit la première étiquette reconnue. Le champ facultatif contentType dans le JSON ou le menu de l’éditeur permet de le préciser. Les valeurs correspondent aux catégories de main.ts, par exemple Dates, Sigles ou Posture ES.

Les 16 illustrations initiales et les sept nouvelles planches illustrées sont embarquées dans l’application pour fonctionner hors connexion. La séance et la carte déterminent le dessin, en évitant les répétitions immédiates.

## Utilisation

Le dossier docs contient les ressources de l’application. On peut le tester dans un navigateur autorisant JavaScript et le stockage des fichiers locaux. La prévisualisation d’un fichier dans une messagerie ou dans Fichiers sur iPhone peut rester statique. Pour un usage quotidien, privilégier la version installée depuis une adresse HTTPS stable.

1. Sur l’accueil, « Commencer » lance la sélection. Choisir une réponse puis « Vérifier ». Si la réponse est juste, indiquer son degré de confiance.
2. « Recueil → Mes cartes » permet de rechercher, créer, modifier, dupliquer, archiver et classer des cartes. Les filtres portent sur toute la sélection, y compris les résultats situés au-delà de la première page.
3. « Séances » permet de combiner groupes, étiquettes, état et format. « Mémoriser » enregistre un filtre réutilisable. La durée cible donne une estimation de la taille de séance. Elle ne coupe jamais une réponse.
4. « Progrès » permet de cibler les exercices par politique et par compétence. Le calendrier inclut les retards dans le premier jour. Les chiffres de l’état des cartes sont cumulatifs. Le filtre de période porte sur les essais.
5. Les réglages permettent de changer l’objectif, d’activer Clairière de nuit et de fixer la date du devoir. Le rythme suggéré de découverte divise le nombre de cartes inédites par les jours restants.
6. La pause garde une séance en cours. Commencer une nouvelle séance après confirmation conserve les résultats validés.

## Mémoire

La bibliothèque ts-fsrs 6.0.1 calcule les échéances en mode « Révision espacée ». Déclic utilise Again pour une erreur, Hard pour une bonne réponse hésitante et Good pour une bonne réponse sûre. Seule la révision espacée modifie le calendrier. Une carte est consolidée après des réussites sûres sur deux jours distincts après la découverte, dont une au moins sept jours après la découverte. Une erreur ou une hésitation interrompt la série.

« À revoir » sert à refaire des erreurs sans allonger l’intervalle. La carte peut donc encore apparaître comme fragile jusqu’à une nouvelle réussite en révision espacée. « Séance libre » et « Examen blanc » conservent aussi le calendrier. En examen, les corrections des QCM sont différées au bilan, les réponses ouvertes sont autoévaluées. L’annulation revient sur la dernière validation.

## Importer et sauvegarder

- Pour partager des cartes, exporter uniquement le contenu ou la sélection. Le fichier exemple.json fournit les trois formats. Le schéma format.schema.json décrit les champs. Les identifiants sont stables et uniques. Les groupes et sources référencés doivent figurer dans le même fichier.
- Pour mettre une carte à jour, conserver son identifiant et augmenter revision. Une version différente de rang égal ou inférieur est signalée comme conflit. Pour un changement de fond, décocher la conservation du calendrier. Les identifiants dupliqués dans un fichier sont refusés. Les sources HTTP non chiffrées sont refusées.
- « Sauvegarde complète » contient les données personnelles, les choix et les résultats. Conserver ce fichier en lieu sûr. Vérifier le téléchargement, puis importer cette sauvegarde dans la version installée si la progression a commencé dans le fichier autonome.
- Les données sont stockées dans IndexedDB sur l’appareil, avec une copie transitoire de reprise pendant les validations. Une seule fenêtre de révision active est conseillée. Aucune synchronisation distante. Effacer les données du navigateur, changer d’adresse, de profil ou de téléphone peut faire perdre la progression locale.
- Les références juridiques proviennent des fiches de travail au 23 décembre 2026. Vérifier leur actualité avant usage. Une référence de rubrique indique une source commune à plusieurs notices. Les liens externes nécessitent un accès réseau.
- Au premier chargement de la nouvelle édition, les exercices du recueil sont ajoutés automatiquement, y compris à la restauration d’une sauvegarde de la première édition. Les cartes modifiées, le classement, le calendrier et les séances sont conservés. Une carte locale de même identifiant reste prioritaire. Sur une installation existante, ouvrir avec une connexion, laisser le cache se mettre à jour puis fermer et rouvrir l’application. Ne pas effacer les données du navigateur.

## Installation web

Le dossier docs contient le site complet. Sur un hébergement HTTPS, publier son contenu avec son fichier sw.js et ses icônes dans le même répertoire. Dans ce dépôt, la racine de la branche gh-pages reçoit le contenu compilé de docs. Ne jamais déposer une sauvegarde personnelle dans le dépôt. La publication peut rendre les cartes initiales et leurs sources accessibles publiquement.

Après une première ouverture connectée, vérifier la mention « Prêt hors connexion » dans les réglages. Sur iPhone, ouvrir l’adresse du site dans Safari, utiliser Partager puis Sur l’écran d’accueil et choisir l’ouverture comme app web si proposée. Tester en mode hors ligne avant un déplacement.

- [Configuration de GitHub Pages](https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Guide Apple pour Safari sur iPhone](https://support.apple.com/fr-fr/guide/iphone/iph42ab2f3a7/ios)

## Développement

Le site déjà compilé fonctionne sans serveur applicatif. Pour reconstruire, utiliser Node.js 24 et lancer les commandes suivantes à la racine du dossier.

```sh
npm ci
npm test
npm run build
python3 -m http.server 8080 --directory docs
```

Ouvrir http://localhost:8080 dans un navigateur. Les sources principales sont main.ts, style.css, recueil.json, guided.cjs, learning.cjs, DEES.json (comparaison avec la version précédente), worker.js et build.cjs. Les licences des polices, des pictogrammes et de ts-fsrs sont dans licences.txt. L’illustration d’origine est intégrée localement.

Après compilation, installer Playwright pour Python et Chromium puis exécuter `python3 guided_ui.py`. Le test utilise un profil temporaire et son propre serveur local. La variable CHROMIUM_PATH permet de spécifier un navigateur installé. Les scripts des éditions précédentes ciblent leur ancienne interface. Safari sur iPhone et iPad reste à vérifier.

## Étape 4 · Rappel actif en développement

La branche contient les sources. Pour tester cette étape, exécuter `npm ci`, `npm test` puis `npm run build` et servir le dossier `docs` sur localhost. Les pages publiées restent celles de la version 4.0 jusqu’à la livraison.

Les 574 QCM conservent leurs identifiants. Le fichier recall.json associe 760 familles aux notices de recueil.json et ajoute 147 questions inversées. Les 907 exercices ont un identifiant stable par famille et par sens. Une notion transversale garde le même calendrier dans les 16 politiques. Les statistiques par politique se recoupent donc pour les cartes communes.

Dans « Séances », choisir « Expliquer », « Identifier », « Flashcards » pour les deux sens et les cartes personnelles, « QCM » ou « Mixte ». L’examen blanc utilise les QCM. Après avoir retourné une carte du recueil, « À revoir » correspond à Again, « J’ai hésité » à Hard et « Je savais » à Good. Seul « Aujourd’hui » modifie le calendrier FSRS. Une hésitation interrompt la série de réussites autonomes. Le suivi distingue les deux sens du rappel et permet de reprendre les hésitations.

Le passage à la révision 4 du catalogue ajoute les cartes absentes et conserve les séances, les favoris, les archives et les modifications locales. La sauvegarde antérieure reste importable.
