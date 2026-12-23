/* Pour les débutants : daf du jour (Daf Yomi), page « Je débute », explication des mots au toucher.
   Même fichier sur GitHub et sur l'artefact ; app.js l'appelle par window.DEB. */
window.DEB=(function(){
"use strict";
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function plain(h){return String(h).replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&nbsp;/g," ")}

/* ---------- Daf Yomi : 14e cycle commencé le 5 janvier 2020, 2 711 jours par cycle ---------- */
/* slug (ou nom, si le traité n'a pas de Guemara de Babylone et n'est pas dans l'appli), premier et dernier daf */
var CYCLE=[["berakhot",2,64],["chabbat",2,157],["erouvin",2,105],["pessahim",2,121],["*Chekalim",2,22],["yoma",2,88],["souka",2,56],["beitsa",2,40],["roch-hachana",2,35],["taanit",2,31],["meguila",2,32],["moed-katan",2,29],["haguiga",2,27],["yevamot",2,122],["ketoubot",2,112],["nedarim",2,91],["nazir",2,66],["sotah",2,49],["gittin",2,90],["kidouchin",2,82],["baba-kama",2,119],["baba-metsia",2,119],["baba-batra",2,176],["sanhedrin",2,113],["makot",2,24],["chevouot",2,49],["avoda-zara",2,76],["horayot",2,14],["zevahim",2,120],["menahot",2,110],["houlin",2,142],["bekhorot",2,61],["arakhin",2,34],["temoura",2,34],["keritot",2,28],["meila",2,22],["*Kinim",23,25],["tamid",26,33],["*Midot",34,37],["nida",2,73]];
var LEN=CYCLE.reduce(function(a,c){return a+c[2]-c[1]+1},0);
function at(k){k=((k%LEN)+LEN)%LEN;for(var i=0;i<CYCLE.length;i++){var c=CYCLE[i],l=c[2]-c[1]+1;if(k<l)return c[0].charAt(0)==="*"?{absent:c[0].slice(1),n:c[1]+k,left:l-k}:{slug:c[0],n:c[1]+k};k-=l}}
/* le jour est celui de l'appareil ; Date.UTC évite les décalages des changements d'heure */
function yomi(d){d=d||new Date();var k=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2020,0,5))/864e5),x=at(k);if(x.absent)x.next=at(k+x.left);return x}

/* ---------- Les mots au toucher ---------- */
/* Le glossaire du daf passe toujours en premier. Cette liste sert seulement aux mots qu'il a oubliés, surtout des pluriels. */
var LEX=[
["Acham|achamot","sacrifice de culpabilité, apporté pour certaines fautes précises"],
["Aggada|aggadot","partie du Talmud faite de récits et d’enseignements, à côté de la halakha"],
["Am haarets|amé haarets","personne peu instruite, qui n’est pas toujours stricte sur certaines lois"],
["Ama|amot","coudée, mesure d’environ 50 cm"],
["Amida","la prière principale, dite debout à voix basse"],
["Amora|amoraïm","Sage de l’époque de la Guemara (après la Michna)"],
["Baraïta|beraïta|baraïtot|beraïtot","enseignement des Sages de l’époque de la Michna, qui n’a pas été inclus dans la Michna"],
["Bama|bamot","autel privé, en dehors du Temple"],
["Behema|behemot","animal domestique : bœuf, mouton, chèvre"],
["Beit din|baté din","tribunal rabbinique"],
["Beit hamidrach","maison d’étude"],
["Bekhor|bekhorot","premier-né"],
["Berakha","bénédiction"],
["Bikourim","premiers fruits de la récolte, apportés au Temple"],
["Chabbat|chabbatot","septième jour de la semaine, jour de repos"],
["Che’hita|che’hitot","abattage d’un animal selon les règles de la Torah"],
["Chekhina","la Présence divine"],
["Chelamim","sacrifice de paix, dont une partie est mangée par celui qui l’apporte"],
["Chema","« Écoute, Israël » : le passage de la Torah lu chaque soir et chaque matin"],
["Chemita|chemitot","septième année, où l’on laisse reposer la terre en Erets Israël"],
["Cherets|chratsim","petite bête rampante ; certaines rendent impur une fois mortes"],
["Chofar|chofarot","corne de bélier dont on sonne à Roch Hachana"],
["Cohen|cohanim|kohen|kohanim","descendant d’Aharon, chargé du service du Temple"],
["Cohen gadol|kohen gadol","le grand prêtre, qui dirige le service du Temple"],
["Demaï","récolte dont on ne sait pas si les prélèvements ont été faits"],
["Dinar|dinarim","pièce de monnaie en argent"],
["Efa","mesure de volume pour les grains, égale à trois séa"],
["Erets Israël","la terre d’Israël"],
["Érouv|érouvin|érouvim","arrangement fixé par les Sages, par exemple pour permettre de porter dans une cour commune le Chabbat"],
["Gemara|Guemara","discussion des Sages qui explique la Michna ; avec elle, elle forme le Talmud"],
["Guer|guerim","converti au judaïsme"],
["Guet|guittin","acte de divorce"],
["Guezera chava|guezerot chava","règle qui rapproche deux versets où se trouve le même mot"],
["Hachem","« le Nom », façon respectueuse de désigner Dieu"],
["Halakha|halakhot","la loi, la règle à suivre en pratique"],
["Halakha lemoché misinaï|halakhot lemoché misinaï","loi reçue par Moché au Sinaï et transmise oralement"],
["’Hala|’halot","part de la pâte que l’on prélève"],
["’Halitsa|’halitsot","cérémonie qui libère une veuve sans enfant de l’obligation d’épouser le frère de son mari"],
["’Hamets","pâte ou aliment levé, interdit à Pessa’h"],
["’Hatat|’hatatot|’hataot","sacrifice apporté pour réparer une faute commise par erreur"],
["Hekdech","ce qui a été consacré au Temple"],
["Issaron|issaronim","un dixième d’efa, mesure de farine"],
["Kal va’homer|kal vahomer","raisonnement « à plus forte raison »"],
["Karet","« retranchement », punition qui vient du Ciel pour certaines fautes graves"],
["Kav|kabin|kavim","mesure de volume, un sixième de séa"],
["Kazayit|kezayit","le volume d’une olive"],
["Ketouba|ketoubot","contrat de mariage, qui garantit une somme à la femme en cas de divorce ou de veuvage"],
["Kidouchin|kiddouchin","première étape du mariage, par laquelle la femme est consacrée à son mari"],
["Kilayim","mélanges interdits par la Torah, par exemple certaines semences ou la laine avec le lin"],
["Kodachim","ce qui est consacré, en particulier les sacrifices"],
["Kor|korim","grande mesure de volume, égale à trente séa"],
["Korban|korbanot","sacrifice offert au Temple"],
["Kouti|koutim","Samaritain"],
["Kriat Chema","la lecture du Chema, le soir et le matin"],
["Lévi|leviim","membre de la tribu de Lévi"],
["Log|louguin|lougin","petite mesure de liquide, un quart de kav"],
["Loulav|loulavim","branche de palmier que l’on prend à Souccot"],
["Maasser|maasserot","dîme : un dixième de la récolte ou du troupeau"],
["Maasser chéni","deuxième dîme, que l’on mange à Jérusalem"],
["Mamzer|mamzerim|mamzeret","enfant né de certaines unions très gravement interdites"],
["Matsa|matsot","pain non levé"],
["Melakha|melakhot","travail interdit le Chabbat"],
["Metsora|metsoraïm","personne atteinte de tsaraat, une maladie qui rend impur"],
["Mezouza|mezouzot","parchemin fixé au montant de la porte"],
["Michna|michnayot","recueil de base de la Loi orale, rédigé par Rabbi Yehouda Hanassi vers l’an 200"],
["Mikvé|mikvaot","bain rituel"],
["Min’ha|min’hot|mena’hot","offrande de farine ; c’est aussi le nom de la prière de l’après-midi"],
["Mitsva|mitsvot","commandement"],
["Moussaf|moussafim","sacrifice supplémentaire du Chabbat et des fêtes, et la prière qui le rappelle"],
["Nazir|nezirim|nazirim","personne qui a fait vœu de ne pas boire de vin, de ne pas se couper les cheveux et de ne pas s’approcher d’un mort"],
["Neder|nedarim","vœu"],
["Nevéla|nevélot","bête morte sans abattage valable"],
["Nida|nidot","femme pendant sa période d’impureté rituelle"],
["Ola|olot","sacrifice entièrement brûlé sur l’autel"],
["Para adouma","vache rousse, dont les cendres purifient celui qui a touché un mort"],
["Pessa’h|pessa’him","la fête de la sortie d’Égypte, et le sacrifice que l’on y apporte"],
["Prouta|proutot|perouta|peroutot|peruta|perutot","la plus petite pièce de monnaie"],
["Rachi","le commentateur principal du Talmud (Troyes, 1040-1105)"],
["Sanhédrin","le grand tribunal"],
["Séa","mesure de volume, égale à six kav"],
["Sela|selaïm","pièce d’argent qui vaut quatre dinars"],
["Souca|souka","cabane où l’on habite pendant la fête de Souccot"],
["Souccot","la fête où l’on habite dans une cabane (souca) ; c’est aussi le pluriel de souca"],
["Tahor|tehora|tehorim|tehorot","pur, au sens rituel"],
["Tamé|teméa|temeïm","impur, au sens rituel"],
["Tanna|tana|tannaïm|tanaïm","Sage de l’époque de la Michna"],
["Tefa’h|tefa’him","largeur d’une main, environ 8 à 10 cm"],
["Tefila|tefilot","la prière"],
["Tefilin|tefilines","petits boîtiers contenant des passages de la Torah, portés au bras et à la tête"],
["Teikou","« que la question reste posée » : la Guemara n’a pas trouvé de réponse"],
["Temoura|temourot","échange d’une bête consacrée contre une autre bête"],
["Tereifa|tereifot|trefa|trefot","bête atteinte d’une blessure ou d’un défaut mortel, interdite à la consommation"],
["Terouma|teroumot","part de la récolte donnée au cohen"],
["Toda|todot","sacrifice de remerciement, accompagné de pains"],
["Tossefot","commentaires des Sages de France et d’Allemagne, après Rachi"],
["Tossefta","recueil d’enseignements qui complète la Michna"],
["Tsedouki|tsedoukim","Sadducéen : courant qui refusait la Loi orale"],
["Yibboum|yiboum","mariage d’une veuve sans enfant avec le frère de son mari"],
["Yom Tov|yamim tovim","jour de fête"],
["Yovel|yovelim|yovelot","jubilé, la cinquantième année"],
["Zar|zarim","ici, personne qui n’est pas cohen"],
["Zav|zavim","homme atteint d’un écoulement qui le rend impur"],
["Zava|zavot","femme qui a des pertes en dehors de sa période de nida"],
["Béréchit","la Genèse, premier livre de la Torah"],
["Chemot","l’Exode, deuxième livre de la Torah"],
["Vayikra","le Lévitique, troisième livre de la Torah"],
["Bamidbar","les Nombres, quatrième livre de la Torah"],
["Devarim","le Deutéronome, cinquième livre de la Torah"],
["Tehilim","les Psaumes"],
["Michlé","les Proverbes, livre du roi Chelomo"],
["Chmouel I","le premier livre de Samuel"],
["Chmouel II","le second livre de Samuel"],
["Melakhim I","le premier livre des Rois"],
["Melakhim II","le second livre des Rois"],
["Divré Hayamim I","le premier livre des Chroniques"],
["Divré Hayamim II","le second livre des Chroniques"]
];
function key(s){return plain(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘`'ʼ]/g,"").replace(/[^a-z0-9]+/g," ").trim()}
var LX=null;
function lex(){if(LX)return LX;LX={};LEX.forEach(function(e){var f=e[0].split("|");f.forEach(function(x){LX[key(x)]={t:f[0],d:esc(e[1])+"."}})});return LX}
/* une entrée du glossaire : « <b><i>Cohen</i></b> (pluriel <i>cohanim</i>) : définition » */
function parse(x){var i=x.indexOf(" : ");if(i<0)return null;var hd=x.slice(0,i),b=/<b>(.*?)<\/b>/.exec(hd),t=plain(b?b[1]:hd).trim(),k=[t],m,re=/<i>(.*?)<\/i>/g;
  while((m=re.exec(hd)))k.push(plain(m[1]));
  t.split(/\s*[\/,]\s*|\s+ou\s+/).forEach(function(z){k.push(z)});
  return t?{t:t,k:k,d:x.slice(i+3)}:null}
/* singuliers possibles d'un mot au pluriel */
function sing(k){var o=[];if(/s$/.test(k))o.push(k.slice(0,-1));if(/ot$/.test(k))o.push(k.slice(0,-2)+"a",k.slice(0,-2));if(/im$/.test(k))o.push(k.slice(0,-2));return o}
function dict(gloss){var G={},L=lex(),own=[];(gloss||[]).forEach(function(x){var e=parse(x);if(!e)return;own.push(e);e.k.forEach(function(z){z=key(z);if(z.length>1&&!G[z])G[z]=e})});
  var f=function(s){var k=key(s);if(k.length<2)return null;if(G[k])return G[k];if(L[k])return L[k];var c=sing(k),i;for(i=0;i<c.length;i++)if(c[i].length>2&&G[c[i]])return G[c[i]];for(i=0;i<c.length;i++)if(c[i].length>2&&L[c[i]])return L[c[i]];return null};
  f.own=own;return f}
function mark(e,x,seen){e.classList.add("tm");e._tm=x;e.setAttribute("role","button");e.setAttribute("aria-haspopup","dialog");
  /* au clavier, un seul arrêt par mot et par daf */
  if(!seen[x.t]){seen[x.t]=1;e.tabIndex=0}}
/* mots écrits sans italique : on repère leur première apparition, sans changer le texte */
function wrapFirst(roots,word,x,seen){
  var re;try{re=new RegExp("(^|[^\\p{L}\\p{N}’'])("+word.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/[’']/g,"[’'‘]")+")(?![\\p{L}\\p{N}])","iu")}catch(e){return}
  for(var r=0;r<roots.length;r++){var w=document.createTreeWalker(roots[r],NodeFilter.SHOW_TEXT),n;
    while((n=w.nextNode())){if(n.parentNode.closest("button,a,.tm,h2,summary,.gl"))continue;var m=re.exec(n.data);if(!m)continue;
      var t=n.splitText(m.index+m[1].length);t.splitText(m[2].length);var s=document.createElement("span");t.parentNode.insertBefore(s,t);s.appendChild(t);mark(s,x,seen);return}}}
/* « Ketoubot 12 » renvoie au traité, pas au mot */
var TR=/^(berakhot|chabbat|erouvin|pessa[h ]*im|yoma|souca|souka|beitsa|taanit|meguila|haguiga|yevamot|ketoubot|nedarim|nazir|sota|guittin|kiddouchin|kidouchin|sanhedrin|makot|chevouot|horayot|zevahim|menahot|houlin|bekhorot|arakhin|temoura|keritot|meila|tamid|nida)$/;
function isRef(e){var n=e.nextSibling;return !!n&&n.nodeType===3&&/^\s*\(?\d/.test(n.data)&&/^[’‘']?\p{Lu}/u.test(e.textContent)&&TR.test(key(e.textContent))}
function terms(roots,gloss){
  var f=dict(gloss),seen={},n=0;roots=roots.filter(Boolean);
  roots.forEach(function(r){r.querySelectorAll("i").forEach(function(e){if(e.closest("button,a,.gl"))return;var x=isRef(e)?null:f(e.textContent);if(x){mark(e,x,seen);n++}})});
  f.own.forEach(function(x){if(!seen[x.t]&&x.t.length>2)wrapFirst(roots,x.t,x,seen)});
  ["Michna","Gemara","Guemara","Baraïta","Beraïta"].forEach(function(w){var x=f(w);if(x&&!seen[x.t])wrapFirst(roots,w,x,seen)});
  return n}

var pop=null,from=null;
function close(back){if(!pop)return;pop.remove();pop=null;if(from){from.classList.remove("on");if(back)from.focus({preventScroll:true});from=null}}
function open(e,kb){
  var x=e._tm;close();from=e;e.classList.add("on");
  pop=document.createElement("div");pop.className="tmpop";pop.setAttribute("role","dialog");pop.setAttribute("aria-label",x.t);
  pop.innerHTML='<button type="button" class="tmx" aria-label="Fermer">✕</button><b class="tmt">'+esc(x.t)+'</b><div class="tmd">'+x.d+"</div>";
  document.body.appendChild(pop);
  var r=e.getClientRects()[0]||e.getBoundingClientRect(),W=document.documentElement.clientWidth,h=pop.offsetHeight,w=pop.offsetWidth,below=r.bottom+10+h<window.innerHeight||r.top-h-10<60;
  pop.style.left=Math.max(12,Math.min(r.left+r.width/2-w/2,W-w-12))+window.scrollX+"px";
  pop.style.top=(below?r.bottom+8:r.top-h-8)+window.scrollY+"px";
  pop.querySelector(".tmx").onclick=function(){close(true)};
  if(kb)pop.querySelector(".tmx").focus({preventScroll:true});
  /* l'astuce ne s'affichera plus au prochain daf ; l'enlever maintenant ferait bouger le texte sous le doigt */
  try{localStorage.setItem("tmok","1")}catch(z){}}
document.addEventListener("click",function(ev){
  var e=ev.target.closest&&ev.target.closest(".tm");
  if(e&&e._tm){var s=window.getSelection();if(s&&String(s).trim().length>1)return;return e===from?close():open(e)}
  if(pop&&!pop.contains(ev.target))close()});
document.addEventListener("keydown",function(ev){
  if(ev.key==="Escape"&&pop)return close(true);
  var e=ev.target;if((ev.key==="Enter"||ev.key===" ")&&e&&e._tm){ev.preventDefault();e===from?close(true):open(e,true)}});
window.addEventListener("hashchange",function(){close()});
window.addEventListener("resize",function(){close()});
function hint(){try{if(localStorage.getItem("tmok"))return ""}catch(z){}return '<p class="tmhint" id="tmhint">Touche un mot <span class="tm">souligné en pointillé</span> pour voir ce qu’il veut dire.</p>'}

/* ---------- Page « Je débute » ---------- */
var FIRST=[
["chabbat-31","Chabbat 31",9,"La patience de Hillel","Un homme parie qu’il mettra Hillel en colère, et trois personnes veulent se convertir à des conditions étonnantes. Ce sont surtout des histoires : c’est l’entrée la plus douce."],
["taanit-23","Taanit 23",7,"’Honi et le cercle","’Honi trace un cercle et refuse d’en sortir tant que la pluie ne tombe pas. On y lit aussi son sommeil de soixante-dix ans."],
["kidouchin-31","Kidouchin 31",7,"Jusqu’où honorer ses parents ?","La Guemara répond par des exemples vécus. C’est une bonne façon de voir comment une question avance d’un cas à l’autre."],
["baba-metsia-59","Baba Metsia 59",9,"Le four d’Akhnaï","Rabbi Eliézer est seul contre tous les Sages, et même une voix du Ciel lui donne raison. Qui décide de la halakha ?"],
["baba-metsia-2","Baba Metsia 2",16,"Ton premier vrai raisonnement","Deux personnes tiennent le même vêtement et chacune dit : « Il est à moi. » Ce daf est plus long, mais il est expliqué pas à pas."]];
function page(read){
  var nx=FIRST.filter(function(f){return !read[f[0]]})[0];
  return '<div class="page deb"><h1>Je débute</h1><p class="deblead">Tu n’as jamais ouvert une Guemara ? Lis cette page, elle prend trois minutes. Ensuite, commence par l’un des cinq dapim choisis pour toi.</p>'+
  '<p><a class="btn" href="#'+(nx||FIRST[0])[0]+'">'+(nx?(nx===FIRST[0]?"Commencer":"Continuer")+" par "+esc(nx[1]):"Relire "+esc(FIRST[0][1]))+"</a></p>"+
  "<h2>C’est quoi, la Guemara ?</h2>"+
  "<p>À côté de la Torah écrite, il y a la Torah orale : des explications transmises de maître à élève. Elle a été mise par écrit en deux grandes étapes.</p>"+
  '<ol class="debst"><li><b>La Michna.</b> Vers l’an 200, Rabbi Yehouda Hanassi rassemble les lois et les avis des Sages dans un texte très court.</li><li><b>La Guemara.</b> Pendant environ trois siècles, les Sages discutent chaque phrase de la Michna. Ils demandent d’où vient la loi, comparent les avis et cherchent les contradictions. Ils racontent aussi des histoires.</li></ol>'+
  "<p>La Michna et la Guemara forment ensemble le <b>Talmud</b>, que l’on appelle aussi le <b>Shas</b>. Il est divisé en traités, et chaque traité parle d’un grand sujet : le Chabbat, le mariage, les dommages, etc.</p>"+
  "<h2>À quoi ressemble une page ?</h2>"+
  '<div class="debpg" role="img" aria-label="Schéma d’une page de Talmud : la Michna et la Guemara au centre, Rachi d’un côté, Tossefot de l’autre."><span class="dr">Rachi</span><span class="dg"><b>Michna</b><b>Guemara</b></span><span class="dt">Tossefot</span></div>'+
  "<p>Une feuille s’appelle un <b>daf</b> (au pluriel, <b>dapim</b>). Elle a deux côtés, et presque chaque traité commence au daf 2. Le texte principal est au centre.</p>"+
  "<ul><li><b>Rachi</b> (France, XI<sup>e</sup> siècle) explique le texte mot à mot. Sans lui, il serait très difficile de suivre.</li><li><b>Tossefot</b> réunit les questions et les réponses des Sages qui ont vécu après Rachi. On les étudie plutôt dans un deuxième temps.</li></ul>"+
  "<h2>Comment avance une discussion ?</h2>"+
  "<p>La Guemara ne donne pas une liste de lois. Elle réfléchit devant toi. Voici un exemple, au début du traité Baba Metsia :</p>"+
  '<dl class="debex"><dt>La Michna</dt><dd>Deux personnes tiennent le même vêtement. Chacune dit : « Il est tout entier à moi. » Elles jurent, puis elles partagent.</dd><dt>Une question</dt><dd>Pourquoi les faire jurer, si l’on partage de toute façon ?</dd><dt>Une réponse</dt><dd>Rabbi Yo’hanan explique que c’est une mesure des Sages. Sans ce serment, n’importe qui pourrait saisir le vêtement d’un autre et dire : « Il est à moi. »</dd></dl>'+
  "<p>Souvent, une objection vient ensuite, puis une nouvelle réponse. Parfois, la question reste ouverte : la Guemara dit alors <b>teikou</b>. Il est normal de ne pas tout retenir. L’important est de suivre la question du moment.</p>"+
  "<h2>Comment lire ici ?</h2>"+
  "<ul><li>Lis d’abord l’encadré <b>« Pour situer »</b> : il rappelle ce qu’il faut savoir avant de commencer.</li><li>Touche un mot <b>souligné en pointillé</b> pour voir ce qu’il veut dire.</li><li>Si tu manques de temps, lis au moins <b>« À retenir »</b>, à la fin du daf.</li><li>Donne une note avec les <b>étoiles</b> : le daf est alors compté comme étudié, et la page Hazara te le proposera à réviser.</li></ul>"+
  '<h2>Cinq dapim pour commencer</h2><p>Tu peux les lire dans cet ordre, du plus simple au plus construit. Ils viennent de traités différents : aucun ne demande d’avoir lu les autres.</p><ol class="debls">'+
  FIRST.map(function(f,i){return '<li><a href="#'+f[0]+'"><span class="dn1">'+(read[f[0]]?"✓":i+1)+'</span><span><b>'+esc(f[3])+"</b><small>"+esc(f[1])+" · environ "+f[2]+" min"+(read[f[0]]?" · étudié":"")+"</small><span>"+esc(f[4])+"</span></span></a></li>"}).join("")+"</ol>"+
  '<h2>Et après ?</h2><p>Tu peux ouvrir <a href="#berakhot-2">Berakhot 2</a>, la toute première page du Talmud, et avancer à ton rythme.</p><p>Tu peux aussi suivre le <a href="#jour">Daf du jour</a>. C’est le Daf Yomi : partout dans le monde, on étudie le même daf le même jour, et le Talmud entier est terminé en sept ans et demi environ. Le daf du jour tombe souvent au milieu d’un sujet : si tu es perdu, c’est normal, et tu peux revenir à ces cinq dapim.</p></div>'}

return {yomi:yomi,terms:terms,dict:dict,hint:hint,page:page,first:FIRST,close:close}})();
