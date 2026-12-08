// Progression de l'apprenant, enregistrée dans le navigateur (localStorage).
//
// Révision intelligente (méthode des boîtes de Leitner) : chaque signe vu est une
// « carte » rangée dans une boîte de 1 à 5.
//  - bonne réponse  -> boîte suivante, le signe revient dans 1, 3, 7, 14 puis 30 jours ;
//  - mauvaise réponse -> retour en boîte 1, le signe revient tout de suite.
// Les signes qu'on oublie reviennent donc souvent, ceux qu'on connaît de plus en plus rarement.

// ---------------------------------------------------------------------
// Profils : plusieurs personnes peuvent apprendre sur le même appareil (famille, classe).
// Un profil = un prénom (ou pseudo) + un personnage, enregistrés dans ce navigateur
// seulement : pas de mot de passe, pas d'e-mail, rien n'est envoyé sur Internet.
// Chaque profil a sa propre progression, ses records et ses réglages :
//  - le premier profil créé (« principal ») garde les clés d'origine, et donc la
//    progression déjà faite avant l'arrivée des profils ;
//  - les suivants utilisent les mêmes clés suivies de « @identifiant ».
// ---------------------------------------------------------------------
const Profils = {
  CLE: "lsf-profils",
  CLES_PERSO: ["lsf-progression-v2", "lsf-asl", "lsf-records", "lsf-reglages", "lsf-derniere-sauvegarde", "lsf-session"],
  NOM_MAX: 24,
  MAX: 8,

  lire() {
    try {
      const d = JSON.parse(localStorage.getItem(this.CLE));
      if (d && Array.isArray(d.liste)) return { actif: d.actif ?? null, liste: d.liste };
    } catch { /* illisible : aucun profil */ }
    return { actif: null, liste: [] };
  },
  sauver(d) { try { localStorage.setItem(this.CLE, JSON.stringify(d)); } catch { /* navigation privée */ } },

  /** Le profil en cours d'utilisation (ou null s'il n'y en a pas encore). */
  actif() {
    const d = this.lire();
    return d.liste.find(p => p.id === d.actif) || null;
  },
  /** Clé de stockage d'une donnée personnelle pour le profil actif. */
  cle(base) {
    const p = this.actif();
    return !p || p.principal ? base : `${base}@${p.id}`;
  },
  nettoyerNom(nom) {
    return String(nom ?? "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, this.NOM_MAX);
  },

  /** Crée un profil et le rend actif. Renvoie le profil, ou null si le prénom est vide / trop de profils. */
  creer(nom, avatar) {
    nom = this.nettoyerNom(nom);
    const d = this.lire();
    if (!nom || d.liste.length >= this.MAX) return null;
    const id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const profil = { id, nom, avatar: Avatar.verifier(avatar), cree: Progression.jour(), principal: !d.liste.some(p => p.principal) };
    d.liste.push(profil);
    d.actif = id;
    this.sauver(d);
    return profil;
  },
  /** compte : { id, pseudo } du compte en ligne rattaché (js/en-ligne.js), ou null pour le détacher. */
  modifier(id, { nom, avatar, compte } = {}) {
    const d = this.lire(), p = d.liste.find(x => x.id === id);
    if (!p) return null;
    if (nom !== undefined && this.nettoyerNom(nom)) p.nom = this.nettoyerNom(nom);
    if (avatar !== undefined) p.avatar = Avatar.verifier(avatar);
    if (compte !== undefined) { if (compte) p.compte = { id: String(compte.id), pseudo: String(compte.pseudo) }; else delete p.compte; }
    this.sauver(d);
    return p;
  },
  choisir(id) {
    const d = this.lire();
    if (!d.liste.some(p => p.id === id)) return false;
    d.actif = id;
    this.sauver(d);
    return true;
  },
  /** Supprime un profil ET toutes ses données (progression, records, réglages). */
  supprimer(id) {
    const d = this.lire(), p = d.liste.find(x => x.id === id);
    if (!p) return;
    for (const base of this.CLES_PERSO) {
      try { localStorage.removeItem(p.principal ? base : `${base}@${p.id}`); } catch { /* navigation privée */ }
    }
    d.liste = d.liste.filter(x => x.id !== id);
    if (d.actif === id) d.actif = d.liste[0]?.id ?? null;
    this.sauver(d);
  }
};

// Personnage de l'avatar : chaque trait est un indice dans les listes de Avatar (js/avatar.js
// pour le dessin). Ici, seulement la vérification, pour que les tests puissent s'en servir.
const Avatar = {
  TRAITS: { peau: 6, coiffure: 10, cheveux: 9, lunettes: 3, barbe: 3, haut: 3, tenue: 8, fond: 8 },
  DEFAUT: { peau: 1, coiffure: 1, cheveux: 2, lunettes: 0, barbe: 0, haut: 0, tenue: 0, fond: 0 },
  verifier(a) {
    const propre = { ...this.DEFAUT };
    if (a && typeof a === "object") for (const [t, n] of Object.entries(this.TRAITS)) {
      const v = Math.round(+a[t]);
      if (v >= 0 && v < n) propre[t] = v;
    }
    return propre;
  },
  auHasard() {
    return Object.fromEntries(Object.entries(this.TRAITS).map(([t, n]) => [t, Math.floor(Math.random() * n)]));
  }
};

/** Une donnée personnelle a changé : le compte en ligne (s'il y en a un) l'enverra bientôt. */
function signalerChangement() {
  if (typeof EnLigne !== "undefined") EnLigne.changement();
}

const Progression = {
  get CLE() { return Profils.cle("lsf-progression-v2"); },
  INTERVALLES: [0, 1, 3, 7, 14, 30], // jours d'attente selon la boîte (indice = n° de boîte)

  lire() {
    try {
      const p = JSON.parse(localStorage.getItem(this.CLE));
      if (!p || !p.cartes) return this.vide();
      p.journal ||= {}; // progressions enregistrées avant le journal
      p.carnet ||= {};
      p.reprises ||= [];
      return p;
    } catch {
      return this.vide();
    }
  },
  // journal : pour chaque jour, q = questions, j = bonnes réponses, n = nouveaux signes vus,
  // a = signes appris, x = exercices sans signe précis (épeler, phrases…)
  // carnet : signes mis de côté avec l'étoile (signe -> date) ;
  // reprises : jours manqués « rattrapés » gratuitement pour garder la série (voir etatSerie).
  vide() { return { cartes: {}, quiz: { bonnes: 0, total: 0 }, jours: [], journal: {}, carnet: {}, reprises: [] }; },
  sauver(p) {
    try { localStorage.setItem(this.CLE, JSON.stringify(p)); } catch { /* navigation privée */ }
    signalerChangement();
  },

  // Dates en heure locale (« aujourd'hui » pour la personne, pas pour Greenwich)
  jour(decalage = 0) {
    const d = new Date();
    d.setDate(d.getDate() + decalage);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  },
  noterActivite(p) {
    const auj = this.jour();
    if (!p.jours.includes(auj)) p.jours.push(auj);
    p.journal ||= {};
    return (p.journal[auj] ||= { q: 0, j: 0, n: 0, a: 0, x: 0 });
  },
  appris(c) { return !!(c && (c.appris || c.boite >= 3)); },

  carte(k) { return this.lire().cartes[k] || null; },
  estAppris(k) { return this.appris(this.carte(k)); },

  /** Bouton « Marquer comme appris » : le signe entre dans les révisions (premier rappel demain). */
  basculerAppris(k) {
    const p = this.lire();
    const c = p.cartes[k], avant = this.appris(c);
    const j = this.noterActivite(p);
    if (!c) { p.cartes[k] = { boite: 1, prochaine: this.jour(1), appris: true, vues: 0, justes: 0 }; j.n++; }
    else c.appris = !c.appris;
    if (!avant && this.appris(p.cartes[k])) j.a++;
    this.sauver(p);
    return !!p.cartes[k].appris;
  },

  /** Réponse à une question de quiz sur le signe k. */
  repondre(k, juste) {
    const p = this.lire();
    const jr = this.noterActivite(p);
    if (!p.cartes[k]) jr.n++;
    const c = p.cartes[k] ||= { boite: 1, prochaine: this.jour(), appris: false, vues: 0, justes: 0 };
    const avant = this.appris(c);
    c.vues++;
    if (juste) {
      c.justes++;
      c.boite = Math.min(5, c.boite + 1);
      c.prochaine = this.jour(this.INTERVALLES[c.boite]);
    } else {
      c.boite = 1;
      c.prochaine = this.jour();
      c.echecs = (c.echecs || 0) + 1;
    }
    p.quiz.total++;
    if (juste) p.quiz.bonnes++;
    jr.q++;
    if (juste) jr.j++;
    if (!avant && this.appris(c)) jr.a++;
    this.sauver(p);
    return c;
  },

  // Auto-évaluation (page Réviser, cartes) : la personne dit elle-même si elle savait.
  //  0 « À revoir » -> boîte 1, revient aujourd'hui ;  1 « Difficile » -> même boîte ;
  //  2 « Bien » -> boîte suivante ;                      3 « Facile » -> deux boîtes plus loin.
  NOTES: ["À revoir", "Difficile", "Bien", "Facile"],
  evaluer(k, note) {
    const p = this.lire();
    const jr = this.noterActivite(p);
    if (!p.cartes[k]) jr.n++;
    const c = p.cartes[k] ||= { boite: 1, prochaine: this.jour(), appris: false, vues: 0, justes: 0 };
    const avant = this.appris(c);
    c.vues++;
    if (note <= 0) {
      c.boite = 1;
      c.prochaine = this.jour();
      c.echecs = (c.echecs || 0) + 1;
    } else {
      if (note >= 2) c.justes++;
      c.boite = Math.min(5, c.boite + (note >= 3 ? 2 : note === 2 ? 1 : 0));
      // « Difficile » ne fait pas avancer, mais repousse au moins à demain
      c.prochaine = this.jour(Math.max(1, this.INTERVALLES[c.boite]));
    }
    jr.q++;
    if (note >= 2) jr.j++;
    if (!avant && this.appris(c)) jr.a++;
    this.sauver(p);
    return c;
  },

  /** « Ajouter à mes révisions » depuis le dictionnaire : le signe revient dès aujourd'hui. */
  ajouterRevision(k) {
    const p = this.lire();
    if (p.cartes[k]) return p.cartes[k];
    this.noterActivite(p).n++;
    const c = (p.cartes[k] = { boite: 1, prochaine: this.jour(), appris: false, vues: 0, justes: 0 });
    this.sauver(p);
    return c;
  },

  // --- Carnet : les signes marqués d'une étoile ---
  dansCarnet(k) { return !!this.lire().carnet[k]; },
  basculerCarnet(k) {
    const p = this.lire();
    if (p.carnet[k]) delete p.carnet[k]; else p.carnet[k] = this.jour();
    this.sauver(p);
    return !!p.carnet[k];
  },
  carnet() { return Object.keys(this.lire().carnet); },

  // --- Signes difficiles : ratés souvent (4 fois ou plus) et pas encore bien sus ---
  SEUIL_DIFFICILE: 4,
  difficile(c) { return !!c && (c.echecs || 0) >= this.SEUIL_DIFFICILE && c.boite < 4; },
  difficiles() {
    return Object.entries(this.lire().cartes).filter(([, c]) => this.difficile(c))
      .sort((a, b) => b[1].echecs - a[1].echecs).map(([k]) => k);
  },

  /** « Mes signes » : découvert (boîtes 1-2), reconnu (3-4) ou maîtrisé (5). */
  niveau(c) { return !c ? null : c.boite >= 5 ? "maitrise" : c.boite >= 3 ? "reconnu" : "decouvert"; },

  /** Prochaine date de révision parmi ces signes (après aujourd'hui), et combien y reviennent. */
  prochaineRevision(cles) {
    const auj = this.jour(), cartes = this.lire().cartes;
    const dates = cles.map(k => cartes[k]?.prochaine).filter(d => d && d > auj).sort();
    return dates.length ? { date: dates[0], n: dates.filter(d => d === dates[0]).length } : null;
  },

  /** Signes à réviser aujourd'hui (les plus en retard d'abord). */
  aReviser() {
    const auj = this.jour();
    return Object.entries(this.lire().cartes)
      .filter(([, c]) => c.prochaine <= auj)
      .sort((a, b) => a[1].prochaine.localeCompare(b[1].prochaine) || a[1].boite - b[1].boite)
      .map(([k]) => k);
  },
  parBoite() {
    const n = [0, 0, 0, 0, 0, 0];
    for (const c of Object.values(this.lire().cartes)) n[c.boite]++;
    return n;
  },
  // ---------------------------------------------------------------------
  // Série de jours, version bienveillante :
  //  - une seule activité (une question, une leçon, un exercice) suffit pour compter la journée ;
  //  - la série ne se perd pas avant la fin de la journée ;
  //  - tous les 7 jours d'activité, la série gagne un jour de repos (2 au plus) : un jour manqué
  //    est alors couvert tout seul. Rien n'est jamais payant ;
  //  - une série cassée depuis peu peut être reprise gratuitement, une fois par mois (reprendreSerie).
  // ---------------------------------------------------------------------
  REPOS_TOUS_LES: 7,
  REPOS_MAX: 2,
  PALIERS: [7, 30, 100],
  /** Le jour j décalé de n jours (dates « AAAA-MM-JJ », heure locale). */
  decaler(j, n) {
    const d = new Date(j + "T12:00:00");
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  },
  joursActifs(p) { return new Set([...(p.jours || []), ...(p.reprises || [])]); },
  /**
   * État de la série : jours (série en cours), meilleure, repos (jours de repos en réserve),
   * couverts (jours manqués couverts par un repos), aujourdhui (déjà une activité aujourd'hui ?),
   * cassure (dernière série perdue : { jour du premier jour manqué, serie }).
   */
  etatSerie(p = this.lire()) {
    const actifs = this.joursActifs(p), auj = this.jour();
    const r = { jours: 0, meilleure: 0, repos: 0, couverts: [], aujourdhui: actifs.has(auj), cassure: null };
    const premier = [...actifs].filter(j => j <= auj).sort()[0];
    if (!premier) return r;
    let n = 0, repos = 0, depuisGain = 0;
    for (let j = premier; j <= auj; j = this.decaler(j, 1)) {
      if (actifs.has(j)) {
        n++;
        r.meilleure = Math.max(r.meilleure, n);
        if (++depuisGain === this.REPOS_TOUS_LES) { depuisGain = 0; repos = Math.min(this.REPOS_MAX, repos + 1); }
      } else if (j === auj) {
        // la journée n'est pas finie : rien n'est perdu
      } else if (n > 0 && repos > 0) {
        repos--;
        r.couverts.push(j);
      } else {
        if (n > 0) r.cassure = { jour: j, serie: n };
        n = 0; repos = 0; depuisGain = 0;
      }
    }
    r.jours = n;
    r.repos = repos;
    return r;
  },
  serie() { return this.etatSerie().jours; },
  /** Semaines d'affilée (du lundi au dimanche) avec au moins une activité : pour qui préfère ce rythme. */
  semaines(p = this.lire()) {
    const lundi = j => { const d = new Date(j + "T12:00:00"); return this.decaler(j, -((d.getDay() + 6) % 7)); };
    const s = new Set([...this.joursActifs(p)].map(lundi));
    let w = lundi(this.jour()), n = 0;
    if (!s.has(w)) w = this.decaler(w, -7); // semaine en cours pas encore commencée : rien n'est perdu
    while (s.has(w)) { n++; w = this.decaler(w, -7); }
    return n;
  },
  /**
   * Reprise gratuite d'une série perdue : si une série d'au moins 3 jours s'est arrêtée il y a
   * peu (3 jours manqués au plus, le dernier il y a 3 jours au plus), et pas de reprise ce mois-ci.
   */
  repriseProposee(p = this.lire()) {
    const c = this.etatSerie(p).cassure;
    if (!c || c.serie < 3) return null;
    const actifs = this.joursActifs(p), auj = this.jour(), manques = [];
    for (let j = c.jour; j < auj && !actifs.has(j); j = this.decaler(j, 1)) manques.push(j);
    if (!manques.length || manques.length > 3 || manques[manques.length - 1] < this.jour(-3)) return null;
    if ((p.reprises || []).some(j => j >= this.jour(-35))) return null;
    return { serie: c.serie, manques };
  },
  reprendreSerie() {
    const p = this.lire(), r = this.repriseProposee(p);
    if (!r) return false;
    p.reprises = [...new Set([...p.reprises, ...r.manques])].sort();
    this.sauver(p);
    return true;
  },
  /** Activité sans signe précis (épeler, phrases…) : compte quand même pour la série de jours. */
  activite() {
    const p = this.lire();
    this.noterActivite(p).x++;
    this.sauver(p);
  },
  /** Plus longue série (jours de repos et reprises compris). */
  meilleureSerie() { return this.etatSerie().meilleure; },
  reinitialiser() {
    this.sauver(this.vide());
    if (typeof Records !== "undefined") Records.reinitialiser();
  }
};

// Progression en langue des signes américaine (ASL), à part de celle de la LSF : mêmes boîtes
// de révision, mais d'autres signes. Les jours d'entraînement comptent dans la même série.
const ProgressionASL = {
  get CLE() { return Profils.cle("lsf-asl"); },
  lire() {
    try {
      const p = JSON.parse(localStorage.getItem(this.CLE));
      if (p && p.cartes && typeof p.cartes === "object") return p;
    } catch { /* illisible : on repart de zéro */ }
    return { cartes: {} };
  },
  sauver(p) {
    try { localStorage.setItem(this.CLE, JSON.stringify(p)); } catch { /* navigation privée */ }
    signalerChangement();
  },
  carte(id) { return this.lire().cartes[id] || null; },
  estAppris(id) { return Progression.appris(this.carte(id)); },
  /** Réponse à une question sur le signe id (même règle que Progression.repondre). */
  repondre(id, juste) {
    const p = this.lire();
    const c = p.cartes[id] ||= { boite: 1, prochaine: Progression.jour(), appris: false, vues: 0, justes: 0 };
    c.vues++;
    if (juste) {
      c.justes++;
      c.boite = Math.min(5, c.boite + 1);
      c.prochaine = Progression.jour(Progression.INTERVALLES[c.boite]);
    } else {
      c.boite = 1;
      c.prochaine = Progression.jour();
      c.echecs = (c.echecs || 0) + 1;
    }
    this.sauver(p);
    Progression.activite(); // un jour d'entraînement, pour la série
    return c;
  },
  /** Signes dont la révision tombe aujourd'hui ou avant. */
  aReviser() {
    const auj = Progression.jour();
    return Object.entries(this.lire().cartes).filter(([, c]) => c.prochaine <= auj).map(([id]) => id);
  },
  reinitialiser() { this.sauver({ cartes: {} }); }
};


// Records des exercices (page « S'entraîner ») et défis du jour réussis.
//  sens « max » : plus c'est haut, mieux c'est ; « min » : plus c'est bas (ex. nombre de coups).
const Records = {
  get CLE() { return Profils.cle("lsf-records"); },
  SENS: { sprint: "max", paires: "min", ecrire: "max", epeler: "max", comprendre: "max", construire: "max", lire: "max",
    "asl-lettres": "max", "asl-lire": "max", "asl-tout": "max" },
  vide() { return { meilleurs: {}, defis: {}, lecons: {} }; },
  lire() {
    try {
      const r = JSON.parse(localStorage.getItem(this.CLE));
      return r && r.meilleurs && r.defis ? { lecons: {}, ...r } : this.vide();
    } catch { return this.vide(); }
  },
  sauver(r) { try { localStorage.setItem(this.CLE, JSON.stringify(r)); } catch { /* navigation privée */ } signalerChangement(); },
  meilleur(nom) { return this.lire().meilleurs[nom] ?? null; },
  /** Enregistre un score ; renvoie true si c'est un nouveau record. */
  noter(nom, valeur) {
    const r = this.lire(), ancien = r.meilleurs[nom];
    const mieux = ancien == null || (this.SENS[nom] === "min" ? valeur < ancien : valeur > ancien);
    if (mieux) { r.meilleurs[nom] = valeur; this.sauver(r); }
    return mieux && ancien != null;
  },
  defiDuJour() { return this.lire().defis[Progression.jour()] ?? null; },
  noterDefi(score) {
    const r = this.lire(), auj = Progression.jour();
    r.defis[auj] = Math.max(score, r.defis[auj] ?? 0);
    this.sauver(r);
  },
  nbDefis() { return Object.keys(this.lire().defis).length; },
  /** Mini-leçons « Comprendre la LSF » terminées : identifiant -> date de la première lecture. */
  leconFaite(id) { return !!this.lire().lecons[id]; },
  noterLecon(id) {
    const r = this.lire();
    if (!r.lecons[id]) { r.lecons[id] = Progression.jour(); this.sauver(r); }
  },
  /** Fusion de deux jeux de records (sauvegarde) : on garde le meilleur de chaque. */
  fusionner(a, b) {
    const r = { meilleurs: { ...a.meilleurs }, defis: { ...a.defis }, lecons: { ...b.lecons, ...a.lecons } };
    for (const [nom, v] of Object.entries(b.meilleurs)) {
      const x = r.meilleurs[nom];
      r.meilleurs[nom] = x == null ? v : (this.SENS[nom] === "min" ? Math.min(x, v) : Math.max(x, v));
    }
    for (const [j, s] of Object.entries(b.defis)) r.defis[j] = Math.max(s, r.defis[j] ?? 0);
    return r;
  },
  /** Nettoie des records lus dans une sauvegarde. */
  verifier(r) {
    const propre = this.vide();
    if (!r || typeof r !== "object") return propre;
    for (const [nom, v] of Object.entries(r.meilleurs || {})) if (nom in this.SENS && Number.isFinite(+v) && +v >= 0) propre.meilleurs[nom] = +v;
    for (const [j, s] of Object.entries(r.defis || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(j) && Number.isFinite(+s)) propre.defis[j] = Math.max(0, Math.min(10, +s));
    for (const [id, j] of Object.entries(r.lecons || {})) if (/^[a-z0-9-]{1,40}$/.test(id) && /^\d{4}-\d{2}-\d{2}$/.test(j)) propre.lecons[id] = j;
    return propre;
  },
  reinitialiser() { this.sauver(this.vide()); }
};

// Réglages de l'apprenant, rangés à part : « Réinitialiser ma progression » ne les efface pas.
//  - gaucher : vidéos et photos retournées comme dans un miroir, directions inversées ;
//  - theme : « clair » (par défaut), « sombre » (gris-vert doux) ou « auto » (comme l'appareil) ;
//  - serie : la série affichée en « jours », en « semaines », ou « masquee » ;
//  - langue : « lsf » (langue des signes française) ou « asl » (américaine), choisie sur l'accueil.
const Reglages = {
  get CLE() { return Profils.cle("lsf-reglages"); },
  DEFAUT: { gaucher: false, theme: "clair", serie: "jours", langue: "lsf" },
  THEMES: ["clair", "sombre", "auto"],
  SERIES: ["jours", "semaines", "masquee"],
  LANGUES: ["lsf", "asl"],
  lire() {
    try { return { ...this.DEFAUT, ...JSON.parse(localStorage.getItem(this.CLE) || "{}") }; }
    catch { return { ...this.DEFAUT }; }
  },
  changer(cle, valeur) {
    const r = this.lire();
    r[cle] = valeur;
    try { localStorage.setItem(this.CLE, JSON.stringify(r)); } catch { /* navigation privée */ }
    return r;
  },
  get gaucher() { return !!this.lire().gaucher; },
  get theme() { const t = this.lire().theme; return this.THEMES.includes(t) ? t : "clair"; },
  get serie() { const s = this.lire().serie; return this.SERIES.includes(s) ? s : "jours"; },
  get langue() { const l = this.lire().langue; return this.LANGUES.includes(l) ? l : "lsf"; }
};

// Sauvegarde : la progression ne vit que dans ce navigateur. Pour ne pas la perdre (historique
// vidé, autre appareil), on peut la télécharger dans un fichier, ou la copier sous forme de
// code, puis la restaurer ailleurs.
const Sauvegarde = {
  APP: "signes-en-main",
  VERSION: 1,
  PREFIXE_CODE: "SEM1.",
  get CLE_DATE() { return Profils.cle("lsf-derniere-sauvegarde"); },
  JOUR: /^\d{4}-\d{2}-\d{2}$/,

  creer() {
    const profil = Profils.actif();
    return { app: this.APP, version: this.VERSION, date: new Date().toISOString(),
      progression: Progression.lire(), asl: ProgressionASL.lire(), reglages: Reglages.lire(), records: Records.lire(),
      ...(profil ? { profil: { nom: profil.nom, avatar: profil.avatar, cree: profil.cree } } : {}) };
  },
  nomFichier() { return `signes-en-main-sauvegarde-${Progression.jour()}.json`; },

  /** Vérifie une sauvegarde lue dans un fichier ou un code. Renvoie la sauvegarde nettoyée, ou lève une erreur lisible. */
  /** Cartes de révision lisibles seulement (boîte 1 à 5, date valide) ; les autres sont ignorées. */
  verifierCartes(source) {
    const cartes = {};
    for (const [k, c] of Object.entries(source && typeof source === "object" && !Array.isArray(source) ? source : {})) {
      const boite = Math.round(+c?.boite);
      if (k.length > 80 || !(boite >= 1 && boite <= 5) || !this.JOUR.test(c.prochaine)) continue; // carte abîmée : ignorée
      cartes[k] = { boite, prochaine: c.prochaine, appris: !!c.appris,
        vues: Math.max(0, Math.round(+c.vues) || 0), justes: Math.max(0, Math.round(+c.justes) || 0) };
      const echecs = Math.max(0, Math.round(+c.echecs) || 0);
      if (echecs) cartes[k].echecs = echecs;
    }
    return cartes;
  },
  /** Pour chaque signe, la version la plus travaillée des deux. */
  fusionnerCartes(a, b) {
    const cartes = { ...a };
    for (const [k, cb] of Object.entries(b)) {
      const ca = cartes[k];
      if (!ca) { cartes[k] = { ...cb }; continue; }
      const garder = cb.vues > ca.vues || (cb.vues === ca.vues && (cb.boite > ca.boite || (cb.boite === ca.boite && cb.prochaine > ca.prochaine))) ? cb : ca;
      cartes[k] = { ...garder, appris: ca.appris || cb.appris };
      const echecs = Math.max(ca.echecs || 0, cb.echecs || 0); // compteur d'échecs : le plus grand
      if (echecs) cartes[k].echecs = echecs; else delete cartes[k].echecs;
    }
    return cartes;
  },

  verifier(s) {
    if (!s || typeof s !== "object" || s.app !== this.APP) throw new Error("Ce fichier n'est pas une sauvegarde de Signes en main.");
    if (s.version > this.VERSION) throw new Error("Cette sauvegarde vient d'une version plus récente du site.");
    const p = s.progression;
    if (!p || typeof p.cartes !== "object" || Array.isArray(p.cartes)) throw new Error("La sauvegarde est abîmée (progression illisible).");
    const cartes = this.verifierCartes(p.cartes);
    const carnet = {};
    for (const [k, j] of Object.entries(p.carnet && typeof p.carnet === "object" ? p.carnet : {})) if (k.length <= 80 && this.JOUR.test(j)) carnet[k] = j;
    const reprises = [...new Set((Array.isArray(p.reprises) ? p.reprises : []).filter(j => this.JOUR.test(j)))].sort();
    const quiz = { bonnes: Math.max(0, +p.quiz?.bonnes || 0), total: Math.max(0, +p.quiz?.total || 0) };
    const jours = [...new Set((Array.isArray(p.jours) ? p.jours : []).filter(j => this.JOUR.test(j)))].sort();
    const journal = {};
    for (const [j, e] of Object.entries(p.journal && typeof p.journal === "object" ? p.journal : {})) {
      if (!this.JOUR.test(j) || !e || typeof e !== "object") continue;
      journal[j] = Object.fromEntries(["q", "j", "n", "a", "x"].map(c => [c, Math.max(0, Math.round(+e[c]) || 0)]));
    }
    const profil = s.profil && typeof s.profil === "object" && Profils.nettoyerNom(s.profil.nom)
      ? { nom: Profils.nettoyerNom(s.profil.nom), avatar: Avatar.verifier(s.profil.avatar), cree: this.JOUR.test(s.profil.cree) ? s.profil.cree : null }
      : null;
    const reglages = { ...Reglages.DEFAUT, ...(s.reglages && typeof s.reglages === "object" ? s.reglages : {}) };
    return { app: this.APP, version: this.VERSION, date: s.date, progression: { cartes, quiz, jours, journal, carnet, reprises }, reglages,
      asl: { cartes: this.verifierCartes(s.asl?.cartes) }, records: Records.verifier(s.records), profil };
  },

  /**
   * Fusion de deux progressions (ex. ordinateur + téléphone) : pour chaque signe, on garde
   * la version la plus travaillée ; les jours d'activité s'additionnent.
   */
  fusionner(a, b) {
    const cartes = this.fusionnerCartes(a.cartes, b.cartes);
    const quiz = (b.quiz.total > a.quiz.total ? b : a).quiz;
    // journal : pour un même jour, on garde le plus grand nombre de chaque compteur
    const journal = {};
    for (const src of [a.journal || {}, b.journal || {}]) for (const [j, e] of Object.entries(src)) {
      const x = journal[j] ||= { q: 0, j: 0, n: 0, a: 0, x: 0 };
      for (const c of Object.keys(x)) x[c] = Math.max(x[c], e[c] || 0);
    }
    return { cartes, quiz: { ...quiz }, jours: [...new Set([...a.jours, ...b.jours])].sort(), journal,
      carnet: { ...(b.carnet || {}), ...(a.carnet || {}) }, reprises: [...new Set([...(a.reprises || []), ...(b.reprises || [])])].sort() };
  },

  /** mode « fusionner » (garde aussi la progression actuelle) ou « remplacer ». */
  restaurer(sauvegarde, mode = "fusionner") {
    const s = this.verifier(sauvegarde);
    // le profil enregistré : recréé s'il n'y en a pas encore ici, repris en mode « remplacer »
    if (s.profil) {
      const actif = Profils.actif();
      if (!actif) Profils.creer(s.profil.nom, s.profil.avatar);
      else if (mode === "remplacer") Profils.modifier(actif.id, { nom: s.profil.nom, avatar: s.profil.avatar });
    }
    const p = mode === "remplacer" ? s.progression : this.fusionner(Progression.lire(), s.progression);
    Progression.sauver(p);
    ProgressionASL.sauver(mode === "remplacer" ? s.asl : { cartes: this.fusionnerCartes(ProgressionASL.lire().cartes, s.asl.cartes) });
    Records.sauver(mode === "remplacer" ? s.records : Records.fusionner(Records.lire(), s.records));
    if (mode === "remplacer") {
      Reglages.changer("gaucher", !!s.reglages.gaucher);
      if (Reglages.THEMES.includes(s.reglages.theme)) Reglages.changer("theme", s.reglages.theme);
      if (Reglages.SERIES.includes(s.reglages.serie)) Reglages.changer("serie", s.reglages.serie);
      if (Reglages.LANGUES.includes(s.reglages.langue)) Reglages.changer("langue", s.reglages.langue);
    }
    return p;
  },

  resume(p) {
    const vus = Object.keys(p.cartes).length;
    const appris = Object.values(p.cartes).filter(c => c.appris || c.boite >= 3).length;
    return { vus, appris, jours: p.jours.length };
  },

  noterExport() { try { localStorage.setItem(this.CLE_DATE, new Date().toISOString()); } catch { /* navigation privée */ } },
  derniereDate() { try { return localStorage.getItem(this.CLE_DATE); } catch { return null; } },
  /** Faut-il rappeler de sauvegarder ? (des signes travaillés, et pas de sauvegarde depuis 14 jours) */
  conseillee() {
    if (Object.keys(Progression.lire().cartes).length < 10) return false;
    // compte en ligne : la progression y est déjà enregistrée
    if (typeof EnLigne !== "undefined" && EnLigne.connecte()) return false;
    const d = this.derniereDate();
    return !d || Date.now() - new Date(d).getTime() > 14 * 864e5;
  },

  // Code de transfert : la sauvegarde compressée (gzip) puis écrite en lettres et chiffres,
  // pour la coller sur un autre appareil (par message, e-mail…).
  async versCode(s = this.creer()) {
    const flux = new Blob([JSON.stringify(s)]).stream().pipeThrough(new CompressionStream("gzip"));
    const octets = new Uint8Array(await new Response(flux).arrayBuffer());
    let bin = "";
    for (let i = 0; i < octets.length; i += 8192) bin += String.fromCharCode(...octets.subarray(i, i + 8192));
    return this.PREFIXE_CODE + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  async depuisCode(code) {
    const brut = String(code).replace(/\s+/g, "");
    if (!brut.startsWith(this.PREFIXE_CODE)) throw new Error("Ce code n'est pas un code de Signes en main (il doit commencer par « SEM1. »).");
    try {
      const b64 = brut.slice(this.PREFIXE_CODE.length).replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
      const octets = Uint8Array.from(bin, c => c.charCodeAt(0));
      const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream("gzip"));
      return JSON.parse(await new Response(flux).text());
    } catch {
      throw new Error("Ce code est incomplet ou abîmé : recopiez-le en entier.");
    }
  }
};
