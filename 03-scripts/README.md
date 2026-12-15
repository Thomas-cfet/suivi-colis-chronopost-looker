# Scripts à copier-coller

| Fichier | Où le coller | Usage |
|---|---|---|
| [`chronopost.gs`](chronopost.gs) | Apps Script → nouveau fichier `chronopost` | Module Chronopost complet : `majTout`, `majChronopost`, `installerDeclencheursTout`, `testerChronopost` |
| [`ligne-a-ajouter-script-fedex.js`](ligne-a-ajouter-script-fedex.js) | Dans le script **FedEx** existant | La seule ligne à ajouter pour que FedEx ignore les numéros Chronopost |
| [`champs-calcules-looker.md`](champs-calcules-looker.md) | Looker Studio → source de données | Formules : À traiter, Transporteur, Jours depuis le dernier scan, Colis immobile |
| [`fiche_demo.csv`](fiche_demo.csv) | Google Sheet vide → *Fichier → Importer* | 40 colis **fictifs** (FedEx + Chronopost) pour tester le tableau de bord |

## Fonctions de `chronopost.gs`

| Fonction | Quand la lancer |
|---|---|
| `testerChronopost` | D'abord, avec un vrai numéro dans `NUMERO_TEST` : affiche la réponse brute de La Poste sans toucher à la fiche |
| `majTout` | Pour une mise à jour manuelle complète (FedEx puis Chronopost) |
| `majChronopost` | Pour ne mettre à jour que Chronopost |
| `installerDeclencheursTout` | **Une seule fois**, depuis un compte permanent : crée les passages de 9h00 et 17h30 |

## À personnaliser en haut de `chronopost.gs`
- `CONFIG_CHRONO` : onglet, colonnes, nom de la fonction FedEx, horaires.
- `STATUTS` : libellés et couleurs, identiques à ceux du script FedEx.
- `CODES_CHRONO` : correspondance codes La Poste → statut, **à valider** avec `testerChronopost`.

La clé API ne s'écrit **jamais** dans le code : *Paramètres du projet → Propriétés du script → `LAPOSTE_OKAPI_KEY`*.
