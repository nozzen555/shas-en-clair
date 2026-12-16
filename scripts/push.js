// Envoie la notification quotidienne à chaque abonnement (secret PUSH_SUBS : un JSON ou une liste de JSON).
const webpush = require("web-push");
const { VAPID_PUBLIC, VAPID_PRIVATE, PUSH_SUBS } = process.env;
if (!VAPID_PUBLIC || !VAPID_PRIVATE || !PUSH_SUBS) { console.log("Secrets manquants : rien à envoyer."); process.exit(0); }
webpush.setVapidDetails("https://github.com", VAPID_PUBLIC, VAPID_PRIVATE);
let subs = JSON.parse(PUSH_SUBS); if (!Array.isArray(subs)) subs = [subs];
const payload = JSON.stringify({ title: "Shas en Clair", body: "Tes dapim du jour t’attendent. Touche ici pour reprendre là où tu en es.", url: "./" });
Promise.all(subs.map(s => webpush.sendNotification(typeof s === "string" ? JSON.parse(s) : s, payload, { TTL: 6 * 3600 })
  .then(r => console.log("envoyé", r.statusCode), e => { console.log("échec", e.statusCode, e.body); process.exitCode = 1; })));
