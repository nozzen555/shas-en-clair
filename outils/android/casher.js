/* Seulement dans l'appli Android sans Internet : retire de la page tout ce qui ouvre ou envoie quelque chose au dehors.
   À part d'app.js, pour que le site puisse changer sans rien casser ici. Doit être chargé avant app.js.
   En dernier recours, Accueil.java refuse de toute façon toute adresse extérieure. */
(function(){
"use strict";
var OTER='#bShare,#bPrint,#bFix,#aiask,.aib,.lis,.callout,#aisel,#cosel,#pkexp,#pkimp,a[target="_blank"],a[href^="http"]';
var PAGES=["telecharger","transfert","partager","avis","don"];
var TEXTES=/Corriger ce passage|Proposer une correction|exporte-les/;
function route(){if(PAGES.indexOf(location.hash.slice(1).toLowerCase())>=0||/^#recevoir=/i.test(location.hash))location.replace("#plus")}
function oter(e){if(e&&e.parentNode)e.parentNode.removeChild(e)}
function chaque(s,f){Array.prototype.forEach.call(document.querySelectorAll(s),f)}
function nettoyer(){
  chaque(PAGES.map(function(p){return '#contenu a[href="#'+p+'"]'}).join(),function(a){oter(a.closest("li")||a)});
  chaque("#contenu .page p,#contenu .pkman .fsub",function(p){if(!TEXTES.test(p.textContent))return;
    /* ne garder que les phrases qui restent vraies dans l'appli */
    if(p.classList.contains("fsub"))p.textContent="Tes passages restent sur cet appareil.";
    else if(p.querySelector('a[href="#corrections"]'))p.innerHTML='Les résumés sont écrits à partir du texte de la Guemara (édition Steinsaltz, Sefaria). Une erreur d’attribution ou d’interprétation reste possible. <a href="#corrections">Voir les corrections déjà faites</a>.';
    else oter(p)});
}
route();window.addEventListener("hashchange",route);
new MutationObserver(nettoyer).observe(document.getElementById("contenu"),{childList:true,subtree:true});
var st=document.createElement("style");st.textContent=OTER+"{display:none!important}";document.head.appendChild(st);
})();
