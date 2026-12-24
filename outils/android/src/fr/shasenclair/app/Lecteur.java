package fr.shasenclair.app;

import android.content.SharedPreferences;
import android.graphics.Typeface;
import android.text.Html;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Lecteur sans aucune page web : traités, dapim, texte. Lit les mêmes fichiers data/ que le site. */
class Lecteur {
  static final int BLEU = 0xff1b2b4b, FOND = 0xfff4f6fa, ENCRE = 0xff1c2430;
  final Accueil a;
  final boolean seul;     /* le téléphone ne sait pas montrer l'affichage complet */
  final SharedPreferences prefs;
  final float dp;
  JSONArray traites = new JSONArray();
  JSONObject traite;      /* traité ouvert, ou null sur la liste des traités */
  JSONArray dapim;        /* contenu du traité chargé */
  String charge = "";     /* traité dont dapim est le contenu */
  int daf;                /* daf ouvert, ou 0 */
  int demande;            /* un chargement dépassé par un autre est ignoré */

  Lecteur(Accueil a, boolean seul) {
    this.a = a;
    this.seul = seul;
    prefs = a.getSharedPreferences("lecteur", 0);
    dp = a.getResources().getDisplayMetrics().density;
    try { traites = new JSONArray(json(lire("data/meta.js"))); } catch (Exception e) { /* la liste reste vide */ }
    listeTraites();
  }

  /** Renvoie vrai si le lecteur a reculé d'un écran. */
  boolean retour() {
    if (daf > 0) { listeDapim(traite); return true; }
    if (traite != null) { listeTraites(); return true; }
    return false;
  }

  String lire(String chemin) throws Exception {
    InputStream in = a.getAssets().open(chemin);
    try {
      ByteArrayOutputStream out = new ByteArrayOutputStream(1 << 20);
      byte[] t = new byte[65536];
      for (int n; (n = in.read(t)) > 0; ) out.write(t, 0, n);
      return out.toString("UTF-8");
    } finally { in.close(); }
  }

  /** « window.X=…;X["slug"]=[…]; » : ne garde que le tableau. */
  static String json(String js) {
    int d = js.indexOf("=[");
    return js.substring(d + 1, js.lastIndexOf(']') + 1);
  }

  /* écrans */

  void listeTraites() {
    demande++;
    traite = null; daf = 0;
    final List<String> noms = new ArrayList<String>();
    final String slug = prefs.getString("slug", "");
    final int n = prefs.getInt("daf", 0);
    JSONObject der = null;
    for (int i = 0; i < traites.length(); i++) {
      JSONObject t = traites.optJSONObject(i);
      noms.add(t.optString("name") + "  " + t.optString("he") + "  (" + t.optInt("count") + " dapim)");
      if (t.optString("slug").equals(slug)) der = t;
    }
    final JSONObject reprise = n > 0 ? der : null;
    if (reprise != null) noms.add(0, "▶ Reprendre : " + reprise.optString("name") + " " + n);
    if (!seul) noms.add("Affichage complet");
    liste("Shas en Clair", noms, 0, new AdapterView.OnItemClickListener() {
      public void onItemClick(AdapterView<?> p, View v, int i, long id) {
        if (reprise != null && i == 0) ouvrir(reprise, n);
        else {
          JSONObject t = traites.optJSONObject(reprise != null ? i - 1 : i);
          if (t == null) a.affichage(false); else listeDapim(t);
        }
      }
    });
  }

  void listeDapim(final JSONObject t) {
    demande++;
    int avant = daf;
    traite = t; daf = 0;
    final int premier = t.optInt("first");
    List<String> noms = new ArrayList<String>();
    for (int n = premier; n <= t.optInt("last"); n++) noms.add("Daf " + n);
    liste(t.optString("name"), noms, avant > 0 ? avant - premier : 0, new AdapterView.OnItemClickListener() {
      public void onItemClick(AdapterView<?> p, View v, int i, long id) { ouvrir(t, premier + i); }
    });
  }

  void liste(String titre, List<String> noms, int position, AdapterView.OnItemClickListener clic) {
    ListView l = new ListView(a);
    l.setAdapter(new ArrayAdapter<String>(a, android.R.layout.simple_list_item_1, noms) {
      @Override public View getView(int i, View v, ViewGroup p) {
        TextView t = (TextView) super.getView(i, v, p);
        t.setTextColor(ENCRE);
        return t;
      }
    });
    l.setOnItemClickListener(clic);
    l.setSelection(position);
    page(titre, l, null);
    l.requestFocus();
  }

  void ouvrir(final JSONObject t, final int n) {
    final int moi = ++demande;
    traite = t; daf = n;
    prefs.edit().putString("slug", t.optString("slug")).putInt("daf", n).apply();
    final String slug = t.optString("slug");
    if (slug.equals(charge)) { texte(t, n); return; }
    page(t.optString("name") + " " + n, bloc("Chargement…", 1), null);
    new Thread() {
      @Override public void run() {
        JSONArray r = null;
        try { r = new JSONArray(json(lire("data/" + slug + ".js"))); } catch (Throwable e) { /* message ci-dessous */ }
        final JSONArray lu = r;
        a.runOnUiThread(new Runnable() {
          public void run() {
            if (moi != demande) return;
            if (lu == null) { page(t.optString("name") + " " + n, bloc("Ce traité n’a pas pu être ouvert.", 1), null); return; }
            dapim = lu; charge = slug;
            texte(t, n);
          }
        });
      }
    }.start();
  }

  void texte(final JSONObject t, final int n) {
    JSONObject d = dapim.optJSONObject(n - t.optInt("first"));
    LinearLayout c = new LinearLayout(a);
    c.setOrientation(LinearLayout.VERTICAL);
    int m = (int) (16 * dp);
    c.setPadding(m, m, m, m);
    if (d != null) {
      if (d.optString("plan").length() > 0) c.addView(bloc("<i>" + d.optString("plan") + "</i>", 1));
      JSONArray secs = d.optJSONArray("secs");
      for (int i = 0; secs != null && i < secs.length(); i++) {
        c.addView(titre(secs.optJSONArray(i).optString(0)));
        JSONArray items = secs.optJSONArray(i).optJSONArray(1);
        for (int j = 0; j < items.length(); j++) element(c, items.opt(j));
      }
      partie(c, "À retenir", d.optJSONArray("resume"));
      partie(c, "Halakha : le Choul’han Aroukh en bref", d.optJSONArray("hal"));
      partie(c, "Glossaire", d.optJSONArray("gloss"));
      c.addView(bloc("<i>Synthèse de la Guemara pour la lecture. Elle ne remplace pas le texte original, ni un rav pour la halakha pratique.</i>", .85f));
    }
    final ScrollView s = new ScrollView(a);
    s.addView(c);
    s.setFocusable(true);
    LinearLayout bas = new LinearLayout(a);
    if (n > t.optInt("first")) bouton(bas, "← " + (n - 1), new View.OnClickListener() { public void onClick(View v) { ouvrir(t, n - 1); } });
    bouton(bas, "A−", new View.OnClickListener() { public void onClick(View v) { taille(-1, t, n); } });
    bouton(bas, "A+", new View.OnClickListener() { public void onClick(View v) { taille(1, t, n); } });
    if (n < t.optInt("last")) bouton(bas, (n + 1) + " →", new View.OnClickListener() { public void onClick(View v) { ouvrir(t, n + 1); } });
    page(t.optString("name") + " " + n, s, bas);
    s.requestFocus();
  }

  void taille(int de, JSONObject t, int n) {
    prefs.edit().putInt("taille", Math.max(12, Math.min(34, prefs.getInt("taille", 18) + de))).apply();
    texte(t, n);
  }

  void element(LinearLayout c, Object x) {
    if (x instanceof String) { c.addView(bloc((String) x, 1)); return; }
    JSONArray l = (JSONArray) x;
    if ("box".equals(l.optString(0))) {
      TextView b = bloc(l.optString(1), 1);
      int m = (int) (12 * dp);
      b.setPadding(m, m, m, m);
      b.setBackgroundColor(0xffdfe8f6);
      c.addView(b);
    } else for (int i = 0; i < l.length(); i++) c.addView(bloc("• " + l.optString(i), 1));
  }

  void partie(LinearLayout c, String nom, JSONArray l) {
    if (l == null || l.length() == 0) return;
    c.addView(titre(nom));
    for (int i = 0; i < l.length(); i++) c.addView(bloc("• " + l.optString(i), 1));
  }

  /* briques */

  TextView bloc(String html, float echelle) {
    TextView v = new TextView(a);
    v.setText(Html.fromHtml(html));
    v.setTextSize(prefs.getInt("taille", 18) * echelle);
    v.setTextColor(ENCRE);
    v.setLineSpacing(0, 1.25f);
    LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
    p.setMargins(0, 0, 0, (int) (12 * dp));
    v.setLayoutParams(p);
    return v;
  }

  TextView titre(String html) {
    TextView v = bloc(html, 1.2f);
    v.setTypeface(Typeface.DEFAULT_BOLD);
    v.setTextColor(BLEU);
    v.setPadding(0, (int) (12 * dp), 0, 0);
    return v;
  }

  void bouton(LinearLayout l, String nom, View.OnClickListener clic) {
    Button b = new Button(a);
    b.setText(nom);
    b.setOnClickListener(clic);
    l.addView(b, new LinearLayout.LayoutParams(0, -2, 1));
  }

  void page(String titre, View contenu, View bas) {
    LinearLayout p = new LinearLayout(a);
    p.setOrientation(LinearLayout.VERTICAL);
    p.setBackgroundColor(FOND);
    TextView h = new TextView(a);
    h.setText(titre);
    h.setTextSize(20);
    h.setTypeface(Typeface.DEFAULT_BOLD);
    h.setTextColor(0xffffffff);
    h.setBackgroundColor(BLEU);
    h.setGravity(Gravity.CENTER_VERTICAL);
    int m = (int) (14 * dp);
    h.setPadding(m, m, m, m);
    p.addView(h, new LinearLayout.LayoutParams(-1, -2));
    p.addView(contenu, new LinearLayout.LayoutParams(-1, 0, 1));
    if (bas != null) p.addView(bas, new LinearLayout.LayoutParams(-1, -2));
    a.setContentView(p);
  }
}
