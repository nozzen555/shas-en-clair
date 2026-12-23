"""python3 outils/test_corrections.py   (télécharge une fois le texte de Makot depuis l'export public de Sefaria)"""
import json, os, tempfile, unittest

_tmp = tempfile.TemporaryDirectory()
os.environ["CORR_FICHIER"] = os.path.join(_tmp.name, "corrections.js")
import corrections as c

K = "makot-7"
AVANT = next(t for e, t in c.parties(c.daf(K)[2]) if e == "texte" and "roulait un rouleau" in t)
HAL = c.daf(K)[2]["hal"][0]


def prop(**k):
    p = {"k": K, "avant": AVANT,
         "apres": AVANT.replace("Celui qui roulait un rouleau sur son toit et qu'il tomba,", "Celui qui passait un rouleau sur son toit pour lisser l'enduit, et le rouleau tomba,"),
         "pourquoi": "La phrase était mal construite.", "origine": "test",
         "source": {"ref": "7a:14", "citation": "one was rolling a roller to smooth the covering of mortar"},
         "relecture": {"verdict": "accepte", "sans_remarque": True}}
    p.update(k)
    return p


class T(unittest.TestCase):
    def setUp(self):
        c.ecrire([])

    def refuse(self, motif, **k):
        with self.assertRaisesRegex(c.Refus, motif):
            c.valider(prop(**k))

    def test_applique_puis_annule(self):
        p = prop()
        self.assertNotEqual(p["apres"], AVANT)
        c.appliquer(p)
        vus = [t for _, t in c.textes(K)]
        self.assertIn(p["apres"], vus)
        self.assertNotIn(AVANT, vus)
        c.annuler("c1", "essai")
        self.assertIn(AVANT, [t for _, t in c.textes(K)])
        self.assertEqual(c.corrections()[0]["avant"], AVANT)

    def test_annulation_dans_l_ordre(self):
        p = prop()
        c.appliquer(p)
        c.appliquer(prop(avant=p["apres"], apres=p["apres"].replace("est exilé.", "part en exil.", 1)))
        with self.assertRaisesRegex(c.Refus, "d'abord c2"):
            c.annuler("c1", "x")
        c.annuler("c2", "x")
        c.annuler("c1", "x")

    def test_contenu_interdit(self):
        self.refuse("lien", apres=AVANT + " Voir https://exemple.com")
        self.refuse("lien", apres=AVANT + " Voir exemple.com")
        self.refuse("lien", apres=AVANT + " Appelez le 06 12 34 56 78")
        self.refuse("lien", pourquoi="écrire à a@b.fr")
        self.refuse("lien", apres=AVANT + "\u202e")
        self.refuse("balise", apres=AVANT + "<img src=x onerror=alert(1)>")
        self.refuse("balise", apres=AVANT + '<b onclick="x">a</b>')
        self.refuse("balise", apres=AVANT + "<script>")
        self.refuse("mal fermées", apres=AVANT + "<b>a")
        self.refuse("code HTML", apres=AVANT + "&lt;b&gt;")

    def test_texte_remplace_par_autre_chose(self):
        self.refuse("longueur", apres="Ce site est nul.")
        self.refuse("longueur", apres=AVANT + " mot" * 400)
        self.refuse("trop de choses", apres=" ".join(["blabla"] * len(AVANT.split())))

    def test_source_obligatoire(self):
        self.refuse("citation", source={"ref": "7a:14", "citation": "Rava said that everyone is always exempt"})
        self.refuse("référence", source={"ref": "2a:1", "citation": "one was rolling a roller to smooth"})
        self.refuse("trop courte", source={"ref": "7a:14", "citation": "exiled"})

    def test_relecture_obligatoire(self):
        self.refuse("relecture", relecture={"verdict": "refuse", "sans_remarque": True})
        self.refuse("relecture", relecture={"verdict": "accepte"})

    def test_endroit(self):
        self.refuse("exactement une fois", avant="texte qui n'existe pas")
        self.refuse("daf inconnu", k="../../etc-7")
        self.refuse("daf inconnu", k="makot-999")

    def test_halakha_demande_nathan(self):
        self.refuse("accord de Nathan", avant=HAL, apres=HAL.replace("disqualifiés", "écartés"))
        c.valider(prop(avant=HAL, apres=HAL.replace("disqualifiés", "écartés"), accord_nathan="message du 23/12"))

    def test_limites(self):
        t = AVANT
        for i in range(c.MAX_DAF_JOUR):
            n = t.replace("exilé", "exilé" + "é" * (i + 1), 1)
            c.appliquer(prop(avant=t, apres=n))
            t = n
        self.refuse("même daf", avant=t, apres=t.replace("Chemouel", "Chmouel"))


if __name__ == "__main__":
    unittest.main()
