# Coûts, quotas et limites

> Informations **indicatives au 15 décembre 2026**. Vérifiez les pages officielles avant de vous y fier : les quotas et offres changent.

## Qui paie quoi ?

| Brique | Coût | Remarques |
|---|---|---|
| **Google Sheet + Apps Script** | Gratuit | Soumis à des **quotas** (ci-dessous) |
| **API Suivi v2 La Poste** (Chronopost) | Gratuite | Abonnement gratuit sur [developer.laposte.fr](https://developer.laposte.fr) pour obtenir la clé `X-Okapi-Key`. Les quotas dépendent du plan d'abonnement : à vérifier sur le portail. |
| **API FedEx** | Liée au compte FedEx de l'entreprise | Identifiants détenus par l'équipe. Conditions à vérifier auprès de FedEx. |
| **Looker Studio** | Gratuit | Une version **Looker Studio Pro** payante existe (gestion d'équipe), inutile ici. « Looker » sans « Studio » est un produit payant différent. |
| **Claude** | Abonnement personnel | A servi à concevoir les scripts. Rien ne tourne sur Claude en production. |

**Coût total en production : 0 €**, tant que les quotas gratuits suffisent.

## Quotas Apps Script à connaître

| Limite | Compte personnel (gmail.com) | Compte Google Workspace |
|---|---|---|
| Durée d'une exécution | 6 min | 6 min |
| Durée totale des déclencheurs par jour | 90 min | 6 h |
| Appels `UrlFetchApp` (appels API) par jour | 20 000 | 100 000 |
| Déclencheurs par utilisateur et par script | 20 | 20 |

Source : [developers.google.com/apps-script/guides/services/quotas](https://developers.google.com/apps-script/guides/services/quotas). Les quotas sont **par utilisateur**, c'est-à-dire par compte propriétaire des déclencheurs.

**Ordre de grandeur** : avec 100 colis et 2 passages par jour, on fait environ 200 appels par jour, très loin des limites. La contrainte réelle est la **limite de 6 minutes** : avec une pause de 0,3 s par colis et un temps de réponse d'environ 0,5 s, un passage traite largement plusieurs centaines de colis. Au-delà, il faudrait découper le traitement en lots.

## Bonnes pratiques
- **Une clé par usage**, enregistrée dans les **Propriétés du script**, jamais dans le code ni dans un message.
- **Comptes permanents** pour les déclencheurs et le rapport Looker Studio : les quotas et la propriété suivent le compte.
- **Surveiller les exécutions** : Apps Script → *Exécutions* montre les passages en échec. Un e-mail d'échec peut être activé dans les réglages du déclencheur.
