# Construire le tableau de bord interactif (Looker Studio)

Durée : 20 à 30 minutes. Looker Studio est **gratuit** et se connecte **directement** au Google Sheet. Il n'existe pas de connecteur Looker Studio pour Claude : c'est Looker Studio qui lit la fiche, sans intermédiaire.

> ⚠️ Utilisez **Looker Studio** ([lookerstudio.google.com](https://lookerstudio.google.com)), pas « Looker » tout court, qui est un autre produit Google, payant.

Pas encore d'accès à la vraie fiche ? Importez [`../03-scripts/fiche_demo.csv`](../03-scripts/fiche_demo.csv) (40 colis fictifs) dans un Google Sheet vide (*Fichier → Importer*). Le jour venu, remplacez simplement la source de données.

## 1. Brancher la source de données
1. [lookerstudio.google.com](https://lookerstudio.google.com), avec le compte qui a accès à la fiche → **Créer → Rapport**.
2. Connecteur **Google Sheets** → autoriser l'accès la première fois.
3. Choisir la fiche, puis l'onglet des colis. Garder **« Utiliser la première ligne comme en-têtes »** → **Ajouter**.

## 2. Vérifier les champs
**Ressource → Gérer les sources de données ajoutées → Modifier** :
- `Dernier scan FedEx` et `Mis à jour le` : type **Date et heure**.
- `Numéro de suivi` et `Numéro de série` : type **Texte**, pas *Nombre* (sinon les longs numéros FedEx sont arrondis).
- **Fraîcheur des données** : choisir l'intervalle le plus court proposé, pour reprendre les passages de 9h et 17h30.

## 3. Ajouter les champs calculés
Dans la même fenêtre : **Ajouter un champ**. Formules dans [`../03-scripts/champs-calcules-looker.md`](../03-scripts/champs-calcules-looker.md) : `À traiter`, `Transporteur (calculé)`, `Jours depuis le dernier scan`, `Colis immobile`.

## 4. Construire la page

| Zone | Élément Looker Studio | Réglage |
|---|---|---|
| Bandeau | **Fiches d'évaluation** (*scorecards*) ×4 | Colis suivis (`Record Count`), Livrés, En route, **À traiter** (`SUM(À traiter)`). Pour « Livrés » et « En route », ajouter un filtre sur le statut. |
| Gauche | **Graphique à barres** | Dimension : statut. Métrique : `Record Count`. |
| Droite | **Barres empilées** | Dimension : `Pays d'origine`. Répartition : statut. |
| Milieu | **Graphique à secteurs** ou barres | Dimension : `Transporteur` (FedEx vs Chronopost) |
| Bas | **Tableau** | Produit, N° de série, Numéro de suivi, Transporteur, Statut, Dernier scan, Action requise. Tri : `À traiter` décroissant. |
| Haut | **Commandes de filtre** | Statut, Transporteur, Pays d'origine, **Période** (sur `Dernier scan FedEx`) |
| Coin | **Zone de texte** | « Mis à jour à 9h et 17h30 » + fiche d'évaluation `MAX(Mis à jour le)` |

## 5. Appliquer la direction artistique
Raccourci : **Thème et mise en page → Extraire le thème de l'image**, avec une capture du design de référence. Puis ajuster :

| Élément | Réglage |
|---|---|
| Fond de page | `#ECE9E0` (blanc cassé) |
| Texte principal | `#201F1E` |
| Texte secondaire | `#66625A` |
| Bordures | `#D2CCBF`, 1 px, **rayon des coins à 0** |
| Séparateurs | Filet noir épais en haut de chaque bloc, plutôt que des cartes encadrées |
| Titre | Majuscules, très gras, grande taille, police la plus condensée disponible |
| Texte et données | Sans-serif sobre, ou une police à chasse fixe pour un rendu « fiche technique » |

**Couleurs des statuts, à fixer dans chaque graphique** (*Style → Couleurs par valeur de dimension*), sinon Looker Studio les attribue au hasard :

| Statut | Couleur |
|---|---|
| Livré | `#55602F` |
| En route | `#3A4258` |
| Bloqué en douane | `#9C2F1E` |
| Échec de livraison | `#8A5A12` |
| Introuvable | `#7A8191` |

Ce sont les mêmes couleurs que celles écrites dans la fiche par le script. Le grain « délavé » et certains détails typographiques d'un dashboard codé à la main ne sont pas reproductibles à l'identique dans Looker Studio.

## 6. Partager
1. Bouton **Partager** → adresses de l'équipe, en lecture.
2. **Accès aux données** : soit chaque lecteur a aussi accès à la fiche, soit la source de données utilise les **identifiants du propriétaire** (*Modifier la source → Identifiants des données → Propriétaire*). Avec la 2e option, toute personne qui voit le rapport voit les données : partagez avec soin.
3. Comme pour les déclencheurs, le rapport et la source de données doivent idéalement appartenir à un **compte permanent** de l'entreprise (*transfert de propriété* possible depuis Looker Studio).

Les noms de menus peuvent varier légèrement selon la langue du compte Google.
