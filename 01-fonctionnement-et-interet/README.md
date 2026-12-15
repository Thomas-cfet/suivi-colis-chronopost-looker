# Fonctionnement et intérêt

## Le problème de départ
La fiche produits (Google Sheet) recense les produits, leurs numéros de série et leurs numéros de suivi. Vérifier à la main le statut de chaque colis sur les sites FedEx et Chronopost est long, répétitif, et on repère tard un colis **bloqué en douane** ou en **échec de livraison**.

## La solution
1. **Automatiser la collecte** : un script interroge les transporteurs et met à jour la fiche tout seul, deux fois par jour.
2. **Centraliser** : FedEx et Chronopost dans la même fiche, les mêmes colonnes, les mêmes statuts et couleurs.
3. **Visualiser** : un tableau de bord Looker Studio montre en un coup d'œil ce qui est livré, en route ou à traiter.

## Architecture

```
                 Google Sheet « Fiche produits »
        ┌──────────────────────────────────────────────┐
        │ Numéro de suivi │ Transporteur │ Statut │ … │
        └──────────▲───────────────────────────▲───────┘
                   │ écrit                     │ lit (connecteur Google Sheets)
   ┌───────────────┴────────────────┐   ┌──────┴────────────────┐
   │  Apps Script (même projet)     │   │  Looker Studio        │
   │  majTout()  9h00 / 17h30       │   │  tableau de bord      │
   │   ├─ script FedEx  (chiffres)  │   │  filtres, graphiques  │
   │   └─ chronopost.gs (lettres)   │   │  partagé à l'équipe   │
   └──────┬──────────────┬──────────┘   └───────────────────────┘
          │              │
     API FedEx     API Suivi v2 La Poste (couvre Chronopost)
```

## Logique du script Chronopost
| Étape | Détail |
|---|---|
| Aiguillage | Le numéro commence par une **lettre** → Chronopost, par un **chiffre** → FedEx. La colonne `Transporteur` est remplie. |
| Appel API | `GET https://api.laposte.fr/suivi/v2/idships/{numéro}` avec l'en-tête `X-Okapi-Key`. |
| Interprétation | Le code du **dernier événement** est traduit en statut via le tableau `CODES_CHRONO` : Livré, En route, Bloqué en douane, Échec de livraison, Introuvable. Un filet de sécurité repère le mot « douane » dans le libellé. |
| Écriture | Mêmes colonnes et couleurs que FedEx, écriture **en bloc**. Les lignes FedEx sont réécrites à l'identique. |
| Historique | Chaque **changement** de statut est ajouté dans l'onglet `Journal Chronopost`. |
| Sécurité | Un **verrou** (`LockService`) empêche deux mises à jour simultanées. Si FedEx plante, Chronopost tourne quand même, et inversement. |
| Planification | `installerDeclencheursTout()` crée deux déclencheurs quotidiens `majTout` (± 15 min, précision imposée par Google). |

## Pourquoi un module séparé plutôt que réécrire le script FedEx ?
Le script FedEx a été **modifié par un collègue** depuis sa version d'origine. Le réécrire aurait risqué d'écraser son travail. Le module Chronopost est donc **un fichier à part** dans le même projet, et ne demande **qu'une ligne** dans le script FedEx (voir [`03-scripts/ligne-a-ajouter-script-fedex.js`](../03-scripts/ligne-a-ajouter-script-fedex.js)).

## Pourquoi Looker Studio pour le tableau de bord ?

| Option | Verdict | Raison |
|---|---|---|
| **Looker Studio** | ✅ Retenu | Gratuit, lit directement le Google Sheet, filtres interactifs, partage avec les comptes de l'équipe, données à jour après chaque passage du script |
| Tableau de bord fait avec Claude | 🟡 | Design sur mesure, mais lié à un abonnement **personnel** : les collègues ne verraient pas les données à jour |
| Graphiques dans le Google Sheet | 🟡 | Aucun outil en plus, mais peu interactif |
| Amplitude | ❌ | Conçu pour des événements d'usage produit, pas pour un tableau de colis |
| Power BI / Tableau | 🟡 | Payants et surdimensionnés pour ce besoin |
| « Looker » (sans Studio) | ❌ | Autre produit Google, payant, pour grandes entreprises |

## Ce que ça apporte
- **Gain de temps** : plus de vérification manuelle colis par colis.
- **Réactivité** : une colonne `Action requise` et un indicateur « À traiter » font remonter douane, échecs et numéros introuvables.
- **Une seule source de vérité** : tout le monde regarde la même fiche et le même tableau de bord.
- **Traçabilité** : `Journal Chronopost` garde l'historique des changements de statut.
- **Évolutif** : un autre transporteur peut s'ajouter sur le même modèle (un fichier, une règle d'aiguillage).

## Limites
- La correspondance **codes La Poste → statuts** est à **valider sur de vrais colis** (`testerChronopost`).
- L'API La Poste ne fournit pas toujours de **lieu** pour un événement.
- Les déclencheurs appartiennent au **compte qui les crée** : si ce compte perd l'accès (fin de stage), l'automatisation s'arrête.
- Apps Script limite chaque exécution à **6 minutes** (voir [`paiement.md`](../02-guide-installation/paiement.md)).
