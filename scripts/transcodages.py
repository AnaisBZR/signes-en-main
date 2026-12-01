"""Repère, pour chaque vidéo du dictionnaire, une version allégée (480p) déjà préparée par
Wikimedia Commons, et l'écrit dans js/transcodages.js.

Pourquoi : les vidéos de Lingua Libre sont filmées en 1280×720. Pour une vidéo affichée
en petit, la version 480p de Commons (VP9) suffit et pèse moins lourd : c'est plus rapide
sur téléphone et plus léger pour les serveurs de Wikimedia. Commons demande de trouver
l'adresse de ces versions par son API plutôt que de la deviner : c'est ce que fait ce
script, par paquets de 50 fichiers (une vingtaine de requêtes en tout).

Le site garde toujours l'original en secours : si la version allégée manque, le navigateur
passe à la source suivante.

Utilisation : python scripts/transcodages.py   (à relancer après avoir ajouté des vidéos)
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # accents dans la console Windows

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "js" / "transcodages.js"
API = "https://commons.wikimedia.org/w/api.php"
AGENT = "SignesEnMain-verification/1.0 (site personnel d'apprentissage de la LSF)"
PAQUET = 50
BASE = "https://upload.wikimedia.org/wikipedia/commons/"


def lire_js(nom, variable):
    texte = (RACINE / "js" / nom).read_text(encoding="utf-8")
    debut = texte.index(f"window.{variable} =") + len(f"window.{variable} =")
    return json.loads(texte[debut:].strip().rstrip(";"))


def titre(page):
    return urllib.parse.unquote(page.split("/wiki/", 1)[1]).replace("_", " ")


def interroger(titres):
    params = {"action": "query", "format": "json", "formatversion": "2", "prop": "videoinfo",
              "viprop": "size|derivatives|url", "titles": "|".join(titres)}
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={"User-Agent": AGENT})
    for essai in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)["query"]
        except Exception as e:  # serveur occupé : on attend un peu
            print(f"  nouvel essai ({e})")
            time.sleep(5 * (essai + 1))
    raise SystemExit("Commons ne répond pas : réessayez plus tard.")


def main():
    videos = {}
    for e in lire_js("dictionnaire.js", "DICTIONNAIRE"):
        for v in e["videos"]:
            if v["url"].startswith(BASE):
                videos[titre(v["page"])] = v["url"]
    titres = sorted(videos)
    legers, plus, sans, stats = {}, 0, 0, {"total": len(titres)}
    for i in range(0, len(titres), PAQUET):
        q = interroger(titres[i:i + PAQUET])
        norm = {n["to"]: n["from"] for n in q.get("normalized", [])}
        for page in q.get("pages", []):
            t = norm.get(page["title"], page["title"])
            info = (page.get("videoinfo") or [None])[0]
            if t not in videos or not info:
                continue
            if info.get("height", 0) <= 480:
                plus += 1  # déjà petite : l'original convient
                continue
            d = next((d for d in info.get("derivatives", []) if d.get("height") == 480 and "vp9" in d.get("transcodekey", d["src"])), None)
            if not d:
                sans += 1
                continue
            cle = videos[t][len(BASE):]
            attendu = f"{BASE}transcoded/{cle}/{cle.rsplit('/', 1)[1]}.480p.vp9.webm"
            # On ne garde que les adresses qui suivent la règle habituelle : le site les
            # reconstruit sans les stocker (fichier plus léger).
            if urllib.parse.unquote(d["src"]) == urllib.parse.unquote(attendu):
                legers[cle] = 1
            else:
                sans += 1
        print(f"  {min(i + PAQUET, len(titres))}/{len(titres)}")
        time.sleep(1)
    stats.update(allegees=len(legers), deja_petites=plus, sans_version=sans)
    js = ("// Fichier généré par scripts/transcodages.py — ne pas modifier à la main.\n"
          "// Vidéos de Commons qui ont une version allégée 480p (VP9), utilisée en premier par le site.\n"
          "window.VIDEOS_ALLEGEES = new Set(" + json.dumps(sorted(legers), ensure_ascii=False, indent=0) + ");\n")
    SORTIE.write_text(js, encoding="utf-8", newline="")
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
