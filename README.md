# Shas en Clair

Le Talmud de Babylone daf par daf, résumé en français. Application web installable (iPhone : Safari › Partager › « Sur l’écran d’accueil »).

- `data/` : un fichier par traité.
- `sw.js` : lecture hors ligne.
- `data/corrections.js` : corrections issues des remarques des lecteurs (voir `outils/CORRECTIONS.md`).
- `daf/`, `sitemap.xml`, `data/index.js`, `data/quiz/` : fabriqués par `python3 outils/pages.py`. **À relancer après tout changement dans `data/` ou `outils/questions/`** (pages Google, aperçus WhatsApp, recherche, questions).
- `outils/questions/<traité>.txt` : questions de fin de daf (`#` daf, `Q` question, `+` bonne réponse, `-` mauvaise, `=` explication).
- À chaque version : augmenter les `?v=` de `index.html` et les mêmes numéros dans `sw.js`.
- `transfert.js`, `demenage.html`, `adresse.json` : garder les données des lecteurs quand le site change d’adresse. Changer d’adresse : `python3 outils/domaine.py nom.com` (lire l’en-tête du fichier).
- `outils/android/` : application Android sans Internet pour téléphones casher (`construire.py`, mode d'emploi en tête du fichier). `casher.js` y retire tout ce qui ouvre ou envoie quelque chose au dehors, sans toucher à `app.js`. La clé de signature reste hors du dépôt.
