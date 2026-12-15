/**
 * Suivi automatique des colis CHRONOPOST dans la fiche produits (Google Sheet).
 * Module ajouté à côté du script FedEx existant, dans le MÊME projet Apps Script.
 *
 * Fonctionnement :
 *  - lit la MÊME colonne de numéros de suivi que FedEx ;
 *  - numéro qui commence par une LETTRE  → Chronopost (ce fichier) ;
 *    numéro qui commence par un CHIFFRE  → FedEx (script existant) ;
 *  - interroge l'API Suivi v2 de La Poste (gratuite, couvre Chronopost) ;
 *  - écrit dans les MÊMES colonnes que FedEx (mêmes libellés, mêmes couleurs)
 *    et remplit une colonne "Transporteur" ;
 *  - garde un historique des changements dans l'onglet "Journal Chronopost" ;
 *  - majTout() lance FedEx PUIS Chronopost, aux mêmes horaires (vers 9h00 et 17h30).
 *
 * Installation : voir 02-guide-installation/README.md
 * Clé API : Paramètres du projet → Propriétés du script → LAPOSTE_OKAPI_KEY
 * (ne JAMAIS écrire la clé dans ce fichier).
 */

// ─── RÉGLAGES À ALIGNER SUR LE SCRIPT FEDEX ────────────────────────────────
const CONFIG_CHRONO = {
  NOM_ONGLET: 'Fiche produits',            // ← nom exact de l'onglet de la fiche
  COL_NUMERO: 'Numéro de suivi',           // ← même colonne que FedEx (titre exact)
  FONCTION_FEDEX: 'majSuivi',              // ← nom de la fonction principale FedEx

  // Titres EXACTS des colonnes de sortie utilisées par FedEx.
  // Si un titre ne correspond pas, le script crée une nouvelle colonne (doublon).
  COLONNES_SORTIE: {
    statut: 'Statut FedEx',
    dernierScan: 'Dernier scan FedEx',     // date/heure du dernier événement
    lieu: 'Lieu du dernier scan',          // l'API La Poste ne donne pas toujours de lieu
    evenement: 'Dernier événement',        // libellé du dernier événement (créée si absente)
    majLe: 'Mis à jour le',
    action: 'Action requise',
    transporteur: 'Transporteur',          // "FedEx" ou "Chronopost" (créée si absente)
  },

  ONGLET_JOURNAL: 'Journal Chronopost',
  HEURES: [{ h: 9, m: 0 }, { h: 17, m: 30 }], // passages communs (± 15 min, limite Google)
  FUSEAU: 'Europe/Paris',
  PAUSE_MS: 300,                            // pause entre deux appels à l'API
  URL_API: 'https://api.laposte.fr/suivi/v2/idships/',
};

// ─── STATUTS (mêmes libellés et couleurs que FedEx : à aligner si besoin) ──
const STATUTS = {
  LIVRE:       { libelle: 'Livré',              couleur: '#55602F', texte: '#FFFFFF' },
  EN_ROUTE:    { libelle: 'En route',           couleur: '#3A4258', texte: '#FFFFFF' },
  DOUANE:      { libelle: 'Bloqué en douane',   couleur: '#9C2F1E', texte: '#FFFFFF' },
  ECHEC:       { libelle: 'Échec de livraison', couleur: '#8A5A12', texte: '#FFFFFF' },
  INTROUVABLE: { libelle: 'Introuvable',        couleur: '#7A8191', texte: '#FFFFFF' },
};

// ─── CORRESPONDANCE CODES LA POSTE → STATUT ────────────────────────────────
// ⚠️ À VÉRIFIER avec testerChronopost() sur de vrais colis : la signification
// exacte de chaque code n'a pas pu être confirmée dans la documentation publique.
// Tout code absent de ce tableau est classé "En route".
const CODES_CHRONO = {
  DI1: { statut: 'LIVRE' },
  DI2: { statut: 'LIVRE' },
  DO1: { statut: 'DOUANE', action: 'Colis en dédouanement : surveiller' },
  DO2: { statut: 'EN_ROUTE' },                                   // sortie de douane (à vérifier)
  DO3: { statut: 'DOUANE', action: 'Retenu en douane : contacter Chronopost' },
  ND1: { statut: 'ECHEC', action: 'Non distribuable : contacter Chronopost' },
  AG1: { statut: 'ECHEC', action: 'En attente de retrait : prévenir le destinataire' },
  RE1: { statut: 'ECHEC', action: "Retour à l'expéditeur : vérifier l'adresse" },
};

// ─── POINT D'ENTRÉE COMMUN ─────────────────────────────────────────────────
/** Lance FedEx puis Chronopost. Si l'un plante, l'autre tourne quand même. */
function majTout() {
  const nomFedex = CONFIG_CHRONO.FONCTION_FEDEX;
  try {
    const fedex = globalThis[nomFedex];
    if (typeof fedex !== 'function') throw new Error('Fonction FedEx introuvable : ' + nomFedex);
    fedex();
  } catch (e) {
    console.error('FedEx : ' + e.message);
  }
  try {
    majChronopost();
  } catch (e) {
    console.error('Chronopost : ' + e.message);
  }
}

// ─── MISE À JOUR CHRONOPOST ────────────────────────────────────────────────
function majChronopost() {
  const cle = PropertiesService.getScriptProperties().getProperty('LAPOSTE_OKAPI_KEY');
  if (!cle) throw new Error('Propriété du script LAPOSTE_OKAPI_KEY manquante.');

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30 * 1000)) throw new Error('Une autre mise à jour est en cours.');

  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(CONFIG_CHRONO.NOM_ONGLET);
    if (!sheet) throw new Error('Onglet introuvable : ' + CONFIG_CHRONO.NOM_ONGLET);

    const nbLignes = sheet.getLastRow() - 1;
    if (nbLignes < 1) return;

    const cols = trouverColonnes_(sheet);
    const plage = (c) => sheet.getRange(2, c + 1, nbLignes, 1);
    const lire = (c) => plage(c).getValues();

    const numeros = lire(cols.numero);
    const statuts = lire(cols.statut);
    const fonds = plage(cols.statut).getBackgrounds();
    const textes = plage(cols.statut).getFontColors();
    const scans = lire(cols.dernierScan);
    const lieux = lire(cols.lieu);
    const evts = lire(cols.evenement);
    const majs = lire(cols.majLe);
    const actions = lire(cols.action);
    const transp = lire(cols.transporteur);

    const journal = [];
    const maintenant = new Date();

    numeros.forEach((r, i) => {
      const num = String(r[0] || '').replace(/\s/g, '').toUpperCase();
      if (!num) return;
      if (!/^[A-Z]/.test(num)) {           // chiffre → FedEx : on note juste le transporteur
        if (!transp[i][0]) transp[i][0] = 'FedEx';
        return;
      }

      const res = suivreColis_(num, cle);
      const s = STATUTS[res.statut];
      const ancien = statuts[i][0];

      statuts[i][0] = s.libelle;
      fonds[i][0] = s.couleur;
      textes[i][0] = s.texte;
      scans[i][0] = res.date || '';
      lieux[i][0] = res.lieu || '';
      evts[i][0] = res.libelle || '';
      majs[i][0] = maintenant;
      actions[i][0] = res.action || '';
      transp[i][0] = 'Chronopost';

      if (ancien !== s.libelle) {
        journal.push([maintenant, num, res.code || '', res.libelle || '', ancien || '—', s.libelle]);
      }
      Utilities.sleep(CONFIG_CHRONO.PAUSE_MS);
    });

    // Écriture en bloc : les lignes FedEx sont réécrites à l'identique.
    plage(cols.statut).setValues(statuts).setBackgrounds(fonds).setFontColors(textes);
    plage(cols.dernierScan).setValues(scans);
    plage(cols.lieu).setValues(lieux);
    plage(cols.evenement).setValues(evts);
    plage(cols.majLe).setValues(majs);
    plage(cols.action).setValues(actions);
    plage(cols.transporteur).setValues(transp);

    if (journal.length) ecrireJournal_(journal);
  } finally {
    lock.releaseLock();
  }
}

// ─── APPEL À L'API LA POSTE ────────────────────────────────────────────────
function suivreColis_(num, cle) {
  const rep = UrlFetchApp.fetch(CONFIG_CHRONO.URL_API + encodeURIComponent(num) + '?lang=fr_FR', {
    method: 'get',
    headers: { 'X-Okapi-Key': cle, Accept: 'application/json' },
    muteHttpExceptions: true,
  });
  const code = rep.getResponseCode();

  if (code === 401 || code === 403) {
    throw new Error('Clé La Poste refusée (HTTP ' + code + ') : vérifier LAPOSTE_OKAPI_KEY.');
  }
  if (code === 404 || code === 400) {
    return { statut: 'INTROUVABLE', action: 'Numéro inconnu de La Poste : vérifier le numéro' };
  }
  if (code >= 500 || code === 429) {
    return { statut: 'EN_ROUTE', action: 'API La Poste indisponible (HTTP ' + code + ') : réessai au prochain passage' };
  }

  let data;
  try {
    data = JSON.parse(rep.getContentText());
  } catch (e) {
    return { statut: 'INTROUVABLE', action: 'Réponse illisible de La Poste' };
  }
  const shipment = data.shipment || {};
  const events = (shipment.event || []).slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const dernier = events[0];
  if (!dernier) return { statut: 'INTROUVABLE', action: 'Aucun événement de suivi' };

  const regle = CODES_CHRONO[dernier.code] || {};
  let statut = regle.statut || 'EN_ROUTE';
  let action = regle.action || '';

  // Filet de sécurité : texte "douane" sans mention de sortie/dédouanement terminé.
  const lib = String(dernier.label || '').toLowerCase();
  if (statut === 'EN_ROUTE' && /douane/.test(lib) && !/(sorti|dédouané|libéré)/.test(lib)) {
    statut = 'DOUANE';
    action = action || 'Mention douane : vérifier le suivi';
  }
  if (shipment.isFinal === true && statut === 'EN_ROUTE') statut = 'LIVRE';

  return {
    statut: statut,
    action: action,
    code: dernier.code,
    libelle: dernier.label,
    date: dernier.date ? new Date(dernier.date) : '',
    lieu: dernier.location || dernier.site || '',  // champ rarement fourni
  };
}

// ─── COLONNES ──────────────────────────────────────────────────────────────────
function trouverColonnes_(sheet) {
  const entetes = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  const idx = (titre, creer) => {
    let i = entetes.indexOf(titre);
    if (i === -1) {
      if (!creer) throw new Error('Colonne introuvable : "' + titre + '" (vérifier CONFIG_CHRONO).');
      sheet.getRange(1, entetes.length + 1).setValue(titre);
      entetes.push(titre);
      i = entetes.length - 1;
      console.warn('Colonne créée : ' + titre);
    }
    return i;
  };
  const c = CONFIG_CHRONO.COLONNES_SORTIE;
  return {
    numero: idx(CONFIG_CHRONO.COL_NUMERO, false),
    statut: idx(c.statut, true),
    dernierScan: idx(c.dernierScan, true),
    lieu: idx(c.lieu, true),
    evenement: idx(c.evenement, true),
    majLe: idx(c.majLe, true),
    action: idx(c.action, true),
    transporteur: idx(c.transporteur, true),
  };
}

function ecrireJournal_(lignes) {
  const ss = SpreadsheetApp.getActive();
  let j = ss.getSheetByName(CONFIG_CHRONO.ONGLET_JOURNAL);
  if (!j) {
    j = ss.insertSheet(CONFIG_CHRONO.ONGLET_JOURNAL);
    j.appendRow(['Date', 'Numéro', 'Code', 'Événement', 'Ancien statut', 'Nouveau statut']);
    j.setFrozenRows(1);
  }
  j.getRange(j.getLastRow() + 1, 1, lignes.length, lignes[0].length).setValues(lignes);
}

// ─── DÉCLENCHEURS ────────────────────────────────────────────────────────────────
/**
 * À lancer UNE SEULE FOIS, depuis le compte qui doit porter l'automatisation
 * (de préférence un compte permanent de l'entreprise, pas celui d'un stagiaire).
 * Supprime les anciens déclencheurs FedEx / Chronopost / majTout, puis crée
 * les deux passages communs.
 */
function installerDeclencheursTout() {
  const aSupprimer = [CONFIG_CHRONO.FONCTION_FEDEX, 'majChronopost', 'majTout'];
  ScriptApp.getProjectTriggers()
    .filter((t) => aSupprimer.indexOf(t.getHandlerFunction()) !== -1)
    .forEach((t) => ScriptApp.deleteTrigger(t));

  CONFIG_CHRONO.HEURES.forEach(({ h, m }) => {
    ScriptApp.newTrigger('majTout')
      .timeBased().atHour(h).nearMinute(m).everyDays(1)
      .inTimezone(CONFIG_CHRONO.FUSEAU)
      .create();
  });
  console.log('Déclencheurs installés : majTout vers ' +
    CONFIG_CHRONO.HEURES.map(({ h, m }) => h + 'h' + String(m).padStart(2, '0')).join(' et '));
}

// ─── TEST ──────────────────────────────────────────────────────────────────────
/** Affiche la réponse brute de La Poste pour un numéro, sans rien écrire dans la fiche. */
function testerChronopost() {
  const NUMERO_TEST = 'XX000000000FR'; // ← remplacer par un vrai numéro Chronopost
  const cle = PropertiesService.getScriptProperties().getProperty('LAPOSTE_OKAPI_KEY');
  if (!cle) throw new Error('Propriété du script LAPOSTE_OKAPI_KEY manquante.');
  const rep = UrlFetchApp.fetch(CONFIG_CHRONO.URL_API + NUMERO_TEST + '?lang=fr_FR', {
    headers: { 'X-Okapi-Key': cle, Accept: 'application/json' },
    muteHttpExceptions: true,
  });
  console.log('HTTP ' + rep.getResponseCode());
  console.log(rep.getContentText());
  console.log('Interprétation : ' + JSON.stringify(suivreColis_(NUMERO_TEST, cle)));
}
