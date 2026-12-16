// Envoie la notification quotidienne. Secret PUSH : {"k":"<clé privée VAPID>","s":[<abonnements>]}
const webpush = require("web-push");
const PUB = "BGGJZZ-xu8fsjp8utFT3QElZMnxabFIM4rncfCXAbp8IbKc1RKirsMZt0kNIWjF9f2TcbP-ik6fnMtEZ4jFtMME";
if (!process.env.PUSH) { console.log("Secret PUSH absent : rien à envoyer."); process.exit(0); }
const cfg = JSON.parse(process.env.PUSH);
webpush.setVapidDetails("https://github.com/nozzen555/shas-en-clair", PUB, cfg.k);
const subs = Array.isArray(cfg.s) ? cfg.s : [cfg.s];
const payload = JSON.stringify({ title: "Shas en Clair", body: "Tes dapim du jour t’attendent. Touche ici pour reprendre là où tu en es.", url: "./" });
Promise.all(subs.map(s => webpush.sendNotification(s, payload, { TTL: 6 * 3600 })
  .then(r => console.log("envoyé", r.statusCode), e => { console.log("échec", e.statusCode, e.body); process.exitCode = 1; })));
