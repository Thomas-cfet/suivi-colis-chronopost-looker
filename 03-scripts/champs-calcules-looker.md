# Champs calculés pour Looker Studio

À créer dans **Ressource → Gérer les sources de données ajoutées → Modifier → Ajouter un champ**.

Dans l'éditeur de formule, tapez le début du nom d'un champ et **choisissez-le dans les suggestions** : Looker Studio gère alors lui-même les noms qui contiennent des espaces ou des accents. Si vos titres de colonnes diffèrent, adaptez les noms.

## À traiter (1 = action requise)
Sert aux indicateurs « À traiter » et au tri du tableau.
```
CASE
  WHEN Statut FedEx IN ("Bloqué en douane", "Échec de livraison", "Introuvable") THEN 1
  ELSE 0
END
```
Fiche d'évaluation : métrique `SUM(À traiter)`.

## Transporteur (calculé)
Seulement si la colonne `Transporteur` n'existe pas dans la fiche (le script la crée normalement).
```
CASE
  WHEN REGEXP_MATCH(Numéro de suivi, "^[0-9].*") THEN "FedEx"
  ELSE "Chronopost"
END
```

## Jours depuis le dernier scan
```
DATE_DIFF(TODAY(), Dernier scan FedEx)
```

## Colis immobile (pas de scan depuis plus de 3 jours, non livré)
```
CASE
  WHEN Statut FedEx != "Livré" AND DATE_DIFF(TODAY(), Dernier scan FedEx) > 3 THEN "Oui"
  ELSE "Non"
END
```
À utiliser comme filtre ou mise en forme conditionnelle (fond rouge) dans le tableau.

## Remarques
- Les libellés de statut doivent être **exactement** ceux écrits par les scripts (accents compris).
- Si `Dernier scan FedEx` est reconnu comme *Texte*, `DATE_DIFF` échoue : changez son type en **Date et heure**.
