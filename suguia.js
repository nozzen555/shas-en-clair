/* Suguia complète : réunit le texte de la Guemara (araméen, traduction anglaise, Rachi) et rédige la demande faite à Claude.
   Deux sources possibles : src/<traité>/<daf>.json (site GitHub) ou data/en + data/he (version claude.ai). */
(function(){
"use strict";
function clean(s,bold){s=String(s||"");if(bold)s=s.replace(/<\/?(b|strong)>/g,"**");
  s=s.replace(/<[^>]+>/g,"").replace(/&nbsp;/g," ").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&");
  if(bold)s=s.replace(/\*\*(\s*)\*\*/g,"$1");return s.replace(/\s+/g," ").trim()}
function script(src,get){return new Promise(function(ok,ko){if(get())return ok(get());var s=document.createElement("script");s.src=src;s.onload=function(){get()?ok(get()):ko()};s.onerror=ko;document.head.appendChild(s)})}
function fromScripts(slug,n){return Promise.all([
    script("data/en/"+slug+".js",function(){return window.EN&&window.EN[slug]}),
    script("data/he/"+slug+".js",function(){return window.HE&&window.HE[slug]})]).then(function(r){
      var e=r[0][n],h=r[1][n];if(!e||!e.length)return null;h=h||[];
      return {e:e.map(function(x){return clean(x,true)}),h:h.map(function(x){return clean(x.a)}),
        r:h.map(function(x){return (x.c||[]).filter(function(c){return c[0]==="r"}).map(function(c){return clean(c[1]+" – "+c[2])})})}})}
function daf(slug,n){
  if((window.CONFIG||{}).src)return fetch("src/"+slug+"/"+n+".json").then(function(r){if(r.status===404)return null;if(!r.ok)throw new Error(r.status);return r.json()});
  return fromScripts(slug,n)}
function lines(a,from){return a.map(function(x,i){return x?"§"+(from+i+1)+" "+x:""}).filter(Boolean).join("\n")}
/* m : traité, n : daf, titre + texte : la partie de la synthèse choisie par le lecteur */
function prompt(m,n,titre,texte){
  var none=function(){return null};
  return Promise.all([daf(m.slug,n),n>m.first?daf(m.slug,n-1).catch(none):null,n<m.last?daf(m.slug,n+1).catch(none):null]).then(function(r){
    var d=r[0],p=r[1],x=r[2];if(!d)throw new Error("texte absent");
    var ra=d.r.map(function(c,i){return c.length?"§"+(i+1)+" "+c.join(" | "):""}).filter(Boolean).join("\n");
    var t="Tu es un professeur de Guemara patient. Tu écris en français pour quelqu’un qui ouvre une Guemara pour la première fois.\n\n"+
"TA TÂCHE : écrire la version COMPLÈTE d’une suguia du traité "+m.name+", daf "+n+" (Talmud de Babylone), sans sauter une seule étape. Le lecteur a lu cette partie d’une synthèse et veut maintenant toute la discussion :\n<<<\n"+titre+"\n\n"+texte+"\n>>>\n\n"+
"RÈGLES\n"+
"1. Travaille sur le texte de la Guemara donné plus bas, pas sur la synthèse, qui ne sert qu’à reconnaître la suguia. Repère les paragraphes § où cette suguia commence et finit, puis suis-les dans l’ordre, jusqu’à sa vraie conclusion, même si elle commence sur le daf précédent ou continue sur le suivant.\n"+
"2. N’omets rien : chaque question, objection, réponse, réponse repoussée, preuve, verset, michna ou baraïta citée, avis (avec le nom du Sage), histoire et conclusion. Si une question reste sans réponse, dis-le. Si la suite dépasse le texte fourni, dis-le aussi.\n"+
"3. À la fin de chaque étape, indique entre crochets les paragraphes traités, par exemple [§4-5], pour que le lecteur puisse vérifier.\n"+
"4. Explique chaque étape : qui parle, ce qu’il demande, pourquoi, et ce que cela change. Fais des phrases entières, courtes et simples. Ajoute un exemple concret quand cela aide.\n"+
"5. Garde les termes techniques en hébreu, écrits en lettres françaises, avec une courte explication la première fois.\n"+
"6. N’invente aucun avis, aucune raison ni aucune référence. Distingue ce que dit la Guemara de ce qui l’explique : commence les explications ajoutées par « Pour comprendre : ». Ne cite Rachi que d’après le texte fourni. Dis clairement ce qui est incertain.\n"+
"7. Reste pudique sur les sujets intimes. Ne tranche pas la halakha pratique : renvoie à un rav.\n\n"+
"PLAN : « ## Avant de commencer » (la situation et les notions utiles) ; puis une partie « ## » par étape, avec la question comme titre quand c’est possible ; enfin « ## Ce qui reste à la fin » (la conclusion et ce que chacun pense).\n"+
"AVANT DE FINIR, reprends les § un par un et complète ce qui manque. Termine par la ligne « Paragraphes traités : §… à §… ». Si la réponse devient trop longue, arrête-toi à la fin d’une étape et écris seulement « À SUIVRE » sur la dernière ligne : le lecteur demandera la suite.\n\n"+
"TEXTE DE LA GUEMARA\nDans la traduction anglaise, les mots **en gras** sont ceux de la Guemara ; le reste est l’explication du traducteur.\n\n";
    if(p)t+="=== Fin du daf "+(n-1)+" (pour le contexte), traduction ===\n"+p.e.slice(-6).join("\n")+"\n\n";
    t+="=== Daf "+n+", traduction anglaise ===\n"+lines(d.e,0)+"\n\n=== Daf "+n+", texte araméen (mêmes numéros) ===\n"+lines(d.h,0)+"\n\n";
    if(ra)t+="=== Daf "+n+", commentaire imprimé de Rachi ===\n"+ra+"\n\n";
    if(x)t+="=== Début du daf "+(n+1)+" (si la suguia continue), traduction ===\n"+lines(x.e.slice(0,10),d.e.length)+"\n\n";
    return t+"Source : William Davidson Talmud (Koren – Steinsaltz), Sefaria, CC BY-NC."})}
window.SUGUIA={prompt:prompt,daf:daf};
})();
