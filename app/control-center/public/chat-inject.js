// Ascandir - Strata Suite: kleine Ergaenzung fuer die Chat-Oberflaeche (wird vom Chat-Vermittler eingebunden).
// - Bild-Animation als Teil des Chats (direkt unter dem Aufruf des Bild-Werkzeugs): Vorschau wird beim Malen schaerfer
// - "Denkt nach" ohne Einzelheiten; ein Klick darauf (oder auf "Denkschritte") zeigt, was das Modell genau gedacht hat
// - Hinweis, was Strata gerade macht (liest ein, schreibt mit x Tokens/s, startet, Pause fuer ein Bild)
// - Klick auf ein Bild im Chat = gross ansehen
(function () {
  'use strict';
  if (window.__strataSuite) return; window.__strataSuite = true;

  // Denk-Zusammenfassungen im Verlauf aus (Tim will nur "Denkt nach" sehen, Einzelheiten auf Klick)
  try {
    const k = 'settings.v3'; const s = JSON.parse(localStorage.getItem(k) || 'null');
    if (s && s.general && s.general.showReasoningSummaries) { s.general.showReasoningSummaries = false; localStorage.setItem(k, JSON.stringify(s)); location.reload(); return; }
  } catch { }

  const CARD_CSS = `
    * { box-sizing: border-box; font-family: "Atkinson Next", system-ui, -apple-system, "Segoe UI", sans-serif; }
    .card { width: min(260px, 100%); border-radius: 20px; padding: 3px; margin: 10px 0 4px;
      background: conic-gradient(from var(--a, 0deg), #5db9a5, #2f5a52, #74cab7, #5db9a5); animation: spin 3s linear infinite, pop .35s cubic-bezier(.2,.8,.2,1); }
    .card.done { animation: none; background: #5db9a5; }
    .card.err { animation: none; background: #6a3630; }
    @property --a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
    @keyframes spin { to { --a: 360deg; } }
    @keyframes pop { from { opacity: 0; transform: translateY(8px) scale(.98); } }
    .inner { border-radius: 17px; overflow: hidden; background: #15191b; }
    .pic { position: relative; width: 100%; aspect-ratio: var(--ar, 2/3); max-height: 36vh; overflow: hidden; background: #1b2023; }
    .pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: filter .6s; }
    .shimmer { position: absolute; inset: 0; background: linear-gradient(110deg, transparent 20%, rgba(255,255,255,.10) 40%, transparent 60%); background-size: 250% 100%; animation: sh 1.6s linear infinite; }
    .card.done .shimmer, .card.err .shimmer { display: none; }
    @keyframes sh { from { background-position: 150% 0; } to { background-position: -100% 0; } }
    .blob { position: absolute; width: 60%; aspect-ratio: 1; border-radius: 50%; filter: blur(40px); opacity: .55; animation: float 6s ease-in-out infinite; }
    .b1 { background: #5db9a5; left: -10%; top: 10%; } .b2 { background: #d8a0c4; right: -15%; bottom: 5%; animation-delay: -3s; }
    @keyframes float { 50% { transform: translate(18%, -12%) scale(1.15); } }
    .txt { padding: 10px 14px 12px; color: #e8e4d9; font-size: 13px; }
    .t1 { font-weight: 600; } .t2 { color: #959e9d; font-size: 12px; margin-top: 3px; }
    .bar { height: 4px; border-radius: 2px; background: #232a2d; overflow: hidden; margin-top: 8px; }
    .cancel { margin-top: 9px; background: #2c3438; color: #e8e4d9; border: 1px solid #435055; border-radius: 8px; padding: 5px 10px; font-size: 12px; cursor: pointer; }
    .cancel:hover { background: #33202d; border-color: #6a3630; }
    .bar i { display: block; height: 100%; width: 0; background: #5db9a5; transition: width .5s; }`;
  const CARD_HTML = `<div class="card"><div class="inner"><div class="pic"><div class="blob b1"></div><div class="blob b2"></div><img alt="" hidden><div class="shimmer"></div></div>
    <div class="txt"><div class="t1">Bild wird gemalt …</div><div class="t2"></div><div class="bar"><i></i></div><button class="cancel" type="button">⏹ Abbrechen</button></div></div></div>`;

  // Server-Modus: Bild- und Video-Links im Chat zeigen auf 127.0.0.1 - hier auf die Adresse umbiegen, unter der die Seite laeuft
  if (!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) {
    const RE = /^http:\/\/127\.0\.0\.1:\d+(?=\/bilder\/)/;
    const fix = () => document.querySelectorAll('[src^="http://127.0.0.1:"],[href^="http://127.0.0.1:"]').forEach((el) => {
      for (const a of ['src', 'href']) { const v = el.getAttribute(a); if (v && RE.test(v)) el.setAttribute(a, v.replace(RE, location.origin)); }
    });
    new MutationObserver(fix).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href'] }); fix();
  }

  // feste Ebene: Strata-Hinweis, Denkschritte, Grossansicht
  const host = document.createElement('div'); host.id = 'strata-suite-layer';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    * { box-sizing: border-box; font-family: "Atkinson Next", system-ui, -apple-system, "Segoe UI", sans-serif; }
    .pill { position: fixed; top: 10px; left: 50%; transform: translateX(-50%) translateY(-6px); opacity: 0; pointer-events: none; z-index: 2147483000;
      display: flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; font-size: 12.5px; color: #e8e4d9;
      background: rgba(27,32,35,.96); border: 1px solid rgba(93,185,165,.35); backdrop-filter: blur(8px); box-shadow: 0 6px 24px rgba(0,0,0,.35); transition: all .25s; }
    .pill.on { opacity: 1; transform: translateX(-50%); }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #5db9a5; animation: pulse 1s infinite; } .pill.wait .dot { background: #dea844; }
    @keyframes pulse { 50% { opacity: .3; transform: scale(.8); } }
    .float { position: fixed; left: 50%; bottom: 150px; transform: translateX(-50%); z-index: 2147483000; width: min(260px, 70vw); display: none; }
    .float.on { display: block; }
    .drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(460px, 92vw); z-index: 2147483500; background: #15191b; color: #e8e4d9; border-left: 1px solid #30393d;
      box-shadow: -20px 0 50px rgba(0,0,0,.4); transform: translateX(105%); transition: transform .28s cubic-bezier(.2,.8,.2,1); display: flex; flex-direction: column; }
    .drawer.on { transform: none; }
    .dh { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; border-bottom: 1px solid #30393d; font-weight: 600; font-size: 14px; }
    .dh button { background: none; border: 0; color: #959e9d; font-size: 16px; cursor: pointer; }
    .db { overflow: auto; padding: 12px 16px 24px; font-size: 13px; line-height: 1.5; }
    .q { color: #959e9d; font-size: 12px; margin: 14px 0 6px; } .q b { color: #c3c6bf; }
    .step { display: flex; gap: 10px; margin: 6px 0; } .num { flex: 0 0 22px; height: 22px; border-radius: 50%; background: #2c3438; color: #74cab7; font-size: 11px; display: flex; align-items: center; justify-content: center; margin-top: 1px; }
    .stxt { white-space: pre-wrap; word-break: break-word; color: #e8e4d9; } .live .num { background: #2f5a52; color: #fff; animation: pulse 1s infinite; }
    .empty { color: #959e9d; padding: 20px 0; }
    .lb { position: fixed; inset: 0; z-index: 2147483600; background: rgba(0,0,0,.88); display: none; align-items: center; justify-content: center; flex-direction: column; gap: 12px; cursor: zoom-out; }
    .lb.on { display: flex; animation: fade .2s; } @keyframes fade { from { opacity: 0; } }
    .lb img { max-width: 95vw; max-height: 88vh; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,.6); cursor: default; }
    .lb a, .lb button { color: #e8e4d9; background: #2c3438; border: 1px solid #435055; border-radius: 8px; padding: 6px 12px; font-size: 13px; text-decoration: none; cursor: pointer; }
    .lbbar { display: flex; gap: 8px; }
    .tbtn { position: fixed; top: 10px; right: 56px; z-index: 2147482000; font-size: 12px; color: #c3c6bf; background: rgba(27,32,35,.92); border: 1px solid #30393d; border-radius: 6px; padding: 4px 10px; cursor: pointer; opacity: .85; display: inline-flex; align-items: center; gap: 6px; }
    .tbtn:hover { opacity: 1; }
    .tbtn.low { top: 12px; right: 104px; }
    ${CARD_CSS}
  </style>
  <div class="pill" id="pill"><span class="dot"></span><span id="ptxt"></span></div>
  <button class="tbtn" id="tbtn" title="Was hat das Modell gedacht?"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.5a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 4.5zM10 20.5h4"/></svg><span>Denkschritte</span></button>
  <div class="float" id="float">${CARD_HTML}</div>
  <div class="drawer" id="drawer"><div class="dh"><span>Denkschritte</span><button id="dx" title="Schließen" aria-label="Schließen">✕</button></div><div class="db" id="db"></div></div>
  <div class="lb" id="lb"><img id="lbimg" alt=""><div class="lbbar"><a id="lbdl" download>⬇ Speichern</a><button id="lbx">✕ Schließen</button></div></div>`;
  (document.body || document.documentElement).appendChild(host);
  const $ = (id) => root.getElementById(id);
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = document.createElement('style');
  css.textContent = `img[src*="/bilder/"]{cursor:zoom-in;border-radius:12px;max-width:min(100%,300px);max-height:420px;width:auto;height:auto;object-fit:contain}
    .session-turn-thinking-heading{display:none!important}
    [data-slot="session-turn-thinking"]{cursor:pointer}
    [data-slot="session-turn-thinking"]::after{content:"  ▸ Schritte ansehen";font-size:12px;opacity:.55;margin-left:6px}
    [data-slot="session-turn-thinking"]:hover::after{opacity:1}
    .ss-cap{font-size:12px;opacity:.6;margin:2px 0 8px}
    .ss-think-btn{display:inline-flex;align-items:center;gap:4px;margin-top:6px;font-size:12px;opacity:.6;cursor:pointer;background:none;border:0;color:inherit;padding:2px 0}
    .ss-think-btn:hover{opacity:1}`;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- Bild-Karte (im Chat unter dem Werkzeug-Aufruf)
  const PH = { finishing: 'Übernimmt den Look', encoding: 'Speichert als MP4/GIF', prepare: 'Bereitet vor', pausing: 'Strata macht Platz', loading: 'Lädt das Bildmodell', sampling: 'Malt dein Bild', upscaling: 'Schärft auf 2K', decoding: 'Letzter Schliff', done: 'Fertig', error: 'Das hat nicht geklappt' };
  const mmss = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  let img = null, tick = null, inline = null, doneAt = 0;
  function makeInline() {
    const h = document.createElement('div'); h.className = 'ss-inline'; h.style.cssText = 'display:block';
    const sr = h.attachShadow({ mode: 'open' }); sr.innerHTML = `<style>${CARD_CSS}</style>${CARD_HTML}`;
    return h;
  }
  function toolWrapper() {
    const all = document.querySelectorAll('[data-component="tool-part-wrapper"]');
    for (let i = all.length - 1; i >= 0; i--) if (/bild_erzeugen|video_erzeugen/.test(all[i].textContent || '')) return all[i];
    return null;
  }
  function paint(card) {
    const c = card.querySelector('.card'); if (!c || !img) return;
    const running = !/done|error/.test(img.state);
    c.className = 'card' + (img.state === 'done' ? ' done' : img.state === 'error' ? ' err' : '');
    if (img.width && img.height) card.querySelector('.pic').style.setProperty('--ar', img.width + '/' + img.height);
    let pct = 0;
    if (img.steps) pct = img.hires ? (img.pass === 2 ? 50 + 50 * img.step / img.steps : 50 * img.step / img.steps) : 100 * img.step / img.steps;
    if (img.state === 'done') pct = 100;
    card.querySelector('.bar i').style.width = Math.round(pct) + '%'; card.querySelector('.bar').style.display = running ? '' : 'none';
    const cb = card.querySelector('.cancel'); cb.style.display = running ? '' : 'none';
    cb.onclick = () => { cb.disabled = true; cb.textContent = 'Wird abgebrochen …'; fetch('/__suite/image-cancel', { method: 'POST' }).catch(() => { }); };
    if (running) { cb.disabled = false; cb.textContent = img.queued ? `⏹ Abbrechen (alle ${img.queued + 1})` : '⏹ Abbrechen'; }
    card.querySelector('.t1').textContent = (img.video && img.state === 'sampling' ? 'Animiert dein Bild' : (img.cancelled ? 'Abgebrochen' : (PH[img.state] || img.state))) + (running ? ' …' : '');
    const el = img.started ? mmss((running ? Date.now() : img.started + (img.seconds || 0) * 1000) - img.started) : '';
    card.querySelector('.t2').textContent = img.state === 'error' ? (img.cancelled ? 'Du hast die Bilderstellung abgebrochen.' : (img.error || '')) : [img.model, img.width ? img.width + '×' + img.height : '', img.steps && running ? `Schritt ${img.step}/${img.steps}` : '', el, img.queued ? img.queued + ' weitere warten' : ''].filter(Boolean).join(' · ');
    const src = img.state === 'done' && img.images && img.images[0] ? img.images[0].url : img.preview;
    const pi = card.querySelector('.pic img');
    if (src) { if (pi.getAttribute('src') !== src) pi.src = src; pi.hidden = false; }
    pi.style.filter = img.state === 'done' ? 'none' : `blur(${Math.round(14 - 12 * pct / 100)}px) saturate(1.1)`;
    pi.style.cursor = img.state === 'done' ? 'zoom-in' : 'default';
    pi.onclick = () => { if (img.state === 'done') openLb(src); };
  }
  function place() {
    if (!img || img.state === 'idle') { removeCard(); return; }
    const finished = /done|error/.test(img.state);
    // fertig und das Bild steht schon in der Antwort (oder lange her): Karte weg
    if (finished && (Date.now() - doneAt > (img.state === 'error' ? 20000 : 90000) || (img.images && img.images[0] && [...document.querySelectorAll('img[src*="/bilder/"]')].some((x) => !x.closest('.ss-inline') && x.getAttribute('src').endsWith(img.images[0].url))))) { removeCard(); return; }
    const w = toolWrapper();
    if (w) {
      $('float').className = 'float';
      if (!inline || !inline.isConnected || inline.parentNode !== w) { if (inline) inline.remove(); inline = makeInline(); w.appendChild(inline); }
      paint(inline.shadowRoot);
    } else if (!finished) { if (inline) { inline.remove(); inline = null; } $('float').className = 'float on'; paint(root.getElementById('float')); }
  }
  function removeCard() { if (inline) { inline.remove(); inline = null; } $('float').className = 'float'; }
  function onImg(s) {
    const was = img && img.state; img = s; clearInterval(tick);
    if (/done|error/.test(s.state) && !/done|error/.test(was || '')) doneAt = Date.now();
    tick = setInterval(place, 1000); place();
  }
  function videoPlayers() {
    document.querySelectorAll('a[href*="/bilder/"][href$=".mp4"]:not([data-ss-video])').forEach((a) => {
      a.setAttribute('data-ss-video', '1');
      const v = document.createElement('video'); v.src = a.getAttribute('href'); v.controls = true; v.loop = true; v.muted = true; v.autoplay = true; v.playsInline = true;
      v.style.cssText = 'display:block;max-width:min(100%,360px);max-height:480px;border-radius:12px;margin:6px 0;background:#000';
      a.parentNode.insertBefore(v, a);
    });
  }
  setInterval(videoPlayers, 1500);
  // unter jedes erzeugte Bild/Video: wie lange es gedauert hat, mit welchem Modell
  const infoCache = new Map();
  const dur = (t) => t >= 60 ? `${Math.floor(t / 60)} Min. ${t % 60} Sek.` : `${t} Sek.`;
  function captions() {
    document.querySelectorAll('img[src*="/bilder/"], video[src*="/bilder/"]').forEach((el) => {
      if (el.closest('.ss-inline') || el.closest('#strata-suite-layer') || el.dataset.ssCap) return;
      const src = el.getAttribute('src'); el.dataset.ssCap = '1';
      const show = (i) => {
        if (!i || !i.seconds) return;
        const c = document.createElement('div'); c.className = 'ss-cap';
        c.textContent = `⏱ ${dur(i.seconds)} · ${i.model || ''}${i.width ? ` · ${i.width}×${i.height}` : ''}${i.video ? ` · ${i.videoSeconds} s Video` : ''}`;
        el.after(c);
      };
      if (infoCache.has(src)) return show(infoCache.get(src));
      fetch('/__suite/media-info?u=' + encodeURIComponent(src)).then((r) => r.ok ? r.json() : null).then((i) => { infoCache.set(src, i); show(i); }).catch(() => { });
    });
  }
  setInterval(captions, 1500);
  new MutationObserver(() => { if (img && (!inline || !inline.isConnected)) requestAnimationFrame(place); }).observe(document.documentElement, { childList: true, subtree: true });

  // ---------------------------------------------------------------- Bildmodell-Wahl neben der Modellauswahl unten
  const chip = document.createElement('div'); chip.className = 'ss-imgchip'; chip.style.cssText = 'display:inline-flex;position:relative';
  const cr = chip.attachShadow({ mode: 'open' });
  cr.innerHTML = `<style>
    * { box-sizing: border-box; font-family: inherit; }
    button.b { height: 28px; display: inline-flex; align-items: center; gap: 5px; padding: 0 8px; border: 0; border-radius: 8px; background: transparent; color: inherit; font-size: 13px; cursor: pointer; opacity: .75; max-width: 190px; }
    button.b:hover { opacity: 1; background: rgba(127,127,127,.12); }
    .lbl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .menu { position: fixed; min-width: 240px; background: #1b2023; color: #e8e4d9; border: 1px solid #30393d; border-radius: 12px; padding: 6px; box-shadow: 0 12px 34px rgba(0,0,0,.45); display: none; z-index: 100; }
    .menu.on { display: block; }
    .h { font-size: 12px; font-weight: 600; color: #959e9d; padding: 6px 8px 4px; }
    .ic { display: inline-flex; }
    .it { padding: 7px 9px; border-radius: 8px; cursor: pointer; font-size: 13px; display: flex; justify-content: space-between; gap: 10px; align-items: center; }
    .it:hover { background: #2c3438; } .it.on { background: #2c3438; }
    .tag { font-size: 11px; color: #959e9d; } .tag.u { color: #d8a0c4; }
    hr { border: 0; border-top: 1px solid #30393d; margin: 5px 0; }
    .more { color: #74cab7; }
  </style><button class="b" type="button" title="Bildmodell wählen"><span class="ic"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-5-5-9 8.5"/></svg></span><span class="lbl">Bild</span><span class="cv">▾</span></button><div class="menu"></div>`;
  let imgModels = null;
  async function loadImgModels() { try { imgModels = await (await fetch('/__suite/image-models')).json(); } catch { imgModels = null; } renderChip(); }
  function renderChip() {
    const lbl = cr.querySelector('.lbl');
    const act = imgModels && imgModels.models.find((m) => m.active);
    lbl.textContent = act ? act.label : (imgModels && imgModels.models.length ? 'Bildmodell' : 'Kein Bildmodell');
    cr.querySelector('.menu').innerHTML = '<div class="h">Bildmodell für den Chat</div>' + ((imgModels && imgModels.models.length) ? imgModels.models.map((m) =>
      `<div class="it ${m.active ? 'on' : ''}" data-id="${escH(m.id)}"><span>${m.active ? '✓ ' : ''}${escH(m.label)}</span><span class="tag ${m.uncensored ? 'u' : ''}">${m.uncensored ? 'unzensiert · ' : ''}${escH(m.speed || '')}</span></div>`).join('') : '<div class="it" style="cursor:default;color:#959e9d">Noch keins installiert</div>')
      + '<hr><div class="it more" data-more="1">Bildmodelle verwalten …</div>';
  }
  cr.querySelector('.b').onclick = (e) => {
    e.stopPropagation(); const m = cr.querySelector('.menu'); const on = !m.classList.contains('on');
    if (on) { const r = cr.querySelector('.b').getBoundingClientRect(); m.style.left = Math.max(8, Math.min(r.left, innerWidth - 260)) + 'px'; m.style.bottom = (innerHeight - r.top + 6) + 'px'; }
    m.classList.toggle('on', on); if (on) loadImgModels();
  };
  cr.querySelector('.menu').onclick = async (e) => {
    e.stopPropagation(); const it = e.target.closest('.it'); if (!it) return;
    cr.querySelector('.menu').classList.remove('on');
    if (it.dataset.more) { try { window.parent.postMessage({ type: 'strata-suite', open: 'models' }, '*'); } catch { } return; }
    if (!it.dataset.id) return;
    try { await fetch('/__suite/image-models', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: it.dataset.id }) }); } catch { }
    loadImgModels();
  };
  document.addEventListener('click', () => cr.querySelector('.menu').classList.remove('on'));
  function placeChip() {
    const btn = document.querySelector('button[data-action="prompt-model"]'); if (!btn) return;
    const anchor = btn.closest('[data-component="tooltip-v2-trigger"]') || btn;
    if (chip.previousElementSibling !== anchor || !chip.isConnected) anchor.after(chip);
  }
  new MutationObserver(() => { if (!chip.isConnected || chip.previousElementSibling === null) requestAnimationFrame(placeChip); }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(placeChip, 2000); loadImgModels();

  // ---------------------------------------------------------------- Chat oder Projekt? (von der Suite gesetzt)
  function setKind(k) { if (k !== 'chat' && k !== 'project') return; document.documentElement.dataset.suiteKind = k; const tb = $('tbtn'); if (tb) tb.classList.toggle('low', k === 'chat'); }
  window.addEventListener('message', (e) => { const d = e.data; if (d && d.type === 'strata-suite-mode') setKind(d.kind); });
  try { window.parent.postMessage({ type: 'strata-suite', ask: 'mode' }, '*'); } catch { }

  // ---------------------------------------------------------------- Strata-Hinweis
  function onStrata(s) {
    const p = $('pill'); let t = '', wait = false;
    if (window.self !== window.top) { p.className = 'pill'; return; }   // in der Suite zeigt das Engine-Band oben dasselbe – nur im eigenen Tab anzeigen
    if (s.pausedForImage) { t = 'Strata macht Pause, solange das Bild entsteht'; wait = true; }
    else if (s.starting) { t = 'Strata startet … (1–3 Minuten)'; wait = true; }
    else if (s.up && (s.busy || (s.think && s.think.live))) {
      const th = s.think || {}; const ph = String(s.phase || '').toLowerCase();
      const thinking = th.live ? th.mode === 'thinking' : /think/.test(ph);
      const what = th.live && th.mode ? (thinking ? 'denkt nach' : 'schreibt') : /reading|prompt/.test(ph) ? 'liest ein' : thinking ? 'denkt nach' : 'schreibt';
      const rate = s.tokens_per_s || (thinking ? th.thinkTps : th.writeTps);
      const k = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : String(n);
      t = `Strata ${what}` + (rate ? ` · ${Math.round(rate)} Tokens/s` : '') + (th.thinkTokens ? ` · ≈ ${k(th.thinkTokens)} gedacht` : '') + (th.writeTokens ? ` · ${k(th.writeTokens)} geschrieben` : (!th.live && s.generated ? ` · ${s.generated} Tokens` : ''));
    }
    p.className = 'pill' + (t ? ' on' : '') + (wait ? ' wait' : '');
    if (t) $('ptxt').textContent = t;
  }

  // ---------------------------------------------------------------- Denkschritte
  const sessionId = () => (location.pathname.match(/\/session\/(ses_[A-Za-z0-9]+)/) || [])[1];
  let drawerTimer = null;
  async function loadSteps() {
    const id = sessionId(); if (!id) { $('db').innerHTML = '<div class="empty">Kein Chat geöffnet.</div>'; return; }
    let msgs = []; try { msgs = await (await fetch(`/session/${id}/message`)).json(); } catch { }
    const turns = []; let cur = null;
    for (const m of Array.isArray(msgs) ? msgs : []) {
      if (m.info && m.info.role === 'user') { cur = { q: (m.parts || []).filter((p) => p.type === 'text').map((p) => p.text).join(' ').slice(0, 140), steps: [] }; turns.push(cur); continue; }
      if (!cur) { cur = { q: '', steps: [] }; turns.push(cur); }
      for (const p of m.parts || []) {
        if (p.type === 'reasoning' && p.text && p.text.trim()) cur.steps.push({ t: p.text.trim(), live: !(p.time && p.time.end) });
        else if (p.type === 'tool' && p.tool) cur.steps.push({ t: '🔧 Werkzeug: ' + p.tool.replace(/^bilder_/, '') + (p.state && p.state.title ? ' – ' + p.state.title : ''), tool: true, live: p.state && p.state.status === 'running' });
      }
    }
    const withSteps = turns.filter((t) => t.steps.some((s) => !s.tool));
    $('db').innerHTML = withSteps.length ? withSteps.reverse().map((t) => `<div class="q">Zu: <b>${escH(t.q || '…')}</b></div>` + t.steps.map((s, i) => `<div class="step ${s.live ? 'live' : ''}"><span class="num">${i + 1}</span><span class="stxt">${escH(s.t)}</span></div>`).join('')).join('')
      : '<div class="empty">In diesem Chat gibt es noch keine Denkschritte. Manche Modelle denken nicht laut – dann bleibt das hier leer.</div>';
  }
  function openDrawer() { $('drawer').className = 'drawer on'; loadSteps(); clearInterval(drawerTimer); drawerTimer = setInterval(loadSteps, 1500); }
  function closeDrawer() { $('drawer').className = 'drawer'; clearInterval(drawerTimer); }
  $('dx').onclick = closeDrawer; $('tbtn').onclick = openDrawer;
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t && t.closest && (t.closest('[data-slot="session-turn-thinking"]') || t.closest('.ss-think-btn'))) { e.preventDefault(); e.stopPropagation(); openDrawer(); return; }
    if (t && t.tagName === 'IMG' && /\/bilder\//.test(t.getAttribute('src') || '')) { e.preventDefault(); e.stopPropagation(); openLb(t.getAttribute('src')); }
  }, true);

  // ---------------------------------------------------------------- Grossansicht
  function openLb(src) { $('lbimg').src = src; $('lbdl').href = src; $('lbdl').setAttribute('download', src.split('/').pop()); $('lb').className = 'lb on'; }
  $('lb').onclick = (e) => { if (e.target === $('lb')) $('lb').className = 'lb'; };
  $('lbx').onclick = () => { $('lb').className = 'lb'; };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('lb').className = 'lb'; closeDrawer(); } }, true);

  // ---------------------------------------------------------------- Live-Daten der Suite (ueber den Chat-Vermittler)
  function connect() {
    const es = new EventSource('/__suite/live');
    es.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'image' && m.s) onImg(m.s);
      else if (m.type === 'strata' && m.s) onStrata(m.s);
      else if (m.type === 'image-model') loadImgModels();
    };
    es.onerror = () => { es.close(); setTimeout(connect, 3000); };
  }
  connect();
  fetch('/__suite/image-status').then((r) => r.json()).then((s) => { if (s && s.state && !/idle|done|error/.test(s.state)) onImg(s); }).catch(() => { });
})();
