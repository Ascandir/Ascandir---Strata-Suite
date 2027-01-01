// Ascandir - Strata Suite - Server-Modus (eigener KI-Rechner ohne Desktop, Bedienung im Browser eines anderen PCs)
// - Anmeldung mit Passwort fuer alle Zugriffe aus dem Heimnetz (der Rechner selbst darf ohne)
// - API-Tor: feste Adresse fuer SillyTavern/Foundry, startet Strata bei Bedarf von selbst
// - Leerlauf: beendet Strata, wenn es eine Weile nichts zu tun hatte
'use strict';
const crypto = require('crypto');

const COOKIE = 'strata_suite', DAYS = 30;
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function hashPassword(pw) { const salt = crypto.randomBytes(16).toString('hex'); return salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
function checkPassword(pw, stored) { const [salt, h] = String(stored || '').split(':'); return !!h && same(crypto.scryptSync(String(pw), salt, 32).toString('hex'), h); }
const newKey = () => 'sk-suite-' + crypto.randomBytes(24).toString('hex');
const isLocal = (req) => /^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(req.socket.remoteAddress || '');
// Adresse, unter der der Browser diesen Rechner gerade anspricht (ohne Port)
function hostOf(req) { const h = String((req && req.headers.host) || '').replace(/:\d+$/, ''); return /^[\w.-]+$/.test(h) ? h : '127.0.0.1'; }

const LOGIN_PAGE = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Strata Suite – Anmelden</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f1117;color:#e8eaf4;font:16px/1.5 Inter,system-ui,"Segoe UI",sans-serif}
form{width:min(340px,88vw);background:#171a24;border:1px solid #2a2f42;border-radius:14px;padding:26px}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 18px;color:#9aa0b8;font-size:14px}
label{display:block;font-size:14px;margin-bottom:6px}input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:8px;border:1px solid #39405a;background:#0f1117;color:inherit;font:inherit}
button{width:100%;margin-top:14px;padding:11px;border:0;border-radius:8px;background:#7c6cff;color:#fff;font:600 16px inherit;cursor:pointer}input:focus-visible,button:focus-visible{outline:2px solid #b4abff;outline-offset:2px}
#e{color:#ff9a9a;font-size:14px;min-height:21px;margin-top:10px}</style></head><body><form id="f"><h1>Strata Suite</h1><p>Melde dich an deinem KI-Server an.</p>
<label for="p">Passwort</label><input id="p" type="password" autocomplete="current-password" autofocus required><button>Anmelden</button><div id="e" role="alert"></div></form><script>
document.getElementById('f').onsubmit=async function(ev){ev.preventDefault();var e=document.getElementById('e');e.textContent='';
try{var r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:document.getElementById('p').value})});var j=await r.json();if(r.ok)location.reload();else e.textContent=j.error||'Anmeldung fehlgeschlagen'}catch(x){e.textContent='Der Server antwortet nicht.'}};
</script></body></html>`;

function create({ settings, saveSettings, log }) {
  const fails = new Map();                       // Fehlversuche je Adresse
  const sign = (exp) => crypto.createHmac('sha256', settings.sessionSecret + '|' + settings.passHash).update(String(exp)).digest('hex');
  if (settings.serverMode) {
    let dirty = false;
    if (!settings.sessionSecret) { settings.sessionSecret = crypto.randomBytes(32).toString('hex'); dirty = true; }
    if (!settings.apiKey) { settings.apiKey = newKey(); dirty = true; }
    if (dirty) saveSettings();
  }
  function cookieHeader() { const exp = Date.now() + DAYS * 864e5; return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DAYS * 86400}`; }
  function loggedIn(req) {
    if (isLocal(req)) return true;
    if (!settings.serverMode || !settings.passHash) return false;
    const m = new RegExp('(?:^|;\\s*)' + COOKIE + '=(\\d+)\\.([0-9a-f]{64})').exec(req.headers.cookie || '');
    return !!m && Number(m[1]) > Date.now() && same(sign(m[1]), m[2]);
  }
  // true = darf weiter; sonst ist die Antwort schon geschickt
  function guard(req, res) {
    if (loggedIn(req)) return true;
    const json = (code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
    const path = req.url.split('?')[0], ip = req.socket.remoteAddress;
    if (req.method === 'POST' && path === '/api/login') {
      const f = fails.get(ip);
      if (f && f.n >= 8 && Date.now() - f.at < 5 * 60000) { req.resume(); json(429, { error: 'Zu viele Fehlversuche – bitte 5 Minuten warten.' }); return false; }
      let b = ''; req.on('data', (d) => { b += d; if (b.length > 5000) req.destroy(); });
      req.on('end', () => {
        let pw = ''; try { pw = String(JSON.parse(b).password || ''); } catch { }
        if (!settings.passHash) return json(403, { error: 'Es ist noch kein Passwort gesetzt – bitte das Installationsskript auf dem Server erneut ausführen.' });
        if (!checkPassword(pw, settings.passHash)) {
          const old = fails.get(ip); fails.set(ip, { n: old && Date.now() - old.at < 5 * 60000 ? old.n + 1 : 1, at: Date.now() });
          log('Anmeldung fehlgeschlagen von ' + ip); return json(401, { error: 'Das Passwort stimmt nicht.' });
        }
        fails.delete(ip); res.setHeader('set-cookie', cookieHeader()); json(200, { ok: true });
      });
      return false;
    }
    if (req.method === 'GET' && /text\/html/.test(req.headers.accept || '')) { res.writeHead(401, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(LOGIN_PAGE); return false; }
    req.resume(); json(401, { error: 'Bitte neu anmelden (Seite neu laden).' }); return false;
  }
  // gleiche Adresse wie die Seite selbst (schuetzt vor fremden Webseiten, die hierher schreiben wollen)
  function originOk(req) {
    const o = req.headers.origin; if (!o) return true;
    return /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o) || (settings.serverMode && o === 'http://' + req.headers.host);
  }
  function setPassword(pw) { if (String(pw || '').length < 8) throw new Error('Das Passwort braucht mindestens 8 Zeichen.'); settings.passHash = hashPassword(pw); saveSettings(); return cookieHeader(); }

  // ---- Nutzung mitzaehlen: laufende Anfragen an Strata und Zeitpunkt der letzten
  const use = { running: 0, last: Date.now() };
  function track(res) { use.running++; use.last = Date.now(); res.once('close', () => { use.running--; use.last = Date.now(); }); }
  const touch = () => { use.last = Date.now(); };
  const idleMs = () => use.running > 0 ? 0 : Date.now() - use.last;

  // ---- API-Tor fuer andere Geraete: prueft den API-Key und reicht an den Vermittler weiter
  const keyOk = (req) => same(String(req.headers.authorization || '').replace(/^Bearer\s+/i, '') || req.headers['x-api-key'] || '', settings.apiKey);
  function gateway(proxy) {
    return (req, res) => {
      res.setHeader('access-control-allow-origin', '*');     // Foundry-Module laufen im Browser; geschuetzt ist das Tor durch den Key
      if (req.method === 'OPTIONS') {
        res.writeHead(204, { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': req.headers['access-control-request-headers'] || 'authorization, content-type', 'access-control-max-age': '86400' });
        return res.end();
      }
      const err = (code, message) => { req.resume(); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ error: { message, type: 'invalid_request_error' } })); };
      if (!keyOk(req)) return err(401, 'API-Key fehlt oder ist falsch (Strata Suite → Einstellungen → Heimnetz-Zugriff).');
      const url = new URL(req.url, 'http://x');
      if (!url.pathname.startsWith('/v1/')) return err(404, 'Die Adresse endet auf /v1');
      return proxy(req, res, url).catch((e) => { log('API-Tor: ' + e.message); if (!res.headersSent) err(500, e.message); else res.end(); });
    };
  }
  return { guard, loggedIn, originOk, setPassword, track, touch, idleMs, gateway };
}
// oeffentliche Einstellungen: ohne Geheimnisse
function publicSettings(s) { const o = Object.assign({}, s, { civitaiKey: s.civitaiKey ? '***' : undefined }); delete o.passHash; delete o.sessionSecret; delete o.apiKey; return o; }

module.exports = { create, hashPassword, hostOf, publicSettings };

// Installer:  echo "passwort" | node server-mode.js einrichten <settings.json>   (legt Server-Modus und Passwort fest)
if (require.main === module) {
  const fs = require('fs'); const [cmd, file] = process.argv.slice(2);
  if (cmd !== 'einrichten' || !file) { console.error('Aufruf: node server-mode.js einrichten <settings.json>'); process.exit(2); }
  const pw = fs.readFileSync(0, 'utf8').replace(/\r?\n$/, '');
  let s = {}; try { s = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  if (pw) { if (pw.length < 8) { console.error('Das Passwort braucht mindestens 8 Zeichen.'); process.exit(1); } s.passHash = hashPassword(pw); }
  if (!s.serverMode) Object.assign(s, { serverMode: true, access: 'local', vramReserveMib: 1024, vramBudgetMib: 0, idleStopMin: 10 });   // kein Desktop -> fast der ganze Grafikspeicher fuer Strata
  fs.writeFileSync(file, JSON.stringify(s, null, 2), { mode: 0o600 }); fs.chmodSync(file, 0o600);
}
