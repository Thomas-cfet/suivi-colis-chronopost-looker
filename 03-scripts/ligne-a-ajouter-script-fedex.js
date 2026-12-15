// ═══════════════════════════════════════════════════════════════════════════
// SEULE modification à faire dans le script FedEx existant.
// Sans elle, FedEx essaie de suivre les numéros Chronopost et écrit
// « Introuvable » sur leurs lignes.
//
// Où : dans la fonction principale FedEx (majSuivi dans la version d'origine),
// dans la boucle qui parcourt les numéros. Faire Ctrl+F sur :  if (!num) return;
// Quand : AVANT de lancer testerChronopost, majTout ou installerDeclencheursTout.
// ═══════════════════════════════════════════════════════════════════════════

// Le passage doit ressembler à ceci après modification :
      const num = String(r[0] || '').replace(/\s/g, '');
      if (!num) return;
      if (!/^[0-9]/.test(num)) return; // numéro Chronopost : géré par chronopost.gs

// Si « if (!num) return; » est introuvable, le script a été modifié :
// placer la ligne juste après l'endroit où le numéro de suivi est lu,
// avant tout appel à l'API FedEx.
