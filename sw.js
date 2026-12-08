// Service worker : le site s'ouvre et fonctionne sans connexion (leçons, exercices déjà
// vus, progression…). Seules les vidéos et les photos, hébergées sur Wikimedia Commons,
// demandent Internet : le bandeau « hors ligne » le dit déjà.
//
// Règles :
//  - la page elle-même : réseau d'abord (pour avoir la dernière version), copie en cache
//    pour les jours sans connexion ;
//  - les fichiers versionnés (style.css?v=…, app.js?v=…), polices et icônes : cache
//    d'abord, puisqu'un fichier modifié change d'adresse ;
//  - tout le reste (vidéos, Supabase, autres sites, pages de test) : on ne touche à rien.
//
// VERSION et FICHIERS sont réécrits par scripts/versionner.py : ne pas les modifier à la main.

const VERSION = "36463bd5";
const FICHIERS = [
  "css/style.css?v=ad924b31",
  "js/data.js?v=5a6aa943",
  "js/progress.js?v=ec766c25",
  "js/avatar.js?v=371f1e5d",
  "js/dictionnaire.js?v=caa1ed23",
  "js/alphabet.js?v=194b3d35",
  "js/descriptions.js?v=a6c470cd",
  "js/transcodages.js?v=b52f816a",
  "js/page-dictionnaire.js?v=606494d9",
  "js/signalements.js?v=b8fd5a5e",
  "js/phrases.js?v=d8cfab4e",
  "js/exercices.js?v=403f0197",
  "js/comprendre.js?v=8f681499",
  "js/credits.js?v=fc24330d",
  "js/pages-info.js?v=a09febbf",
  "js/en-ligne.js?v=2e73ee3d",
  "js/compte.js?v=be499261",
  "js/asl-donnees.js?v=b3398374",
  "js/asl.js?v=e70a7635",
  "js/app.js?v=54b6c2d3",
  "manifest.webmanifest",
  "fonts/fraunces-latin.woff2",
  "fonts/inter-latin.woff2",
  "img/icone-180.png",
  "img/icone-192.png",
  "img/icone-512.png",
  "img/icone-masquable-512.png"
];

const PREFIXE = "signes-en-main-";
const CACHE = PREFIXE + VERSION;
const ACCUEIL = new URL("./", self.registration.scope).href;

self.addEventListener("install", ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", ...FICHIERS])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", ev => {
  ev.waitUntil(caches.keys()
    .then(cles => Promise.all(cles.filter(k => k.startsWith(PREFIXE) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/** Fichier du site qu'on garde en cache (et pas une page de test ou un outil). */
function aGarder(url) {
  const chemin = url.href.slice(ACCUEIL.length);
  return /^(css|js)\/[^/]+\.(css|js)\?v=/.test(chemin) || /^(fonts|img)\/[^/]+$/.test(chemin.split("?")[0]) || chemin === "manifest.webmanifest";
}

self.addEventListener("fetch", ev => {
  const r = ev.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (!url.href.startsWith(ACCUEIL)) return; // autre site : vidéos, Supabase…

  // La page d'accueil du site (le reste de la navigation se fait après le #)
  if (r.mode === "navigate" && (url.pathname === new URL(ACCUEIL).pathname || url.href.slice(ACCUEIL.length).split(/[?#]/)[0] === "index.html")) {
    ev.respondWith(fetch(r).then(rep => {
      if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put("./", copie)); }
      return rep;
    }).catch(() => caches.match("./", { cacheName: CACHE }).then(c => c || caches.match("./"))));
    return;
  }

  if (!aGarder(url)) return;
  ev.respondWith(caches.match(r).then(trouve => trouve || fetch(r).then(rep => {
    if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(r, copie)); }
    return rep;
  })));
});
