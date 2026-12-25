#!/usr/bin/env python3
"""Fabrique l'application Android sans Internet (téléphones casher).

    apt-get install aapt apksigner zipalign dalvik-exchange   # et un JDK
    python3 outils/android/construire.py --cle /chemin/shas.jks --mdp /chemin/mot-de-passe.txt --android android.jar --sortie /tmp/Shas-en-Clair.apk

android.jar : les classes et ressources d'Android 13, par exemple org.robolectric:android-all:13-robolectric-9030017 (Maven Central).
Avec --bundletool bundletool-all.jar (github.com/google/bundletool), fabrique aussi le fichier .aab demandé par Google Play.

La clé de signature ne doit JAMAIS entrer dans ce dépôt public. Une mise à jour ne s'installe par-dessus l'ancienne
appli que si elle est signée avec la même clé. Le numéro de version vient de la date : une version par heure au plus.
L'appli reprend le site tel quel (app.js, style.css, data/) ; casher.js y retire ce qui a besoin d'Internet.
"""
import argparse, datetime, json, pathlib, re, shutil, subprocess, sys, tempfile, zipfile
sys.dont_write_bytecode = True
ICI = pathlib.Path(__file__).resolve().parent
SITE = ICI.parent.parent
CONFIG = 'window.CONFIG={siteName:"Shas en Clair",site:"",donateUrl:"",donateNote:"",email:"",src:false,pwa:false,downloads:false};\n'
# très petits écrans et téléphones à touches : focus bien visible
CSS_APPLI = """
a:focus,button:focus,summary:focus,input:focus{outline:3px solid #d9822b;outline-offset:2px}
@media(max-width:300px){.top .brand span+span{display:none}.tabs{left:0;right:0;width:auto}.tabs a{min-width:0;flex:1 1 0;padding-left:0;padding-right:0}
.jour .jl{flex-wrap:wrap}.tabs a span{display:none}.mkb{right:8px}.pager .btn{padding-left:10px;padding-right:10px}}
"""
CHOIX = ('<script>document.write(\'<link rel="stylesheet" href="\'+(window.CSS&&CSS.supports&&CSS.supports("color","color-mix(in srgb,red,red)")'
         '?"style.css":"style-ancien.css")+\'">\')</script>')
PRET = ('<script>(function v(){var c=document.getElementById("contenu");if(c&&c.firstElementChild&&!c.querySelector(".loading"))'
        '{if(window.Appli)Appli.pret()}else setTimeout(v,200)})()</script>\n</body>')


def lance(*c, **k):
    subprocess.run([str(x) for x in c], check=True, **k)


def un(motif, par, texte):
    r, n = re.subn(motif, lambda _: par, texte, flags=re.S)
    if n != 1:
        sys.exit("index.html a changé, motif trouvé %d fois : %s" % (n, motif))
    return r


def page(h):
    """index.html sans adresses extérieures, avec le signal « prêt »."""
    h = re.sub(r'<(meta (property|name)="(og|twitter):[^>]*|link rel="(canonical|manifest|icon|apple-touch-icon)"[^>]*)>\n', "", h)
    h = un(r'<link rel="stylesheet" href="style\.css[^>]*>', CHOIX, h)
    h = un(r'<a href="daf/index\.html">[^<]*</a> · ', "", h)
    h = un(r'<a href="#avis">[^<]*</a>', '<a href="#plus" onclick="Appli.simple()">Affichage simple</a>', h)
    h = un(r'<script src="app\.js', '<script src="casher.js"></script>\n<script src="app.js', h)
    h = un(r'</body>', PRET, h)
    return re.sub(r'(src="[^"?]+)\?v=\d+', r"\1", h)


def css_ancien(c):
    """WebView d'avant 2023 : color-mix, inset et l'écart des flex n'existent pas."""
    def mix(m):
        a, p, b = m.group(1), int(m.group(2)), m.group(3)
        return a if p >= 50 else b
    c = re.sub(r"color-mix\(in srgb,\s*((?:var\([^()]*\)|#\w+))\s+(\d+)%,\s*((?:var\([^()]*\)|#\w+|\w+))\)", mix, c)
    if "color-mix" in c:
        sys.exit("color-mix non remplacé dans style.css")

    def inset(m):
        v = m.group(1).split()
        v = {1: v * 4, 2: v * 2, 3: v + v[1:2], 4: v}[len(v)]
        return ";".join("%s:%s" % x for x in zip(("top", "right", "bottom", "left"), v))
    c = re.sub(r"(?<![\w-])inset:([^;}]+)", inset, c)
    return c + "\n.actions>*,.hbtns>*,.mrow>*,.chips>*,.secb>*,.airow>*{margin:4px}\n"


def contenu(vers):
    """Recopie du site dans les assets de l'APK."""
    (vers / "data").mkdir(parents=True)
    for f in ("app.js", "suguia.js", "debutant.js", "transfert.js"):
        shutil.copy(SITE / f, vers / f)
    shutil.copy(ICI / "casher.js", vers / "casher.js")
    (vers / "config.js").write_text(CONFIG, encoding="utf-8")
    (vers / "index.html").write_text(page((SITE / "index.html").read_text(encoding="utf-8")), encoding="utf-8")
    css = (SITE / "style.css").read_text(encoding="utf-8")
    (vers / "style.css").write_text(css + CSS_APPLI, encoding="utf-8")
    (vers / "style-ancien.css").write_text(css_ancien(css) + CSS_APPLI, encoding="utf-8")
    shutil.copytree(SITE / "data", vers / "data", dirs_exist_ok=True)
    corriger(vers / "data")


def corriger(data):
    """Inscrit les corrections actives des lecteurs dans les textes, pour que le lecteur simple les ait aussi."""
    t = (data / "corrections.js").read_text(encoding="utf-8")
    for c in json.loads(t[t.index("=[") + 1:t.rindex("]") + 1]):
        if c.get("etat") != "active":
            continue
        slug, n = c["k"].rsplit("-", 1)
        f = data / (slug + ".js")
        s = f.read_text(encoding="utf-8")
        i = s.index("=[") + 1
        l = json.loads(s[i:s.rindex("]") + 1])

        def rem(v):
            if isinstance(v, str):
                return c["apres"] if v == c["avant"] else v
            return [rem(x) for x in v] if isinstance(v, list) else v
        l = [{k: rem(v) for k, v in d.items()} if d["n"] == int(n) else d for d in l]
        f.write_text(s[:i] + json.dumps(l, ensure_ascii=False) + ";", encoding="utf-8")


def ressources(res):
    from PIL import Image
    im = Image.open(SITE / "icons/icon-512.png").convert("RGBA")
    for nom, t in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        d = res / ("mipmap-" + nom)
        d.mkdir(parents=True)
        im.resize((t, t), Image.LANCZOS).save(d / "icone.png")
    base = '<item name="android:windowBackground">@color/fond</item>'
    for d, parent, plus in (("values", "Theme.Holo.Light.NoActionBar", ""), ("values-v21", "Theme.Material.Light.NoActionBar",
            '<item name="android:colorPrimary">#1b2b4b</item><item name="android:colorAccent">#27508a</item>'
            '<item name="android:statusBarColor">#1b2b4b</item><item name="android:navigationBarColor">#1b2b4b</item>')):
        (res / d).mkdir()
        (res / d / "styles.xml").write_text('<resources><style name="Theme" parent="android:%s">%s%s</style></resources>' % (
            parent, base, plus))
    (res / "values/couleurs.xml").write_text('<resources><color name="fond">#f4f6fa</color></resources>')


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--cle", required=True)
    p.add_argument("--mdp", required=True, help="fichier qui contient le mot de passe de la clé")
    p.add_argument("--sortie", required=True)
    p.add_argument("--android", required=True, help="android.jar d'Android 13 (aapt2 d'Ubuntu ne lit pas celui d'Android 16)")
    p.add_argument("--bundletool", help="pour fabriquer aussi le .aab de Google Play")
    p.add_argument("--garder", help="dossier où laisser le contenu et les classes, pour les essais")
    o = p.parse_args()
    if SITE in pathlib.Path(o.cle).resolve().parents:
        sys.exit("La clé est dans le dépôt public : range-la ailleurs.")
    t = datetime.datetime.now(datetime.timezone.utc)
    with tempfile.TemporaryDirectory() as tmp:
        w = pathlib.Path(o.garder or tmp)
        for d in ("res", "assets", "classes"):
            shutil.rmtree(w / d, ignore_errors=True)
        (w / "classes").mkdir(parents=True)
        ressources(w / "res")
        contenu(w / "assets")
        brut, aligne = w / "brut.apk", w / "aligne.apk"
        lance("aapt2", "compile", "--dir", w / "res", "-o", w / "res.zip")
        lien = ["aapt2", "link", "--manifest", ICI / "AndroidManifest.xml", "-A", w / "assets", "-I", o.android,
                "--version-code", t.strftime("%Y%m%d%H"), "--version-name", t.strftime("%Y.%m.%d")]
        lance(*lien, "-o", brut, w / "res.zip")
        lance("javac", "-nowarn", "-encoding", "UTF-8", "--release", "8", "-cp", o.android,
              "-d", w / "classes", *(ICI / "src").rglob("*.java"))
        lance("dalvik-exchange", "--dex", "--output=" + str(w / "classes.dex"), w / "classes")
        lance("aapt", "add", brut, "classes.dex", cwd=w, stdout=subprocess.DEVNULL)
        lance("zipalign", "-f", "4", brut, aligne)
        lance("apksigner", "sign", "--ks", o.cle, "--ks-pass", "file:" + o.mdp, "--min-sdk-version", "17",
              "--v1-signing-enabled", "true", "--v2-signing-enabled", "true", "--v4-signing-enabled", "false", "--out", o.sortie, aligne)
        lance("apksigner", "verify", "--min-sdk-version", "17", o.sortie)
        if o.bundletool:
            aab = pathlib.Path(o.sortie).with_suffix(".aab")
            proto, module = w / "proto.apk", w / "base.zip"
            lance(*lien, "--proto-format", "-o", proto, w / "res.zip")
            with zipfile.ZipFile(proto) as e, zipfile.ZipFile(module, "w", zipfile.ZIP_DEFLATED) as s:
                for n in e.namelist():
                    s.writestr("manifest/" + n if n == "AndroidManifest.xml" else n, e.read(n))
                s.write(w / "classes.dex", "dex/classes.dex")
            aab.unlink(missing_ok=True)
            lance("java", "-jar", o.bundletool, "build-bundle", "--modules=" + str(module), "--output=" + str(aab))
            lance("jarsigner", "-keystore", o.cle, "-storepass:file", o.mdp, aab, "shas", stdout=subprocess.DEVNULL)
    print(o.sortie, round(pathlib.Path(o.sortie).stat().st_size / 1e6, 1), "Mo")


if __name__ == "__main__":
    main()
