#!/usr/bin/env python3
"""Fabrique tout ce qui se déduit des textes. À relancer après chaque changement dans data/ ou outils/questions/ :

    python3 outils/pages.py

- data/index.js          sujets de chaque daf (recherche rapide, liste des sujets d'un traité)
- data/quiz/<traité>.js  questions, à partir de outils/questions/<traité>.txt ; ajoute "quiz" dans data/meta.js
- daf/...                une page publique par daf (Google, aperçu WhatsApp), une par traité, une liste générale
- sitemap.xml
Les images d'aperçu (icons/og/) se refont avec outils/images.js, seulement si un traité change de nom."""
import html, json, os, random, re, shutil, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = re.search(r'site:"([^"]+)"', open(R + "/config.js", encoding="utf8").read()).group(1)   # changer avec outils/domaine.py
V = re.search(r"style\.css\?v=(\d+)", open(R + "/index.html", encoding="utf8").read()).group(1)
SKIP = re.compile(r"^(avant de commencer|la michna|michna|pour situer)$", re.I)

def lire(p): return open(os.path.join(R, p), encoding="utf8").read()
def ecrire(p, t):
    p = os.path.join(R, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf8").write(t)
def js(t, debut):
    return json.JSONDecoder().raw_decode(t[t.index(debut) + len(debut):].lstrip())[0]
def plain(x): return html.unescape(re.sub(r"<[^>]+>", "", x)).strip()
def e(x): return html.escape(plain(x), quote=True)
def compact(o): return json.dumps(o, ensure_ascii=False, separators=(",", ":"))

META = js(lire("data/meta.js"), "window.META=")
CORR = [c for c in js(lire("data/corrections.js"), "window.CORR=") if c.get("etat") == "active"]

def traite(slug):
    data = js(lire(f"data/{slug}.js"), f'SC["{slug}"]=')
    for c in CORR:                                   # mêmes corrections que dans l'appli
        s, n = c["k"].rsplit("-", 1)
        if s != slug: continue
        def f(v):
            if isinstance(v, str): return html.escape(c["apres"], quote=False) if v == c["avant"] else v
            return [f(x) for x in v] if isinstance(v, list) else v
        for d in data:
            if d["n"] == int(n):
                for p in ("plan", "secs", "resume", "hal", "gloss"):
                    if p in d: d[p] = f(d[p])
    return data

def titres(d, tous=False):
    t = [re.sub(r"^\d+\.\s*", "", plain(s[0])).replace("|", "/") for s in d["secs"]]
    u = [x for x in t if not SKIP.match(x)]
    return u or (t if tous else ["Le daf expliqué en français"])

def questions(slug):
    p = f"{R}/outils/questions/{slug}.txt"
    if not os.path.exists(p): return None
    out, n, q = {}, None, None
    for i, l in enumerate(open(p, encoding="utf8"), 1):
        l = l.strip()
        if not l: continue
        c, t = l[0], l[1:].strip()
        if c == "#": n = int(t); out[n] = []
        elif c == "Q": q = [t, [], None, ""]; out[n].append(q)
        elif c == "+": q[2] = t; q[1].append(t)
        elif c == "-": q[1].append(t)
        elif c == "=": q[3] = t
        else: sys.exit(f"{p}:{i} : ligne non comprise")
    for n, qs in out.items():
        for k, q in enumerate(qs):
            if q[2] is None or not 2 <= len(q[1]) <= 4 or len(set(q[1])) != len(q[1]): sys.exit(f"{slug} {n}, question {k+1} : réponses incorrectes")
            random.Random(f"{slug}-{n}-{k}").shuffle(q[1]); q[2] = q[1].index(q[2])
            if not q[3]: q.pop()
    return out

def item(x):
    if isinstance(x, str): return f"<p>{x}</p>"
    if x[0] == "box": return f'<div class="box">{x[1]}</div>'
    return "<ul>" + "".join(f"<li>{y}</li>" for y in x) + "</ul>"
def liste(x): return "<ul>" + "".join(f"<li>{y}</li>" for y in x) + "</ul>"
def coupe(t, n): return t if len(t) <= n else t[:n].rsplit(" ", 1)[0].rstrip(" ,;:.·") + "…"

def page(titre, desc, url, img, haut, corps, ld, og=None, racine="../../"):
    og = og or titre
    return f"""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(titre)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{SITE}{url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Shas en Clair"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{e(og)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{SITE}{url}">
<meta property="og:image" content="{SITE}icons/og/{img}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#1b2b4b">
<link rel="icon" href="{racine}icons/icon-192.png"><link rel="apple-touch-icon" href="{racine}icons/icon-192.png">
<script>try{{var t=JSON.parse(localStorage.getItem("theme")),f=JSON.parse(localStorage.getItem("fs"));if(t)document.documentElement.setAttribute("data-theme",t);if(f)document.documentElement.style.setProperty("--fs",f+"px")}}catch(e){{}}</script>
<link rel="stylesheet" href="{racine}style.css?v={V}">
<script type="application/ld+json">{compact(ld).replace("<", chr(92) + "u003c")}</script>
</head><body>
<header class="top"><a class="brand" href="{racine}index.html#accueil"><span class="mark" aria-hidden="true">ש</span><span>Shas en Clair</span></a>{haut}</header>
<main>{corps}</main>
<footer class="foot"><div>Shas en Clair · Le Talmud de Babylone en français, daf par daf</div><div><a href="{racine}daf/index.html">Tous les dapim</a> · <a href="{racine}index.html#apropos">À propos et fiabilité</a> · <a href="{racine}index.html#avis">Donner ton avis</a></div></footer>
</body></html>
"""
def ariane(*l):
    return {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u} for i, (n, u) in enumerate(l)]}

COL = {"Zeraïm": "#b8860b", "Moëd": "#27508a", "Nashim": "#8a3f9e", "Nezikin": "#0f7b6c", "Kodachim": "#b5482b", "Tohorot": "#3d6fb8"}
def main():
    shutil.rmtree(R + "/daf", ignore_errors=True); shutil.rmtree(R + "/data/quiz", ignore_errors=True)
    idx, urls, n = {}, ["", "daf/index.html"], 0
    for m in META:
        s, nom = m["slug"], m["name"]; data = traite(s); tc = f'style="--tc:{COL[m["seder"]]}"'
        idx[s] = ["|".join(titres(d)) for d in data]
        q = questions(s); m.pop("quiz", None)
        if q:
            m["quiz"] = 1
            ecrire(f"data/quiz/{s}.js", f'window.QUIZ=window.QUIZ||{{}};QUIZ["{s}"]={compact(q)};\n')
        for d in data:
            k, t = d["n"], titres(d); mn = max(1, round(d["w"] / 200)); u = f"daf/{s}/{k}.html"
            app = f"../../index.html#{s}-{k}"
            nav = (f'<a class="btn alt" href="{k-1}.html">← Daf {k-1}</a>' if k > m["first"] else '<a class="btn alt" href="index.html">Tous les dapim</a>') + \
                  (f'<a class="btn" href="{k+1}.html">Daf {k+1} →</a>' if k < m["last"] else '<a class="btn" href="index.html">Fin du traité</a>')
            c = f'<div {tc}><div class="dafhead"><nav class="crumbs" aria-label="Fil d’Ariane"><a href="../index.html">Traités</a><span>›</span><a href="index.html">{nom}</a><span>›</span><span>Daf {k}</span></nav>' \
                f'<div class="band"><span class="bnum" aria-hidden="true">{k}</span><div><div class="bsub">{nom} <span lang="he">{m["he"]}</span></div><h1>{nom} {k} en français</h1></div></div>' \
                f'<div class="chips"><span class="chip">≈ {mn} min de lecture</span></div><p class="plan">{d["plan"]}</p>' \
                f'<p class="pubcta"><a class="btn" href="{app}">Lire dans l’application</a> <span>Les mots hébreux s’expliquent au toucher. Gratuit, sans compte.</span></p></div><article>' + \
                "".join(f"<section><h2>{x[0]}</h2>{''.join(map(item, x[1]))}</section>" for x in d["secs"]) + \
                f'<section class="keep"><h2>À retenir</h2>{liste(d["resume"])}</section>' + \
                (f'<section class="keep hal"><h2>Halakha : le Choul’han Aroukh en bref</h2>{liste(d["hal"])}<p class="halnote">Résumé simplifié : pour un cas réel, consulte un rav.</p></section>' if d.get("hal") else "") + \
                (f'<details class="gl"><summary>Glossaire</summary>{liste(d["gloss"])}</details>' if d.get("gloss") else "") + \
                f'</article><div class="pager">{nav}</div><p class="note">Synthèse de la Guemara pour la lecture. Elle ne remplace pas le texte original, ni un rav pour la halakha pratique.</p></div>'
            sujet = t[0]; desc = coupe(f"{nom} {k} expliqué simplement en français, en {mn} min : " + " · ".join(t), 200)
            ld = {"@context": "https://schema.org", "@graph": [
                {"@type": "Article", "headline": coupe(f"{nom} {k} : {sujet}", 108), "inLanguage": "fr", "isAccessibleForFree": True, "url": SITE + u, "image": f"{SITE}icons/og/{s}.jpg", "about": f"Talmud de Babylone, traité {nom}, daf {k}", "publisher": {"@type": "Organization", "name": "Shas en Clair", "url": SITE}},
                ariane(("Traités", "daf/index.html"), (nom, f"daf/{s}/index.html"), (f"Daf {k}", u))]}
            ecrire(u, page(f"{nom} {k} en français : {coupe(sujet, 60)} | Shas en Clair", desc, u, s, f'<a class="btn" {tc} href="{app}">Ouvrir l’appli</a>', c, ld, f"{nom} {k} · {coupe(sujet, 70)}"))
            urls.append(u); n += 1
        u = f"daf/{s}/index.html"; urls.append(u)
        c = f'<div {tc}><nav class="crumbs" aria-label="Fil d’Ariane"><a href="../index.html">Traités</a><span>›</span><span>{nom}</span></nav><div class="band tband"><h1>Traité {nom} en français <span lang="he" class="bhe">{m["he"]}</span></h1><p>{m["count"]} dapim, environ {max(1, round(m["words"]/m["count"]/200))} minutes chacun</p></div><ul class="sujl">' + \
            "".join(f'<li><a href="{d["n"]}.html"><b>{d["n"]}</b><span>{e(" · ".join(titres(d)[:3]))}</span></a></li>' for d in data) + "</ul></div>"
        ecrire(u, page(f"{nom} en français, daf par daf | Shas en Clair", f"Le traité {nom} du Talmud expliqué en français simple : {m['count']} dapim, avec le sujet de chaque daf. Gratuit.", u, s, f'<a class="btn" {tc} href="../../index.html#{s}">Ouvrir l’appli</a>', c, {"@context": "https://schema.org", **ariane(("Traités", "daf/index.html"), (nom, u))}))
    c = '<h1>Le Talmud en français, daf par daf</h1><p>Les 37 traités du Talmud de Babylone, expliqués en français simple. Choisis un traité.</p>'
    for sd in COL:
        c += f'<div style="--tc:{COL[sd]}"><h2>Seder {sd}</h2><div class="grid">' + "".join(f'<a class="tcard" href="{m["slug"]}/index.html"><span class="nm">{m["name"]}</span><span class="he" lang="he">{m["he"]}</span><span class="ds">{m["count"]} dapim</span></a>' for m in META if m["seder"] == sd) + "</div></div>"
    ecrire("daf/index.html", page("Le Talmud en français, daf par daf : les 37 traités | Shas en Clair", "Tous les traités du Talmud de Babylone expliqués en français simple, daf par daf, en 5 à 10 minutes. Gratuit.", "daf/index.html", "accueil", '<a class="btn" href="../index.html#accueil">Ouvrir l’appli</a>', c, {"@context": "https://schema.org", **ariane(("Traités", "daf/index.html"))}, racine="../"))
    ecrire("data/index.js", "window.IDX=" + compact(idx) + ";\n")
    ecrire("data/meta.js", "window.META=" + json.dumps(META, ensure_ascii=False) + ";\n")
    ecrire("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{SITE}{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    h = lire("index.html"); vieux = re.search(r'rel="canonical" href="([^"]+)"', h).group(1)
    ecrire("index.html", h.replace(vieux, SITE))
    print(n, "pages de daf,", len(urls), "adresses")
main()
