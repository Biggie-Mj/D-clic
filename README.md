# Déclic · Clairière

Application de révision francophone pour téléphone, sans compte. Cette édition est livrée avec 1 183 cartes issues des 16 fiches DEES de décembre 2026, dont 1 022 questions ouvertes, 128 questions à choix unique et 33 à réponses multiples.

[Ouvrir Déclic](https://biggie-mj.github.io/D-clic/) · [Bibliothèque complète au format JSON](DEES.json)

## Version 2.0 · Lecture indépendante

« Fiches » propose 16 cours en lecture mobile. Recherche dans les titres, le texte et les notes, menu des rubriques, favoris, historique et reprise à la dernière rubrique. Le crayon surligne un passage entier. Les notes et marque-pages sont associés au numéro de rubrique. En cas de réorganisation du texte personnel, vérifier leur emplacement. Le mode immersif et la taille du texte se règlent depuis le lecteur.

« Original » reconstitue la fiche PDF à partir de docs/originaux.bin. Les 16 PDF partagent les mêmes ressources graphiques. Les pages et liens ont été comparés avec le recueil de 142 pages. Le zoom, l’impression et le partage dépendent du lecteur de l’appareil. Les liens externes nécessitent un accès réseau. En mode autonome, utiliser le site complet hébergé avec ses images et son fichier binaire pour profiter des originaux.

« Ajouter » permet de rédiger une fiche ou d’importer PDF, PNG, JPEG, texte, Markdown simple ou JSON avec title, body et un dossier facultatif folder. Les pièces jointes restent locales et sont consultables dans leur format original. Ajouter un résumé pour la recherche. Le texte utilise un sous-ensemble de Markdown avec des rubriques commençant par # et des intertitres par ##. Les originaux intégrés sont en lecture seule.

La sauvegarde complète inclut les pièces jointes personnelles. Conserver ce fichier en lieu sûr. Les sauvegardes de la version précédente restent importables. Le premier démarrage sépare les cartes, les documents et la progression dans IndexedDB et conserve l’ancien instantané sous before2. La version 1 ne sait pas lire la nouvelle structure. Avant tout retour à la version 1, exporter les données et utiliser un profil isolé avec une sauvegarde de la version 1. Ne pas écraser le profil de la version 2.

## Compléments de décembre 2026

Les 844 ajouts couvrent les 16 politiques sociales. Ils comprennent 228 repères chronologiques, 64 QCM de dates, des mises en situation, les structures et partenaires locaux, les sigles, le positionnement de l’éducateur et les critères d’évaluation. Les références aux pages correspondent au recueil DEES de 142 pages. Une référence à une fiche est un renvoi pédagogique. Les liens externes permettent de consulter les textes et organismes associés.

Sur l’accueil, « Réviser les compléments » prépare une séance de dix cartes. Choisir un ou plusieurs groupes pour cibler des thèmes. Pour ne travailler que les questions de chronologie du complément, garder « Compléments » et choisir « Dates » dans « Type de contenu ». Pour inclure les cartes de la première édition, effacer les filtres.


## Tri et illustrations

Dans Cartes, choisir « Contenu A–Z » pour regrouper les cartes par type ou sélectionner un seul type. Le groupe, le format d’exercice, la recherche et la progression peuvent être combinés. La révision et l’export portent sur tous les résultats.

Dans Séances, plusieurs types peuvent être choisis ensemble et mémorisés. Le classement automatique suit la première étiquette reconnue. Le champ facultatif contentType dans le JSON ou le menu de l’éditeur permet de le préciser. Les valeurs correspondent aux catégories de main.ts, par exemple Dates, Sigles ou Posture ES.

Les 16 illustrations initiales et les sept nouvelles planches illustrées sont embarquées dans l’application pour fonctionner hors connexion. La séance et la carte déterminent le dessin, en évitant les répétitions immédiates.

## Utilisation

Le dossier docs contient les ressources de l’application. On peut le tester dans un navigateur autorisant JavaScript et le stockage des fichiers locaux. La prévisualisation d’un fichier dans une messagerie ou dans Fichiers sur iPhone peut rester statique. Pour un usage quotidien, privilégier la version installée depuis une adresse HTTPS stable.

1. Sur l’accueil, « Commencer » lance la sélection. Essaie de retrouver la réponse avant de toucher la carte. Choisis « À revoir » pour une réponse partielle. Pour un QCM, coche tout ce qui s’applique, puis valide.
2. « Cartes » permet de rechercher, créer, modifier, dupliquer, archiver et classer des cartes. Les filtres portent sur toute la sélection, y compris les résultats situés au-delà de la première page.
3. « Séances » permet de combiner groupes, étiquettes, état et format. « Mémoriser » enregistre un filtre réutilisable. La durée cible donne une estimation de la taille de séance. Elle ne coupe jamais une réponse.
4. « Progrès » sépare rappels libres, quiz et reprises. Le calendrier inclut les retards dans le premier jour. Les chiffres de l’état des cartes sont cumulatifs. Le filtre de période porte sur les essais.
5. Les réglages permettent de changer l’objectif, d’activer Clairière de nuit et de fixer la date du devoir. Le rythme suggéré de découverte divise le nombre de cartes inédites par les jours restants.
6. La pause garde une séance en cours. Commencer une nouvelle séance après confirmation conserve les résultats validés.

## Mémoire

La bibliothèque ts-fsrs 6.0.1 calcule les échéances en mode « Révision espacée ». Les deux évaluations correspondent à Again et Good. Un indice utilisé compte comme une notion à renforcer. Une bonne réponse en QCM ne valide pas le rappel libre associé. Le libellé « Acquise en rappel » exige deux rappels réussis après le jour de découverte, à des dates distinctes, dont un après sept jours au moins, sans erreur intermédiaire. C’est une règle d’affichage de Déclic.

« À revoir » sert à refaire des erreurs sans allonger l’intervalle. La carte peut donc encore apparaître comme fragile jusqu’à une nouvelle réussite en révision espacée. « Séance libre » et « Examen blanc » conservent aussi le calendrier. En examen, les corrections des QCM sont différées au bilan, les réponses ouvertes sont autoévaluées. L’annulation revient sur la dernière validation.

## Importer et sauvegarder

- Pour partager des cartes, exporter uniquement le contenu ou la sélection. Le fichier exemple.json fournit les trois formats. Le schéma format.schema.json décrit les champs. Les identifiants sont stables et uniques. Les groupes et sources référencés doivent figurer dans le même fichier.
- Pour mettre une carte à jour, conserver son identifiant et augmenter revision. Une version différente de rang égal ou inférieur est signalée comme conflit. Pour un changement de fond, décocher la conservation du calendrier. Les identifiants dupliqués dans un fichier sont refusés. Les sources HTTP non chiffrées sont refusées.
- « Sauvegarde complète » contient les données personnelles, les choix et les résultats. Conserver ce fichier en lieu sûr. Vérifier le téléchargement, puis importer cette sauvegarde dans la version installée si la progression a commencé dans le fichier autonome.
- Les données sont stockées dans IndexedDB sur l’appareil, avec une copie transitoire de reprise pendant les validations. Une seule fenêtre de révision active est conseillée. Aucune synchronisation distante. Effacer les données du navigateur, changer d’adresse, de profil ou de téléphone peut faire perdre la progression locale.
- Les références juridiques proviennent des fiches de travail au 23 décembre 2026. Vérifier leur actualité avant usage. Certaines cartes de vocabulaire et de posture renvoient à la fiche thématique sans lien individuel. Les liens externes nécessitent un accès réseau.
- Au premier chargement de la nouvelle édition, les compléments sont ajoutés automatiquement, y compris à la restauration d’une sauvegarde de la première édition. Les cartes modifiées, le classement, le calendrier et les séances sont conservés. Une carte locale de même identifiant reste prioritaire. Sur une installation existante, ouvrir avec une connexion, laisser le cache se mettre à jour puis fermer et rouvrir l’application. Ne pas effacer les données du navigateur.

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

Ouvrir http://localhost:8080 dans un navigateur. Les sources principales sont main.ts, style.css, DEES.json, worker.js et build.cjs. Les licences des polices, des pictogrammes et de ts-fsrs sont dans licences.txt. L’illustration d’origine est intégrée localement.

Pour les essais tactiles, installer Python, Playwright et Chromium, puis exécuter python3 verify.py, python3 morechecks.py et python3 content_ui.py, python3 reading_ui.py et python3 upgrade2.py. Le dernier test demande un clone complet du dépôt avec l’historique de la version précédente. Ces tests utilisent un profil temporaire. Ils créent des fichiers de contrôle dans le répertoire courant. Les essais ont été réalisés sur Chromium avec simulation tactile. Safari sur iPhone et Android physique restent à valider.
