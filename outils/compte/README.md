# Comptes des lecteurs

Facultatifs. Tant que `firebase:null` dans `config.js`, rien ne s'affiche et rien n'est chargé.

- `compte.js` : connexion, synchronisation, pseudo, classement, confidentialité. `app.js` n'a que des appels (`CPT`).
- `compte-sdk.js` : Firebase réduit à ce qui sert, chargé seulement si le lecteur a un compte ou ouvre une de ces pages.
  Refaire : `npm i firebase@13 esbuild`, puis `npx esbuild sdk.js --bundle --minify --format=iife --target=es2019 --legal-comments=none --outfile=../../compte-sdk.js`,
  et augmenter `?v=` (`sdkFile` dans `compte.js`).
- `firestore.rules` : qui lit et écrit quoi. **Seule protection des données** : tout changement passe par `essais.js`.

## Mise en route (une fois, avec le compte Google du responsable)

1. https://console.firebase.google.com : créer un projet (`shas-en-clair`), sans Google Analytics. Formule gratuite « Spark », sans carte.
2. Authentication > Sign-in method : activer **Google** et **E-mail/Mot de passe**. Settings > Password policy : 8 caractères au moins.
3. Authentication > Settings > Authorized domains : ajouter `nozzen555.github.io`, puis le futur nom de domaine.
4. Firestore Database : créer la base « (default) », mode production, région en Europe (`eur3`). La région ne se change plus ensuite.
   Onglet Règles : coller `firestore.rules`, publier.
5. Paramètres du projet > Vos applications > Web : copier `firebaseConfig` dans `config.js` (`firebase:{…}`). Ces valeurs sont publiques, ce ne sont pas des secrets.
6. `python3 outils/pages.py`, puis publier. Dans l'artefact claude.ai et l'appli Android sans Internet, laisser `firebase:null`.

**Apple** : il faut l'abonnement Apple Developer. Activer Apple dans Authentication, puis `apple:true` dans `config.js`.

Limites gratuites (décembre 2026) : 50 000 lectures et 20 000 écritures par jour, 1 Go, 3 000 personnes connectées par jour.
Au-delà, la synchronisation attend le lendemain ; rien n'est facturé et rien n'est perdu sur l'appareil.

## Fonctionnement

- Chaque appareil garde l'état du dernier échange (`cpt-base`) et compare : son état, cet état commun, celui du compte.
  C'est ce qui permet de transmettre aussi les suppressions. Ne jamais effacer les données locales sans effacer `cpt-base`.
- Nouvelle donnée à synchroniser : l'ajouter à `CARTES` ou `SIMPLES` dans `compte.js` et au contrôle `propre` de `transfert.js`.
- Base : `comptes/{uid}` (pseudo), `comptes/{uid}/etat/e` (progression), `comptes/{uid}/pks/*` (passages), `pseudos/*`,
  `classement/{uid}` (public, sur demande du lecteur), `corrections/*` (public, sans pseudo).
- Le nombre de dapim du classement est déclaré par l'appareil : un tricheur peut le gonfler jusqu'à 2 683. Les corrections retenues, elles,
  viennent de `data/corrections.js` et ne se truquent pas.
- Pseudo déplacé : effacer sa ligne dans `classement` depuis la console Firebase.

## Essais

`npm i firebase-tools@14` ailleurs que dans le dépôt, avec un `firebase.json` qui pointe vers `firestore.rules` (auth 9099, firestore 8085),
puis `firebase emulators:start --project demo-shas --only auth,firestore` et `node outils/compte/essais.js`.
La fenêtre Google elle-même n'est pas couverte : l'essayer à la main sur ordinateur, iPhone et Android après la mise en route.
