// Partie ASL (langue des signes américaine) : données, progression à part, sauvegarde.
const test = require("node:test");
const assert = require("node:assert/strict");
const { chargerSite } = require("./charger");

const LICENCES_LIBRES = ["CC BY-SA 3.0", "CC BY-SA 4.0", "CC BY 4.0", "CC0", "Domaine public"];

test("ASL : l'alphabet a ses 26 lettres, chacune avec un dessin et une explication", () => {
  const { ASL_DATA } = chargerSite();
  assert.deepEqual(ASL_DATA.alphabet.map(a => a.l).join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  for (const a of ASL_DATA.alphabet) {
    assert.match(a.img, /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/Sign_language_[A-Z]\.svg$/);
    assert.ok(a.desc.length > 20, a.l);
  }
});

test("ASL : chaque signe a des photos libres, un déroulé sourcé et un thème", () => {
  const { ASL_DATA } = chargerSite();
  const themes = new Set(ASL_DATA.themes.map(t => t.id));
  const ids = new Set();
  for (const s of ASL_DATA.signes) {
    assert.ok(!ids.has(s.id), `identifiant en double : ${s.id}`);
    ids.add(s.id);
    assert.ok(themes.has(s.theme), s.id);
    assert.ok(s.fr && s.en && s.wikt, s.id);
    assert.ok(s.etapes.length >= 1, s.id);
    assert.ok([1, 2].includes(s.mains), s.id);
    assert.ok(s.photos.length >= 1, s.id);
    for (const p of s.photos) {
      assert.ok(LICENCES_LIBRES.includes(p.licence), `${s.id} : licence ${p.licence}`);
      assert.ok(p.auteur, s.id);
      assert.match(p.url, /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//);
      assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  }
  for (const t of ASL_DATA.themes) assert.ok(ASL_DATA.signes.filter(s => s.theme === t.id).length >= 4, `thème trop petit : ${t.id}`);
});

test("ASL : deux signes n'ont jamais la même traduction principale (sinon le quiz serait ambigu)", () => {
  const { ASL_DATA, normaliserReponse } = chargerSite();
  const vus = new Map();
  for (const s of ASL_DATA.signes) {
    const f = normaliserReponse(s.fr);
    assert.ok(!vus.has(f), `« ${s.fr} » : ${vus.get(f)} et ${s.id}`);
    vus.set(f, s.id);
  }
});

test("ASL : la progression est rangée à part de celle de la LSF, mais compte pour la série", () => {
  const { ProgressionASL, Progression } = chargerSite();
  const c = ProgressionASL.repondre("hello", true);
  assert.equal(c.boite, 2);
  assert.equal(c.prochaine, Progression.jour(3));
  assert.equal(Progression.carte("hello"), null);
  assert.equal(Object.keys(Progression.lire().cartes).length, 0);
  assert.ok(Progression.lire().jours.includes(Progression.jour()), "le jour d'entraînement est noté");
  const f = ProgressionASL.repondre("hello", false);
  assert.equal(f.boite, 1);
  assert.equal(f.prochaine, Progression.jour());
  assert.equal(f.echecs, 1);
  assert.deepEqual(ProgressionASL.aReviser(), ["hello"]);
  ProgressionASL.repondre("hello", true); ProgressionASL.repondre("hello", true);
  assert.equal(ProgressionASL.estAppris("hello"), true);
});

test("ASL : la sauvegarde emporte et restaure la progression ASL", () => {
  const site = chargerSite();
  site.ProgressionASL.repondre("red", true);
  site.ProgressionASL.repondre("red", true);
  const s = JSON.parse(JSON.stringify(site.Sauvegarde.creer()));
  assert.equal(s.asl.cartes.red.boite, 3);

  const autre = chargerSite();
  autre.ProgressionASL.repondre("blue-inconnu", false);
  autre.Sauvegarde.restaurer(s, "fusionner");
  assert.equal(autre.ProgressionASL.carte("red").boite, 3);
  assert.ok(autre.ProgressionASL.carte("blue-inconnu"), "la fusion garde ce qui était déjà là");

  const remplace = chargerSite();
  remplace.ProgressionASL.repondre("yes", true);
  remplace.Sauvegarde.restaurer(s, "remplacer");
  assert.equal(remplace.ProgressionASL.carte("yes"), null);
  assert.equal(remplace.ProgressionASL.carte("red").boite, 3);
});

test("ASL : une ancienne sauvegarde (sans partie ASL) se restaure sans rien perdre", () => {
  const site = chargerSite();
  const s = JSON.parse(JSON.stringify(site.Sauvegarde.creer()));
  delete s.asl;
  const autre = chargerSite();
  autre.ProgressionASL.repondre("yes", true);
  autre.Sauvegarde.restaurer(s, "fusionner");
  assert.equal(autre.ProgressionASL.carte("yes").boite, 2);
});

test("ASL : la langue choisie est un réglage (LSF par défaut)", () => {
  const { Reglages } = chargerSite();
  assert.equal(Reglages.langue, "lsf");
  Reglages.changer("langue", "asl");
  assert.equal(Reglages.langue, "asl");
  Reglages.changer("langue", "klingon");
  assert.equal(Reglages.langue, "lsf");
});
