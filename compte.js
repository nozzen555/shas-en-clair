/* Compte facultatif : la même progression sur tous les appareils, des remarques signées d'un pseudo, un classement.
   Sans réglage « firebase » dans config.js, rien de tout cela n'apparaît. Le site reste entièrement utilisable sans compte.
   Installation, règles d'accès et essais : outils/compte/README.md. */
window.COMPTE=(function(){
"use strict";
var C=window.CONFIG||{},on=!!(C.firebase&&C.firebase.apiKey&&window.Promise&&window.TextEncoder);
var CARTES=["read","rts","hist","hz","stars","pos","marks"],SIMPLES=["last","ivl","sujets"],LENTS={pos:1,hist:1,last:1};
var F=null,sdkP=null,auth=null,db=null,moi=null,prof=null,pret=false,etat="",A=null,sdkFile="compte-sdk.js?v=1";

/* ---------- mémoire de l'appareil ---------- */
function get(k){try{var v=localStorage.getItem(k);return v==null?undefined:JSON.parse(v)}catch(e){return undefined}}
function set(k,v){if(v===undefined)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}
function canon(v){if(v&&typeof v==="object"){if(Array.isArray(v))return "["+v.map(canon).join(",")+"]";return "{"+Object.keys(v).filter(function(k){return v[k]!==undefined}).sort().map(function(k){return JSON.stringify(k)+":"+canon(v[k])}).join(",")+"}"}return JSON.stringify(v===undefined?null:v)}
function eq(a,b){return a===b||(a!==undefined&&b!==undefined&&canon(a)===canon(b))}
function empreinte(v){var s=canon(v),a=0xdeadbeef,b=0x41c6ce57;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return (b>>>0).toString(36)+(a>>>0).toString(36)}

/* ---------- réunion de deux appareils ----------
   b = dernier état commun, l = cet appareil, r = le compte. Ce qui n'a changé que d'un côté gagne, suppressions comprises ;
   si les deux côtés ont changé la même chose, on garde le plus récent, et jamais une suppression contre un ajout. */
function trois(b,l,r,choix){if(eq(l,r))return l;if(eq(l,b))return r;if(eq(r,b))return l;if(l===undefined)return r;if(r===undefined)return l;return choix(l,r)}
function max(l,r){return Math.max(l,r)}
function recent(l,r){return (r&&r.t||0)>(l&&l.t||0)?r:l}
function ici(l){return l}
var CHOIX={read:ici,stars:ici,rts:max,hist:max,hz:max,pos:recent,marks:recent};
function fusCarte(k,b,l,r){b=b||{};l=l||{};r=r||{};var o={},vu={};[l,r].forEach(function(x){Object.keys(x).forEach(function(i){if(vu[i])return;vu[i]=1;var v=trois(b[i],l[i],r[i],CHOIX[k]);if(v!==undefined)o[i]=v})});return o}
function fusListe(b,l,r){if(!l)return r;if(!r)return l;b=b||[];var o=r.filter(function(c){return b.indexOf(c)<0||l.indexOf(c)>=0});l.forEach(function(c){if(o.indexOf(c)<0&&b.indexOf(c)<0)o.push(c)});return o}
function cle(x){return x&&x.slug?x.slug+"-"+x.n:""}
function fusion(b,l,r){b=b||{};var o={};
  CARTES.forEach(function(k){o[k]=fusCarte(k,b[k],l[k],r[k])});
  SIMPLES.forEach(function(k){var v=trois(b[k],l[k],r[k],k!=="last"?ici:function(x,y){return ((r.hist||{})[cle(y)]||0)>((l.hist||{})[cle(x)]||0)?y:x});if(v!==undefined)o[k]=v});
  var c=fusListe(b.pcats,l.pcats,r.pcats);if(c)o.pcats=c;return o}
function vide(e){return !["read","stars","marks","hist"].some(function(k){return e[k]&&Object.keys(e[k]).length})}
function lire(){var o={};CARTES.forEach(function(k){o[k]=get(k)||{}});SIMPLES.concat("pcats").forEach(function(k){var v=get(k);if(v!=null)o[k]=v});return o}
function poser(e){CARTES.concat(SIMPLES,"pcats").forEach(function(k){if(!eq(get(k),e[k])&&!(e[k]===undefined&&get(k)==null))set(k,e[k])})}
/* ce qui revient du compte passe par le même contrôle qu'un lien « Changer d'appareil » */
function propreEtat(o){var p=TRANSFERT.propre(o||{}),r={};CARTES.forEach(function(k){r[k]=p[k]||{}});SIMPLES.forEach(function(k){if(k in p)r[k]=p[k]});if(o&&Array.isArray(o.pcats))r.pcats=p.pcats;return r}
function propreP(p){return TRANSFERT.propre({pks:[p]}).pks[0]}
function fusPassage(l,r){var o=JSON.parse(JSON.stringify(l));o.cats=(l.cats||[]).concat((r.cats||[]).filter(function(c){return (l.cats||[]).indexOf(c)<0}));
  var a=l.note||"",b=r.note||"";o.note=a.indexOf(b)>=0?a:b.indexOf(a)>=0?b:a+"\n\n"+b;return propreP(o)}
/* passages : lesquels envoyer, lesquels reprendre. loc = liste ici, bases = id → empreinte, rem = id → passage, ou null s'il a été retiré */
function planPassages(loc,bases,rem){var L={},ids={},envoi={},ici={},nb={};
  loc.forEach(function(p){var q=p&&propreP(p);if(q){L[q.id]=q;ids[q.id]=1}});Object.keys(bases).concat(Object.keys(rem)).forEach(function(i){ids[i]=1});
  Object.keys(ids).forEach(function(i){var l=L[i],lh=l?empreinte(l):undefined,b=bases[i],su=i in rem,r=su?(rem[i]||undefined):undefined,rh=su?(r?empreinte(r):undefined):b,fin=lh;
    if(lh===rh){}
    else if(lh===b||(lh===undefined&&rh!==b)){ici[i]=r||null;fin=rh}
    else if(rh===b||rh===undefined)envoi[i]=l||null;
    else{var f=fusPassage(l,r);fin=empreinte(f);if(fin!==lh)ici[i]=f;if(fin!==rh)envoi[i]=f}
    if(fin!==undefined)nb[i]=fin});
  return {envoi:envoi,ici:ici,bases:nb,avant:L}}

/* ---------- synchronisation ---------- */
var enCours=null,encore=false,minuteur=0,echeance=0,dernier=0,touche=false,premier=true,arrete=false;
["pointerdown","keydown","wheel","touchstart"].forEach(function(v){window.addEventListener(v,function(){touche=true},{passive:true,capture:true})});
function base(){var b=get("cpt-base");return b&&moi&&b.uid===moi.uid?b:null}
function verrou(f){return navigator.locks&&navigator.locks.request?navigator.locks.request("shas-compte",f):f()}
function sync(){if(!on||!moi||arrete)return Promise.resolve();if(enCours){encore=true;return enCours}
  clearTimeout(minuteur);echeance=0;dire("Synchronisation…");
  enCours=verrou(unTour).then(function(){dernier=Date.now();dire("ok")},function(e){dire(navigator.onLine===false?"hors":"erreur");if(window.console)console.warn("compte",e&&e.code||e)}).then(function(){enCours=null;if(encore){encore=false;change("read")}});
  return enCours}
function unTour(){var u=moi,uid=u.uid,b=base()||{uid:uid,e:{},pks:{},pt:0},neuf=!base(),loc=lire();
  /* mémoire locale vidée : ce n'est pas une suppression voulue */
  if(vide(loc)&&!vide(b.e))b={uid:uid,e:{},pks:{},pt:0};
  /* à l'ouverture, l'appli rouvre seule son dernier daf : cela ne compte pas comme une lecture plus récente que celle de l'autre appareil */
  var AU=window.AUTODAF,auto=premier&&!touche&&AU&&cle(loc.last)===AU.k;premier=false;
  var l1=JSON.parse(JSON.stringify(loc));if(auto){if(AU.last)l1.last=AU.last;else delete l1.last;if(AU.t)l1.hist[AU.k]=AU.t;else delete l1.hist[AU.k]}
  var ref=F.doc(db,"comptes",uid,"etat","e"),col=F.collection(db,"comptes",uid,"pks"),avantLast=cle(b.e.last),res;
  return F.runTransaction(db,function(t){return t.get(ref).then(function(s){var r=s.exists()?propreEtat(JSON.parse(s.data().j)):{};
      res=fusion(b.e,l1,r);if(!s.exists()||canon(res)!==canon(r))t.set(ref,{j:JSON.stringify(res),m:F.serverTimestamp()})})})
  .then(function(){if(moi!==u)throw {code:"change"};
    /* le lecteur a pu continuer pendant l'échange : on ajoute ce qu'il vient de faire */
    var fin=fusion(loc,lire(),res);poser(fin);b.e=res;set("cpt-base",b);
    return F.getDocs(F.query(col,F.where("m",">",F.Timestamp.fromMillis(Math.max(0,b.pt-60000))),F.orderBy("m")))})
  .then(function(q){if(moi!==u)throw {code:"change"};var rem={},pt=b.pt;q.docs.forEach(function(d){var v=d.data(),p=null;if(!v.del)try{p=propreP(JSON.parse(v.j))||null}catch(e){}rem[d.id]=p&&p.id===d.id?p:null;pt=Math.max(pt,v.m?v.m.toMillis():0)});
    var plan=planPassages(get("pks")||[],b.pks,rem),ids=Object.keys(plan.envoi),p=Promise.resolve();
    for(var i=0;i<ids.length;i+=20)(function(lot){p=p.then(function(){var w=F.writeBatch(db);lot.forEach(function(id){var x=plan.envoi[id];w.set(F.doc(col,id),{j:x?JSON.stringify(x):"",del:!x,m:F.serverTimestamp()})});return w.commit()})})(ids.slice(i,i+20));
    return p.then(function(){if(moi!==u)throw {code:"change"};
      if(Object.keys(plan.ici).length){var l=get("pks")||[],vu={};
        l=l.map(function(x){if(!(x.id in plan.ici))return x;vu[x.id]=1;var a=plan.avant[x.id],q=propreP(x);
          if(!a||!q||empreinte(a)!==empreinte(q)){delete plan.bases[x.id];return x}/* modifié entre-temps : au prochain tour */return plan.ici[x.id]}).filter(Boolean);
        Object.keys(plan.ici).forEach(function(id){if(!vu[id]&&plan.ici[id])l.push(plan.ici[id])});
        l.sort(function(x,y){return (y.ts||0)-(x.ts||0)});set("pks",l)}
      b.pks=plan.bases;b.pt=pt;set("cpt-base",b)})})
  .then(function(){var ch=canon(lire())!==canon(loc);if(A)A.relire();
    var d=cle(res.last);if(!neuf&&d&&d!==avantLast&&d!==cle(loc.last)&&A)A.ailleurs(d,auto&&!touche);
    else if(auto&&!touche&&A&&d===AU.k&&(res.pos[d]||{}).t>((loc.pos[d]||{}).t||0))A.ailleurs(d,true);
    return publier(ch)})}
/* tout envoyer avant de partir, même si un tour est déjà en route */
function finir(){return Promise.resolve(enCours).then(sync)}
/* appelé par app.js à chaque enregistrement */
function change(k){if(!moi||(CARTES.concat(SIMPLES,"pcats","pks").indexOf(k)<0))return;var t=Date.now()+(LENTS[k]?90000:6000);if(echeance&&echeance<=t)return;echeance=t;clearTimeout(minuteur);minuteur=setTimeout(sync,t-Date.now())}
document.addEventListener("visibilitychange",function(){if(!moi)return;if(document.hidden){if(echeance)sync()}else if(Date.now()-dernier>45000)sync()});
window.addEventListener("online",function(){if(moi)sync()});

/* ---------- classement : seulement avec l'accord du lecteur ---------- */
/* dapim notés un par un ; ceux cochés d'un coup avec « J'en suis à ce daf » ne comptent pas */
function nombre(){var r=get("read")||{},t=get("rts")||{};return Math.min(2683,Object.keys(r).filter(function(k){return r[k]&&t[k]>1e9}).length)}
function publier(){if(!prof||!prof.v||!moi||!moi.emailVerified)return;var x=prof.pseudo+"|"+nombre()+"|"+prof.p;if(get("cpt-cl")===moi.uid+x)return;
  var w=F.writeBatch(db),u=moi.uid;w.set(F.doc(db,"classement",u),{pseudo:prof.pseudo,n:nombre(),p:prof.p});return w.commit().then(function(){set("cpt-cl",u+x)},function(){})}

/* ---------- connexion ---------- */
function sdk(){if(sdkP)return sdkP;sdkP=new Promise(function(ok,ko){if(window.FBSDK)return ok();var s=document.createElement("script");s.src=sdkFile;s.onload=ok;s.onerror=function(){sdkP=null;ko({code:"auth/network-request-failed"})};document.head.appendChild(s)}).then(function(){
    F=window.FBSDK;var cf=C.firebase,app=F.initializeApp(cf);
    auth=F.initializeAuth(app,{persistence:[F.indexedDBLocalPersistence,F.browserLocalPersistence],popupRedirectResolver:F.browserPopupRedirectResolver});auth.languageCode="fr";db=F.getFirestore(app);
    if(cf.essai&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){F.connectAuthEmulator(auth,"http://127.0.0.1:"+cf.essai[0],{disableWarnings:true});F.connectFirestoreEmulator(db,"127.0.0.1",cf.essai[1])}
    return new Promise(function(ok){F.onAuthStateChanged(auth,function(u){arrivee(u).then(ok,ok)})})});return sdkP}
function arrivee(u){var avant=moi;if(!u){moi=null;prof=null;pret=true;set("cpt",undefined);bouton();if(avant)vue();return Promise.resolve()}
  if(avant&&avant.uid===u.uid)return Promise.resolve();
  var b=get("cpt-base"),autre=b&&b.uid!==u.uid&&!(vide(lire())&&!(get("pks")||[]).length);
  return (autre?demander():Promise.resolve(true)).then(function(garder){
    if(!garder){effacer();if(A)A.relire()}else if(b&&b.uid!==u.uid)set("cpt-base",undefined);
    moi=u;pret=true;premier=premier&&!autre;set("cpt",{uid:u.uid});bouton();
    /* e-mail confirmé depuis la dernière fois : le jeton gardé ne le sait pas encore */
    return u.getIdTokenResult().then(function(r){if(u.emailVerified&&!r.claims.email_verified)return u.getIdToken(true)}).catch(function(){}).then(profil).then(function(){vue();sync()},function(){vue();sync()})})}
function demander(){return new Promise(function(ok){if(!A)return ok(true);
  A.modal("<h3>Un autre compte était utilisé ici</h3><p>Cet appareil contient encore la progression d’un autre compte. Que faire de ces données ?</p><div class='mrow'><button class='btn' id='cp7' type='button'>Ouvrir seulement mon compte</button><button class='btn alt' id='cp8' type='button'>Les ajouter à mon compte</button></div>",true);
  q("#cp7").onclick=function(){A.fermer();ok(false)};q("#cp8").onclick=function(){A.fermer();ok(true)}})}
function effacer(){CARTES.concat("last","pcats","pks","hzf","lastq","cpt-base","cpt-cl").forEach(function(k){set(k,undefined)})}
function profil(){return F.getDoc(F.doc(db,"comptes",moi.uid)).then(function(s){prof=s.exists()?s.data():null})}
function norme(p){return String(p||"").replace(/[’`]/g,"'").replace(/\s+/g," ").trim()}
var PSEUDO=/^[A-Za-z0-9ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜà-öø-ÿא-ת][A-Za-z0-9ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜà-öø-ÿא-ת _.'-]{1,18}[A-Za-z0-9ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜà-öø-ÿא-ת]$/;
function enregistrer(ps,v){ps=norme(ps);if(!PSEUDO.test(ps))return Promise.reject({code:"pseudo"});var u=moi.uid,c=ps.toLowerCase(),rc=F.doc(db,"comptes",u),rp=F.doc(db,"pseudos",c),nv;
  return F.runTransaction(db,function(t){return Promise.all([t.get(rc),t.get(rp)]).then(function(r){var a=r[0].exists()?r[0].data():null;if(r[1].exists()&&r[1].data().uid!==u)throw {code:"pris"};
      nv=a?Object.assign({},a,{pseudo:ps,cle:c,v:v}):{pseudo:ps,cle:c,v:v,p:0};if(!r[1].exists())t.set(rp,{uid:u});if(a&&a.cle!==c)t.delete(F.doc(db,"pseudos",a.cle));
      t.set(rc,nv);var rk=F.doc(db,"classement",u);if(v)t.set(rk,{pseudo:ps,n:nombre(),p:nv.p});else t.delete(rk)})}).then(function(){prof=nv;set("cpt-cl",undefined)})}

/* une remarque sur un passage, avec le compteur du compte */
function corriger(o){var u=moi.uid,id=Date.now().toString(36)+empreinte([Math.random(),u]),rc=F.doc(db,"comptes",u);
  return F.runTransaction(db,function(t){return t.get(rc).then(function(s){var a=s.data(),n=a.p+1;t.set(F.doc(db,"corrections",id),{uid:u,k:o.k,passage:o.passage,paragraphe:o.paragraphe,remarque:o.remarque,avis:o.avis,ts:F.serverTimestamp()});
    t.set(rc,Object.assign({},a,{p:n,dc:id,dt:F.serverTimestamp()}));if(a.v)t.set(F.doc(db,"classement",u),{pseudo:a.pseudo,n:nombre(),p:n})})})
  .then(function(){return profil()},function(e){throw e&&e.code==="permission-denied"?{code:"attendre"}:e})}
function peut(){return !on?"non":!moi?(get("cpt")&&!pret?"attente":"connexion"):!moi.emailVerified?"mail":!prof?"pseudo":"oui"}

/* ---------- suppression du compte ---------- */
function reconnaitre(mdp){var p=moi.providerData.map(function(x){return x.providerId});
  if(p.indexOf("password")>=0)return F.reauthenticateWithCredential(moi,F.EmailAuthProvider.credential(moi.email,mdp||""));
  return F.reauthenticateWithPopup(moi,p.indexOf("apple.com")>=0?new F.OAuthProvider("apple.com"):new F.GoogleAuthProvider())}
function supprimer(mdp){var u=moi.uid,qui=moi;return reconnaitre(mdp).then(function(){arrete=true;return enCours||0}).then(function(){return Promise.all([F.getDocs(F.collection(db,"comptes",u,"pks")),F.getDocs(F.query(F.collection(db,"corrections"),F.where("uid","==",u))),F.getDoc(F.doc(db,"comptes",u))])})
  .then(function(r){var refs=r[0].docs.concat(r[1].docs).map(function(d){return d.ref}),p=Promise.resolve();for(var i=0;i<refs.length;i+=200)(function(l){p=p.then(function(){var w=F.writeBatch(db);l.forEach(function(x){w.delete(x)});return w.commit()})})(refs.slice(i,i+200));
    return p.then(function(){var w=F.writeBatch(db);w.delete(F.doc(db,"comptes",u,"etat","e"));w.delete(F.doc(db,"classement",u));if(r[2].exists()){w.delete(F.doc(db,"pseudos",r[2].data().cle));w.delete(F.doc(db,"comptes",u))}return w.commit()})})
  .then(function(){return F.deleteUser(qui)}).then(function(){set("cpt-base",undefined);set("cpt-cl",undefined);arrete=false},function(e){arrete=false;throw e})}

/* ---------- pages ---------- */
function q(s){return document.querySelector(s)}
function esc(s){return A.esc(String(s==null?"":s))}
function errer(e){var c=e&&e.code||"";return {"auth/popup-closed-by-user":"La fenêtre a été fermée avant la fin.","auth/cancelled-popup-request":"","auth/popup-blocked":"Le navigateur a bloqué la fenêtre de connexion. Autorise-la, ou utilise ton e-mail.","auth/network-request-failed":"Pas de connexion internet. Réessaie.",
  "auth/invalid-credential":"E-mail ou mot de passe incorrect.","auth/wrong-password":"E-mail ou mot de passe incorrect.","auth/user-not-found":"E-mail ou mot de passe incorrect.","auth/user-mismatch":"Ce n’est pas le même compte.","auth/invalid-email":"Cette adresse e-mail n’est pas valable.","auth/missing-password":"Écris ton mot de passe.","auth/email-already-in-use":"Un compte existe déjà avec cet e-mail. Touche « Se connecter ».",
  "auth/weak-password":"Choisis un mot de passe d’au moins 8 caractères.","auth/password-does-not-meet-requirements":"Choisis un mot de passe d’au moins 8 caractères.","auth/too-many-requests":"Trop d’essais. Attends quelques minutes.","auth/account-exists-with-different-credential":"Un compte existe déjà avec cet e-mail, par un autre moyen de connexion.","auth/operation-not-supported-in-this-environment":"Ce navigateur ne permet pas cette connexion. Utilise ton e-mail.","auth/unauthorized-domain":"La connexion n’est pas encore ouverte à cette adresse du site.",
  pseudo:"Entre 3 et 20 caractères : lettres, chiffres, espace, point, tiret ou apostrophe.",pris:"Ce pseudo est déjà pris.",attendre:"L’envoi a été refusé. Attends une demi-minute, puis réessaie.","permission-denied":"Refusé. Ce pseudo est peut-être réservé : essaie-en un autre."}[c]
  ||(c==="auth/cancelled-popup-request"?"":"Cela n’a pas fonctionné. Réessaie dans un instant.")}
function dire(t){etat=t;var e=q("#cpS");if(e)e.textContent=texteEtat()}
function texteEtat(){return etat==="ok"?"À jour sur ce compte ✓":etat==="hors"?"Pas de connexion : tout sera envoyé au retour d’internet.":etat==="erreur"?"La synchronisation n’a pas abouti. Elle sera retentée.":etat||"Synchronisation…"}
function vue(){if(A&&/^#compte$/i.test(location.hash)&&q("#cpP"))page()}
function bouton(){var t=q(".tools");if(!on||!t)return;var b=q("#bCo");if(!b){b=document.createElement("a");b.id="bCo";b.className="ic cpb";b.href="#compte";b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';t.appendChild(b)}
  var c=!!(moi||get("cpt"));b.classList.toggle("on",c);b.setAttribute("aria-label",c?"Mon compte (connecté)":"Me connecter")}
function page(){A.titre("compte","Mon compte");
  if(!pret){A.poser('<div class="page" id="cpP"><h1>Mon compte</h1><p class="loading">Chargement…</p></div>');sdk().then(function(){if(/^#compte$/i.test(location.hash))page()},function(e){if(q("#cpP"))q("#cpP").innerHTML="<h1>Mon compte</h1><p>"+errer(e)+"</p>"});return}
  if(moi)pageMoi();else pageEntree()}
function pageEntree(){var ok=!!get("cpt-ok");
  A.poser('<div class="page cp" id="cpP"><h1>Se connecter</h1><p>Retrouve tes dapim étudiés, tes marque-pages, tes passages et ton dernier daf sur ton ordinateur comme sur ton téléphone. Le compte est gratuit et facultatif.</p>'+
  '<label class="cpc"><input type="checkbox" id="cpA"'+(ok?" checked":"")+'><span>J’accepte que ma progression d’étude et mes notes soient enregistrées sur mon compte. <a href="#confidentialite">Ce qui est gardé, et comment l’effacer</a></span></label>'+
  '<div class="cpg"><button class="btn alt" id="cpG" type="button"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.900 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>Continuer avec Google</button>'+(C.apple?'<button class="btn alt" id="cpI" type="button">Continuer avec Apple</button>':"")+'</div>'+
  '<h2>Ou avec un e-mail</h2><form id="cpF"><label for="cpE">E-mail</label><input class="sbox" id="cpE" type="email" autocomplete="username" required><label for="cpM">Mot de passe</label><input class="sbox" id="cpM" type="password" autocomplete="current-password" minlength="8" required><div class="mrow"><button class="btn" type="submit">Se connecter</button><button class="btn alt" id="cpN" type="button">Créer un compte</button></div></form><p><button class="cpl" id="cpO" type="button">Mot de passe oublié</button></p><p id="cpX" class="cpx" role="status"></p></div>');
  var X=q("#cpX");function dit(t){X.textContent=t}
  function va(f){if(!q("#cpA").checked){dit("Coche d’abord la case d’accord, en haut.");q("#cpA").focus();return}set("cpt-ok",1);dit("Connexion…");f().catch(function(e){if(document.body.contains(X))dit(errer(e))})}
  function ident(f){var e=q("#cpE").value.trim(),m=q("#cpM").value;if(!e||m.length<8){dit(e?"Le mot de passe a au moins 8 caractères.":"Écris ton e-mail.");return}va(function(){return f(e,m)})}
  q("#cpG").onclick=function(){va(function(){return F.signInWithPopup(auth,new F.GoogleAuthProvider())})};
  if(C.apple)q("#cpI").onclick=function(){va(function(){var p=new F.OAuthProvider("apple.com");p.setCustomParameters({locale:"fr"});return F.signInWithPopup(auth,p)})};
  q("#cpF").onsubmit=function(ev){ev.preventDefault();ident(function(e,m){return F.signInWithEmailAndPassword(auth,e,m)})};
  q("#cpN").onclick=function(){ident(function(e,m){return F.createUserWithEmailAndPassword(auth,e,m).then(function(r){return F.sendEmailVerification(r.user,{url:lien()}).catch(function(){})})})};
  q("#cpO").onclick=function(){var e=q("#cpE").value.trim();if(!e){dit("Écris d’abord ton e-mail, puis touche encore ce bouton.");return}F.sendPasswordResetEmail(auth,e,{url:lien()}).then(function(){dit("Si un compte existe avec cet e-mail, un message vient de partir pour changer le mot de passe.")},function(x){dit(errer(x))})}}
function lien(){return location.origin+location.pathname+"#compte"}
function pageMoi(){var v=moi.emailVerified,mp=moi.providerData.some(function(p){return p.providerId==="password"});
  A.poser('<div class="page cp" id="cpP"><h1>Mon compte</h1><p class="cpq">'+(prof?"<b>"+esc(prof.pseudo)+"</b> · ":"")+esc(moi.email||"")+'</p><p id="cpS" class="cps" role="status">'+esc(texteEtat())+"</p>"+
  (v?"":'<div class="cpw"><p>Confirme ton e-mail avec le lien que tu as reçu : il le faut pour proposer des corrections et entrer au classement. Regarde aussi dans les indésirables.</p><div class="mrow"><button class="btn" id="cpV" type="button">C’est fait</button><button class="btn alt" id="cpR" type="button">Renvoyer le message</button></div></div>')+
  '<h2>Mon pseudo</h2><p>'+(prof?"Il signe tes remarques et te montre au classement si tu le veux.":"Choisis un pseudo pour proposer des corrections et entrer au classement. Évite ton vrai nom si tu veux rester discret.")+'</p><form id="cpF"><input class="sbox" id="cpPs" maxlength="20" autocomplete="nickname" aria-label="Mon pseudo" value="'+esc(prof?prof.pseudo:"")+'">'+
  '<label class="cpc"><input type="checkbox" id="cpK"'+(prof&&prof.v?" checked":"")+(v?"":" disabled")+'><span>Montrer mon pseudo, mon nombre de dapim étudiés et mes corrections à tout le monde, dans le <a href="#classement">classement</a></span></label><div class="mrow"><button class="btn" type="submit">Enregistrer</button></div></form><p id="cpX" class="cpx" role="status"></p>'+
  '<h2>Mes corrections</h2><div id="cpC"><p>'+(prof&&prof.p?"Chargement…":"Aucune remarque envoyée pour l’instant. Touche « Proposer une correction » en bas d’un daf.")+"</p></div>"+
  '<h2>Mes données</h2><div class="mrow"><button class="btn alt" id="cpT" type="button">Télécharger mes données</button><button class="btn alt" id="cpD" type="button">Se déconnecter</button><button class="btn alt cpz" id="cpZ" type="button">Supprimer mon compte</button></div><p><a href="#confidentialite">Confidentialité</a></p></div>');
  var X=q("#cpX"),u=moi;function dit(t){X.textContent=t}
  if(!v){q("#cpV").onclick=function(){u.reload().then(function(){return u.getIdToken(true)}).then(function(){if(u.emailVerified)page();else dit("L’e-mail n’est pas encore confirmé.")},function(e){dit(errer(e))})};q("#cpR").onclick=function(){F.sendEmailVerification(u,{url:lien()}).then(function(){dit("Message renvoyé.")},function(e){dit(errer(e))})}}
  q("#cpF").onsubmit=function(e){e.preventDefault();dit("Enregistrement…");enregistrer(q("#cpPs").value,q("#cpK").checked).then(function(){if(q("#cpP")){page();q("#cpX").textContent="Enregistré ✓"}},function(x){dit(errer(x))})};
  q("#cpT").onclick=function(){F.getDocs(F.query(F.collection(db,"corrections"),F.where("uid","==",u.uid))).then(function(r){return r.docs.map(function(d){var x=d.data();x.ts=x.ts?x.ts.toMillis():0;delete x.uid;return x})},function(){return null}).then(function(co){var o={compte:{email:u.email,pseudo:prof?prof.pseudo:null,classement:!!(prof&&prof.v)},progression:lire(),passages:get("pks")||[],remarques:co},a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:"application/json"}));a.download="shas-en-clair-mes-donnees.json";a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},5000)})};
  q("#cpD").onclick=function(){A.modal("<h3>Se déconnecter</h3><p>Ta progression reste sur ton compte. Sur un appareil partagé, efface-la aussi d’ici.</p><div class='mrow'><button class='btn' id='cp1' type='button'>Se déconnecter</button><button class='btn alt' id='cp2' type='button'>Se déconnecter et effacer d’ici</button><button class='btn alt' id='mx' type='button'>Annuler</button></div><p id='cp3' class='cpx' role='status'></p>");
    q("#mx").onclick=A.fermer;q("#cp1").onclick=function(){A.fermer();finir().then(function(){return F.signOut(auth)})};
    q("#cp2").onclick=function(){q("#cp3").textContent="Envoi de tes dernières lectures…";finir().then(function(){if(etat!=="ok"){q("#cp3").textContent="La synchronisation n’a pas abouti : rien n’a été effacé, pour ne rien perdre. Vérifie ta connexion.";return}
      return F.signOut(auth).then(function(){effacer();A.relire();A.fermer();location.hash="#accueil"})})}};
  q("#cpZ").onclick=function(){A.modal("<h3>Supprimer mon compte ?</h3><p>Ton compte, ta progression en ligne, ton pseudo et tes remarques seront effacés pour toujours. Ce qui est sur cet appareil y reste.</p>"+(mp?"<label for='cp4'>Ton mot de passe</label><input class='sbox' id='cp4' type='password' autocomplete='current-password'>":"")+"<div class='mrow'><button class='btn' id='cp5' type='button'>Supprimer pour toujours</button><button class='btn alt' id='mx' type='button'>Annuler</button></div><p id='cp6' class='cpx' role='status'></p>");
    q("#mx").onclick=A.fermer;q("#cp5").onclick=function(){var b=this;b.disabled=true;q("#cp6").textContent="Suppression…";supprimer(mp?q("#cp4").value:"").then(function(){A.fermer();A.modal("<h3>Compte supprimé</h3><p>Tout a été effacé en ligne.</p><div class='mrow'><button class='btn' id='mx' type='button'>Fermer</button></div>");q("#mx").onclick=A.fermer},function(e){b.disabled=false;if(q("#cp6"))q("#cp6").textContent=errer(e)})}};
  if(prof&&prof.p)mesCorrections(u)}
function vues(){return fetch("data/remarques-vues.json").then(function(r){return r.ok?r.json():[]}).catch(function(){return []})}
function mesCorrections(u){Promise.all([F.getDocs(F.query(F.collection(db,"corrections"),F.where("uid","==",u.uid))),vues(),A.corrections()]).then(function(r){var z=q("#cpC");if(!z||moi!==u)return;var pris={};r[2].forEach(function(c){pris[c.origine]=c});
    var l=r[0].docs.map(function(d){var x=d.data();x.id=d.id;x.t=x.ts?x.ts.toMillis():0;return x}).sort(function(a,b){return b.t-a.t});
    z.innerHTML='<ul class="cpr">'+l.map(function(x){var c=pris["remarque "+x.id],s=c?(c.etat==="active"?"Retenue ✓":"Retenue, puis annulée"):r[1].indexOf(x.id)>=0?"Relue, pas de changement":"En attente de relecture";return '<li><a href="#'+esc(x.k)+'">'+esc(A.nom(x.k))+"</a> · "+s+"<br><small>"+esc(x.remarque.slice(0,160))+"</small></li>"}).join("")+"</ul>"},function(){var z=q("#cpC");if(z)z.innerHTML="<p>La liste n’a pas pu être chargée.</p>"})}

function pageClassement(){A.titre("classement","Classement");A.poser('<div class="page cp"><h1>Classement</h1><p class="loading">Chargement…</p></div>');
  sdk().then(function(){var K=F.collection(db,"classement"),lit=function(c){return F.getDocs(F.query(K,F.orderBy(c,"desc"),F.limit(20))).then(function(r){return r.docs.map(function(d){var x=d.data();x.id=d.id;return x})})};
    return Promise.all([lit("n"),lit("p"),A.corrections()]).then(function(r){var ret={};r[2].forEach(function(c){if(c.etat==="active"&&c.par)ret[c.par]=(ret[c.par]||0)+1});
      var la={};r[1].forEach(function(x){la[x.id]=1});var man=Object.keys(ret).filter(function(i){return !la[i]}).sort(function(a,b){return ret[b]-ret[a]}).slice(0,20);
      return Promise.all(man.map(function(i){return F.getDoc(F.doc(K,i)).then(function(s){if(!s.exists())return null;var x=s.data();x.id=i;return x})})).then(function(m){return [r[0],r[1].concat(m.filter(Boolean)),ret]})})})
  .then(function(r){if(!/^#classement$/i.test(location.hash))return;var ret=r[2];
    function liste(l,f){return l.length?'<ol class="cpo">'+l.slice(0,20).map(function(x){return '<li'+(moi&&x.id===moi.uid?' class="moi"':"")+"><b>"+esc(x.pseudo)+"</b><span>"+f(x)+"</span></li>"}).join("")+"</ol>":"<p>Personne pour l’instant. La première place est libre.</p>"}
    var et=r[0].filter(function(x){return x.n>0}),co=r[1].filter(function(x){return x.p>0||ret[x.id]}).sort(function(a,b){return (ret[b.id]||0)-(ret[a.id]||0)||b.p-a.p});
    A.poser('<div class="page cp"><h1>Classement</h1><p>On y entre seulement si on le demande, avec un pseudo. <a href="#compte">'+(moi?"Mon compte":"Me connecter pour y entrer")+'</a></p><h2>Dapim étudiés</h2>'+liste(et,function(x){return x.n+(x.n>1?" dapim":" daf")})+'<p class="cpn">Compte les dapim notés un par un avec les étoiles, pas ceux cochés d’un coup avec « J’en suis à ce daf ».</p><h2>Corrections</h2>'+liste(co,function(x){var a=ret[x.id]||0;return a+(a>1?" retenues":" retenue")+" · "+x.p+(x.p>1?" proposées":" proposée")})+'<p class="cpn">Les corrections retenues passent avant les corrections proposées.</p></div>')})
  .catch(function(e){if(/^#classement$/i.test(location.hash))A.poser('<div class="page"><h1>Classement</h1><p>'+errer(e)+"</p></div>")})}

function pageConf(){A.titre("confidentialite","Confidentialité");var ml=C.email?'<a href="mailto:'+esc(C.email)+'">'+esc(C.email)+"</a>":'la page <a href="#avis">Donner ton avis</a>';
  A.poser('<div class="page"><h1>Confidentialité</h1><p>Le site fonctionne sans compte. Dans ce cas, ta progression reste sur ton appareil et n’est envoyée nulle part.</p>'+
  '<h2>Ce que ton compte garde</h2><ul><li>Ton adresse e-mail, et, si tu passes par Google'+(C.apple?" ou Apple":"")+', le nom et la photo que ce service transmet. Le site ne les affiche pas.</li><li>Tes dapim ouverts et étudiés, tes étoiles, tes révisions, ta position de lecture, tes marque-pages, tes passages et tes notes.</li><li>Ton pseudo et les remarques que tu envoies.</li></ul><p>Ce que tu étudies peut laisser deviner ta religion. C’est pourquoi ton accord est demandé avant la connexion. Tu peux le retirer à tout moment en supprimant ton compte.</p>'+
  '<h2>Ce que les autres voient</h2><ul><li>Rien, tant que tu n’as pas coché la case du classement. Si tu la coches : ton pseudo, ton nombre de dapim étudiés et ton nombre de corrections.</li><li>Le texte de tes remarques est public, sans ton pseudo ni ton e-mail, mais avec un numéro de compte. Si tu es au classement, ce numéro permet de les relier à ton pseudo. N’y écris rien de personnel.</li></ul>'+
  '<h2>À quoi cela sert</h2><p>À retrouver ta progression sur tes appareils, à traiter tes corrections et à tenir le classement. Il n’y a ni publicité, ni vente, ni mesure d’audience.</p>'+
  '<h2>Où c’est gardé, et combien de temps</h2><p>Chez Google, avec son service Firebase, qui peut traiter les données de connexion aux États-Unis. Tout est gardé tant que ton compte existe. Google peut conserver des copies de secours quelque temps après la suppression.</p>'+
  '<h2>Tes droits</h2><p>Dans « Mon compte », tu peux télécharger tes données, corriger ton pseudo, quitter le classement ou tout supprimer. Pour une autre demande, passe par '+ml+'. Tu peux aussi saisir l’autorité de protection des données de ton pays (en France, la CNIL). Avant 15 ans, demande l’accord d’un parent.</p></div>')}

/* pseudo de ceux dont une correction a été retenue, s'ils sont au classement */
function signer(els){if(!on||!els.length)return;sdk().then(function(){var vu={};els.forEach(function(e){var i=e.dataset.par;if(!/^[A-Za-z0-9]{1,128}$/.test(i))return;(vu[i]=vu[i]||F.getDoc(F.doc(db,"classement",i))).then(function(s){if(s.exists())e.textContent=" · proposée par "+s.data().pseudo},function(){})})},function(){})}

/* app.js a fini de se charger */
function demarrer(a){A=a;if(!on)return;bouton();if(get("cpt"))sdk().catch(function(){dire("hors");setTimeout(function(){if(!pret)sdk().catch(function(){})},30000)});else premier=false;
  window.addEventListener("online",function(){if(get("cpt")&&!pret)sdk().catch(function(){})})}
return {actif:on,demarrer:demarrer,change:change,sync:sync,peut:peut,corriger:corriger,errer:errer,signer:signer,page:page,classement:pageClassement,confidentialite:pageConf,
  _:{fusion:fusion,planPassages:planPassages,empreinte:empreinte,canon:canon,propreEtat:propreEtat}}})();
