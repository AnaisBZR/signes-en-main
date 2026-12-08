# Signes en main

Site pour apprendre la Langue des Signes Française (LSF) : leçons par thèmes, quiz,
révision intelligente (boîtes de Leitner), alphabet, et un dictionnaire de 746 mots
avec de vraies vidéos de personnes qui signent, toutes sous licence libre (Wikimedia Commons).

Une partie **ASL** (langue des signes américaine, la plus utilisée des langues des signes
anglophones) s'ouvre depuis l'accueil (« ASL »). Les explications restent en français.
Faute de vidéos libres, ses 69 signes sont montrés en photos (Wikimedia Commons, CC BY-SA),
avec leur déroulé traduit du Wiktionnaire anglais et des liens vers des dictionnaires vidéo.
Les données viennent de `scripts/construire_asl.py`, qui fabrique `js/asl-donnees.js`.

## Ouvrir le site

Double-cliquez sur **« Ouvrir le site.bat »** (il faut Python). Le site s'ouvre à
l'adresse http://127.0.0.1:8766/.

## Relire les descriptions des signes

Les descriptions « Comment faire le signe » sont produites automatiquement par un ordinateur
qui analyse la vidéo : elles peuvent se tromper. Pour les vérifier :

1. ouvrez le site avec « Ouvrir le site.bat », puis allez sur
   http://127.0.0.1:8766/outils/relecture.html ;
2. pour chaque signe : regardez la vidéo (« Le geste seul », au ralenti si besoin),
   corrigez les champs faux, puis **« ✓ Tout est juste »** ou **« ✓ Valider mes corrections »**
   (raccourci : touche <kbd>J</kbd>). Si la description est inutilisable, elle peut être masquée ;
3. c'est enregistré tout seul (`data/relecture-descriptions.json`) et le site est mis à jour :
   la description affiche alors « ✓ Vérifiée ».

Les erreurs signalées par le bouton « Signaler une erreur » des pages de signes apparaissent
en tête de liste, avec un ⚑. (Ils sont gardés dans le navigateur où ils ont été faits ; une fois
le site en ligne, ils pourront aussi arriver sur GitHub.)

## Vérifier que tout marche

Double-cliquez sur **« Vérifier le site.bat »**. Il :

1. reconstruit les descriptions avec la relecture, et met à jour les numéros de version des fichiers dans `index.html`, pour que le
   navigateur recharge toujours la dernière version (`scripts/versionner.py`) ;
2. lance les tests automatiques (`tests/*.test.js`, il faut [Node.js](https://nodejs.org)) :
   révision intelligente, série de jours, mots des leçons présents dans le dictionnaire,
   auteur et licence libre de chaque vidéo… ;
3. propose de vérifier que les 881 vidéos et photos sont toujours en ligne
   (`scripts/verifier_videos.py`, rapport dans `data/verification-videos.txt`).

Après avoir ajouté des vidéos, lancez `python scripts/transcodages.py` : il repère les
versions allégées (480p) préparées par Wikimedia Commons et les écrit dans `js/transcodages.js`.

Pour tester toutes les pages dans le navigateur (environ 1 060 pages, dont la partie ASL, et un quiz complet par
thème) : site ouvert, allez sur http://127.0.0.1:8766/tests/navigateur.html.

## Mise en ligne (GitHub Pages)

**Le site en ligne : https://anaisbzr.github.io/signes-en-main/** (dépôt : https://github.com/AnaisBZR/signes-en-main)

Le site est publié automatiquement par GitHub à chaque `git push` sur la branche `main`
(`.github/workflows/publier.yml`) : les tests passent d'abord, puis seuls `index.html`, `css/`,
`js/`, `fonts/`, `img/`, `sw.js` et `manifest.webmanifest` sont mis en ligne. Si un test échoue, l'ancienne version reste en ligne ; le détail
est dans l'onglet « Actions » du dépôt sur GitHub.

Pour publier une modification : `git add -A`, `git commit -m "…"`, puis `git push`.
Le site en ligne est à jour une à deux minutes plus tard.

## Historique des versions (Git)

Le dossier est suivi par Git : chaque étape importante est enregistrée et peut être annulée.

- voir l'historique : `git log --oneline`
- voir ce qui a changé depuis la dernière étape : `git status` puis `git diff`
- enregistrer une étape : `git add -A` puis `git commit -m "ce que j'ai changé"`
- annuler les modifications d'un fichier pas encore enregistrées : `git restore chemin/du/fichier`

Le dossier `reel2toon/` (projet séparé, plus de 2 Go) n'est pas suivi.

## Organisation

| Dossier | Contenu |
|---|---|
| `index.html`, `css/`, `js/` | le site |
| `fonts/`, `img/` | polices (Fraunces, Inter, licence OFL) et icônes de l'application |
| `sw.js`, `manifest.webmanifest` | fonctionnement hors ligne et installation sur l'écran d'accueil (liste des fichiers tenue par `scripts/versionner.py`) |
| `js/transcodages.js` | vidéos qui ont une version allégée sur Commons, généré par `scripts/transcodages.py` |
| `supabase/` | base des comptes en ligne et mode d'emploi (`supabase/LISEZ-MOI.md`) |
| `js/dictionnaire.js`, `js/alphabet.js` | données générées par `scripts/construire_dictionnaire.py` (ne pas modifier à la main) |
| `js/descriptions.js` | descriptions automatiques des signes, générées par `outils/descriptions.html` puis `scripts/construire_descriptions.py` |
| `outils/relecture.html`, `data/relecture-descriptions.json` | outil de relecture des descriptions, et ses corrections |
| `scripts/serveur.py` | serveur local du site (sert les pages et enregistre la relecture) |
| `tests/` | tests automatiques |
| `animateur-video/`, `studio/` | outils expérimentaux (avatar 3D) |
