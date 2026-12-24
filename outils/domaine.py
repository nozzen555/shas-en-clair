#!/usr/bin/env python3
"""Changer l'adresse du site :  python3 outils/domaine.py shasenclair.com

Écrit CNAME, adresse.json et config.js, puis refait toutes les pages (liens, aperçus, sitemap).
Ordre à respecter : 1) acheter le nom et poser les réglages DNS ; 2) lancer ceci ; 3) pousser main et gh-pages ;
4) GitHub > Settings > Pages : vérifier « Custom domain » et cocher « Enforce HTTPS » quand le certificat est prêt.
Les lecteurs déjà venus gardent leurs données : sw.js leur montre demenage.html, qui les emporte."""
import json, os, re, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
nom = sys.argv[1].lower() if len(sys.argv) == 2 else ""
if not re.fullmatch(r"([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}", nom): sys.exit(__doc__)
site = f"https://{nom}/"
def w(p, t): open(os.path.join(R, p), "w", encoding="utf8").write(t)
c = open(R + "/config.js", encoding="utf8").read(); c2, n = re.subn(r'site:"[^"]*"', f'site:"{site}"', c)
if n != 1: sys.exit("config.js : réglage « site » introuvable")
w("config.js", c2); w("CNAME", nom + "\n"); w("adresse.json", json.dumps({"site": site}) + "\n")
subprocess.run([sys.executable, R + "/outils/pages.py"], check=True)
