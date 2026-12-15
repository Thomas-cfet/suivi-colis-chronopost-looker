# Suivi automatique des colis FedEx + Chronopost (Google Sheet + Looker Studio)

Automatiser la mise à jour d'une **fiche produits Google Sheet** (numéros de série, numéros de suivi, statut de livraison) pour les colis **FedEx et Chronopost**, deux fois par jour, puis l'afficher dans un **tableau de bord interactif Looker Studio** partageable avec l'équipe.

- **FedEx** : script Apps Script existant (API FedEx), non inclus ici.
- **Chronopost** : module `chronopost.gs` ajouté dans le **même** projet Apps Script, via l'**API Suivi v2 de La Poste**.
- **Tableau de bord** : Looker Studio branché directement sur la fiche.

## Contenu du dépôt

| Dossier | Contenu |
|---|---|
| [`01-fonctionnement-et-interet/`](01-fonctionnement-et-interet/) | Architecture, logique FedEx/Chronopost, intérêt du tableau de bord |
| [`02-guide-installation/`](02-guide-installation/) | Installer le script Chronopost, [construire le dashboard Looker Studio](02-guide-installation/looker-studio.md), [coûts et quotas](02-guide-installation/paiement.md) |
| [`03-scripts/`](03-scripts/) | `chronopost.gs`, la ligne à ajouter au script FedEx, champs calculés Looker, données de démo |
| [`04-erreurs/`](04-erreurs/) | Problèmes rencontrés, causes et solutions |

## Le principe en une phrase
Une **seule colonne** de numéros de suivi : un numéro qui commence par un **chiffre** est suivi par FedEx, un numéro qui commence par une **lettre** par Chronopost. Les deux écrivent dans les **mêmes colonnes**, et `majTout()` les lance l'un après l'autre vers **9h00 et 17h30**.

> 🔒 Aucune clé API, aucune donnée réelle et aucun identifiant de fichier dans ce dépôt. Les clés vont uniquement dans les **Propriétés du script** Apps Script. Le fichier `fiche_demo.csv` contient des colis **fictifs**.
