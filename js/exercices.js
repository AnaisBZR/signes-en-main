// Page « S'entraîner » : exercices variés, records et défi du jour.
//
//  - Sprint vrai ou faux (minuté ou non) - Jeu des paires (vidéo ↔ mot)
//  - Écrire le mot                     - Épeler avec les doigts (+ « Épeler mon prénom »)
//  - Comprendre une phrase             - Construire une phrase (ordre de la LSF)
//  - Défi du jour : 10 questions variées, les mêmes toute la journée
//
// Ce fichier est chargé avant app.js : il n'utilise les outils d'app.js (echapper, THEMES,
// htmlVideo…) qu'à l'intérieur de fonctions, appelées une fois toute la page chargée.

const EXERCICES = [
  { id: "sprint", nom: "Sprint vrai ou faux", icone: "chrono", desc: "La vidéo montre-t-elle bien ce mot ? En 30 s, 60 s, 2 min ou sans limite de temps.", record: v => `${v} bonne${v > 1 ? "s" : ""} réponse${v > 1 ? "s" : ""}` },
  { id: "paires", nom: "Jeu des paires", icone: "paires", desc: "Retournez les cartes et associez chaque vidéo à son mot, en un minimum de coups.", record: v => `${v} coups` },
  { id: "ecrire", nom: "Écrire le mot", icone: "crayon", desc: "Regardez le signe et tapez le mot. Le plus efficace pour retenir durablement.", record: v => `${v} / 10` },
  { id: "epeler", nom: "Épeler avec les doigts", icone: "alphabet", desc: "Retrouvez, dans l'ordre, les lettres de l'alphabet dactylologique qui forment un mot.", record: v => `${v} / 5 sans faute`, sansFiltre: true },
  { id: "lire", nom: "Lire l'alphabet épelé", icone: "alphabet", desc: "Un mot défile lettre par lettre, de plus en plus vite, ou à votre rythme : lisez-le.", record: v => `${v} / 8`, sansFiltre: true },
  { id: "comprendre", nom: "Comprendre une phrase", icone: "bulle", desc: "Plusieurs signes à la suite : que veut dire la phrase ?", record: v => `${v} / 8`, sansFiltre: true },
  { id: "construire", nom: "Construire une phrase", icone: "blocs", desc: "Remettez les signes dans l'ordre de la LSF : quand, où, qui, quoi.", record: v => `${v} / 8`, sansFiltre: true }
];
const exercice = id => EXERCICES.find(x => x.id === id);

// ---------------------------------------------------------------------
// Outils (sans affichage : testés dans tests/exercices.test.js)
// ---------------------------------------------------------------------

/** Réponse tapée -> forme comparable : minuscules, sans accents, ponctuation ni parenthèses. */
function normaliserReponse(s) {
  return String(s).toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[’`]/g, "'")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[?!.,;:«»"]/g, " ")
    .replace(/\s*([-'])\s*/g, "$1")
    .replace(/\s+/g, " ").trim();
}

/** Nombre de lettres à changer pour passer d'un mot à l'autre (distance de Levenshtein). */
function distanceMots(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return d[b.length];
}

/**
 * Autres réponses acceptées pour un signe (clé : le mot écrit comme normaliserReponse le rend).
 * Seulement des mots qui ont exactement le même sens que le signe montré : formes au féminin,
 * abréviations, mots que le même signe traduit aussi. Jamais une simple idée proche.
 */
const AUTRES_REPONSES = {
  "maman": ["mère"], "papa": ["père"],
  "moi": ["je"], "toi": ["tu"],
  "s'il vous plait": ["s'il te plaît", "svp", "stp"],
  "fatigue": ["fatiguée"], "content": ["contente"], "fier": ["fière"], "gentil": ["gentille"],
  "mechant": ["méchante"], "sourd": ["sourde"], "entendant": ["entendante"], "cousin": ["cousine"]
};
const reponsesAcceptees = mot => [mot, ...(AUTRES_REPONSES[normaliserReponse(mot)] || [])];

/** Forme de comparaison : sans article au début, sans espaces ni traits d'union (« week end » = « week-end »). */
const formeComparable = s => normaliserReponse(s)
  .replace(/^(?:le|la|les|un|une|des|du|de la) /, "").replace(/^[ld]'/, "")
  .replace(/[\s-]/g, "");

/** « exact », « presque » (une faute de frappe) ou « faux ». attendu : un mot, ou la liste des réponses acceptées. */
function comparerReponse(tape, attendu) {
  const a = formeComparable(tape);
  if (!a) return "faux";
  let verdict = "faux";
  for (const m of Array.isArray(attendu) ? attendu : reponsesAcceptees(attendu)) {
    const b = formeComparable(m);
    if (a === b) return "exact";
    const tolerance = b.length >= 8 ? 2 : b.length >= 4 ? 1 : 0;
    if (distanceMots(a, b) <= tolerance) verdict = "presque";
  }
  return verdict;
}

/**
 * Deux entrées qui veulent dire la même chose (réponses acceptées communes) ou qui montrent
 * la même vidéo : l'une ne doit jamais servir de mauvaise réponse pour l'autre.
 */
function memeSens(x, y) {
  if (x === y) return true;
  const fx = new Set(reponsesAcceptees(x.mot).map(formeComparable));
  if (reponsesAcceptees(y.mot).some(m => fx.has(formeComparable(m)))) return true;
  const vx = new Set(x.videos.map(v => v.url));
  return y.videos.some(v => vx.has(v.url));
}
/** n mauvaises réponses pour e, tirées dans pool (jamais un synonyme ni la même vidéo). */
const distracteurs = (e, pool, n = 3) => melangerAvec(pool.filter(x => !memeSens(x, e)), Math.random).slice(0, n);

/** Hasard « avec graine » : la même graine donne toujours la même suite (défi du jour). */
function aleaGraine(texte) {
  let h = 1779033703 ^ texte.length;
  for (const c of texte) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
const melangerAvec = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Mots qu'on peut épeler avec l'alphabet (lettres seulement, 3 à 8). */
const motsEpelables = mots => [...new Set(mots.filter(m => /^[A-Za-zÀ-ÿ]{3,8}$/.test(m)))];

/** Phrases « voisines » (pour les mauvaises réponses) : même structure de préférence. */
function phrasesVoisines(p, toutes, n, rnd = Math.random) {
  const autres = toutes.filter(x => x !== p);
  const proches = melangerAvec(autres.filter(x => x.roles.join() === p.roles.join()), rnd);
  const reste = melangerAvec(autres.filter(x => !proches.includes(x)), rnd);
  return [...proches, ...reste].slice(0, n);
}

// ---------------------------------------------------------------------
// Arrêt propre quand on quitte un exercice (minuteurs, touches du clavier)
// ---------------------------------------------------------------------
let nettoyagesExo = [];
function arreterExercice() {
  nettoyagesExo.forEach(f => { try { f(); } catch { /* déjà arrêté */ } });
  nettoyagesExo = [];
}
// Numéro de la page affichée : change à chaque navigation (route), pour qu'un exercice
// qu'on a quitté ne continue pas en arrière-plan.
let pageCourante = 0;
function quitterPage() { arreterExercice(); pageCourante++; enReprise = false; }
const surNettoyage = f => nettoyagesExo.push(f);
const attendreMs = ms => new Promise(r => { const t = setTimeout(r, ms); surNettoyage(() => clearTimeout(t)); });
/** Une page d'exercice est encore affichée tant que son élément racine est dans la page. */
const toujoursLa = el => document.body.contains(el);

// ---------------------------------------------------------------------
// Signes utilisés selon le filtre choisi sur la page « S'entraîner »
// ---------------------------------------------------------------------
let filtreEntrainement = "tout";
function signesPour(filtre) {
  if (filtre === "vus") {
    const cartes = Progression.lire().cartes;
    const vus = TOUS_LES_SIGNES.filter(e => cartes[e.k]);
    if (vus.length >= 6) return vus;
  }
  const t = theme(filtre);
  return t ? t.entrees : TOUS_LES_SIGNES;
}
const nomFiltre = f => f === "vus" ? "signes déjà vus" : theme(f)?.titre || "tous les thèmes";

// ---------------------------------------------------------------------
// Page « S'entraîner »
// ---------------------------------------------------------------------
function pageEntrainement(exo, filtre) {
  if (filtre) filtreEntrainement = decodeURIComponent(filtre);
  const lancer = {
    sprint: exoSprint, paires: exoPaires, ecrire: exoEcrire, epeler: exoEpeler,
    comprendre: exoComprendre, construire: exoConstruire, defi: exoDefi, prenom: exoPrenom, lire: exoLire
  }[exo];
  if (lancer) return lancer(filtreEntrainement);
  if (exo) return page404();

  const nbVus = Object.keys(Progression.lire().cartes).length;
  const filtres = [["tout", "Tous les thèmes"], ...(nbVus >= 6 ? [["vus", `Déjà vus (${nbVus})`]] : []), ...THEMES.map(t => [t.id, t.titre])];
  if (!filtres.some(([id]) => id === filtreEntrainement)) filtreEntrainement = "tout";
  const defi = Records.defiDuJour();
  app.innerHTML = `
    <h1>S'entraîner</h1>
    <p class="hero-sous">Des exercices variés pour retenir les signes : chaque réponse compte aussi pour vos révisions.</p>
    <a class="defi-carte ${defi != null ? "fait" : ""}" href="#/entrainement/defi">
      <span class="carte-icone">${icone("cible")}</span>
      <span class="defi-texte">
        <span class="surtitre">Défi du jour</span>
        <strong>${defi != null ? `Réussi : ${defi} / 10` : "10 questions variées, les mêmes toute la journée"}</strong>
        <span class="petit">${defi != null ? "Vous pouvez le refaire pour améliorer votre score." : "Vidéos, mots, phrases : un peu de tout."} · ${Records.nbDefis()} défi(s) relevé(s)</span>
      </span>
      <span class="btn">${defi != null ? "Refaire" : "Relever le défi"}</span>
    </a>
    <h2>Avec quels signes ?</h2>
    <div class="puces filtres-exo" role="group" aria-label="Choisir les signes des exercices">
      ${filtres.map(([id, nom]) => `<button class="puce ${id === filtreEntrainement ? "actif" : ""}" data-f="${echapper(id)}" aria-pressed="${id === filtreEntrainement}">${echapper(nom)}</button>`).join("")}
    </div>
    <div class="grille-exos">
      ${EXERCICES.map(x => {
        const r = Records.meilleur(x.id);
        return `
        <a class="exo-carte" href="#/entrainement/${x.id}/${encodeURIComponent(filtreEntrainement)}" data-exo="${x.id}">
          <span class="carte-icone">${icone(x.icone)}</span>
          <span class="carte-titre">${x.nom}</span>
          <span class="petit">${x.desc}</span>
          <span class="exo-pied">
            <span class="record">${r != null ? `${icone("etoile")} Record : ${x.record(r)}` : "Pas encore de record"}</span>
            ${x.sansFiltre ? `<span class="petit">tous les signes</span>` : ""}
          </span>
        </a>`;
      }).join("")}
    </div>
    <h2>Aussi</h2>
    <div class="liens-exos">
      <a href="#/lecons">Quiz par thème</a>
      <a href="#/alphabet/quiz">Quiz des lettres</a>
      <a href="#/alphabet/epeler">Lire un mot épelé</a>
      <a href="#/entrainement/prenom">Épeler mon prénom</a>
    </div>`;
  app.querySelectorAll(".filtres-exo .puce").forEach(b => (b.onclick = () => { filtreEntrainement = b.dataset.f; pageEntrainement(); }));
}

// ---------------------------------------------------------------------
// Briques communes
// ---------------------------------------------------------------------
function enteteExo(titre, n, total, retour = "#/entrainement", surtitre = "S'entraîner") {
  return `
    <div class="quiz-tete">
      <a class="quitter" href="${retour}" title="Quitter l'exercice" aria-label="Quitter l'exercice">×</a>
      <div class="progression-quiz"><span style="width:${(100 * n) / total}%"></span></div>
      <span class="quiz-compte">${Math.min(n + 1, total)} / ${total}</span>
    </div>
    <span class="surtitre">${echapper(surtitre)} · ${echapper(titre)}</span>`;
}

/** Bandeau de réponse en bas de l'écran ; se résout quand on clique « Continuer ».
 *  Trois indices à la fois : la couleur, le symbole (✓ ou ✗) et le texte. */
function bandeauReponse(juste, html, libelle = "Continuer") {
  return new Promise(ok => {
    const b = document.getElementById("retour-quiz");
    b.className = juste ? "ok" : "ko";
    b.innerHTML = `<p class="${juste ? "msg-ok" : "msg-ko"}"><span class="symbole-retour" aria-hidden="true">${juste ? "✓" : "✗"}</span> ${html}</p><button class="btn ${juste ? "btn-ok" : "btn-ko"}" id="suivant">${libelle}</button>`;
    const s = document.getElementById("suivant");
    s.focus();
    s.onclick = () => ok();
  });
}

/** « demain », « dans 3 jours » ou « le 12 décembre ». */
function quandFr(jour) {
  const n = Math.round((new Date(jour + "T12:00:00") - new Date(Progression.jour() + "T12:00:00")) / 864e5);
  return n <= 0 ? "aujourd'hui" : n === 1 ? "demain" : n <= 30 ? `dans ${n} jours`
    : `le ${new Date(jour + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`;
}

/** Petite image fixe d'une vidéo de Commons (Commons la fabrique : on ne télécharge pas la vidéo). */
function vignetteVideo(v) {
  const m = v.url.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/(\w\/\w\w\/([^/?#]+))$/);
  return m ? `${m[1]}/thumb/${m[2]}/250px--${m[3]}.jpg` : "";
}

/** Anneau de score : il se remplit une fois (350 ms), ou s'affiche plein si les animations sont réduites. */
function htmlAnneau(part) {
  const r = 52, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, part));
  return `<svg class="anneau" viewBox="0 0 120 120" aria-hidden="true">
    <circle class="anneau-fond" cx="60" cy="60" r="${r}"/>
    <circle class="anneau-plein" cx="60" cy="60" r="${r}" style="--plein:${(c * (1 - p)).toFixed(1)};--vide:${c.toFixed(1)}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - p)).toFixed(1)}"/>
  </svg>`;
}

/**
 * Écran de fin commun : score, record, et bilan des signes travaillés (combien, lesquels sont
 * à revoir, quand ils reviendront). signes : les signes de la séance (facultatif).
 */
function finExo({ titre, score, total, recordId, valeurRecord = score, rejouer, aRevoir = [], bravo, signes = [],
  retour = "#/entrainement", surtitre = "S'entraîner", libelleRetour = "Autres exercices" }) {
  const nouveau = recordId ? Records.noter(recordId, valeurRecord) : false;
  const meilleur = recordId ? Records.meilleur(recordId) : null;
  const x = exercice(recordId);
  const uniques = [...new Map(signes.map(e => [e.k, e])).values()];
  const rates = new Set(aRevoir.map(e => e.k));
  const prochaine = uniques.length ? Progression.prochaineRevision(uniques.map(e => e.k)) : null;
  app.innerHTML = `
    <div class="quiz-fin">
      <span class="surtitre">${echapper(surtitre)} · ${echapper(titre)}</span>
      <h1>${bravo || (score === total ? "Parfait !" : score >= total / 2 ? "Bien joué !" : "Continuez, ça vient !")}</h1>
      <div class="score-carte ${total ? "avec-anneau" : ""}">
        ${total ? `<div class="anneau-score">${htmlAnneau(score / total)}<p class="score">${score}<span> / ${total}</span></p></div>
          <span class="visuellement-cache">${score} bonne${score > 1 ? "s" : ""} réponse${score > 1 ? "s" : ""} sur ${total}.</span>`
          : `<p class="score">${score}</p>`}
        <span class="petit">${nouveau ? "Nouveau record !" : meilleur != null && x ? `Record : ${x.record(meilleur)}` : ""}</span>
      </div>
      ${uniques.length ? `
        <div class="bilan-seance">
          <p class="bilan-chiffre"><strong>${uniques.length}</strong> signe${uniques.length > 1 ? "s" : ""} travaillé${uniques.length > 1 ? "s" : ""}${rates.size
            ? `, dont <strong class="a-revoir-n">${rates.size}</strong> à revoir` : ""}</p>
          <p class="petit">${rates.size ? "Les signes à revoir reviennent dès aujourd'hui dans « Réviser ». " : ""}${prochaine
            ? `Prochaine révision des autres : ${quandFr(prochaine.date)} (${prochaine.n} signe${prochaine.n > 1 ? "s" : ""}).` : ""}</p>
          <ul class="vignettes">${uniques.map(e => {
            const img = vignetteVideo(e.videos[0]);
            return `<li><a class="vignette ${rates.has(e.k) ? "vignette-a-revoir" : ""}" href="#/mot/${encodeURIComponent(e.k)}">
              ${img ? `<img src="${echapper(img)}" alt="" loading="lazy" decoding="async" width="250" height="141">` : ""}
              <span>${rates.has(e.k) ? `<span class="symbole-retour" aria-hidden="true">✗</span> ` : ""}${echapper(e.mot)}${rates.has(e.k) ? '<span class="visuellement-cache"> (à revoir)</span>' : ""}</span></a></li>`;
          }).join("")}</ul>
        </div>` : aRevoir.length ? `
        <div class="a-revoir">
          <strong>À revoir</strong>
          <div class="puces">${[...new Map(aRevoir.map(e => [e.k, e])).values()].map(e => `<a class="puce" href="#/mot/${encodeURIComponent(e.k)}">${echapper(e.mot)}</a>`).join("")}</div>
        </div>` : ""}
      <div class="hero-actions">
        <button class="btn" id="rejouer">Recommencer</button>
        <a class="btn btn-second" href="${retour}">${echapper(libelleRetour)}</a>
      </div>
    </div>`;
  document.getElementById("rejouer").onclick = rejouer;
  if (nouveau) app.querySelector(".score-carte").classList.add("record-battu");
}

// --- Revoir ses erreurs : en fin de série, les signes ratés reviennent jusqu'à deux bonnes
// réponses. Ces réponses-là ne changent pas les boîtes de révision (le signe raté y est déjà
// revenu en boîte 1) : sinon, deux réussites d'affilée le feraient passer pour « appris ».
let enReprise = false;
const noterReponse = (k, juste) => (enReprise ? null : Progression.repondre(k, juste));
const quandRevoir = c => !c ? "" : `<span class="petit">Prochaine révision de ce signe : ${c.boite === 1 && c.prochaine <= Progression.jour() ? "aujourd'hui" : quandFr(c.prochaine)}.</span>`;

// --- Retour explicatif après une erreur : les deux signes côte à côte, au ralenti, et ce qui
// les distingue d'après les descriptions (js/descriptions.js).
const PARAMETRES_SIGNE = [["mains", "Mains"], ["forme", "Forme de la main"], ["emplacement", "Emplacement"], ["mouvement", "Mouvement"], ["visage", "Visage"]];
function valeurParametre(d, p) {
  if (p === "forme") return d.verifiee || (d.taillePx >= 45 && d.formeSure >= 0.6) ? d.forme : null; // forme peu sûre : on ne compare pas
  if (p === "visage") return d.visage?.length ? d.visage.join(", ") : "pas d'expression particulière";
  if (p === "mouvement" && /immobile/.test(d.mouvement || "")) return "main presque immobile";
  return d[p] || null;
}
/** Paramètres qui diffèrent entre deux signes (null si l'un des deux n'a pas de description). */
function differencesSignes(e, w) {
  const de = (window.DESCRIPTIONS || {})[e.k], dw = (window.DESCRIPTIONS || {})[w.k];
  if (!de || !dw || de.erreur || dw.erreur) return null;
  return PARAMETRES_SIGNE.map(([p, nom]) => ({ nom, a: valeurParametre(de, p), b: valeurParametre(dw, p), verifiee: de.verifiee && dw.verifiee }))
    .filter(x => x.a && x.b && x.a !== x.b);
}
/** Vidéo d'un signe pour la comparaison : celle que la description a analysée, si possible. */
const videoDecrite = e => e.videos.find(v => v.url === (window.DESCRIPTIONS || {})[e.k]?.video) || e.videos[0];

function afficherComparaison(e, w) {
  const zone = document.getElementById("explication");
  if (!zone || !w || w === e) return false;
  const diffs = differencesSignes(e, w);
  const anime = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const fig = (x, legende) => `
    <figure>
      <video muted loop playsinline ${anime ? "autoplay" : "controls"} preload="auto" aria-label="Vidéo du signe « ${echapper(x.mot)} », au ralenti">${sourcesVideo(videoDecrite(x).url)}</video>
      <figcaption>${legende}</figcaption>
    </figure>`;
  zone.innerHTML = `
    <section class="comparaison" aria-labelledby="titre-comparaison">
      <h2 id="titre-comparaison">Comparez les deux signes <span class="petit">(au ralenti)</span></h2>
      <div class="comparaison-videos">
        ${fig(e, `<span class="symbole-retour ok" aria-hidden="true">✓</span> <strong>${echapper(e.mot)}</strong> <span class="petit">la bonne réponse</span>`)}
        ${fig(w, `<span class="symbole-retour ko" aria-hidden="true">✗</span> <strong>${echapper(w.mot)}</strong> <span class="petit">votre réponse</span>`)}
      </div>
      ${diffs?.length ? `
        <p class="petit">Ce qui change, d'après les descriptions${diffs.every(d => d.verifiee) ? "" : " (automatiques : la vidéo fait foi)"} :</p>
        <dl class="differences">${diffs.map(d => `<div><dt>${d.nom}</dt><dd><strong>${echapper(e.mot)}</strong> : ${directions(echapper(d.a))}<br><strong>${echapper(w.mot)}</strong> : ${directions(echapper(d.b))}</dd></div>`).join("")}</dl>`
      : `<p class="petit">Regardez la forme de la main, son emplacement, son mouvement et l'expression du visage : c'est là que deux signes se distinguent.</p>`}
    </section>`;
  zone.querySelectorAll("video").forEach(v => { v.defaultPlaybackRate = v.playbackRate = 0.5; });
  return true;
}

// --- Questions réutilisables (exercices, quiz et défi du jour). Chacune se résout avec true/false.

function qVideoMot(e, pool, entete) {
  const choix = melanger([e, ...distracteurs(e, pool)]);
  app.innerHTML = `${entete}
    <p class="consigne">Quel mot est signé ?</p>
    <div class="quiz"><div id="zone-video"></div>
      <div class="choix">${choix.map(c => `<button class="btn-choix" data-k="${echapper(c.k)}">${echapper(c.mot)}</button>`).join("")}</div></div>
    <div id="explication"></div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  const zone = document.getElementById("zone-video");
  zone.innerHTML = htmlVideo(auHasard(e.videos), { label: "Vidéo du signe à deviner", entree: e });
  brancherVitesses(zone);
  return reponseParBoutons(e, choix);
}

function qMotVideo(e, pool, entete) {
  const choix = melanger([e, ...distracteurs(e, pool)]);
  app.innerHTML = `${entete}
    <p class="consigne">Quelle vidéo montre « <strong>${echapper(e.mot)}</strong> » ?</p>
    <div class="choix-videos">${choix.map((c, i) => `<button class="choix-video" data-k="${echapper(c.k)}" aria-label="Vidéo ${i + 1}">${miniVideo(auHasard(c.videos))}</button>`).join("")}</div>
    <div id="explication"></div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  return reponseParBoutons(e, choix);
}

function reponseParBoutons(e, choix = []) {
  return new Promise(ok => {
    app.querySelectorAll("[data-k]").forEach(b => (b.onclick = async () => {
      const juste = b.dataset.k === e.k;
      const carte = noterReponse(e.k, juste); majCompteurs();
      app.querySelectorAll("[data-k]").forEach(x => {
        x.disabled = true;
        if (x.dataset.k === e.k) x.classList.add("juste"); else if (x === b) x.classList.add("faux");
      });
      const compare = !juste && afficherComparaison(e, choix.find(c => c.k === b.dataset.k));
      await bandeauReponse(juste, (juste ? "Bravo !" : `Pas tout à fait : c'était « ${echapper(e.mot)} ».${compare ? " Comparez les deux signes ci-dessus." : ""}`) + quandRevoir(carte));
      ok(juste);
    }));
  });
}

function qVraiFaux(e, pool, entete) {
  const vrai = Math.random() < .5;
  const mot = vrai ? e : auHasard(distracteurs(e, pool, 6));
  app.innerHTML = `${entete}
    <p class="consigne">Cette vidéo montre-t-elle « <strong>${echapper(mot.mot)}</strong> » ?</p>
    <div class="quiz"><div id="zone-video"></div>
      <div class="choix vrai-faux"><button class="btn-choix" data-r="faux">Faux</button><button class="btn-choix" data-r="vrai">Vrai</button></div></div>
    <div id="explication"></div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  const zone = document.getElementById("zone-video");
  zone.innerHTML = htmlVideo(auHasard(e.videos), { label: "Vidéo d'un signe", entree: e });
  brancherVitesses(zone);
  return new Promise(ok => {
    app.querySelectorAll("[data-r]").forEach(b => (b.onclick = async () => {
      const juste = (b.dataset.r === "vrai") === vrai;
      const carte = vrai ? noterReponse(e.k, juste) : null;
      if (!vrai) Progression.activite();
      majCompteurs();
      app.querySelectorAll("[data-r]").forEach(x => { x.disabled = true; if ((x.dataset.r === "vrai") === vrai) x.classList.add("juste"); else x.classList.add("faux"); });
      const compare = !juste && !vrai && afficherComparaison(e, mot);
      await bandeauReponse(juste, (juste ? "Bravo ! " : "Raté : ") + (vrai ? `c'est bien « ${echapper(e.mot)} ».` : `c'était « ${echapper(e.mot)} », pas « ${echapper(mot.mot)} ».`)
        + (compare ? " Comparez les deux signes ci-dessus." : "") + quandRevoir(carte));
      ok(juste);
    }));
  });
}

function qEcrire(e, entete) {
  app.innerHTML = `${entete}
    <p class="consigne">Quel est ce signe ? Tapez le mot.</p>
    <div class="quiz"><div id="zone-video"></div>
      <form class="ecrire" id="form-ecrire" autocomplete="off">
        <input id="saisie-mot" aria-label="Le mot signé" placeholder="Tapez le mot…" autocapitalize="off" spellcheck="false">
        <div class="hero-actions"><button class="btn" type="submit">Vérifier</button><button class="btn btn-second" type="button" id="indice">Un indice</button></div>
        <p class="petit indice" id="texte-indice" aria-live="polite"></p>
        <p class="petit">Les accents, les majuscules et les articles (le, la, un…) ne comptent pas ; une petite faute de frappe est acceptée.</p>
      </form></div>
    <div id="explication"></div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  const zone = document.getElementById("zone-video");
  zone.innerHTML = htmlVideo(auHasard(e.videos), { label: "Vidéo du signe à deviner", entree: e });
  brancherVitesses(zone);
  const champ = document.getElementById("saisie-mot");
  champ.focus({ preventScroll: true });
  let indices = 0;
  const motAffiche = e.mot.replace(/\s*\(.*?\)\s*/g, " ").trim();
  document.getElementById("indice").onclick = () => {
    indices++;
    const lettres = [...motAffiche];
    document.getElementById("texte-indice").textContent = indices === 1
      ? `${lettres.filter(c => /\p{L}/u.test(c)).length} lettres : ${lettres.map(c => /\p{L}/u.test(c) ? "_" : c).join(" ")}`
      : `Commence par « ${lettres[0]} » : ${lettres.map((c, i) => i === 0 || !/\p{L}/u.test(c) ? c : "_").join(" ")}`;
  };
  return new Promise(ok => {
    document.getElementById("form-ecrire").onsubmit = async ev => {
      ev.preventDefault();
      if (!champ.value.trim()) return champ.focus();
      const autreSigne = Dico.trouver(champ.value);
      let verdict = comparerReponse(champ.value, e.mot);
      // une « faute de frappe » qui donne le mot d'un autre signe (père pour mère) est une vraie erreur
      if (verdict === "presque" && autreSigne && !memeSens(autreSigne, e)) verdict = "faux";
      const juste = verdict !== "faux";
      champ.disabled = true;
      app.querySelectorAll("#form-ecrire button").forEach(b => (b.disabled = true));
      const carte = noterReponse(e.k, juste); majCompteurs();
      const autres = reponsesAcceptees(e.mot).slice(1);
      // le mot tapé est celui d'un autre signe : on montre la différence
      const tape = !juste && autreSigne;
      const compare = tape && !memeSens(tape, e) && afficherComparaison(e, tape);
      await bandeauReponse(juste, (verdict === "exact" ? "Bravo !" : verdict === "presque"
        ? `Presque ! Attention à l'orthographe : « ${echapper(motAffiche)} ».` : `C'était « ${echapper(motAffiche)} ».`)
        + (juste && autres.length ? ` On accepte aussi : ${autres.map(m => `« ${echapper(m)} »`).join(", ")}.` : "")
        + (compare ? ` Vous avez écrit « ${echapper(tape.mot)} », un autre signe : comparez-les ci-dessus.` : "") + quandRevoir(carte));
      ok(juste);
    };
  });
}

/**
 * Lecteur de phrase : les vidéos des signes jouées l'une après l'autre (préchargées et
 * empilées : une seule visible à la fois, pour enchaîner sans attente).
 */
/**
 * Partie utile d'une vidéo : l'analyse automatique (js/descriptions.js) a repéré où le geste
 * commence et finit. On garde un peu de marge pour voir la main arriver et repartir ;
 * sans analyse, on lit toute la vidéo.
 */
function segmentGeste(e, v) {
  const d = (window.DESCRIPTIONS || {})[e.k];
  if (!d || d.video !== v.url || d.tDebut == null || d.tFin == null) return null;
  return { debut: Math.max(0, d.tDebut - .35), fin: d.tFin + .35 };
}

function lecteurPhrase(zone, phrase, { boucle = true } = {}) {
  const entrees = phrase.signes.map(s => Dico.trouver(s));
  zone.innerHTML = `
    <div class="lecteur-phrase">
      <div class="pile">${entrees.map((e, i) => `<video muted playsinline preload="auto" data-page="${echapper(e.videos[0].page)}"
        aria-label="Signe ${i + 1} sur ${entrees.length}">${sourcesVideo(e.videos[0].url)}</video>`).join("")}</div>
      <div class="pips" aria-hidden="true">${entrees.map(() => "<span></span>").join("")}</div>
      <div class="lecteur-actions">
        <button class="btn btn-second" data-action="revoir">↺ Revoir</button>
        <button class="btn btn-second" data-action="lent" aria-pressed="false">Ralenti</button>
      </div>
    </div>`;
  const vids = [...zone.querySelectorAll("video")], pips = [...zone.querySelectorAll(".pips span")];
  const segments = entrees.map(e => segmentGeste(e, e.videos[0]));
  let vitesse = 1, actif = true, attente = null;
  const montrer = n => {
    clearTimeout(attente);
    vids.forEach((v, j) => { v.classList.toggle("actif", j === n); if (j !== n) v.pause(); });
    pips.forEach((p, j) => { p.classList.toggle("fait", j < n); p.classList.toggle("actif", j === n); });
    const v = vids[n];
    v.currentTime = segments[n]?.debut || 0; v.playbackRate = vitesse;
    v.play().catch(() => {});
  };
  const suivant = j => {
    if (!actif || !toujoursLa(vids[j])) return;
    if (j + 1 < vids.length) montrer(j + 1);
    else { pips.forEach(p => p.classList.add("fait")); if (boucle) attente = setTimeout(() => actif && toujoursLa(vids[0]) && montrer(0), 1500); }
  };
  vids.forEach((v, j) => {
    v.addEventListener("ended", () => suivant(j));
    // fin du geste atteinte : on passe au signe suivant sans attendre le retour au repos
    v.addEventListener("timeupdate", () => {
      if (segments[j] && v.classList.contains("actif") && !v.paused && v.currentTime >= segments[j].fin) { v.pause(); suivant(j); }
    });
  });
  zone.querySelector('[data-action="revoir"]').onclick = () => montrer(0);
  zone.querySelector('[data-action="lent"]').onclick = ev => {
    vitesse = vitesse === 1 ? .6 : 1;
    ev.currentTarget.setAttribute("aria-pressed", vitesse !== 1);
    vids.forEach(v => (v.playbackRate = vitesse));
  };
  surNettoyage(() => { actif = false; clearTimeout(attente); });
  montrer(0);
}

/** Explication après une phrase : les signes, leur rôle, et les règles d'ordre. */
function htmlGloses(p) {
  const regles = [...new Set(p.roles)].map(r => REGLES_PHRASES[r]).filter(Boolean);
  return `
    <div class="gloses">${p.signes.map((s, i) => `<span class="glose role-${p.roles[i].normalize("NFD").replace(/[̀-ͯ]/g, "")}"><strong>${echapper(s)}</strong><small>${p.roles[i]}</small></span>`).join("")}</div>
    <ul class="regles">${regles.map(r => `<li>${echapper(r)}</li>`).join("")}</ul>`;
}

function qComprendre(p, entete, rnd = Math.random) {
  const choix = melangerAvec([p, ...phrasesVoisines(p, PHRASES, 2, rnd)], rnd);
  app.innerHTML = `${entete}
    <p class="consigne">Que veut dire cette phrase ?</p>
    <div class="quiz"><div id="zone-phrase"></div>
      <div class="choix choix-phrases">${choix.map((c, i) => `<button class="btn-choix" data-i="${i}">${echapper(c.fr)}</button>`).join("")}</div></div>
    <div id="explication"></div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  lecteurPhrase(document.getElementById("zone-phrase"), p);
  return new Promise(ok => {
    app.querySelectorAll("[data-i]").forEach(b => (b.onclick = async () => {
      const juste = choix[+b.dataset.i] === p;
      Progression.activite(); majCompteurs();
      app.querySelectorAll("[data-i]").forEach(x => { x.disabled = true; if (choix[+x.dataset.i] === p) x.classList.add("juste"); else if (x === b) x.classList.add("faux"); });
      document.getElementById("explication").innerHTML = htmlGloses(p);
      await bandeauReponse(juste, juste ? "Bravo !" : `C'était : « ${echapper(p.fr)} »`);
      ok(juste);
    }));
  });
}

function qConstruire(p, entete) {
  // cartes mélangées (jamais déjà dans le bon ordre, sinon c'est trop facile)
  let ordre = melanger(p.signes.map((_, i) => i));
  while (p.signes.length > 1 && ordre.every((x, i) => x === i)) ordre = melanger(ordre);
  const choisies = [];
  app.innerHTML = `${entete}
    <p class="consigne">Mettez les signes dans l'ordre de la LSF</p>
    <p class="phrase-fr">« ${echapper(p.fr)} »</p>
    <div class="ligne-reponse" id="ligne-reponse" aria-label="Votre phrase en LSF"></div>
    <div class="banque" id="banque" aria-label="Signes à placer"></div>
    <div class="hero-actions"><button class="btn" id="valider" disabled>Vérifier</button><button class="btn btn-second" id="effacer">Tout reprendre</button></div>
    <p class="petit">Astuce : en LSF, on dit d'abord <strong>quand</strong>, puis <strong>où</strong>, puis <strong>qui</strong>, puis <strong>ce qui se passe</strong>.</p>
    <div id="explication"></div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  const ligne = document.getElementById("ligne-reponse"), banque = document.getElementById("banque"), valider = document.getElementById("valider");
  const dessiner = () => {
    ligne.innerHTML = choisies.length ? choisies.map((i, n) => `<button class="carte-signe placee" data-i="${i}" aria-label="${echapper(p.signes[i])}, position ${n + 1} : retirer">${echapper(p.signes[i])}</button>`).join("")
      : `<span class="petit vide">Touchez les signes ci-dessous dans le bon ordre.</span>`;
    banque.innerHTML = ordre.filter(i => !choisies.includes(i)).map(i => `<button class="carte-signe" data-i="${i}">${echapper(p.signes[i])}</button>`).join("");
    valider.disabled = choisies.length !== p.signes.length;
    ligne.querySelectorAll("button").forEach(b => (b.onclick = () => { choisies.splice(choisies.indexOf(+b.dataset.i), 1); dessiner(); }));
    banque.querySelectorAll("button").forEach(b => (b.onclick = () => { choisies.push(+b.dataset.i); dessiner(); (banque.querySelector("button") || valider).focus(); }));
  };
  dessiner();
  document.getElementById("effacer").onclick = () => { choisies.length = 0; dessiner(); };
  return new Promise(ok => {
    valider.onclick = async () => {
      // deux signes identiques (rare) sont interchangeables : on compare les mots
      const juste = choisies.map(i => p.signes[i]).join("|") === p.signes.join("|");
      Progression.activite(); majCompteurs();
      ligne.querySelectorAll("button").forEach((b, n) => { b.disabled = true; b.classList.add(p.signes[choisies[n]] === p.signes[n] ? "juste" : "faux"); });
      app.querySelectorAll("#valider, #effacer").forEach(b => (b.disabled = true));
      const expl = document.getElementById("explication");
      expl.innerHTML = `${htmlGloses(p)}<div id="zone-phrase"></div>`;
      lecteurPhrase(document.getElementById("zone-phrase"), p);
      await bandeauReponse(juste, juste ? "Bravo, c'est le bon ordre !" : "Pas tout à fait : regardez l'ordre ci-dessus.");
      ok(juste);
    };
  });
}

/**
 * Enchaîne des questions ; fin(score, aRevoir) à la fin. Les signes ratés sont ensuite reposés
 * (« Revoir les erreurs ») jusqu'à deux bonnes réponses chacun, sans changer le score.
 */
async function serieQuestions({ titre, questions, fin, retour = "#/entrainement", surtitre = "S'entraîner" }) {
  const page = pageCourante;
  enReprise = false;
  let score = 0;
  const aRevoir = [], poser = new Map();
  for (let n = 0; n < questions.length; n++) {
    const q = questions[n];
    if (q.entree) poser.set(q.entree.k, q.poser);
    const juste = await q.poser(enteteExo(titre, n, questions.length, retour, surtitre));
    if (page !== pageCourante) return; // on a quitté l'exercice
    if (juste) score++; else if (q.entree) aRevoir.push(q.entree);
    arreterExercice(); // arrête les lecteurs de phrase de la question précédente
  }
  const aRetrouver = [...new Map(aRevoir.map(e => [e.k, e])).values()];
  if (aRetrouver.length && await proposerReprise(titre, aRetrouver.length, retour, surtitre)) {
    if (page !== pageCourante) return;
    enReprise = true;
    const reste = new Map(aRetrouver.map(e => [e.k, 2])), total = 2 * aRetrouver.length;
    const file = [...aRetrouver];
    while (file.length) {
      const e = file.shift();
      const faits = total - [...reste.values()].reduce((s, x) => s + x, 0);
      const juste = await poser.get(e.k)(enteteReprise(titre, faits, total, reste.size, retour, surtitre));
      if (page !== pageCourante) return;
      arreterExercice();
      if (juste) reste.set(e.k, reste.get(e.k) - 1);
      if (reste.get(e.k) > 0) file.push(e); else reste.delete(e.k);
    }
    enReprise = false;
  }
  fin(score, aRevoir);
}

function enteteReprise(titre, faits, total, signes, retour, surtitre) {
  return `
    <div class="quiz-tete">
      <a class="quitter" href="${retour}" title="Quitter l'exercice" aria-label="Quitter l'exercice">×</a>
      <div class="progression-quiz reprise"><span style="width:${(100 * faits) / total}%"></span></div>
      <span class="quiz-compte">${signes} signe${signes > 1 ? "s" : ""} à retrouver</span>
    </div>
    <span class="surtitre">${echapper(surtitre)} · ${echapper(titre)} · Revoir les erreurs</span>`;
}

/** Écran entre la série et la reprise des erreurs : on peut la passer. */
function proposerReprise(titre, n, retour, surtitre) {
  return new Promise(ok => {
    app.innerHTML = `
      <div class="quiz-fin">
        <span class="surtitre">${echapper(surtitre)} · ${echapper(titre)}</span>
        <h1>Revoir les erreurs</h1>
        <p class="hero-sous">${n} signe${n > 1 ? "s" : ""} ${n > 1 ? "ont" : "a"} posé problème. ${n > 1 ? "Ils reviennent" : "Il revient"} maintenant,
          jusqu'à deux bonnes réponses : c'est le meilleur moment pour les retenir. Votre score ne change pas.</p>
        <div class="hero-actions">
          <button class="btn" id="reprise-oui">Revoir ${n > 1 ? "ces signes" : "ce signe"}</button>
          <button class="btn btn-second" id="reprise-non">Passer</button>
        </div>
      </div>`;
    document.getElementById("reprise-oui").onclick = () => ok(true);
    document.getElementById("reprise-non").onclick = () => ok(false);
    document.getElementById("reprise-oui").focus();
  });
}

// ---------------------------------------------------------------------
// Les exercices
// ---------------------------------------------------------------------
function exoEcrire(filtre) {
  const pool = signesPour(filtre);
  const signes = melanger(pool).slice(0, 10);
  serieQuestions({
    titre: "Écrire le mot",
    questions: signes.map(e => ({ entree: e, poser: entete => qEcrire(e, entete) })),
    fin: (score, aRevoir) => finExo({ titre: "Écrire le mot", score, total: signes.length, recordId: signes.length === 10 ? "ecrire" : null, aRevoir, signes, rejouer: () => exoEcrire(filtre) })
  });
}

function exoComprendre() {
  const phrases = melanger(PHRASES).slice(0, 8);
  serieQuestions({
    titre: "Comprendre une phrase",
    questions: phrases.map(p => ({ poser: entete => qComprendre(p, entete) })),
    fin: score => finExo({ titre: "Comprendre une phrase", score, total: 8, recordId: "comprendre", rejouer: exoComprendre })
  });
}

function exoConstruire() {
  // des phrases d'au moins 3 signes de préférence (plus intéressantes à ordonner)
  const longues = melanger(PHRASES.filter(p => p.signes.length >= 3));
  const phrases = [...longues.slice(0, 6), ...melanger(PHRASES.filter(p => p.signes.length === 2)).slice(0, 2)];
  serieQuestions({
    titre: "Construire une phrase",
    questions: melanger(phrases).map(p => ({ poser: entete => qConstruire(p, entete) })),
    fin: score => finExo({ titre: "Construire une phrase", score, total: 8, recordId: "construire", rejouer: exoConstruire })
  });
}

/** Défi du jour : 10 questions de types variés, tirées avec la date comme graine. */
function exoDefi() {
  const rnd = aleaGraine("defi-" + Progression.jour());
  // signes des niveaux déjà ouverts (jusqu'à celui de la prochaine leçon) : stable toute la
  // journée, et pas de signes d'un niveau qu'on n'a pas encore commencé
  const niveau = themeSuivant().niveau;
  const pool = [...new Map(THEMES.filter(t => t.niveau <= niveau).flatMap(t => t.entrees).map(e => [e.k, e])).values()];
  const signes = melangerAvec(pool, rnd).slice(0, 8);
  const phrases = melangerAvec(PHRASES, rnd);
  const types = melangerAvec(["video-mot", "video-mot", "mot-video", "mot-video", "vrai-faux", "vrai-faux", "ecrire", "ecrire", "comprendre", "construire"], rnd);
  let s = 0, ph = 0;
  const questions = types.map(type => {
    if (type === "comprendre" || type === "construire") {
      const p = phrases[ph++];
      return { poser: entete => type === "comprendre" ? qComprendre(p, entete, rnd) : qConstruire(p, entete) };
    }
    const e = signes[s++];
    const f = { "video-mot": qVideoMot, "mot-video": qMotVideo, "vrai-faux": qVraiFaux }[type];
    return { entree: e, poser: entete => f ? f(e, pool, entete) : qEcrire(e, entete) };
  });
  serieQuestions({
    titre: "Défi du jour",
    questions,
    fin: (score, aRevoir) => {
      Records.noterDefi(score);
      finExo({ titre: "Défi du jour", score, total: 10, aRevoir, signes, rejouer: exoDefi });
      app.querySelector(".score-carte .petit").textContent = `Défi du jour relevé · ${Records.nbDefis()} au total. Revenez demain pour un nouveau défi !`;
    }
  });
}

/**
 * Sprint : vrai ou faux le plus vite possible. Durée au choix (30 s, 60 s, 2 min ou sans
 * limite : WCAG 2.2.1, chacun doit pouvoir enlever la limite de temps), avec une pause.
 * Réponses au clavier possibles (← faux, → vrai). Le record se compte sur 60 s.
 */
const DUREES_SPRINT = [[30, "30 s"], [60, "60 s"], [120, "2 min"], [0, "Sans limite"]];
const nomDureeSprint = d => (DUREES_SPRINT.find(x => x[0] === d) || [0, `${d} s`])[1];

function exoSprint(filtre) {
  const pool = signesPour(filtre);
  let choisie = +Reglages.lire().sprint;
  if (!DUREES_SPRINT.some(d => d[0] === choisie)) choisie = 60;
  app.innerHTML = `
    <div class="quiz-tete"><a class="quitter" href="#/entrainement" aria-label="Quitter l'exercice">×</a><span class="surtitre">S'entraîner · Sprint vrai ou faux</span></div>
    <div class="depart">
      <h1>Sprint vrai ou faux</h1>
      <p class="hero-sous">Une vidéo, un mot : est-ce le bon signe ? Répondez au plus grand nombre dans le temps choisi,
        ou prenez votre temps avec « Sans limite ». Au clavier : <kbd>←</kbd> faux, <kbd>→</kbd> vrai.</p>
      <fieldset class="choix-duree">
        <legend>Durée</legend>
        ${DUREES_SPRINT.map(([s, nom]) => `<label><input type="radio" name="duree" value="${s}" ${s === choisie ? "checked" : ""}><span>${nom}</span></label>`).join("")}
      </fieldset>
      <p class="petit">Signes : ${echapper(nomFiltre(filtre))}${Records.meilleur("sprint") != null ? ` · Record sur 60 s : ${exercice("sprint").record(Records.meilleur("sprint"))}` : " · Le record se compte sur 60 s"}</p>
      <button class="btn" id="partir">C'est parti !</button>
    </div>`;
  document.getElementById("partir").onclick = () => {
    const d = +app.querySelector('[name="duree"]:checked').value;
    Reglages.changer("sprint", d);
    sprint(pool, d, filtre);
  };
  document.getElementById("partir").focus();
}

function sprint(pool, duree, filtre) {
  let score = 0, vus = 0;
  const erreurs = [];
  const tirer = () => {
    const e = auHasard(pool), vrai = Math.random() < .5;
    return { e, vrai, mot: vrai ? e : auHasard(distracteurs(e, pool, 6)), v: auHasard(e.videos) };
  };
  app.innerHTML = `
    <div class="quiz-tete">
      <a class="quitter" href="#/entrainement" aria-label="Quitter l'exercice">×</a>
      ${duree ? `
        <div class="progression-quiz chrono" aria-hidden="true"><span id="chrono-barre" style="width:100%"></span></div>
        <span class="quiz-compte" id="chrono-texte" role="timer" aria-label="Temps restant">${duree} s</span>
        <button class="btn btn-second btn-petit" id="sprint-pause">Pause</button>`
      : `<span class="quiz-compte" id="sprint-vus">0 question</span>
        <button class="btn btn-second btn-petit" id="sprint-fin">Terminer</button>`}
    </div>
    <p class="visuellement-cache" id="sprint-annonce" aria-live="polite"></p>
    <div class="sprint">
      <div class="sprint-video" id="sprint-video"></div>
      <div class="sprint-cote">
        <p class="sprint-score"><span id="sprint-score">0</span> <span class="petit">bonne(s) réponse(s)</span></p>
        <p class="consigne">Est-ce « <strong id="sprint-mot"></strong> » ?</p>
        <div class="choix vrai-faux">
          <button class="btn-choix" data-r="faux"><kbd aria-hidden="true">←</kbd> Faux</button>
          <button class="btn-choix" data-r="vrai">Vrai <kbd aria-hidden="true">→</kbd></button>
        </div>
      </div>
      <p class="sprint-pause-message" hidden>En pause. La vidéo et le mot reviennent quand vous reprenez.</p>
    </div>`;
  const zone = document.getElementById("sprint-video");
  let courant = tirer(), suivant = tirer();
  // deux vidéos superposées : celle qu'on regarde, et la suivante qui se charge déjà
  const creer = q => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto" });
    v.setAttribute("aria-label", "Vidéo d'un signe");
    v.dataset.page = q.v.page;
    v.innerHTML = sourcesVideo(q.v.url);
    zone.appendChild(v);
    return v;
  };
  let vCourante = creer(courant), vSuivante = creer(suivant);
  vCourante.classList.add("actif"); vCourante.play().catch(() => {});
  const afficherMot = () => (document.getElementById("sprint-mot").textContent = courant.mot.mot);
  afficherMot();
  const annoncer = t => (document.getElementById("sprint-annonce").textContent = t);

  // Chronomètre (sauf « sans limite ») : il s'arrête pendant la pause.
  let reste = duree * 1000, dernier = Date.now(), enPause = false;
  const annonces = new Set();
  if (duree) {
    const barre = document.getElementById("chrono-barre"), texte = document.getElementById("chrono-texte");
    const tic = setInterval(() => {
      const maintenant = Date.now();
      if (!enPause) reste = Math.max(0, reste - (maintenant - dernier));
      dernier = maintenant;
      barre.style.width = `${(100 * reste) / (duree * 1000)}%`;
      texte.textContent = `${Math.ceil(reste / 1000)} s`;
      barre.parentElement.classList.toggle("urgent", reste < 10000);
      // annonces vocales rares, pour ne pas couvrir les réponses
      for (const s of [30, 10]) if (duree > s && reste <= s * 1000 && !annonces.has(s)) { annonces.add(s); annoncer(`Plus que ${s} secondes.`); }
      if (!reste) terminer();
    }, 100);
    surNettoyage(() => clearInterval(tic));
    const bPause = document.getElementById("sprint-pause");
    bPause.onclick = () => {
      enPause = !enPause;
      const sprintEl = app.querySelector(".sprint");
      sprintEl.classList.toggle("en-pause", enPause);
      sprintEl.querySelector(".sprint-pause-message").hidden = !enPause;
      sprintEl.querySelectorAll("[data-r]").forEach(b => (b.disabled = enPause));
      if (enPause) vCourante.pause(); else vCourante.play().catch(() => {});
      bPause.textContent = enPause ? "Reprendre" : "Pause";
      annoncer(enPause ? "Pause : le temps est arrêté." : "C'est reparti.");
    };
  } else {
    document.getElementById("sprint-fin").onclick = () => terminer();
  }

  let fini = false, verrou = false;
  const repondre = async dit => {
    if (fini || verrou || enPause) return;
    verrou = true;
    const juste = dit === courant.vrai;
    vus++;
    if (juste) score++; else erreurs.push(courant.e);
    if (courant.vrai) Progression.repondre(courant.e.k, juste); else Progression.activite();
    document.getElementById("sprint-score").textContent = score;
    if (!duree) document.getElementById("sprint-vus").textContent = `${vus} question${vus > 1 ? "s" : ""}`;
    const sprintEl = app.querySelector(".sprint");
    sprintEl.classList.remove("eclair-ok", "eclair-ko"); void sprintEl.offsetWidth;
    sprintEl.classList.add(juste ? "eclair-ok" : "eclair-ko");
    // question suivante (sa vidéo est déjà chargée)
    vCourante.remove();
    courant = suivant; vCourante = vSuivante;
    vCourante.classList.add("actif"); vCourante.play().catch(() => {});
    afficherMot();
    suivant = tirer(); vSuivante = creer(suivant);
    verrou = false;
  };
  app.querySelectorAll("[data-r]").forEach(b => (b.onclick = () => repondre(b.dataset.r === "vrai")));
  // flèches seulement : pas de raccourci d'une seule lettre (WCAG 2.1.4)
  const clavier = ev => {
    if (ev.target.closest?.("input, textarea, select")) return;
    if (ev.key === "ArrowRight") { ev.preventDefault(); repondre(true); }
    if (ev.key === "ArrowLeft") { ev.preventDefault(); repondre(false); }
  };
  document.addEventListener("keydown", clavier);
  surNettoyage(() => document.removeEventListener("keydown", clavier));

  function terminer() {
    if (fini) return;
    fini = true;
    arreterExercice();
    majCompteurs();
    finExo({ titre: "Sprint vrai ou faux", score, total: duree ? 0 : vus, recordId: duree === 60 ? "sprint" : null, aRevoir: erreurs,
      rejouer: () => exoSprint(filtre),
      bravo: !duree ? undefined : score >= 20 * duree / 60 ? "Impressionnant !" : score >= 10 * duree / 60 ? "Bien joué !" : "Continuez, ça vient !" });
    app.querySelector(".score-carte .petit").insertAdjacentHTML("afterbegin",
      duree ? `${vus} question(s) en ${nomDureeSprint(duree)}${duree !== 60 ? " (le record se compte sur 60 s)" : ""}. ` : `${vus} question(s), sans limite de temps. `);
  }
}

/** Jeu des paires : 6 vidéos et 6 mots face cachée. */
function exoPaires(filtre) {
  const pool = signesPour(filtre);
  const signes = melanger(pool).slice(0, Math.min(6, pool.length));
  const cartes = melanger(signes.flatMap(e => [{ e, type: "video", v: auHasard(e.videos) }, { e, type: "mot" }]));
  let coups = 0, trouvees = 0, ouvertes = [], bloque = false;
  app.innerHTML = `
    <div class="quiz-tete">
      <a class="quitter" href="#/entrainement" aria-label="Quitter l'exercice">×</a>
      <div class="progression-quiz"><span id="paires-barre" style="width:0"></span></div>
      <span class="quiz-compte" id="paires-coups">0 coup</span>
    </div>
    <span class="surtitre">S'entraîner · Jeu des paires</span>
    <p class="consigne">Associez chaque vidéo à son mot</p>
    <div class="paires">${cartes.map((c, i) => `<button class="carte-paire" data-i="${i}" aria-label="Carte ${i + 1}, face cachée"><span class="dos" aria-hidden="true"></span></button>`).join("")}</div>
    <p class="petit">${Records.meilleur("paires") != null ? `Record : ${Records.meilleur("paires")} coups (le minimum possible est 6).` : "Le minimum possible est 6 coups."}</p>`;
  const boutons = [...app.querySelectorAll(".carte-paire")];
  const montrer = (i, visible) => {
    const b = boutons[i], c = cartes[i];
    b.classList.toggle("ouverte", visible);
    b.innerHTML = !visible ? `<span class="dos" aria-hidden="true"></span>`
      : c.type === "video" ? miniVideo(c.v) : `<span class="mot-paire">${echapper(c.e.mot)}</span>`;
    b.setAttribute("aria-label", visible ? (c.type === "video" ? `Carte ${i + 1} : une vidéo` : `Carte ${i + 1} : ${c.e.mot}`) : `Carte ${i + 1}, face cachée`);
  };
  boutons.forEach((b, i) => (b.onclick = async () => {
    if (bloque || b.classList.contains("trouvee") || ouvertes.includes(i)) return;
    montrer(i, true);
    ouvertes.push(i);
    if (ouvertes.length < 2) return;
    coups++;
    document.getElementById("paires-coups").textContent = `${coups} coup${coups > 1 ? "s" : ""}`;
    const [a, c] = ouvertes.map(j => cartes[j]);
    if (a.e === c.e && a.type !== c.type) {
      ouvertes.forEach(j => { boutons[j].classList.add("trouvee"); boutons[j].disabled = true; });
      ouvertes = [];
      trouvees++;
      document.getElementById("paires-barre").style.width = `${(100 * trouvees) / signes.length}%`;
      Progression.activite();
      if (trouvees === signes.length) {
        await attendreMs(900);
        if (!toujoursLa(b)) return;
        majCompteurs();
        finExo({ titre: "Jeu des paires", score: coups, total: 0, recordId: signes.length === 6 ? "paires" : null, valeurRecord: coups, rejouer: () => exoPaires(filtre),
          bravo: coups <= 8 ? "Excellente mémoire !" : coups <= 12 ? "Bien joué !" : "Toutes les paires trouvées !" });
        app.querySelector(".score-carte .petit").insertAdjacentHTML("afterbegin", "coups pour trouver les 6 paires. ");
      }
    } else {
      bloque = true;
      ouvertes.forEach(j => boutons[j].classList.add("rate"));
      await attendreMs(1300);
      if (!toujoursLa(b)) return;
      ouvertes.forEach(j => { boutons[j].classList.remove("rate"); montrer(j, false); });
      ouvertes = [];
      bloque = false;
    }
  }));
}

/** Épeler : retrouver les photos de l'alphabet, dans l'ordre, pour 5 mots. */
function exoEpeler() {
  // photos sans la lettre écrite dessus (voir photoSansLettre dans app.js)
  avecPhotosSansLettre(ALPHA.slice(), exoEpelerPret);
}

function exoEpelerPret(photos) {
  const mots = melanger(motsEpelables(TOUS_LES_SIGNES.map(e => e.mot))).slice(0, 5);
  const ordrePhotos = melanger(ALPHA);
  let n = 0, sansFaute = 0;
  const page = pageCourante;
  const motSuivant = () => {
    if (page !== pageCourante) return;
    if (n >= mots.length) {
      return finExo({ titre: "Épeler avec les doigts", score: sansFaute, total: mots.length, recordId: "epeler", rejouer: exoEpeler });
    }
    const mot = mots[n], lettres = [...sansAccents(mot)];
    let pos = 0, fautes = 0, fautesIci = 0;
    app.innerHTML = `${enteteExo("Épeler avec les doigts", n, mots.length)}
      <p class="consigne">Épelez « <strong>${echapper(mot)}</strong> » : touchez les lettres dans l'ordre</p>
      <div class="mot-cases" aria-live="polite">${lettres.map((l, i) => `<span class="case" data-i="${i}"></span>`).join("")}</div>
      <div class="grille-photos">${ordrePhotos.map(a => `<button class="photo-lettre" data-l="${a.lettre}" aria-label="Une configuration de la main"><img src="${echapper(photos[a.lettre])}" alt="" width="200" height="150" decoding="async"></button>`).join("")}</div>
      <p class="petit">Les lettres ne sont pas écrites sous les photos : c'est à vous de les reconnaître. Après deux erreurs, la bonne photo s'allume.</p>
      <div id="retour-quiz" role="status" aria-live="polite"></div>`;
    const cases = [...app.querySelectorAll(".case")];
    const marquerCourante = () => cases.forEach((c, i) => c.classList.toggle("courante", i === pos));
    marquerCourante();
    app.querySelectorAll(".photo-lettre").forEach(b => (b.onclick = async () => {
      if (pos >= lettres.length) return;
      if (b.dataset.l === lettres[pos]) {
        cases[pos].textContent = lettres[pos];
        cases[pos].classList.add("trouvee");
        app.querySelectorAll(".photo-lettre.indice").forEach(x => x.classList.remove("indice"));
        b.classList.remove("secoue"); b.classList.add("bonne"); setTimeout(() => b.classList.remove("bonne"), 400);
        pos++; fautesIci = 0;
        marquerCourante();
        if (pos === lettres.length) {
          Progression.activite(); majCompteurs();
          if (!fautes) sansFaute++;
          await bandeauReponse(!fautes, fautes ? `« ${echapper(mot)} » épelé, avec ${fautes} erreur(s).` : `Parfait, « ${echapper(mot)} » sans faute !`, n + 1 < mots.length ? "Mot suivant" : "Voir le résultat");
          n++;
          motSuivant();
        }
      } else {
        fautes++; fautesIci++;
        b.classList.remove("secoue"); void b.offsetWidth; b.classList.add("secoue");
        if (fautesIci >= 2) app.querySelector(`.photo-lettre[data-l="${lettres[pos]}"]`)?.classList.add("indice");
      }
    }));
  };
  motSuivant();
}

/** Épeler mon prénom : on tape un mot, les photos de l'alphabet défilent. */
function exoPrenom() {
  app.innerHTML = `
    <a class="retour" href="#/entrainement">← S'entraîner</a>
    <h1>Épeler mon prénom</h1>
    <p class="hero-sous">Tapez votre prénom (ou n'importe quel mot) : les lettres défilent en alphabet dactylologique. Imitez-les avec votre main.</p>
    <form class="reponse-epeler" id="form-prenom" autocomplete="off">
      <input id="prenom" placeholder="Votre prénom…" aria-label="Prénom ou mot à épeler" maxlength="24" required>
      <button class="btn" type="submit">Épeler</button>
    </form>
    <div class="epeler" id="zone-prenom" hidden>
      <div class="lettre-grande" id="lettre-prenom"></div>
      <p class="lettre-legende" id="legende-prenom" aria-live="polite"></p>
      <div class="pastilles" id="pastilles-prenom"></div>
      <div class="hero-actions"><button class="btn btn-second" id="revoir-prenom">Revoir</button><button class="btn btn-second" id="vitesse-prenom">Plus lent</button></div>
    </div>`;
  let lettres = [], vitesse = 1200, minuteur = null;
  const page = pageCourante;
  surNettoyage(() => clearTimeout(minuteur));
  const jouer = () => {
    clearTimeout(minuteur);
    let i = 0;
    const etape = () => {
      if (page !== pageCourante) return;
      document.querySelectorAll("#pastilles-prenom span").forEach((p, j) => p.classList.toggle("actif", j === i));
      if (i >= lettres.length) { document.getElementById("legende-prenom").textContent = "Fin du mot"; return; }
      const a = lettre(lettres[i]);
      document.getElementById("lettre-prenom").innerHTML = `<img src="${echapper(a.image)}" alt="Lettre ${a.lettre} en LSF" width="200" height="150">`;
      document.getElementById("legende-prenom").textContent = a.lettre;
      i++;
      minuteur = setTimeout(etape, vitesse);
    };
    etape();
  };
  document.getElementById("form-prenom").onsubmit = ev => {
    ev.preventDefault();
    lettres = [...sansAccents(document.getElementById("prenom").value)].filter(c => lettre(c));
    if (!lettres.length) return;
    document.getElementById("zone-prenom").hidden = false;
    document.getElementById("pastilles-prenom").innerHTML = lettres.map(() => "<span></span>").join("");
    Progression.activite(); majCompteurs();
    jouer();
  };
  document.getElementById("revoir-prenom").onclick = jouer;
  document.getElementById("vitesse-prenom").onclick = ev => {
    vitesse = vitesse === 1200 ? 2000 : 1200;
    ev.currentTarget.textContent = vitesse === 1200 ? "Plus lent" : "Vitesse normale";
    jouer();
  };
  document.getElementById("prenom").focus();
}

/**
 * Lire l'alphabet épelé : 8 mots défilent lettre par lettre, un peu plus vite après chaque mot
 * lu. Rythme au choix : de plus en plus vite, lent (sans accélérer), ou sans limite (on passe
 * soi-même à la lettre suivante : WCAG 2.2.1). Le record se compte « de plus en plus vite ».
 */
const RYTHMES_LIRE = [["accelere", "De plus en plus vite"], ["lent", "Lent, sans accélérer"], ["libre", "Sans limite : lettre par lettre"]];
const LIRE_DEPART = 1300, LIRE_LENT = 1700, LIRE_MIN = 450; // millisecondes par lettre

function exoLire() {
  let choisi = Reglages.lire().lire;
  if (!RYTHMES_LIRE.some(r => r[0] === choisi)) choisi = "accelere";
  app.innerHTML = `
    <div class="quiz-tete"><a class="quitter" href="#/entrainement" aria-label="Quitter l'exercice">×</a><span class="surtitre">S'entraîner · Lire l'alphabet épelé</span></div>
    <div class="depart">
      <h1>Lire l'alphabet épelé</h1>
      <p class="hero-sous">Huit mots sont épelés avec l'alphabet dactylologique, lettre par lettre : tapez le mot lu.
        Avec « De plus en plus vite », les lettres accélèrent à chaque mot réussi et ralentissent après une erreur.</p>
      <fieldset class="choix-duree">
        <legend>Rythme</legend>
        ${RYTHMES_LIRE.map(([v, nom]) => `<label><input type="radio" name="rythme" value="${v}" ${v === choisi ? "checked" : ""}><span>${nom}</span></label>`).join("")}
      </fieldset>
      <p class="petit">${Records.meilleur("lire") != null ? `Record (de plus en plus vite) : ${exercice("lire").record(Records.meilleur("lire"))}` : "Le record se compte avec le rythme « De plus en plus vite »."}</p>
      <button class="btn" id="partir">C'est parti !</button>
    </div>`;
  document.getElementById("partir").onclick = () => {
    const rythme = app.querySelector('[name="rythme"]:checked').value;
    Reglages.changer("lire", rythme);
    const mots = melanger(motsEpelables(TOUS_LES_SIGNES.map(e => e.mot))).slice(0, 8);
    avecPhotosSansLettre([...new Set(mots.flatMap(m => [...sansAccents(m)]))].map(lettre), photos => lireSerie(mots, rythme, photos));
  };
  document.getElementById("partir").focus();
}

const lettresParSeconde = delai => (1000 / delai).toFixed(1).replace(".", ",");

function lireSerie(mots, rythme, photos) {
  const page = pageCourante;
  let n = 0, score = 0, delai = rythme === "lent" ? LIRE_LENT : LIRE_DEPART, plusRapide = null;
  const motSuivant = () => {
    if (page !== pageCourante) return;
    if (n >= mots.length) {
      finExo({ titre: "Lire l'alphabet épelé", score, total: mots.length, recordId: rythme === "accelere" ? "lire" : null, rejouer: exoLire });
      if (rythme !== "libre" && plusRapide) app.querySelector(".score-carte .petit").insertAdjacentHTML("afterbegin",
        `Vitesse la plus rapide : ${lettresParSeconde(plusRapide)} lettre(s) par seconde. `);
      return;
    }
    const mot = mots[n], lettres = [...sansAccents(mot)];
    app.innerHTML = `${enteteExo("Lire l'alphabet épelé", n, mots.length)}
      <p class="consigne">Quel mot est épelé ?</p>
      <div class="epeler">
        <div class="lettre-grande" id="lettre-lue"></div>
        <div class="pastilles" aria-hidden="true">${lettres.map((_, i) => `<span data-i="${i}"></span>`).join("")}</div>
        <p class="petit">${rythme === "libre" ? `${lettres.length} lettres : passez à la suivante quand vous voulez.` : `${lettres.length} lettres · ${lettresParSeconde(delai)} lettre(s) par seconde`}</p>
        <div class="hero-actions">
          ${rythme === "libre" ? `<button class="btn" id="lettre-suivante">Lettre suivante</button>` : ""}
          <button class="btn btn-second" id="revoir-lire">Revoir depuis le début</button>
        </div>
        <form class="reponse-epeler" id="form-lire" autocomplete="off">
          <input id="saisie-lire" placeholder="Tapez le mot…" aria-label="Le mot épelé" autocapitalize="off" spellcheck="false">
          <button class="btn" type="submit">Vérifier</button>
          <button class="btn btn-second" type="button" id="passer-lire">Je ne sais pas</button>
        </form>
      </div>
      <div id="retour-quiz" role="status" aria-live="polite"></div>`;
    const zone = document.getElementById("lettre-lue"), suivante = document.getElementById("lettre-suivante");
    const champ = document.getElementById("saisie-lire");
    let i = 0, minuteur = null;
    surNettoyage(() => clearTimeout(minuteur));
    const afficher = () => {
      clearTimeout(minuteur);
      app.querySelectorAll(".pastilles span").forEach(p => p.classList.toggle("actif", +p.dataset.i === i));
      if (i >= lettres.length) {
        zone.innerHTML = `<span class="fin-mot">?</span>`;
        if (suivante) suivante.disabled = true;
        return;
      }
      // un court blanc entre deux lettres : deux lettres identiques de suite (« LL ») restent visibles
      zone.innerHTML = "";
      minuteur = setTimeout(() => {
        if (!toujoursLa(zone)) return;
        zone.innerHTML = `<img src="${echapper(photos[lettres[i]])}" alt="Lettre ${i + 1} sur ${lettres.length}" width="200" height="150">`;
        if (rythme !== "libre") minuteur = setTimeout(() => { i++; afficher(); }, delai);
      }, 120);
    };
    const jouer = () => { i = 0; if (suivante) suivante.disabled = false; afficher(); };
    if (suivante) suivante.onclick = () => { i++; afficher(); };
    document.getElementById("revoir-lire").onclick = jouer;
    const repondre = async tape => {
      clearTimeout(minuteur);
      const juste = sansAccents(tape.trim()).replace(/[^A-Z]/g, "") === lettres.join("");
      app.querySelectorAll("#form-lire input, #form-lire button, #lettre-suivante, #revoir-lire").forEach(x => (x.disabled = true));
      zone.innerHTML = `<span class="fin-mot">${echapper(mot)}</span>`;
      Progression.activite(); majCompteurs();
      if (juste) { score++; plusRapide = Math.min(plusRapide ?? delai, delai); }
      if (rythme === "accelere") delai = juste ? Math.max(LIRE_MIN, Math.round(delai * 0.85)) : Math.min(LIRE_DEPART, Math.round(delai * 1.15));
      await bandeauReponse(juste, juste ? `Bravo, c'était « ${echapper(mot)} » !` : `C'était « ${echapper(mot)} ».`, n + 1 < mots.length ? "Mot suivant" : "Voir le résultat");
      n++;
      motSuivant();
    };
    document.getElementById("form-lire").onsubmit = ev => { ev.preventDefault(); if (champ.value.trim()) repondre(champ.value); else champ.focus(); };
    document.getElementById("passer-lire").onclick = () => repondre("");
    champ.focus({ preventScroll: true });
    jouer();
  };
  motSuivant();
}
