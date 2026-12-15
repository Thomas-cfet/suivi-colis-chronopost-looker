# Guide d'installation : module Chronopost

Durée : 15 à 20 minutes. Prérequis : accès **en modification** à la fiche produits et au projet Apps Script qui contient déjà le script FedEx.

Le tableau de bord a son propre guide : [`looker-studio.md`](looker-studio.md).

## 1. Obtenir la clé API La Poste (gratuite)
1. Créer un compte sur le portail développeur La Poste : [developer.laposte.fr](https://developer.laposte.fr), de préférence avec une **adresse de l'entreprise**.
2. S'abonner à l'API **« Suivi v2 »** et récupérer la clé **`X-Okapi-Key`**.
3. Ne **jamais** envoyer cette clé par e-mail, message ou chat : elle va uniquement dans les propriétés du script (étape 4).

## 2. Ajouter le fichier `chronopost`
1. Ouvrir la fiche → **Extensions → Apps Script**.
2. **Fichiers → + → Script**, le nommer `chronopost`.
3. Coller tout le contenu de [`../03-scripts/chronopost.gs`](../03-scripts/chronopost.gs), puis **Ctrl+S**.

## 3. Ajouter la ligne dans le script FedEx (avant de lancer quoi que ce soit)
1. Ouvrir le fichier **FedEx** (pas `chronopost`).
2. **Ctrl+F** → `if (!num) return;`
3. Ajouter juste en dessous :

```javascript
if (!/^[0-9]/.test(num)) return; // numéro Chronopost : géré par chronopost.gs
```

4. **Ctrl+S**. Détail et cas particuliers : [`../03-scripts/ligne-a-ajouter-script-fedex.js`](../03-scripts/ligne-a-ajouter-script-fedex.js).

> Apps Script, c'est du **JavaScript**, pas du Java, malgré le nom.

## 4. Enregistrer la clé
**Paramètres du projet** (roue dentée) → **Propriétés du script** → **Ajouter** :
- Propriété : `LAPOSTE_OKAPI_KEY`
- Valeur : la clé La Poste

## 5. Aligner `CONFIG_CHRONO` sur le script FedEx
En haut de `chronopost.gs`, vérifier que les titres correspondent **exactement** à ceux de la fiche et du script FedEx (accents, majuscules et espaces compris) :

| Réglage | À mettre |
|---|---|
| `NOM_ONGLET` | Nom de l'onglet de la fiche |
| `COL_NUMERO` | Titre de la colonne des numéros de suivi (la même que FedEx) |
| `COLONNES_SORTIE` | Titres des colonnes de statut, dernier scan, lieu, mise à jour, action |
| `FONCTION_FEDEX` | Nom de la fonction principale FedEx (`majSuivi` à l'origine) |

**Trouver `FONCTION_FEDEX`** : icône réveil (*Déclencheurs*) → colonne *Fonction* des déclencheurs existants. Ou, dans le script FedEx, la ligne du menu `.addItem('…', 'majSuivi')`.

**Aligner aussi les libellés** de `STATUTS` (« Livré », « En route »…) sur ceux que FedEx écrit, sinon le tableau de bord comptera deux statuts différents pour la même situation.

## 6. Tester, puis lancer
Dans la liste déroulante des fonctions, en haut de l'éditeur, puis **Exécuter** :

1. **`testerChronopost`**, après avoir remplacé `NUMERO_TEST` par un vrai numéro Chronopost. Le journal d'exécution affiche la réponse brute de La Poste et son interprétation. Comparer avec le site Chronopost et **corriger `CODES_CHRONO`** si un code est mal classé.
2. **`majTout`** une fois. Vérifier la fiche : lignes Chronopost remplies, lignes FedEx inchangées, pas de colonne en double.
3. **`installerDeclencheursTout`** **une seule fois**.

À la première exécution, Google demande une autorisation : **Examiner les autorisations** → choisir le compte → **Paramètres avancés** → **Accéder au projet** → **Autoriser**.

## 7. Vérifier les déclencheurs
Icône réveil (*Déclencheurs*) : il doit y avoir **exactement deux lignes** `majTout`, « Basé sur le temps », « Tous les jours », vers 9h et vers 17h. Plus aucun `majSuivi` ni `majChronopost`. Supprimer à la main les doublons (menu ⋮ → *Supprimer le déclencheur*).

> ⚠️ **Les déclencheurs appartiennent au compte qui lance `installerDeclencheursTout`.** Faites-le depuis un compte **permanent** de l'entreprise, pas depuis le compte d'un stagiaire : sinon l'automatisation s'arrête quand l'accès est retiré.

## Ordre complet (récapitulatif)
1. Clé La Poste → 2. fichier `chronopost` → 3. ligne FedEx → 4. propriété `LAPOSTE_OKAPI_KEY` → 5. `CONFIG_CHRONO` → 6. `testerChronopost` → `majTout` → `installerDeclencheursTout` → 7. vérifier les déclencheurs.
