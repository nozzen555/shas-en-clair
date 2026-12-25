package fr.shasenclair.app;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Affiche l'application du site, lue dans l'APK. L'adresse ci-dessous n'existe que dans l'appli : rien ne passe par le réseau.
 * Si le téléphone n'a pas de quoi afficher une page (WebView absent, bloqué ou trop ancien), le lecteur simple prend le relais.
 */
public class Accueil extends Activity {
  /** Ne jamais changer : les dapim étudiés et les passages gardés du lecteur sont rangés sous cette adresse. */
  static final String BASE = "https://appassets.androidplatform.net/";
  static final int CHROME_MINIMUM = 60;
  static final int PETIT_ECRAN_DP = 320;
  static final long ATTENTE_MS = 12000;

  WebView web;
  Lecteur lecteur;
  boolean webImpossible;
  boolean pret;
  final Handler minuterie = new Handler();
  final Runnable tropLong = new Runnable() { public void run() { if (!pret) { webImpossible = true; lecteurSimple(); } } };

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    bords();
    /* petit écran ou téléphone à touches : le lecteur simple, fait de listes, est plus léger et se parcourt avec les flèches */
    boolean petit = !getPackageManager().hasSystemFeature("android.hardware.touchscreen")
        || getResources().getConfiguration().smallestScreenWidthDp < PETIT_ECRAN_DP;
    if (reglages().getBoolean("simple", petit)) { lecteurSimple(); return; }
    try {
      web = new WebView(this);
      if (versionChrome(web.getSettings().getUserAgentString()) < CHROME_MINIMUM) { webImpossible = true; lecteurSimple(); return; }
      preparer(web);
      setContentView(web, new ViewGroup.LayoutParams(-1, -1));
      web.loadUrl(BASE + "index.html");
      minuterie.postDelayed(tropLong, ATTENTE_MS);
    } catch (Throwable t) { /* WebView retiré ou désactivé par le filtre */
      webImpossible = true;
      lecteurSimple();
    }
  }

  /** Depuis Android 15, l'appli s'étend sous les barres du système et sous le clavier : garder le contenu entre elles. */
  void bords() {
    if (Build.VERSION.SDK_INT < 35) return;
    getWindow().getDecorView().setBackgroundColor(Lecteur.BLEU);
    findViewById(android.R.id.content).setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
        v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
        return i.consumeSystemWindowInsets();
      }
    });
  }

  SharedPreferences reglages() { return getSharedPreferences("lecteur", 0); }

  void affichage(boolean simple) {
    reglages().edit().putBoolean("simple", simple).commit();
    recreate();
  }

  static int versionChrome(String ua) {
    Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(ua == null ? "" : ua);
    return m.find() ? Integer.parseInt(m.group(1)) : 0;
  }

  void preparer(WebView w) {
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    w.addJavascriptInterface(new Pont(), "Appli");
    w.setWebChromeClient(new WebChromeClient());
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, String url) { return repondre(url); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !url.startsWith(BASE); }
      /* mémoire insuffisante (Android 8 et plus) : sans cette réponse, Android ferme toute l'appli */
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        webImpossible = true;
        lecteurSimple();
        return true;
      }
      @Override public void onReceivedError(WebView v, int code, String texte, String url) {
        if ((BASE + "index.html").equals(url)) { webImpossible = true; lecteurSimple(); }
      }
    });
  }

  /** Tout est servi depuis l'APK ; toute autre adresse reçoit une réponse vide. */
  WebResourceResponse repondre(String url) {
    if (url.startsWith("data:") || url.startsWith("blob:")) return null;
    if (url.startsWith(BASE)) {
      String chemin = url.substring(BASE.length()).replaceAll("[?#].*$", "");
      try {
        InputStream in = getAssets().open(chemin.length() == 0 ? "index.html" : chemin);
        return new WebResourceResponse(type(chemin), "UTF-8", in);
      } catch (IOException e) { /* absent : réponse vide */ }
    }
    return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
  }

  static String type(String c) {
    if (c.endsWith(".js")) return "application/javascript";
    if (c.endsWith(".css")) return "text/css";
    if (c.endsWith(".png")) return "image/png";
    return "text/html";
  }

  class Pont {
    @JavascriptInterface public void simple() {
      minuterie.post(new Runnable() { public void run() { affichage(true); } });
    }
    @JavascriptInterface public void pret() {
      minuterie.post(new Runnable() { public void run() { pret = true; minuterie.removeCallbacks(tropLong); } });
    }
  }

  void lecteurSimple() {
    if (lecteur != null) return;
    minuterie.removeCallbacks(tropLong);
    WebView w = web;
    web = null;
    lecteur = new Lecteur(this, webImpossible);
    if (w != null) try { w.destroy(); } catch (Throwable t) { /* déjà hors service */ }
  }

  @Override public void onBackPressed() {
    if (lecteur != null ? lecteur.retour() : web != null && web.canGoBack()) {
      if (lecteur == null) web.goBack();
      return;
    }
    super.onBackPressed();
  }

  @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
  @Override protected void onDestroy() {
    minuterie.removeCallbacks(tropLong);
    if (web != null) web.destroy();
    super.onDestroy();
  }
}
