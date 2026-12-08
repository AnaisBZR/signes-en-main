// Charge les fichiers du site (écrits pour le navigateur, sans modules) dans un
// « faux navigateur » minimal, pour pouvoir les tester avec Node.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RACINE = path.join(__dirname, "..");
const FICHIERS = ["js/data.js", "js/progress.js", "js/avatar.js", "js/dictionnaire.js", "js/alphabet.js", "js/phrases.js", "js/exercices.js", "js/comprendre.js",
  "js/descriptions.js", "js/page-dictionnaire.js", "js/signalements.js", "js/credits.js", "js/en-ligne.js", "js/pages-info.js", "js/asl-donnees.js"];

function fauxStockage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    clear: () => m.clear()
  };
}

/** Renvoie les objets globaux du site : LSF_DATA, Progression, Dico, ALPHABET, DESCRIPTIONS… */
// (chaque appel recharge tout : chaque test part d'une progression vide)
const CODE = FICHIERS.map(f => fs.readFileSync(path.join(RACINE, f), "utf8")).join("\n;\n")
  + "\n;return { EnLigne, Profils, Avatar, Progression, ProgressionASL, Reglages, Sauvegarde, Records, Dico, directions, normaliserReponse, comparerReponse, distanceMots, aleaGraine, melangerAvec, motsEpelables, phrasesVoisines, EXERCICES, memeSens, distracteurs, reponsesAcceptees, differencesSignes, signesDesLecons, Signalements, CONFIG_SITE, LICENCES, auteursVideos, nomAuteur };";

function chargerSite() {
  const contexte = { localStorage: fauxStockage() };
  contexte.window = contexte;
  const site = new Function("window", "localStorage", CODE)(contexte, contexte.localStorage);
  return { ...site, PHRASES: contexte.PHRASES, REGLES_PHRASES: contexte.REGLES_PHRASES, MINI_LECONS: contexte.MINI_LECONS, LSF_DATA: contexte.LSF_DATA, ALPHABET: contexte.ALPHABET,
    DESCRIPTIONS: contexte.DESCRIPTIONS, DICTIONNAIRE: contexte.DICTIONNAIRE, ASL_DATA: contexte.ASL_DATA, contexte };
}

module.exports = { chargerSite, RACINE };
