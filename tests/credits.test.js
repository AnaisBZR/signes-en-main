// Tests de la page « Crédits et licences » et de ce qui est publié en ligne.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chargerSite, RACINE } = require("./charger");

const site = chargerSite();

test("chaque licence utilisée est expliquée, avec un lien vers son texte", () => {
  const utilisees = new Set([...site.DICTIONNAIRE.flatMap(e => e.videos.map(v => v.licence)), ...site.ALPHABET.map(p => p.licence)]);
  for (const l of utilisees) {
    assert.ok(site.LICENCES[l], `licence « ${l} » non expliquée sur la page Crédits`);
    assert.match(site.LICENCES[l].url, /^https:\/\/creativecommons\.org\//);
  }
});

test("la page Crédits compte toutes les vidéos, sans perdre d'auteur", () => {
  const auteurs = site.auteursVideos();
  const total = site.DICTIONNAIRE.reduce((s, e) => s + e.videos.length, 0);
  assert.equal(auteurs.reduce((s, a) => s + a.n, 0), total);
  assert.ok(auteurs.every(a => a.nom && a.nom !== "Auteur inconnu"), "chaque vidéo a un auteur");
  assert.equal(site.nomAuteur("Original video: Jauvert LauraVideo editing: Edouard-lopez"), "Laura Jauvert");
});

test("le site publié n'utilise que des fichiers publiés par le workflow", () => {
  // .github/workflows/publier.yml ne copie que certains fichiers et dossiers : un lien vers ailleurs serait cassé en ligne
  const yml = fs.readFileSync(path.join(RACINE, ".github/workflows/publier.yml"), "utf8");
  const publies = yml.match(/cp -r (.+) _site\//)[1].trim().split(/\s+/);
  const estPublie = u => publies.some(p => u === p || u.startsWith(p + "/"));
  const html = fs.readFileSync(path.join(RACINE, "index.html"), "utf8");
  const locaux = [...html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)].map(m => m[1]).filter(u => !u.startsWith("data:"));
  // fichiers gardés pour le hors-ligne par le service worker
  const sw = fs.readFileSync(path.join(RACINE, "sw.js"), "utf8");
  const horsLigne = JSON.parse(sw.match(/const FICHIERS = (\[[^\]]*\]);/)[1]).map(u => u.split("?")[0]);
  assert.ok(horsLigne.length > 10, "sw.js a bien sa liste (scripts/versionner.py)");
  for (const u of [...locaux, ...horsLigne, "sw.js"]) {
    if (u === "studio/") continue; // lien affiché seulement en local
    assert.ok(estPublie(u), `« ${u} » est utilisé mais ne sera pas publié`);
    assert.ok(fs.existsSync(path.join(RACINE, u)), `${u} n'existe pas`);
  }
  // la liste du service worker suit les versions de index.html
  for (const m of html.matchAll(/(?:src|href)="((?:css|js)\/[^"]+\?v=[^"]+)"/g)) assert.ok(sw.includes(`"${m[1]}"`), `${m[1]} manque dans sw.js : lancer scripts/versionner.py`);
});

test("chaque script de js/ est chargé par index.html, une seule fois", () => {
  const html = fs.readFileSync(path.join(RACINE, "index.html"), "utf8");
  const charges = [...html.matchAll(/<script src="(js\/[^"?]+)(?:\?v=[0-9a-f]+)?"><\/script>/g)].map(m => m[1]);
  const fichiers = fs.readdirSync(path.join(RACINE, "js")).filter(f => f.endsWith(".js")).map(f => "js/" + f);
  assert.deepEqual([...charges].sort(), fichiers.sort());
  assert.ok(charges.indexOf("js/app.js") === charges.length - 1, "app.js en dernier");
});
