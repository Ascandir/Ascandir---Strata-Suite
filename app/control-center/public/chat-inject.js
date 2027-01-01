// Ascandir - Strata Suite: kleine Ergaenzung fuer die Chat-Oberflaeche (wird vom Chat-Vermittler eingebunden).
// - Animation im Chat, waehrend ein Bild entsteht (wie bei ChatGPT/Gemini): Vorschau wird beim Malen schaerfer
// - Hinweis, was Strata gerade macht (denkt nach, schreibt mit x Tokens/s, startet, macht Pause fuer ein Bild)
// - Klick auf ein Bild im Chat = gross ansehen
(function () {
  'use strict';
  if (window.__strataSuite) return; window.__strataSuite = true;
  const host = document.createElement('div'); host.id = 'strata-suite-layer';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif; }
    .pill { position: fixed; top: 10px; left: 50%; transform: translateX(-50%) translateY(-6px); opacity: 0; pointer-events: none; z-index: 2147483000;
      display: flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; font-size: 12.5px; color: #e8eaf4;
      background: rgba(22,25,36,.88); border: 1px solid rgba(124,140,255,.35); backdrop-filter: blur(8px); box-shadow: 0 6px 24px rgba(0,0,0,.35); transition: all .25s; }
    .pill.on { opacity: 1; transform: translateX(-50%); }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #7c8cff; animation: pulse 1s infinite; }
    .pill.wait .dot { background: #f5c77a; }
    @keyframes pulse { 50% { opacity: .3; transform: scale(.8); } }
    .card { position: fixed; left: 50%; bottom: 150px; transform: translateX(-50%) translateY(16px) scale(.98); opacity: 0; pointer-events: none; z-index: 2147483000;
      width: min(360px, 80vw); border-radius: 20px; padding: 3px; transition: all .35s cubic-bezier(.2,.8,.2,1);
      background: conic-gradient(from var(--a, 0deg), #7c8cff, #c48cff, #ff9fd0, #7c8cff); animation: spin 3s linear infinite; box-shadow: 0 18px 50px rgba(0,0,0,.45); }
    .card.on { opacity: 1; transform: translateX(-50%); pointer-events: auto; }
    .card.done { animation: none; background: linear-gradient(135deg, #3ecf8e, #7c8cff); }
    .card.err { animation: none; background: #7a2b2b; }
    @property --a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
    @keyframes spin { to { --a: 360deg; } }
    .inner { border-radius: 17px; overflow: hidden; background: #12141c; }
    .pic { position: relative; width: 100%; aspect-ratio: var(--ar, 2/3); max-height: 46vh; overflow: hidden; background: #1b1f2c; }
    .pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: filter .6s; }
    .shimmer { position: absolute; inset: 0; background: linear-gradient(110deg, transparent 20%, rgba(255,255,255,.10) 40%, transparent 60%); background-size: 250% 100%; animation: sh 1.6s linear infinite; }
    .card.done .shimmer, .card.err .shimmer { display: none; }
    @keyframes sh { from { background-position: 150% 0; } to { background-position: -100% 0; } }
    .blob { position: absolute; width: 60%; aspect-ratio: 1; border-radius: 50%; filter: blur(40px); opacity: .55; animation: float 6s ease-in-out infinite; }
    .b1 { background: #7c8cff; left: -10%; top: 10%; } .b2 { background: #ff9fd0; right: -15%; bottom: 5%; animation-delay: -3s; }
    @keyframes float { 50% { transform: translate(18%, -12%) scale(1.15); } }
    .txt { padding: 10px 14px 12px; color: #e8eaf4; font-size: 13px; }
    .t1 { font-weight: 600; display: flex; justify-content: space-between; gap: 8px; }
    .t2 { color: #9aa0b8; font-size: 12px; margin-top: 3px; }
    .bar { height: 4px; border-radius: 2px; background: #262a38; overflow: hidden; margin-top: 8px; }
    .bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #7c8cff, #c48cff); transition: width .5s; }
    .x { background: none; border: 0; color: #9aa0b8; cursor: pointer; font-size: 14px; padding: 0 2px; }
    .lb { position: fixed; inset: 0; z-index: 2147483600; background: rgba(0,0,0,.88); display: none; align-items: center; justify-content: center; flex-direction: column; gap: 12px; cursor: zoom-out; }
    .lb.on { display: flex; animation: fade .2s; }
    @keyframes fade { from { opacity: 0; } }
    .lb img { max-width: 95vw; max-height: 88vh; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,.6); cursor: default; }
    .lb a, .lb button { color: #e8eaf4; background: #262b3d; border: 1px solid #3a4058; border-radius: 8px; padding: 6px 12px; font-size: 13px; text-decoration: none; cursor: pointer; }
    .lbbar { display: flex; gap: 8px; }
  </style>
  <div class="pill" id="pill"><span class="dot"></span><span id="ptxt"></span></div>
  <div class="card" id="card"><div class="inner">
    <div class="pic" id="pic"><div class="blob b1"></div><div class="blob b2"></div><img id="pimg" alt="" hidden><div class="shimmer"></div></div>
    <div class="txt"><div class="t1"><span id="t1">Bild wird gemalt …</span><button class="x" id="x" title="Ausblenden">✕</button></div><div class="t2" id="t2"></div><div class="bar"><i id="bar"></i></div></div>
  </div></div>
  <div class="lb" id="lb"><img id="lbimg" alt=""><div class="lbbar"><a id="lbdl" download>⬇ Speichern</a><button id="lbx">✕ Schließen</button></div></div>`;
  (document.body || document.documentElement).appendChild(host);
  const $ = (id) => root.getElementById(id);
  const PH = { prepare: 'Bereitet vor', pausing: 'Strata macht Platz', loading: 'Lädt das Bildmodell', sampling: 'Malt dein Bild', upscaling: 'Verfeinert auf 2K', decoding: 'Letzter Schliff', done: 'Fertig', error: 'Das hat nicht geklappt' };
  const mmss = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  let img = null, hidden = false, hideTimer = null, tick = null;

  function renderImg() {
    const c = $('card');
    if (!img || img.state === 'idle' || hidden) { c.className = 'card'; return; }
    const running = !/done|error/.test(img.state);
    c.className = 'card on' + (img.state === 'done' ? ' done' : img.state === 'error' ? ' err' : '');
    if (img.width && img.height) $('pic').style.setProperty('--ar', img.width + '/' + img.height);
    let pct = 0;
    if (img.steps) pct = img.hires ? (img.pass === 2 ? 50 + 50 * img.step / img.steps : 50 * img.step / img.steps) : 100 * img.step / img.steps;
    if (img.state === 'done') pct = 100;
    $('bar').style.width = Math.round(pct) + '%'; $('bar').parentNode.style.display = running ? '' : 'none';
    $('t1').textContent = (PH[img.state] || img.state) + (running ? ' …' : '');
    const el = img.started ? mmss((running ? Date.now() : img.started + (img.seconds || 0) * 1000) - img.started) : '';
    $('t2').textContent = img.state === 'error' ? (img.error || '') : [img.model, img.width ? img.width + '×' + img.height : '', img.steps && running ? `Schritt ${img.step}/${img.steps}` : '', el, img.queued ? img.queued + ' weitere warten' : ''].filter(Boolean).join(' · ');
    const src = img.state === 'done' && img.images && img.images[0] ? img.images[0].url : img.preview;
    const pi = $('pimg');
    if (src) { if (pi.getAttribute('src') !== src) pi.src = src; pi.hidden = false; }
    pi.style.filter = img.state === 'done' ? 'none' : `blur(${Math.round(14 - 12 * pct / 100)}px) saturate(1.1)`;
    pi.style.cursor = img.state === 'done' ? 'zoom-in' : 'default';
    pi.onclick = () => { if (img.state === 'done') openLb(src); };
  }
  function onImg(s) {
    img = s; hidden = false; clearTimeout(hideTimer); clearInterval(tick);
    if (!/done|error/.test(s.state)) tick = setInterval(renderImg, 1000);
    if (s.state === 'done') hideTimer = setTimeout(() => { hidden = true; renderImg(); }, 6000);   // das Bild steht dann in der Antwort
    if (s.state === 'error') hideTimer = setTimeout(() => { hidden = true; renderImg(); }, 15000);
    renderImg();
  }
  $('x').onclick = () => { hidden = true; renderImg(); };

  function onStrata(s) {
    const p = $('pill'); let t = '', wait = false;
    if (s.pausedForImage) { t = 'Strata macht Pause, solange das Bild entsteht'; wait = true; }
    else if (s.starting) { t = 'Strata startet … (1–3 Minuten)'; wait = true; }
    else if (s.up && s.busy) {
      const ph = String(s.phase || '').toLowerCase();
      const what = /reading|prompt/.test(ph) ? 'liest ein' : /think/.test(ph) ? 'denkt nach' : 'schreibt';
      t = `Strata ${what}` + (s.tokens_per_s ? ` · ${Math.round(s.tokens_per_s)} Tokens/s` : '') + (s.generated ? ` · ${s.generated} Tokens` : '');
    }
    p.className = 'pill' + (t ? ' on' : '') + (wait ? ' wait' : '');
    if (t) $('ptxt').textContent = t;
  }

  function openLb(src) { $('lbimg').src = src; $('lbdl').href = src; $('lbdl').setAttribute('download', src.split('/').pop()); $('lb').className = 'lb on'; }
  $('lb').onclick = (e) => { if (e.target === $('lb')) $('lb').className = 'lb'; };
  $('lbx').onclick = () => { $('lb').className = 'lb'; };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('lb').className = 'lb'; }, true);
  // Klick auf ein erzeugtes Bild im Chat
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && /\/bilder\//.test(t.getAttribute('src') || '')) { e.preventDefault(); e.stopPropagation(); openLb(t.getAttribute('src')); }
  }, true);
  const style = document.createElement('style');
  style.textContent = 'img[src*="/bilder/"]{cursor:zoom-in;border-radius:12px;max-width:min(100%,520px);height:auto}';
  document.head.appendChild(style);

  // Live-Daten der Suite (ueber den Chat-Vermittler, gleiche Adresse)
  function connect() {
    const es = new EventSource('/__suite/live');
    es.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'image' && m.s) onImg(m.s);
      else if (m.type === 'strata' && m.s) onStrata(m.s);
    };
    es.onerror = () => { es.close(); setTimeout(connect, 3000); };
  }
  connect();
  fetch('/__suite/image-status').then((r) => r.json()).then((s) => { if (s && s.state && !/idle|done|error/.test(s.state)) onImg(s); }).catch(() => { });
})();
