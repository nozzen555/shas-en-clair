#!/usr/bin/env python3
"""Corrections proposées par les lecteurs : contrôle, application, annulation.

  python3 -I outils/corrections.py dossier makot-7 passage.txt [dossier_sortie]
  python3 -I outils/corrections.py valider proposition.json
  python3 -I outils/corrections.py appliquer proposition.json
  python3 -I outils/corrections.py annuler <id> "motif"
  python3 -I outils/corrections.py journal
  python3 -I outils/corrections.py remarques            remarques envoyées avec un compte, pas encore traitées
  python3 -I outils/corrections.py ecarter <id>         remarque relue, sans changement du texte

Le texte d'un daf n'est jamais réécrit ici : une correction est une ligne de
data/corrections.js (avant, après, pourquoi, source), appliquée à l'affichage.
Mode d'emploi : outils/CORRECTIONS.md
"""
import difflib, html, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FICHIER = os.environ.get("CORR_FICHIER", os.path.join(RACINE, "data", "corrections.js"))
VUES = os.environ.get("CORR_VUES", os.path.join(RACINE, "data", "remarques-vues.json"))
CACHE = os.environ.get("CORR_CACHE", os.path.expanduser("~/.cache/shas-sources"))
SEAU = "https://storage.googleapis.com/sefaria-export/json/Talmud/Bavli/"
MAX_JOUR, MAX_DAF_JOUR = 10, 3
BALISES = {"b", "i", "em", "strong", "sup"}
SEDER = {
    "Seder Zeraim": {"berakhot": "Berakhot"},
    "Seder Moed": {"chabbat": "Shabbat", "erouvin": "Eruvin", "pessahim": "Pesachim", "yoma": "Yoma", "souka": "Sukkah", "beitsa": "Beitzah", "roch-hachana": "Rosh Hashanah", "taanit": "Taanit", "meguila": "Megillah", "moed-katan": "Moed Katan", "haguiga": "Chagigah"},
    "Seder Nashim": {"yevamot": "Yevamot", "ketoubot": "Ketubot", "nedarim": "Nedarim", "nazir": "Nazir", "sotah": "Sotah", "gittin": "Gittin", "kidouchin": "Kiddushin"},
    "Seder Nezikin": {"baba-kama": "Bava Kamma", "baba-metsia": "Bava Metzia", "baba-batra": "Bava Batra", "sanhedrin": "Sanhedrin", "makot": "Makkot", "chevouot": "Shevuot", "avoda-zara": "Avodah Zarah", "horayot": "Horayot"},
    "Seder Kodashim": {"zevahim": "Zevachim", "menahot": "Menachot", "houlin": "Chullin", "bekhorot": "Bekhorot", "arakhin": "Arakhin", "temoura": "Temurah", "keritot": "Keritot", "meila": "Meilah", "tamid": "Tamid"},
    "Seder Tahorot": {"nida": "Niddah"},
}


class Refus(Exception):
    pass


def brut(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s))


def norme(s):
    """Texte comparable : sans balises, accents, voyelles hébraïques ni ponctuation."""
    s = unicodedata.normalize("NFD", brut(s))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return " ".join(re.findall(r"\w+", s.lower()))


def lire(chemin):
    with open(chemin, encoding="utf-8") as f:
        return f.read()


def lire_js(chemin, debut):
    t = lire(chemin)
    i = t.index(debut) + len(debut)
    return json.JSONDecoder().raw_decode(t[i:].lstrip())[0]


def corrections():
    return lire_js(FICHIER, "window.CORR=")


def ecrire(l):
    tmp = FICHIER + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write("window.CORR=" + json.dumps(l, ensure_ascii=False, indent=1).replace("</", "<\\/") + ";\n")
    os.replace(tmp, FICHIER)


def vues():
    return json.loads(lire(VUES)) if os.path.exists(VUES) else []


def valeur(v):
    return v.get("stringValue", v.get("timestampValue", ""))


def remarques():
    """Remarques en attente : [{id, uid, k, passage, paragraphe, remarque, ts}], les plus anciennes d'abord."""
    t = lire(os.path.join(RACINE, "config.js"))
    m = re.search(r'projectId:\s*"([a-z0-9-]+)"', t)
    if not m:
        raise Refus("les comptes ne sont pas ouverts (config.js)")
    url = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/corrections?pageSize=300" % m[1]
    faites = set(vues()) | {c["origine"][9:] for c in corrections() if c["origine"].startswith("remarque ")}
    out, page = [], ""
    while True:
        with urllib.request.urlopen(url + ("&pageToken=" + urllib.parse.quote(page) if page else ""), timeout=60) as r:
            d = json.load(r)
        for x in d.get("documents", []):
            i = x["name"].rsplit("/", 1)[1]
            if i not in faites:
                out.append({"id": i, **{c: valeur(v) for c, v in x["fields"].items() if c != "avis"}})
        page = d.get("nextPageToken", "")
        if not page:
            return sorted(out, key=lambda x: x["ts"])


def ecarter(ident):
    if not re.fullmatch(r"[a-z0-9]{8,40}", ident):
        raise Refus("identifiant de remarque inattendu")
    l = vues()
    if ident not in l:
        l.append(ident)
    with open(VUES + ".tmp", "w", encoding="utf-8") as f:
        json.dump(l, f)
    os.replace(VUES + ".tmp", VUES)


def parties(d):
    """Tous les textes affichés d'un daf : (endroit, html)."""
    yield "plan", d["plan"]
    for titre, items in d["secs"]:
        yield "texte", titre
        for it in items:
            if isinstance(it, str):
                yield "texte", it
            else:
                for x in it[1:] if it[0] == "box" else it:
                    yield "texte", x
    for champ in ("resume", "hal", "gloss"):
        for x in d.get(champ) or []:
            yield champ, x


def daf(k):
    m = re.fullmatch(r"([a-z-]+)-(\d+)", k or "")
    if not m or not any(m[1] in v for v in SEDER.values()):
        raise Refus("daf inconnu : %r" % k)
    l = lire_js(os.path.join(RACINE, "data", m[1] + ".js"), 'SC["%s"]=' % m[1])
    for d in l:
        if d["n"] == int(m[2]):
            return m[1], d["n"], d
    raise Refus("daf inconnu : %r" % k)


def textes(k):
    """Textes du daf tels que les lecteurs les voient, corrections actives comprises."""
    ps = list(parties(daf(k)[2]))
    for c in corrections():
        if c["k"] == k and c["etat"] == "active":
            ps = [(e, c["apres"] if t == c["avant"] else t) for e, t in ps]
    return ps


def sefaria(slug, genre):
    seder, nom = next((s, v[slug]) for s, v in SEDER.items() if slug in v)
    p = {"en": f"{seder}/{nom}/English/merged.json", "he": f"{seder}/{nom}/Hebrew/merged.json",
         "rachi": f"Rishonim on Talmud/Rashi/{seder}/Rashi on {nom}/Hebrew/merged.json"}[genre]
    loc = os.path.join(CACHE, p.replace("/", "_"))
    if not os.path.exists(loc):
        os.makedirs(CACHE, exist_ok=True)
        with urllib.request.urlopen(SEAU + urllib.parse.quote(p), timeout=120) as r:
            data = r.read()
        with open(loc + ".tmp", "wb") as f:
            f.write(data)
        os.replace(loc + ".tmp", loc)
    return json.loads(lire(loc))["text"]


def aplat(x):
    return [x] if isinstance(x, str) else [z for y in x for z in aplat(y)]


def source(slug, n):
    """{'en': [(ref, texte)], 'he': ..., 'rachi': ...} pour les deux faces du daf."""
    out = {}
    for g in ("en", "he", "rachi"):
        try:
            t = sefaria(slug, g)
        except urllib.error.HTTPError as e:
            if g != "rachi" or e.code != 404:  # Sefaria n'a pas de Rachi sur Tamid
                raise
            t = []
        out[g] = [(f"{n}{cote}:{j + 1}", brut(" ".join(aplat(seg))))
                  for cote, i in (("a", 2 * n - 2), ("b", 2 * n - 1)) if i < len(t)
                  for j, seg in enumerate(t[i]) if seg]
    return out


def dossier(k, passage, sortie):
    slug, n, _ = daf(k)
    p = norme(passage)
    if len(p) < 8:
        raise Refus("passage trop court")
    tr = [(e, t) for e, t in textes(k) if p in norme(t) or (len(norme(t)) >= 20 and norme(t) in p)]
    os.makedirs(sortie, exist_ok=True)
    s = source(slug, n)
    with open(os.path.join(sortie, "source.txt"), "w", encoding="utf-8") as f:
        for g, titre in (("en", "GUEMARA, traduction Davidson"), ("he", "GUEMARA, texte"), ("rachi", "RACHI")):
            f.write(f"=== {titre}\n" + "\n".join(f"[{r}] {t}" for r, t in s[g]) + "\n\n")
    with open(os.path.join(sortie, "passages.json"), "w", encoding="utf-8") as f:
        json.dump([{"endroit": e, "avant": t} for e, t in tr], f, ensure_ascii=False, indent=1)
    print(f"{len(tr)} passage(s) trouvé(s) dans {k} ; source : {sum(len(v) for v in s.values())} segments → {sortie}")


def valider(p, l=None):
    l = corrections() if l is None else l
    for c in ("k", "avant", "apres", "pourquoi", "source", "relecture", "origine"):
        if not p.get(c):
            raise Refus("champ manquant : " + c)
    slug, n, _ = daf(p["k"])
    avant, apres = p["avant"], p["apres"]
    endroits = [e for e, t in textes(p["k"]) if t == avant]
    if len(endroits) != 1:
        raise Refus("le texte « avant » doit exister exactement une fois dans le daf (trouvé %d fois)" % len(endroits))
    if avant == apres:
        raise Refus("rien ne change")
    accord = str(p.get("accord_nathan") or "")
    if endroits[0] == "hal" and not accord:
        raise Refus("halakha : il faut l'accord de Nathan")
    if p.get("par") and not re.fullmatch(r"[A-Za-z0-9]{1,128}", str(p["par"])):
        raise Refus("« par » doit être le numéro de compte (uid) de la remarque")
    # forme
    ouvertes = []
    for f, nom, reste in re.findall(r"<(/?)([a-zA-Z0-9]*)([^>]*)>?", apres):
        if nom not in BALISES or reste:
            raise Refus("balise interdite dans le nouveau texte : <%s%s%s" % (f, nom, reste))
        if not f:
            ouvertes.append(nom)
        elif not ouvertes or ouvertes.pop() != nom:
            raise Refus("balises mal fermées")
    if ouvertes:
        raise Refus("balises mal fermées")
    if re.search(r"&#?\w+;", apres):
        raise Refus("code HTML interdit dans le nouveau texte")
    for champ in (apres, p["pourquoi"]):
        if re.search(r"https?:|www\.|@|\b[\w-]+\.(com|net|org|fr|io|co|il|me|info)\b|(\d[ .-]?){8,}", champ, re.I) or \
           any(unicodedata.category(c) in ("Cc", "Cf") for c in champ):
            raise Refus("lien, adresse, numéro ou caractère invisible interdit")
    if len(p["pourquoi"]) > 600:
        raise Refus("explication trop longue")
    a, b = norme(avant), norme(apres)
    if not 0.5 * len(a) - 40 <= len(b) <= 1.5 * len(a) + 120:
        raise Refus("longueur trop différente du texte d'origine")
    if len(a) > 80 and difflib.SequenceMatcher(None, a.split(), b.split(), autojunk=False).ratio() < 0.4:
        raise Refus("trop de choses changent pour une correction")
    # source : la citation doit vraiment se trouver sur ce daf
    cit = norme(p["source"].get("citation", ""))
    if len(cit) < 12 or len(p["source"]["citation"]) > 400:
        raise Refus("citation de la source trop courte ou trop longue")
    if endroits[0] != "hal":
        ref = p["source"].get("ref", "")
        ici = [g for g, segs in source(slug, n).items() for r, t in segs if r in ref.split() and cit in norme(t)]
        if not ici:
            raise Refus("la citation n'est pas dans la source à la référence donnée (%r)" % ref)
    # relecture à l'aveugle
    r = p["relecture"]
    if r.get("verdict") != "accepte" or r.get("sans_remarque") is not True:
        raise Refus("la relecture séparée n'a pas accepté la correction")
    jour = [c for c in l if time.time() - c["ts"] / 1000 < 86400]
    if not accord and len(jour) >= MAX_JOUR:
        raise Refus("limite de %d corrections par 24 h atteinte" % MAX_JOUR)
    if not accord and sum(c["k"] == p["k"] for c in jour) >= MAX_DAF_JOUR:
        raise Refus("limite de %d corrections par 24 h sur un même daf atteinte" % MAX_DAF_JOUR)


def appliquer(p):
    l = corrections()
    valider(p, l)
    ts = int(time.time() * 1000)
    ident = "c%d" % (1 + max([int(c["id"][1:]) for c in l] or [0]))
    l.append({"id": ident, "k": p["k"], "avant": p["avant"], "apres": p["apres"], "pourquoi": p["pourquoi"],
              "source": {"ref": p["source"].get("ref", ""), "citation": p["source"]["citation"]},
              "origine": str(p["origine"])[:80], **({"par": p["par"]} if p.get("par") else {}), "ts": ts, "etat": "active"})
    ecrire(l)
    print("correction", ident, "inscrite sur", p["k"])


def annuler(ident, motif):
    l = corrections()
    c = next((c for c in l if c["id"] == ident), None)
    if not c or c["etat"] != "active":
        raise Refus("aucune correction active " + ident)
    suite = [x["id"] for x in l[l.index(c) + 1:] if x["k"] == c["k"] and x["etat"] == "active" and x["avant"] == c["apres"]]
    if suite:
        raise Refus("annuler d'abord " + suite[0] + ", qui corrige ce nouveau texte")
    c.update(etat="annulee", motif=motif[:200], ts_annulation=int(time.time() * 1000))
    ecrire(l)
    print("correction", ident, "annulée : l'ancien texte revient")


def journal():
    for c in corrections():
        vu = "" if c["etat"] != "active" or c["apres"] in [t for _, t in textes(c["k"])] else " (sans effet : le daf a été réécrit)"
        print(c["id"], time.strftime("%Y-%m-%d", time.gmtime(c["ts"] / 1000)), c["k"], c["etat"] + vu, "|", c["origine"], "|", c["pourquoi"])


def main(a):
    if len(a) >= 3 and a[0] == "dossier":
        dossier(a[1], lire(a[2]), a[3] if len(a) > 3 else "/tmp/correction-" + a[1])
    elif len(a) == 2 and a[0] in ("valider", "appliquer"):
        p = json.loads(lire(a[1]))
        if a[0] == "valider":
            valider(p)
            print("proposition valable")
        else:
            appliquer(p)
    elif len(a) == 3 and a[0] == "annuler":
        annuler(a[1], a[2])
    elif a == ["journal"]:
        journal()
    elif a == ["remarques"]:
        print(json.dumps(remarques(), ensure_ascii=False, indent=1))
    elif len(a) == 2 and a[0] == "ecarter":
        ecarter(a[1])
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except Refus as e:
        sys.exit("REFUSÉ : %s" % e)
