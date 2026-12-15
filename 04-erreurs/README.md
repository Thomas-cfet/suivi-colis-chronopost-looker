# Problèmes rencontrés et solutions

Journal des difficultés rencontrées pendant la mise en place (script Chronopost et tableau de bord Looker Studio). Quand une cause est une hypothèse, c'est indiqué.

## Méthode de diagnostic

```
Le statut Chronopost ne s'affiche pas ?
 1. Apps Script → Exécutions : un passage en rouge ?  → lire le message (erreurs 8 à 11)
 2. testerChronopost : HTTP 200 ?                      → sinon clé ou numéro (erreur 11)
 3. Colonne en double dans la fiche ?                  → titres CONFIG_CHRONO (erreur 7)
 4. Lignes FedEx « Introuvable » sur des numéros à lettres ? → ligne FedEx manquante (erreur 4)
Le dashboard n'est pas à jour ?
 5. Fraîcheur des données, types de champs, droits d'accès (erreurs 15 à 17)
```

---

## A. Accès et organisation

### 1. Pas d'accès à la vraie fiche Google Sheet
- **Problème** : impossible de tester sur les vraies données.
- **Solution** : construire et tester sur une **copie avec des données fictives** (`fiche_demo.csv`), puis brancher la vraie fiche une fois l'accès obtenu. Demander un accès **en modification** à la fiche **et** au projet Apps Script.

### 2. Identifiants API FedEx détenus par un collègue
- **Problème** : les clés FedEx sont sur le compte d'un collègue.
- **Solution** : ne pas se les faire envoyer par message. Le collègue les saisit lui-même dans les **Propriétés du script**, que tout éditeur du projet peut utiliser sans les recopier.

### 3. Script FedEx modifié par un collègue
- **Problème** : impossible de produire une « version finale » unique sans connaître ses modifications.
- **Solution** : **module séparé** (`chronopost.gs`) dans le même projet, réglages regroupés dans `CONFIG_CHRONO`, et **une seule ligne** ajoutée au script FedEx.

## B. Script Chronopost (Apps Script)

### 4. FedEx écrit « Introuvable » sur les colis Chronopost
- **Cause** : une seule colonne de numéros pour les deux transporteurs, donc FedEx tente aussi de suivre les numéros à lettres.
- **Solution** : ajouter `if (!/^[0-9]/.test(num)) return;` juste après `if (!num) return;` dans la fonction principale FedEx.

### 5. « À quel moment ajouter le Java ? »
- **Confusion** : Apps Script utilise du **JavaScript**, pas du Java.
- **Ordre** : la ligne FedEx s'ajoute **juste après avoir collé `chronopost.gs`** et **avant** `testerChronopost`, `majTout` et `installerDeclencheursTout`. Sinon un premier passage écrit « Introuvable » sur les lignes Chronopost.

### 6. « `FONCTION_FEDEX`, ça fait référence à quoi ? » / « Fonction FedEx introuvable »
- **Explication** : c'est le **nom de la fonction principale** du script FedEx, que `majTout` appelle avant Chronopost (`majSuivi` à l'origine).
- **Cause de l'erreur** : la fonction a été renommée par le collègue.
- **Solution** : lire le nom dans *Déclencheurs* (colonne *Fonction*) ou dans la ligne `.addItem('…', 'nomDeLaFonction')`, puis le reporter dans `CONFIG_CHRONO`.

### 7. Colonnes en double dans la fiche
- **Cause** : un titre dans `CONFIG_CHRONO.COLONNES_SORTIE` ne correspond pas **exactement** au titre de la fiche (accent, majuscule, espace en trop). Le script crée alors une nouvelle colonne.
- **Solution** : copier-coller les titres depuis la fiche, supprimer les colonnes créées par erreur, relancer `majTout`.

### 8. Demande d'autorisation « Google n'a pas validé cette application »
- **Cause** : normal pour un script interne qui crée des déclencheurs et appelle des API externes.
- **Solution** : *Examiner les autorisations* → compte → **Paramètres avancés** → **Accéder au projet** → **Autoriser**.

### 9. FedEx tourne deux fois / déclencheurs en double
- **Cause** : les anciens déclencheurs `majSuivi` restent actifs à côté des nouveaux `majTout`.
- **Solution** : lancer `installerDeclencheursTout` **une seule fois**. La fonction supprime les anciens déclencheurs. Vérifier dans *Déclencheurs* qu'il ne reste **que deux** lignes `majTout`.

### 10. Automatisation arrêtée après la fin du stage (risque anticipé)
- **Cause** : les déclencheurs et les quotas appartiennent au **compte qui les a créés**.
- **Solution** : faire lancer `installerDeclencheursTout` par un **compte permanent** de l'entreprise. Même principe pour la propriété du rapport Looker Studio.

### 11. Codes La Poste non confirmés
- **Problème** : la documentation publique ne permettait pas de confirmer le sens exact de chaque code d'événement (par exemple quel code `DO…` signifie « retenu en douane »).
- **Solution** : correspondances regroupées dans `CODES_CHRONO`. `testerChronopost` affiche la **réponse brute** pour comparer avec le site Chronopost et corriger. Un filet de sécurité détecte aussi le mot « douane » dans le libellé.
- **Erreurs associées** : `HTTP 401/403` = clé refusée (vérifier `LAPOSTE_OKAPI_KEY`) ; `HTTP 404/400` = numéro inconnu, statut « Introuvable ».

### 12. Limite de 6 minutes par exécution
- **Risque** : un passage trop long est interrompu par Google.
- **Solution** : sans objet pour quelques centaines de colis. Au-delà, traiter par lots (voir [`paiement.md`](../02-guide-installation/paiement.md)).

## C. Tableau de bord (Looker Studio)

### 13. « C'est connecté » : pas de connecteur Looker Studio pour Claude
- **Confusion** : on pensait que Claude pouvait construire le tableau de bord directement dans Looker Studio.
- **Réalité** : aucun connecteur Looker Studio n'existe pour Claude. C'est **Looker Studio qui se connecte au Google Sheet**, et le tableau de bord se construit à la main en suivant [`looker-studio.md`](../02-guide-installation/looker-studio.md).

### 14. Mauvais outil envisagé : Amplitude, et « Looker » au lieu de « Looker Studio »
- **Amplitude** analyse des événements d'usage d'un produit numérique, pas un tableau de colis : inadapté.
- **Looker** (sans « Studio ») est un produit payant pour grandes entreprises. Il faut **Looker Studio**, gratuit.

### 15. « Je n'aurai pas le design sympa »
- **Problème** : le tableau de bord conçu avec Claude avait un design sur mesure, mais il dépend d'un **abonnement personnel**. Les collègues ne verraient pas les données à jour.
- **Solution** : recréer l'esprit dans Looker Studio avec **Extraire le thème de l'image**, la palette et les réglages de [`looker-studio.md`](../02-guide-installation/looker-studio.md). Le rendu est proche, pas identique.

### 16. Couleurs des statuts aléatoires / champs mal typés
- **Cause** : Looker Studio attribue les couleurs au hasard, et peut lire une date ou un long numéro comme du texte ou un nombre arrondi.
- **Solution** : fixer les couleurs **par valeur de dimension** dans chaque graphique. Typer `Dernier scan FedEx` et `Mis à jour le` en **Date et heure**, et les numéros en **Texte**.

### 17. Les collègues voient un rapport vide
- **Cause** : le rapport est partagé, mais pas la fiche Google Sheet.
- **Solution** : partager aussi la fiche, ou passer la source de données en **identifiants du propriétaire**, en gardant à l'esprit que tout lecteur du rapport voit alors les données.

---

## Sécurité
- Clés API (La Poste, FedEx) **uniquement** dans les Propriétés du script. Jamais dans le code, un e-mail, un chat ou un dépôt Git.
- Aucune donnée réelle (numéros de série, de suivi, clients) dans ce dépôt.
