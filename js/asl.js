// Langue des signes américaine (ASL) : accueil, leçons, fiches, alphabet, exercices et culture.
// Les explications restent en français ; les mots à apprendre sont en anglais.
// Données : js/asl-donnees.js (construit par scripts/construire_asl.py).
//
// Pas de vidéo libre pour la plupart des signes ASL : chaque signe est montré par des photos
// de ses positions successives (Wikimedia Commons), avec son déroulé écrit (traduit du
// Wiktionnaire anglais) et des liens vers des dictionnaires vidéo pour voir le mouvement.

const ASL = window.ASL_DATA;
const ASL_THEMES = ASL.themes.map(t => ({ ...t, signes: ASL.signes.filter(s => s.theme === t.id) }));
const aslSigne = id => ASL.signes.find(s => s.id === id);
const aslTheme = id => ASL_THEMES.find(t => t.id === id);
const aslLettre = l => ASL.alphabet.find(a => a.l === l);
const aslNbAppris = () => ASL.signes.filter(s => ProgressionASL.estAppris(s.id)).length;
const aslAReviser = () => ProgressionASL.aReviser().map(aslSigne).filter(Boolean);
const aslThemeSuivant = () => ASL_THEMES.find(t => t.signes.some(s => !ProgressionASL.estAppris(s.id))) || ASL_THEMES[0];
const aslAppris = t => t.signes.filter(s => ProgressionASL.estAppris(s.id)).length;
const NIVEAUX_ASL = { 1: "Premiers pas", 2: "Vie de tous les jours", 3: "Pour aller plus loin" };

/** Mot anglais, prononcé en anglais par les lecteurs d'écran. */
const enAnglais = mot => `<span lang="en">${echapper(mot)}</span>`;

// ---------------------------------------------------------------------
// Choix de la langue et navigation
// ---------------------------------------------------------------------
// Pages communes aux deux langues : elles gardent la langue en cours.
const PAGES_COMMUNES = ["progression", "compte", "connexion", "amis", "credits", "confidentialite", "accessibilite", "qui-signe"];
/** Langue d'une page : « asl », « lsf », ou null pour une page commune. */
const langueDeLaPage = page => page === "asl" ? "asl" : PAGES_COMMUNES.includes(page) ? null : "lsf";

const NAV_ASL = [
  ["#/asl", "Accueil"], ["#/asl/lecons", "Leçons"], ["#/asl/alphabet", "Alphabet"], ["#/asl/signes", "Signes"],
  ["#/asl/entrainement", "S'entraîner"], ["#/asl/comprendre", "Comprendre"], ["#/progression", "Progression"]
];
let NAV_LSF = null;
/** Menu du haut : celui de la LSF ou celui de l'ASL selon la langue en cours. */
function majNavigation() {
  const nav = document.querySelector(".topbar nav");
  if (!nav) return;
  NAV_LSF ??= nav.innerHTML;
  const asl = Reglages.langue === "asl";
  if (nav.dataset.langue === (asl ? "asl" : "lsf")) return;
  nav.innerHTML = asl ? NAV_ASL.map(([h, t]) => `<a href="${h}">${t}</a>`).join("\n      ") : NAV_LSF;
  nav.dataset.langue = asl ? "asl" : "lsf";
  const logo = document.querySelector(".topbar .logo");
  if (logo) logo.setAttribute("href", asl ? "#/asl" : "#/");
}

/** Rubrique du menu à surligner pour une page ASL. */
function rubriqueAsl(p1) {
  const r = { theme: "lecons", signe: "lecons", quiz: "entrainement", lettres: "alphabet", sources: "comprendre" }[p1] || p1;
  return r ? `asl/${r}` : "asl";
}

/** Sélecteur de langue, en haut des deux accueils. */
function htmlChoixLangue(actuelle) {
  const choix = [
    ["lsf", "#/", "Langue des signes française", "LSF"],
    ["asl", "#/asl", "Langue des signes américaine (anglais)", "ASL"]
  ];
  return `<nav class="choix-langue" aria-label="Choisir la langue des signes">
    ${choix.map(([l, h, nom, sigle]) => `<a href="${h}" data-langue="${l}" ${l === actuelle ? 'aria-current="page"' : ""}>
      <strong>${sigle}</strong><span>${nom}</span></a>`).join("")}
  </nav>`;
}
// La langue est enregistrée avant le changement de page (sinon l'accueil renverrait vers l'autre langue).
document.addEventListener("click", ev => {
  const l = ev.target.closest("[data-langue]")?.dataset.langue;
  if (l && Reglages.LANGUES.includes(l)) { Reglages.changer("langue", l); majNavigation(); }
});

// ---------------------------------------------------------------------
// Morceaux d'affichage
// ---------------------------------------------------------------------
/** Les photos d'un signe, dans l'ordre du geste (1 → 2 → 3). */
function htmlPostures(s, { credits = true } = {}) {
  const n = s.photos.length;
  return `<figure class="postures" style="--n:${n}">
    <div class="postures-images">
      ${s.photos.map((p, i) => `
        ${i ? '<span class="fleche-posture" aria-hidden="true">→</span>' : ""}
        <div class="posture">
          <img src="${echapper(p.url)}" alt="${n > 1 ? `Position ${i + 1} sur ${n} du signe` : "Le signe"} « ${echapper(s.fr)} »" loading="lazy" decoding="async">
          ${n > 1 ? `<span class="numero-posture" aria-hidden="true">${i + 1}</span>` : ""}
        </div>`).join("")}
    </div>
    ${credits ? `<figcaption class="credits">Photos : ${[...new Map(s.photos.map(p => [p.page, p])).values()].map((p, i) =>
      `<a href="${echapper(p.page)}" target="_blank" rel="noopener">${n > 1 ? i + 1 + " – " : ""}${echapper(p.auteur)}, ${echapper(p.licence)}</a>`).join(" · ")} (Wikimedia Commons)</figcaption>` : ""}
  </figure>`;
}

/** Liens vers des dictionnaires vidéo (on ne copie pas leurs vidéos : on y renvoie). */
function liensVideoAsl(s) {
  const mot = encodeURIComponent(s.en.split(" / ")[0].toLowerCase());
  const motTiret = mot.replace(/%20/g, "-");
  return `<div class="liens-video">
    <strong>Voir le mouvement en vidéo</strong>
    <p class="petit">Les photos montrent les positions, pas le mouvement. Ces dictionnaires (en anglais, non libres) ont des vidéos :</p>
    <ul>
      <li><a href="https://www.signingsavvy.com/search/${mot}" target="_blank" rel="noopener">Signing Savvy</a></li>
      <li><a href="https://www.signasl.org/sign/${motTiret}" target="_blank" rel="noopener">SignASL.org</a></li>
      <li><a href="https://www.spreadthesign.com/en.us/search/?q=${mot}" target="_blank" rel="noopener">Spread The Sign</a></li>
      <li><a href="https://en.wiktionary.org/wiki/${encodeURIComponent(s.wikt.replace(/ /g, "_"))}" target="_blank" rel="noopener">Wiktionnaire (source de la description)</a></li>
    </ul>
    <p class="petit">Ces sites peuvent montrer une variante un peu différente : en ASL aussi, un mot se signe parfois de plusieurs façons.</p>
  </div>`;
}

function carteThemeAsl(t) {
  const n = aslAppris(t);
  return `
    <a class="carte" href="#/asl/theme/${t.id}" style="--c:${t.couleur}">
      <span class="carte-icone">${icone(t.icone)}</span>
      <span class="carte-titre">${echapper(t.titre)}</span>
      <span class="petit">${t.signes.length} signes</span>
      <span class="barre"><span style="width:${(n / t.signes.length) * 100}%"></span></span>
      <span class="petit">${n} appris</span>
    </a>`;
}
function carteAlphabetAsl() {
  return `
    <a class="carte" href="#/asl/alphabet" style="--c:#3f7f8f">
      <span class="carte-icone">${icone("alphabet")}</span>
      <span class="carte-titre">L'alphabet ASL</span>
      <span class="petit">26 lettres, d'une seule main</span>
      <span class="barre"><span style="width:0"></span></span>
      <span class="petit">Leçon et exercices</span>
    </a>`;
}

// ---------------------------------------------------------------------
// Accueil ASL
// ---------------------------------------------------------------------
function pageAslAccueil() {
  const aReviser = aslAReviser().length, appris = aslNbAppris();
  const exemple = aslSigne("hello");
  app.innerHTML = `
    ${htmlChoixLangue("asl")}
    <section class="hero">
      <div class="hero-texte">
        <span class="surtitre">${Profils.actif() ? `Bonjour ${echapper(Profils.actif().nom)} · ` : ""}Langue des signes américaine (ASL)</span>
        <h1>Apprenez l'ASL, un geste après l'autre.</h1>
        <p class="hero-sous">La langue des signes des États-Unis et d'une grande partie du Canada anglophone.
          Les explications restent en français ; les mots à apprendre sont en anglais.</p>
        <div class="hero-actions">
          <a class="btn" href="#/asl/lecons">Commencer les leçons</a>
          <a class="btn btn-second" href="#/asl/quiz/reviser">Réviser${aReviser ? ` (${aReviser})` : ""}</a>
        </div>
        <p class="petit">${appris} signe(s) appris sur ${ASL.signes.length} · alphabet complet</p>
      </div>
      <div class="hero-video hero-postures">
        ${htmlPostures(exemple, { credits: false })}
        <p class="petit"><a href="#/asl/signe/hello">« ${echapper(exemple.fr)} » (${enAnglais(exemple.en)})</a> : de la position 1 à la position 2.</p>
      </div>
    </section>
    <section class="tableau">
      ${(() => {
        const t = aslThemeSuivant(), n = aslAppris(t);
        return `<a class="tuile continuer" href="#/asl/theme/${t.id}">
          <span class="petit">${n ? "Continuer" : "Prochaine leçon"} · Niveau ${t.niveau}</span>
          <span class="tuile-titre">${echapper(t.titre)}</span>
          <span class="barre"><span style="width:${(100 * n) / t.signes.length}%"></span></span>
          <span class="petit">${n} / ${t.signes.length} signes appris</span>
        </a>`;
      })()}
      <a class="tuile serie" href="#/asl/alphabet">
        <span class="carte-icone" style="--c:var(--chaud)">${icone("alphabet")}</span>
        <span class="tuile-chiffre">26</span>
        <span class="petit">lettres à épeler d'une main</span>
      </a>
      <a class="tuile reviser" href="#/asl/quiz/reviser">
        <span class="carte-icone" style="--c:var(--accent)">${icone("reviser")}</span>
        <span class="tuile-chiffre">${aReviser}</span>
        <span class="petit">signe${aReviser > 1 ? "s" : ""} à réviser aujourd'hui</span>
      </a>
    </section>
    <section>
      <h2>Thèmes</h2>
      <div class="grille">${ASL_THEMES.slice(0, 4).map(carteThemeAsl).join("")}${carteAlphabetAsl()}</div>
      <p><a class="lien-plus" href="#/asl/lecons">Voir les ${ASL_THEMES.length} thèmes →</a></p>
    </section>
    <section class="info">
      <h2>Bon à savoir</h2>
      <ul>
        <li>L'ASL n'est pas de l'anglais signé : c'est une langue à part entière, avec sa propre grammaire.</li>
        <li>Elle est cousine de la LSF : un enseignant sourd français, Laurent Clerc, a contribué à sa naissance en 1817.</li>
        <li>Elle est différente de la langue des signes britannique (BSL), même si on parle anglais dans les deux pays.</li>
        <li>Ici, les signes sont montrés en photos (leurs positions successives), faute de vidéos sous licence libre :
          chaque fiche renvoie vers des dictionnaires vidéo pour voir le mouvement.</li>
      </ul>
      <p><a class="lien-plus" href="#/asl/comprendre">Comprendre l'ASL : ${LECONS_ASL.length} mini-leçons de grammaire et de culture →</a></p>
    </section>`;
}

// ---------------------------------------------------------------------
// Leçons, thèmes et fiches
// ---------------------------------------------------------------------
function pageAslLecons() {
  app.innerHTML = `
    <a class="retour" href="#/asl">← Accueil ASL</a>
    <h1>Leçons d'ASL</h1>
    <p class="hero-sous">${ASL.signes.length} signes répartis en ${ASL_THEMES.length} thèmes, du plus simple au plus avancé, et l'alphabet.</p>
    ${[1, 2, 3].map(n => `
      <h2>Niveau ${n} · ${NIVEAUX_ASL[n]}</h2>
      <div class="grille">${ASL_THEMES.filter(t => t.niveau === n).map(carteThemeAsl).join("")}${n === 1 ? carteAlphabetAsl() : ""}</div>`).join("")}
    <p><a class="lien-plus" href="#/asl/comprendre">Mini-leçons « Comprendre l'ASL » →</a></p>`;
}

function pageAslTheme(id) {
  const t = aslTheme(id);
  if (!t) return page404();
  const premier = t.signes.find(s => !ProgressionASL.estAppris(s.id)) || t.signes[0];
  app.innerHTML = `
    <a class="retour" href="#/asl/lecons">← Leçons d'ASL</a>
    <h1 class="titre-icone" style="--c:${t.couleur}"><span class="carte-icone">${icone(t.icone)}</span>${echapper(t.titre)}</h1>
    <div class="actions-theme">
      <a class="btn" href="#/asl/signe/${premier.id}">${t.signes.some(s => ProgressionASL.estAppris(s.id)) ? "Continuer la leçon" : "Commencer la leçon"}</a>
      <a class="btn btn-second" href="#/asl/quiz/${t.id}">Quiz sur ce thème</a>
    </div>
    <div class="liste-signes">
      ${t.signes.map(s => {
        const c = ProgressionASL.carte(s.id);
        return `<a class="ligne-signe" href="#/asl/signe/${s.id}" style="--c:${t.couleur}">
          <span>${echapper(s.fr)} <span class="mot-anglais">· ${enAnglais(s.en)}</span></span>
          <span class="etat">${ProgressionASL.estAppris(s.id) ? "✓ appris" : c ? `boîte ${c.boite}/5` : ""}</span>
        </a>`;
      }).join("")}
    </div>`;
}

function pageAslSigne(id) {
  const s = aslSigne(id);
  if (!s) return page404();
  const t = aslTheme(s.theme), i = t.signes.indexOf(s);
  const prec = t.signes[i - 1], suiv = t.signes[i + 1];
  app.innerHTML = `
    <a class="retour" href="#/asl/theme/${t.id}">← ${echapper(t.titre)}</a>
    <div class="fiche fiche-asl">
      <div>
        ${htmlPostures(s)}
        <div class="actions-theme">${boutonGaucher("btn btn-second")}</div>
      </div>
      <div class="fiche-info">
        <span class="surtitre">Signe ${i + 1} / ${t.signes.length} · ASL</span>
        <h1>${echapper(s.fr)}</h1>
        <p class="mot-anglais-grand">En anglais : <strong>${enAnglais(s.en)}</strong></p>
        ${s.autres.length ? `<p class="petit">Se traduit aussi par : ${s.autres.map(echapper).join(", ")}</p>` : ""}
        <p class="petit">${s.mains === 2 ? "Deux mains" : "Une main"}${s.maniere ? ` · Visage et attitude : ${echapper(s.maniere)}` : ""}</p>
        <h2 class="titre-etapes">Comment faire le signe</h2>
        <ol class="conseils-signe">${s.etapes.map(e => `<li>${echapper(e)}</li>`).join("")}</ol>
        ${s.origine ? `<p><strong>Origine :</strong> ${echapper(s.origine)}</p>` : ""}
        ${s.note ? `<p class="note-signe">${echapper(s.note)}</p>` : ""}
        <p class="petit">« Main dominante » : la droite pour une personne droitière (la gauche avec le bouton Miroir).</p>
        ${liensVideoAsl(s)}
        <div class="hero-actions nav-asl">
          ${prec ? `<a class="btn btn-second" href="#/asl/signe/${prec.id}">← ${echapper(prec.fr)}</a>` : ""}
          ${suiv ? `<a class="btn" href="#/asl/signe/${suiv.id}">${echapper(suiv.fr)} →</a>`
            : `<a class="btn" href="#/asl/quiz/${t.id}">Quiz sur ce thème →</a>`}
        </div>
      </div>
    </div>
    <p class="credits">Description traduite et adaptée du <a href="https://en.wiktionary.org/wiki/${encodeURIComponent(s.wikt.replace(/ /g, "_"))}" target="_blank" rel="noopener">Wiktionnaire anglais</a>
      (CC BY-SA 4.0). <a href="#/asl/sources">Sources et licences</a></p>`;
}

/** Tous les signes, avec recherche en français ou en anglais. */
function pageAslSignes() {
  const tri = [...ASL.signes].sort((a, b) => a.fr.localeCompare(b.fr, "fr"));
  app.innerHTML = `
    <a class="retour" href="#/asl">← Accueil ASL</a>
    <h1>Les signes ASL</h1>
    <p class="hero-sous">${ASL.signes.length} signes, chacun avec ses photos, son déroulé et des liens vers des vidéos.</p>
    <label class="recherche-asl"><span>Chercher un mot (français ou anglais)</span>
      <input type="search" id="cherche-asl" autocomplete="off" spellcheck="false"></label>
    <p class="petit" id="nb-asl" role="status" aria-live="polite"></p>
    <div class="liste-signes" id="liste-asl"></div>`;
  const champ = document.getElementById("cherche-asl"), liste = document.getElementById("liste-asl");
  const afficher = () => {
    const q = formeComparable(champ.value);
    const trouves = tri.filter(s => !q || [s.fr, s.en, ...s.autres, ...s.en.split(" / ")].some(m => formeComparable(m).includes(q)));
    liste.innerHTML = trouves.map(s => `<a class="ligne-signe" href="#/asl/signe/${s.id}" style="--c:${aslTheme(s.theme).couleur}">
      <span>${echapper(s.fr)} <span class="mot-anglais">· ${enAnglais(s.en)}</span></span>
      <span class="etat">${echapper(aslTheme(s.theme).titre)}</span></a>`).join("") || `<p>Aucun signe ne correspond. Ce petit dictionnaire ne contient que les signes qui ont des photos libres.</p>`;
    document.getElementById("nb-asl").textContent = `${trouves.length} signe${trouves.length > 1 ? "s" : ""}`;
  };
  champ.oninput = afficher;
  afficher();
}

// ---------------------------------------------------------------------
// Alphabet
// ---------------------------------------------------------------------
function pageAslAlphabet(mode) {
  if (mode === "quiz") return quizAlphabetAsl();
  if (mode === "lire") return lireAlphabetAsl();
  app.innerHTML = `
    <a class="retour" href="#/asl/lecons">← Leçons d'ASL</a>
    <h1 class="titre-icone" style="--c:#3f7f8f"><span class="carte-icone">${icone("alphabet")}</span>L'alphabet ASL</h1>
    <p class="hero-sous">Comme en LSF, on épelle d'une seule main : prénoms, noms propres, mots sans signe.
      L'alphabet ASL vient de l'alphabet français : beaucoup de lettres se ressemblent. Cliquez sur une lettre pour l'agrandir.</p>
    <div class="actions-theme">
      <a class="btn" href="#/asl/alphabet/quiz">Quiz des lettres</a>
      <a class="btn btn-second" href="#/asl/alphabet/lire">Lire un mot épelé</a>
      ${boutonGaucher("btn btn-second")}
    </div>
    <div class="alphabet alphabet-asl">${ASL.alphabet.map(a => `
      <button class="lettre" data-l="${a.l}"><img src="${echapper(a.img)}" alt="Lettre ${a.l} en ASL" loading="lazy" decoding="async" width="160" height="210"><strong>${a.l}</strong></button>`).join("")}
    </div>
    <p class="petit">Le J et le Z se tracent dans l'air : ce sont les deux seules lettres avec un mouvement.</p>
    <p class="credits">Dessins : wpclipart.com, domaine public (<a href="https://commons.wikimedia.org/wiki/Category:ASL_letters" target="_blank" rel="noopener">Wikimedia Commons</a>).</p>
    <div class="zoom" id="zoom" hidden></div>`;
  const zoom = document.getElementById("zoom");
  app.querySelectorAll(".lettre").forEach(b => (b.onclick = () => {
    const a = aslLettre(b.dataset.l);
    zoom.innerHTML = `<div class="zoom-carte" role="dialog" aria-modal="true" aria-label="Lettre ${a.l}">
      <img src="${echapper(a.img)}" alt="Lettre ${a.l} en ASL"><strong>${a.l}</strong>
      <p>${echapper(a.desc)}</p>
      <a href="${echapper(a.page)}" target="_blank" rel="noopener" class="petit">Source</a>
      <button class="btn btn-second" id="fermer-zoom">Fermer</button></div>`;
    zoom.hidden = false;
    document.getElementById("fermer-zoom").focus();
    zoom.dataset.depuis = a.l;
  }));
  const fermer = () => { zoom.hidden = true; app.querySelector(`.lettre[data-l="${zoom.dataset.depuis}"]`)?.focus(); };
  zoom.onclick = ev => { if (!ev.target.closest("a")) fermer(); };
  zoom.onkeydown = ev => { if (ev.key === "Escape") fermer(); };
}

async function quizAlphabetAsl() {
  const page = pageCourante, total = 10, retour = "#/asl/alphabet", sur = "Alphabet ASL";
  const questions = melanger(ASL.alphabet).slice(0, total);
  let score = 0;
  const rates = [];
  for (let n = 0; n < total; n++) {
    const a = questions[n];
    const choix = melanger([a, ...melanger(ASL.alphabet.filter(x => x !== a)).slice(0, 3)]);
    app.innerHTML = `${enteteExo("Quiz des lettres", n, total, retour, sur)}
      <p class="consigne">Quelle lettre est montrée ?</p>
      <div class="quiz"><div class="lettre-grande"><img src="${echapper(a.img)}" alt="Lettre à deviner" width="200" height="262"></div>
        <div class="choix choix-lettres">${choix.map(c => `<button class="btn-choix" data-l="${c.l}">${c.l}</button>`).join("")}</div></div>
      <div id="retour-quiz" role="status" aria-live="polite"></div>`;
    const juste = await new Promise(ok => app.querySelectorAll("[data-l]").forEach(b => (b.onclick = async () => {
      const bon = b.dataset.l === a.l;
      app.querySelectorAll("[data-l]").forEach(x => { x.disabled = true; if (x.dataset.l === a.l) x.classList.add("juste"); else if (x === b) x.classList.add("faux"); });
      await bandeauReponse(bon, bon ? "Bravo !" : `C'était la lettre ${a.l} : ${echapper(a.desc)}`);
      ok(bon);
    })));
    if (page !== pageCourante) return;
    if (juste) score++; else rates.push(a);
  }
  Progression.activite();
  majCompteurs();
  finAsl({ titre: "Quiz des lettres", surtitre: sur, score, total, retour, libelleRetour: "L'alphabet",
    rejouer: () => quizAlphabetAsl(), recordId: "asl-lettres",
    aRevoir: rates.map(a => `<span class="puce">${a.l}</span>`) });
}

// Mots anglais à lire, tirés des signes du site (lettres seulement)
const MOTS_A_EPELER_ASL = [...new Set(ASL.signes.map(s => s.en.split(" / ")[0]).filter(m => /^[a-z]{2,7}$/i.test(m)))];

async function lireAlphabetAsl() {
  const page = pageCourante, total = 6, retour = "#/asl/alphabet", sur = "Alphabet ASL";
  const mots = melanger(MOTS_A_EPELER_ASL).slice(0, total);
  let score = 0;
  const rates = [];
  for (let n = 0; n < total; n++) {
    const mot = mots[n].toUpperCase();
    const s = ASL.signes.find(x => x.en.split(" / ")[0].toUpperCase() === mot);
    app.innerHTML = `${enteteExo("Lire un mot épelé", n, total, retour, sur)}
      <p class="consigne">Quel mot anglais est épelé ? <span class="petit">(${mot.length} lettres)</span></p>
      <div class="quiz">
        <div class="lettre-grande epellation-asl" aria-live="off"><img id="lettre-lue" alt="Lettre épelée" width="200" height="262" hidden></div>
        <div>
          <form id="form-lire" class="form-reponse" autocomplete="off">
            <label for="rep-lire">Votre réponse (en anglais)</label>
            <input id="rep-lire" lang="en" autocapitalize="characters" spellcheck="false" required>
            <div class="hero-actions"><button class="btn" type="submit">Valider</button>
              <button class="btn btn-second" type="button" id="revoir-lire">Revoir</button></div>
          </form>
        </div>
      </div>
      <div id="retour-quiz" role="status" aria-live="polite"></div>`;
    const img = document.getElementById("lettre-lue");
    let jeton = 0;
    const montrer = async () => {
      const moi = ++jeton;
      for (const l of mot) {
        if (moi !== jeton || page !== pageCourante) return;
        img.hidden = true;
        await new Promise(r => setTimeout(r, 150)); // court blanc : deux lettres identiques se voient
        if (moi !== jeton || page !== pageCourante) return;
        img.src = aslLettre(l).img;
        img.hidden = false;
        await new Promise(r => setTimeout(r, 1200));
      }
      if (moi === jeton) img.hidden = true;
    };
    surNettoyage(() => { jeton++; });
    document.getElementById("revoir-lire").onclick = () => montrer();
    montrer();
    document.getElementById("rep-lire").focus();
    const juste = await new Promise(ok => {
      document.getElementById("form-lire").onsubmit = async ev => {
        ev.preventDefault();
        jeton++;
        const tape = document.getElementById("rep-lire").value.trim().toUpperCase().replace(/\s+/g, "");
        const bon = tape === mot;
        app.querySelectorAll("#form-lire input, #form-lire button").forEach(x => (x.disabled = true));
        await bandeauReponse(bon, `${bon ? "Bravo !" : "Pas tout à fait :"} le mot était <strong lang="en">${mot}</strong>${s ? ` (« ${echapper(s.fr)} »)` : ""}.`);
        ok(bon);
      };
    });
    if (page !== pageCourante) return;
    if (juste) score++; else rates.push(mot);
  }
  Progression.activite();
  majCompteurs();
  finAsl({ titre: "Lire un mot épelé", surtitre: sur, score, total, retour, libelleRetour: "L'alphabet",
    rejouer: () => lireAlphabetAsl(), recordId: "asl-lire",
    aRevoir: rates.map(m => `<span class="puce" lang="en">${m}</span>`) });
}

// ---------------------------------------------------------------------
// Exercices sur les signes
// ---------------------------------------------------------------------
/** Deux signes qui partagent une traduction : l'un ne sert jamais de mauvaise réponse pour l'autre. */
function memeSensAsl(x, y) {
  if (x === y) return true;
  const fx = new Set([x.fr, ...x.autres].map(formeComparable));
  return [y.fr, ...y.autres].some(m => fx.has(formeComparable(m)));
}
const distracteursAsl = (s, pool, n = 3) => melanger(pool.filter(x => !memeSensAsl(x, s))).slice(0, n);

function pageAslEntrainement() {
  const aReviser = aslAReviser().length;
  const carte = (href, ic, titre, desc, couleur) => `<a class="carte" href="${href}" style="--c:${couleur}">
    <span class="carte-icone">${icone(ic)}</span><span class="carte-titre">${titre}</span><span class="petit">${desc}</span></a>`;
  app.innerHTML = `
    <a class="retour" href="#/asl">← Accueil ASL</a>
    <h1>S'entraîner en ASL</h1>
    <p class="hero-sous">Chaque bonne réponse fait avancer le signe dans ses boîtes de révision : il reviendra au bon moment.</p>
    <div class="grille">
      ${carte("#/asl/quiz/reviser", "reviser", `Réviser${aReviser ? ` (${aReviser})` : ""}`, aReviser ? "Les signes qui reviennent aujourd'hui" : "Rien à réviser aujourd'hui : bravo !", "#1f6f64")}
      ${carte("#/asl/quiz/tout", "eclair", "Quiz de tous les signes", "10 questions : photos et traductions", "#3a6ea5")}
      ${carte("#/asl/alphabet/quiz", "alphabet", "Quiz des lettres", "Reconnaître les 26 lettres", "#3f7f8f")}
      ${carte("#/asl/alphabet/lire", "livre", "Lire un mot épelé", "Les lettres défilent : quel mot ?", "#93566b")}
    </div>
    <h2>Par thème</h2>
    <div class="grille">${ASL_THEMES.map(t => carte(`#/asl/quiz/${t.id}`, t.icone, echapper(t.titre), `${t.signes.length} signes`, t.couleur)).join("")}</div>`;
}

/** Les photos d'un signe → choisir la traduction. */
function qPhotosMot(s, pool, entete) {
  const choix = melanger([s, ...distracteursAsl(s, pool)]);
  app.innerHTML = `${entete}
    <p class="consigne">Que veut dire ce signe ?</p>
    <div class="quiz quiz-asl"><div>${htmlPostures({ ...s, fr: "à deviner" }, { credits: false })}</div>
      <div class="choix">${choix.map(c => `<button class="btn-choix" data-id="${c.id}">${echapper(c.fr)}</button>`).join("")}</div></div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  return reponseAsl(s);
}
/** Un mot → choisir les bonnes photos. */
function qMotPhotos(s, pool, entete) {
  const choix = melanger([s, ...distracteursAsl(s, pool)]);
  app.innerHTML = `${entete}
    <p class="consigne">Quelles photos montrent « <strong>${echapper(s.fr)}</strong> » (${enAnglais(s.en)}) ?</p>
    <div class="choix-photos-asl">${choix.map((c, i) => `<button class="choix-photo-asl" data-id="${c.id}" aria-label="Proposition ${i + 1}">
      ${c.photos.map(p => `<img src="${echapper(p.url)}" alt="" loading="lazy" decoding="async">`).join("")}</button>`).join("")}</div>
    <div id="retour-quiz" role="status" aria-live="polite"></div>`;
  return reponseAsl(s);
}
function reponseAsl(s) {
  return new Promise(ok => {
    app.querySelectorAll("[data-id]").forEach(b => (b.onclick = async () => {
      const juste = b.dataset.id === s.id;
      const c = ProgressionASL.repondre(s.id, juste);
      majCompteurs();
      app.querySelectorAll("[data-id]").forEach(x => {
        x.disabled = true;
        if (x.dataset.id === s.id) x.classList.add("juste"); else if (x === b) x.classList.add("faux");
      });
      await bandeauReponse(juste, (juste ? "Bravo !" : `C'était « ${echapper(s.fr)} » (${enAnglais(s.en)}).`)
        + (juste ? ` Prochaine révision : ${quandFr(c.prochaine)}.` : " Il reviendra aujourd'hui dans les révisions.")
        + ` <a href="#/asl/signe/${s.id}" target="_blank" rel="noopener">Revoir la fiche</a>`);
      ok(juste);
    }));
  });
}

async function pageAslQuiz(source) {
  const t = aslTheme(source);
  const titre = t ? t.titre : source === "reviser" ? "Révision" : "Tous les signes";
  const retour = t ? `#/asl/theme/${t.id}` : "#/asl/entrainement", sur = "ASL";
  let liste = t ? t.signes : source === "reviser" ? aslAReviser() : ASL.signes;
  if (!t && !["tout", "reviser"].includes(source)) return page404();
  if (!liste.length) {
    app.innerHTML = `<a class="retour" href="#/asl/entrainement">← S'entraîner</a>
      <h1>Rien à réviser aujourd'hui</h1>
      <p class="hero-sous">Aucun signe ASL ne revient aujourd'hui. Faites un quiz pour en apprendre de nouveaux : ils reviendront ici au bon moment.</p>
      <div class="hero-actions"><a class="btn" href="#/asl/quiz/tout">Quiz de tous les signes</a><a class="btn btn-second" href="#/asl/lecons">Leçons</a></div>`;
    return;
  }
  const page = pageCourante;
  const questions = melanger(liste).slice(0, 10), total = questions.length;
  const pool = ASL.signes.length > 8 ? ASL.signes : liste;
  let score = 0;
  const rates = [];
  for (let n = 0; n < total; n++) {
    const s = questions[n], entete = enteteExo(titre, n, total, retour, sur);
    const juste = await (Math.random() < .5 ? qPhotosMot : qMotPhotos)(s, pool, entete);
    if (page !== pageCourante) return;
    if (juste) score++; else rates.push(s);
  }
  finAsl({ titre, surtitre: sur, score, total, retour, libelleRetour: t ? t.titre : "S'entraîner",
    rejouer: () => pageAslQuiz(source), recordId: source === "tout" ? "asl-tout" : null,
    aRevoir: [...new Set(rates)].map(s => `<a class="puce" href="#/asl/signe/${s.id}">${echapper(s.fr)}</a>`) });
}

/** Écran de fin d'un exercice ASL. aRevoir : morceaux de HTML (puces). */
function finAsl({ titre, surtitre, score, total, retour, libelleRetour, rejouer, recordId, aRevoir = [] }) {
  const nouveau = recordId ? Records.noter(recordId, score) : false;
  app.innerHTML = `
    <div class="quiz-fin">
      <span class="surtitre">${echapper(surtitre)} · ${echapper(titre)}</span>
      <h1>${score === total ? "Parfait !" : score >= total / 2 ? "Bien joué !" : "Continuez, ça vient !"}</h1>
      <div class="score-carte avec-anneau">
        <div class="anneau-score">${htmlAnneau(score / total)}<p class="score">${score}<span> / ${total}</span></p></div>
        <span class="visuellement-cache">${score} bonne${score > 1 ? "s" : ""} réponse${score > 1 ? "s" : ""} sur ${total}.</span>
        <span class="petit">${nouveau ? "Nouveau record !" : ""}</span>
      </div>
      ${aRevoir.length ? `<div class="a-revoir"><strong>À revoir</strong><div class="puces">${aRevoir.join("")}</div></div>` : ""}
      <div class="hero-actions">
        <button class="btn" id="rejouer">Recommencer</button>
        <a class="btn btn-second" href="${retour}">${echapper(libelleRetour)}</a>
      </div>
    </div>`;
  document.getElementById("rejouer").onclick = () => { quitterPage(); rejouer(); };
}

// ---------------------------------------------------------------------
// Comprendre l'ASL : grammaire et culture (sources en bas de chaque leçon)
// ---------------------------------------------------------------------
const VIDEO_VEDITZ = "https://upload.wikimedia.org/wikipedia/commons/transcoded/0/04/Preservation_Of_The_Sign_Language_%281913%29%2C_Highest_Quality.webm/Preservation_Of_The_Sign_Language_%281913%29%2C_Highest_Quality.webm.480p.vp9.webm";
const lienSigne = id => `<a href="#/asl/signe/${id}">${echapper(aslSigne(id).fr)} (${enAnglais(aslSigne(id).en)})</a>`;

const LECONS_ASL = [
  {
    id: "langue", titre: "Une langue à part entière", icone: "bulle",
    resume: "L'ASL n'est ni de l'anglais signé, ni une langue universelle.",
    html: () => `
      <p>L'ASL (<span lang="en">American Sign Language</span>) est la langue des communautés sourdes des États-Unis
        et d'une grande partie du Canada anglophone. Comme la LSF, c'est une langue naturelle, avec son vocabulaire et sa grammaire :
        ce n'est pas de l'anglais « traduit mot à mot » avec les mains.</p>
      <p>Les langues des signes ne sont pas universelles. L'ASL et la <strong>BSL</strong> (langue des signes britannique) sont
        deux langues différentes, alors qu'on parle anglais dans les deux pays. Par exemple, la BSL épelle avec les deux mains,
        l'ASL avec une seule.</p>
      <p>On l'apprend ici avec des mots anglais parce que c'est la langue écrite des personnes qui la signent,
        mais une phrase en ASL ne suit pas l'ordre des mots de l'anglais.</p>`,
    sources: [["American Sign Language (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/American_Sign_Language"],
      ["British Sign Language (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/British_Sign_Language"]]
  },
  {
    id: "histoire", titre: "Une cousine de la LSF", icone: "livre",
    resume: "Laurent Clerc, enseignant sourd français, et la première école de Hartford (1817).",
    html: () => `
      <p>En 1816, l'Américain Thomas Hopkins Gallaudet vient en Europe pour apprendre à enseigner aux enfants sourds.
        À Paris, il rencontre <strong>Laurent Clerc</strong>, un enseignant sourd de l'Institut des sourds, qui accepte de partir avec lui.
        Pendant la traversée, Clerc apprend l'anglais écrit à Gallaudet, et Gallaudet apprend la LSF.</p>
      <p>Le 15 avril 1817, ils ouvrent à Hartford (Connecticut) la première école pour sourds d'Amérique du Nord,
        aujourd'hui l'<span lang="en">American School for the Deaf</span>. La LSF apportée par Clerc s'y mélange aux façons de signer
        des élèves venus de toute la région (notamment de l'île de Martha's Vineyard, où l'on signait beaucoup) : l'ASL naît de ce mélange.</p>
      <p>C'est pourquoi l'alphabet de l'ASL ressemble tant à celui de la LSF, et pourquoi beaucoup de signes se ressemblent encore.
        Mais en deux siècles, les deux langues ont évolué chacune de leur côté : ce sont aujourd'hui deux langues distinctes.</p>`,
    sources: [["Laurent Clerc brings sign language from Paris (Gallaudet University Museum)", "https://gallaudet.edu/museum/exhibits/history-through-deaf-eyes/formation-of-a-community/a-language-shared-by-hand-and-heart-laurent-clerc-brings-sign-language-from-paris/"],
      ["American School for the Deaf (Yale University Library)", "https://onlineexhibits.library.yale.edu/s/deaf-culture/page/asd"]]
  },
  {
    id: "visage", titre: "Le visage fait la grammaire", icone: "sourire",
    resume: "Sourcils levés, sourcils froncés, tête qui dit non : ce ne sont pas des détails.",
    html: () => `
      <p>En ASL comme en LSF, les expressions du visage et les mouvements de la tête font partie de la grammaire
        (on parle de marqueurs « non manuels »).</p>
      <ul>
        <li><strong>Question fermée</strong> (réponse oui ou non) : on <strong>lève les sourcils</strong>, souvent en penchant la tête en avant.</li>
        <li><strong>Question ouverte</strong> (qui, quoi, où, pourquoi, comment…) : on <strong>fronce les sourcils</strong>.
          Voir ${lienSigne("what")}, ${lienSigne("where")}, ${lienSigne("who")}.</li>
        <li><strong>Négation</strong> : on <strong>secoue la tête</strong> pendant le signe. Certains signes intègrent la négation dans leur mouvement :
          ${lienSigne("dont-know")} vient de KNOW (savoir), ${lienSigne("dislike")} vient de LIKE (aimer), ${lienSigne("bad")} est le contraire de GOOD.</li>
        <li>L'émotion se lit sur le visage : ${lienSigne("sad")} se signe avec un visage triste, ${lienSigne("happy")} avec un sourire.</li>
      </ul>
      <p>Un même signe peut donc changer de sens selon le visage : ${lienSigne("why")} avec les sourcils froncés pose la question « pourquoi ? »,
        mais avec les sourcils levés, il introduit l'explication (« parce que… »).</p>`,
    sources: [["Nonmanual feature (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/Nonmanual_feature"],
      ["Non-manual markings in ASL (Boston University, ASLLRP)", "https://www.bu.edu/asllrp/av/NM"],
      ["Entrées ASL du Wiktionnaire anglais (déroulé des signes)", "https://en.wiktionary.org/wiki/Wiktionary:About_sign_languages"]]
  },
  {
    id: "pointer", titre: "Pointer pour dire je, tu, il", icone: "main",
    resume: "Les pronoms, les possessifs et les verbes qui vont quelque part.",
    html: () => `
      <p>Pour dire « je », on pointe sa poitrine : ${lienSigne("me")}. Pour « tu », « il » ou « elle », on pointe la personne : ${lienSigne("you")}.
        Si la personne n'est pas là, on lui donne une place dans l'espace devant soi, puis on pointe cette place.</p>
      <p>Les possessifs utilisent la main plate, dirigée vers le possesseur : ${lienSigne("my")}, ${lienSigne("our")}.
        « Nous » se dit en balayant la poitrine d'un côté à l'autre : ${lienSigne("us")}.</p>
      <p>Certains verbes indiquent qui fait l'action et pour qui, par leur direction : ${lienSigne("thank-you")} part vers la personne qu'on remercie,
        ${lienSigne("go")} part vers l'endroit où l'on va, ${lienSigne("move")} va de l'endroit de départ à l'arrivée.</p>`,
    sources: [["Entrées ASL du Wiktionnaire anglais : ME, YOU, US, MY, OUR, THANK-YOU, GO, MOVE", "https://en.wiktionary.org/wiki/1%5Eo-f@Sternum-FingerBack"],
      ["American Sign Language grammar (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/American_Sign_Language_grammar"]]
  },
  {
    id: "questions", titre: "Poser une question", icone: "question",
    resume: "Le mot interrogatif se place souvent à la fin.",
    html: () => `
      <p>En ASL, le signe interrogatif (${lienSigne("what")}, ${lienSigne("where")}, ${lienSigne("who")}, ${lienSigne("why")}, ${lienSigne("how")}…)
        se place souvent <strong>en fin de phrase</strong>, avec les sourcils froncés pendant la question.
        Pour demander le nom de quelqu'un, on signe par exemple : YOUR NAME WHAT? (« ton nom, quoi ? »).</p>
      <p>On peut aussi le signer au début et le répéter à la fin. Ce qui compte surtout, c'est le visage : sans les sourcils froncés,
        la phrase ne ressemble plus à une question.</p>
      <p>Pour une question fermée (oui / non), il n'y a souvent pas de signe interrogatif : seuls les sourcils levés montrent que c'est une question.</p>`,
    sources: [["American Sign Language grammar (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/American_Sign_Language_grammar"],
      ["Nonmanual feature (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/Nonmanual_feature"]]
  },
  {
    id: "epeler", titre: "Épeler avec les doigts", icone: "alphabet",
    resume: "Les prénoms, les noms, et des mots devenus des signes.",
    html: () => `
      <p>On épelle (en anglais : <span lang="en">fingerspelling</span>) les prénoms, les noms de lieux, de marques, et les mots qui n'ont pas de signe.
        L'ASL épelle beaucoup, et vite : il faut apprendre à lire la forme générale du mot plutôt que chaque lettre.</p>
      <p>Certains mots épelés très souvent sont devenus des signes : ${lienSigne("no")} vient de l'épellation N-O.
        D'autres signes reprennent la première lettre du mot anglais : ${lienSigne("brown")} (B), ${lienSigne("yellow")} (Y), ${lienSigne("review")} (R).</p>
      <p><a class="lien-plus" href="#/asl/alphabet">Apprendre l'alphabet ASL →</a></p>`,
    sources: [["American manual alphabet (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/American_manual_alphabet"],
      ["Entrée NO du Wiktionnaire anglais", "https://en.wiktionary.org/wiki/H%5Eo@Side-PalmForward_Flatten"]]
  },
  {
    id: "culture", titre: "La culture sourde américaine", icone: "famille",
    resume: "Gallaudet, « Deaf President Now » et un film de 1913.",
    html: () => `
      <p>Beaucoup de personnes sourdes écrivent <strong>Deaf</strong> avec une majuscule pour parler d'une communauté qui partage une langue et une culture,
        et non seulement d'une surdité.</p>
      <p>À Washington se trouve l'<strong>université Gallaudet</strong> (fondée en 1864), seule université au monde pensée entièrement pour les étudiants sourds,
        où l'on étudie en ASL et en anglais. En 1988, ses étudiants ont mené le mouvement <span lang="en">« Deaf President Now »</span> :
        après une semaine de manifestations, l'université a nommé pour la première fois un président sourd, I. King Jordan.</p>
      <p>Au début du XX<sup>e</sup> siècle, beaucoup d'écoles interdisaient les langues des signes au profit de l'oral. En 1913, George Veditz,
        président de l'association nationale des sourds (NAD), a filmé un discours en ASL pour défendre et « préserver » la langue.
        Ce film est aujourd'hui dans le domaine public :</p>
      <video controls preload="none" playsinline src="${VIDEO_VEDITZ}" aria-label="The Preservation of the Sign Language, George Veditz, 1913"></video>
      <p class="petit">George Veditz, <span lang="en"><em>The Preservation of the Sign Language</em></span> (1913), environ 15 minutes, en ASL ancienne,
        sans sous-titres français. Domaine public, <a href="https://commons.wikimedia.org/wiki/File:Preservation_Of_The_Sign_Language_(1913),_Highest_Quality.webm" target="_blank" rel="noopener">Wikimedia Commons</a>.</p>
      <p>Le signe ${lienSigne("i-love-you")}, qui mélange les lettres I, L et Y, est devenu un symbole de fierté sourde connu dans le monde entier.</p>`,
    sources: [["Gallaudet University (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/Gallaudet_University"],
      ["Deaf President Now (Wikipédia, en anglais)", "https://en.wikipedia.org/wiki/Deaf_President_Now"],
      ["The Preservation of the Sign Language (Wikimedia Commons)", "https://commons.wikimedia.org/wiki/File:Preservation_Of_The_Sign_Language_(1913),_Highest_Quality.webm"],
      ["National Association of the Deaf", "https://www.nad.org/"]]
  },
  {
    id: "apprendre", titre: "Bien apprendre l'ASL", icone: "cible",
    resume: "Ce que ce site permet, et ce qu'il ne remplace pas.",
    html: () => `
      <p>Ce site montre ${ASL.signes.length} signes en photos, avec leur déroulé écrit. C'est un bon début pour reconnaître des signes
        et retenir leur forme, mais une photo ne montre ni la vitesse, ni le rythme, ni le mouvement exact : regardez aussi les vidéos
        des dictionnaires indiqués sur chaque fiche.</p>
      <p>Il n'existe presque pas de vidéos de signes ASL sous licence libre : c'est pour cela que ce site n'en copie pas.
        Pour progresser vraiment, rien ne remplace un cours avec un enseignant sourd et des échanges avec la communauté sourde.</p>
      <p><a class="lien-plus" href="#/asl/sources">Sources, licences et limites →</a></p>`,
    sources: [["Gallaudet University", "https://gallaudet.edu/"], ["National Association of the Deaf", "https://www.nad.org/"]]
  }
];

function pageAslComprendre(id) {
  if (id) {
    const l = LECONS_ASL.find(x => x.id === id);
    if (!l) return page404();
    const i = LECONS_ASL.indexOf(l), suiv = LECONS_ASL[i + 1];
    app.innerHTML = `
      <a class="retour" href="#/asl/comprendre">← Comprendre l'ASL</a>
      <article class="lecon-asl">
        <span class="surtitre">Mini-leçon ${i + 1} / ${LECONS_ASL.length}</span>
        <h1>${echapper(l.titre)}</h1>
        ${l.html()}
        <h2>Sources</h2>
        <ul class="sources-lecon">${l.sources.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${echapper(t)}</a></li>`).join("")}</ul>
      </article>
      <div class="hero-actions nav-asl">${suiv ? `<a class="btn" href="#/asl/comprendre/${suiv.id}">${echapper(suiv.titre)} →</a>` : `<a class="btn" href="#/asl/lecons">Retour aux leçons</a>`}</div>`;
    return;
  }
  app.innerHTML = `
    <a class="retour" href="#/asl">← Accueil ASL</a>
    <h1>Comprendre l'ASL</h1>
    <p class="hero-sous">${LECONS_ASL.length} mini-leçons pour comprendre la grammaire et la culture de la langue des signes américaine.</p>
    <div class="grille">${LECONS_ASL.map((l, i) => `<a class="carte" href="#/asl/comprendre/${l.id}" style="--c:${["#1f6f64", "#3a6ea5", "#93566b", "#7a5aa6"][i % 4]}">
      <span class="carte-icone">${icone(l.icone)}</span><span class="carte-titre">${echapper(l.titre)}</span><span class="petit">${echapper(l.resume)}</span></a>`).join("")}</div>`;
}

/** Sources, licences et limites de la partie ASL. */
function pageAslSources() {
  const auteurs = {};
  for (const s of ASL.signes) for (const p of s.photos) (auteurs[`${p.auteur} (${p.licence})`] ||= new Set()).add(p.page);
  app.innerHTML = `
    <a class="retour" href="#/asl/comprendre">← Comprendre l'ASL</a>
    <h1>Sources et licences de la partie ASL</h1>
    <h2>Photos des signes</h2>
    <ul>${Object.entries(auteurs).map(([a, pages]) => `<li>${echapper(a)} : ${pages.size} photo${pages.size > 1 ? "s" : ""}</li>`).join("")}</ul>
    <p>Photos publiées sur <a href="https://commons.wikimedia.org/wiki/Category:American_Sign_Language" target="_blank" rel="noopener">Wikimedia Commons</a>,
      la plupart pour illustrer le Wiktionnaire anglais. Chaque fiche de signe indique l'auteur et la licence de ses photos, avec un lien vers le fichier d'origine.</p>
    <h2>Dessins de l'alphabet</h2>
    <p>wpclipart.com, domaine public (<a href="https://commons.wikimedia.org/wiki/Category:ASL_letters" target="_blank" rel="noopener">Wikimedia Commons</a>).</p>
    <h2>Descriptions des signes</h2>
    <p>Le déroulé de chaque signe, son origine et ses remarques sont traduits et adaptés des entrées en ASL du
      <a href="https://en.wiktionary.org/" target="_blank" rel="noopener">Wiktionnaire anglais</a> (licence CC BY-SA 4.0).
      Ces textes traduits sont donc eux aussi sous licence <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>.
      Les explications de l'alphabet ont été écrites pour ce site.</p>
    <h2>Film</h2>
    <p>George Veditz, <span lang="en"><em>The Preservation of the Sign Language</em></span> (1913), domaine public, Wikimedia Commons.</p>
    <h2>Limites, en toute franchise</h2>
    <ul>
      <li>Presque aucune vidéo de signe ASL n'est sous licence libre. Les grandes bases de vidéos (ASL Citizen, ASL Signbank, ASL-LEX…)
        interdisent la republication ou l'usage hors recherche : ce site ne les copie pas et renvoie vers des dictionnaires vidéo.</li>
      <li>Les photos montrent les positions du geste, pas son mouvement ni son rythme.</li>
      <li>Seuls les signes qui ont à la fois des photos libres et une description sourcée sont présents : ${ASL.signes.length} signes, aucun n'est inventé.</li>
      <li>Ces contenus n'ont pas encore été relus par des personnes sourdes qui signent l'ASL.</li>
    </ul>`;
}

// ---------------------------------------------------------------------
// Routage des pages ASL : #/asl/<rubrique>/<param>
// ---------------------------------------------------------------------
function pageAsl() {
  const [, , rubrique, param] = (location.hash || "").slice(1).split("/").map(x => decodeURIComponent(x || ""));
  switch (rubrique || "") {
    case "": return pageAslAccueil();
    case "lecons": return pageAslLecons();
    case "theme": return pageAslTheme(param);
    case "signe": return pageAslSigne(param);
    case "signes": return pageAslSignes();
    case "alphabet": return pageAslAlphabet(param);
    case "entrainement": return pageAslEntrainement();
    case "quiz": return pageAslQuiz(param);
    case "comprendre": return pageAslComprendre(param);
    case "sources": return pageAslSources();
    default: return page404();
  }
}
