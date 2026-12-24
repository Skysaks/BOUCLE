# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versions datées.

## [1.1.0] — 2026-12-24

### Ajouté

- **La démonstration s'utilise pour de vrai** : débriefs, sujets, décisions et revues s'enregistrent dans le navigateur (`localStorage`). On peut repartir d'une saison vide, puis revoir l'exemple.
- **Moteur local sans IA** (`11-regles-locales.js`) : lecture du débrief, trois sujets au plus, exercices, réponses de la mémoire qui citent les matchs.
- Banque de 21 exercices : sept thèmes, trois approches chacun.
- Mention « sens à vérifier » quand le moteur ne sait pas trancher entre problème et point fort.
- Tests du moteur, corpus de 36 phrases étiquetées et parcours complet du débrief à l'exercice.
- README en anglais.
- Contrôle d'accessibilité WCAG 2 A et AA (axe-core) après chaque geste des parcours de test.

### Modifié

- Textes d'attente neutres, valables avec ou sans modèle de langage.

## [1.0.0] — 2026-11-25

### Ajouté

- Sources découpées en modules (`src/js`, `src/styles`) et build vers un fichier unique `dist/boucle.html`.
- Polices embarquées (Barlow Condensed, Source Sans 3, IBM Plex Mono) : plus aucune requête réseau.
- Tests d'intégrité (node:test) et parcours de bout en bout bureau et mobile (Playwright), CI GitHub Actions.
- Publication de la démonstration sur GitHub Pages.
- Documentation : architecture, captures, sécurité, contribution.

### Modifié

- En-tête HTML complet (langue, description, couleur de thème, icône).
- Mode démonstration : un seul bandeau explicite au lieu de deux.
