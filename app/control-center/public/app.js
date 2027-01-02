'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => n == null ? '–' : Number(n).toLocaleString('de-DE');

async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('Fehler ' + r.status));
  return j;
}
function toast(msg, bad) {
  const id = 'toast' + Date.now();
  renderJob({ id, title: msg, state: bad ? 'failed' : 'done', lines: [] });
  setTimeout(() => dismiss(id), 5000);
}

const state = { info: null, projects: [], current: null, sessions: [], ocUp: false, view: 'chat', catFilter: 'all', strata: { up: false } };

// ------------------------------------------------------------------ Tabs
$$('#tabs button').forEach((b) => b.onclick = () => showView(b.dataset.view));
function showView(v) {
  state.view = v; document.body.dataset.view = v;
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  $$('.view').forEach((s) => s.classList.toggle('on', s.id === 'view-' + v));
  if (v === 'github') loadRepos();
  if (v === 'catalog') { loadCatalog(); loadAgents(); }
  if (v === 'models') { loadModels(); loadWatch(true); loadStrataCatalog(false); loadImages(); }
  if (v === 'settings') { loadServer(); loadJobs(); loadVersions(); loadNetwork(); checkSuiteUpdate(false); }
  if (v === 'setup') loadSetup();
  if (v === 'chars' && window.loadChars) loadChars();
}

// ------------------------------------------------------------------ Tempo-Anzeige
const spark = []; const SPARK_N = 120;
let lastPhase = '';
function onStrata(s) {
  state.strata = s;
  const busy = !!s.busy;
  const th = s.think || {};
  const thinking = th.live && th.mode === 'thinking';
  const own = thinking ? th.thinkTps : th.live && th.mode === 'writing' ? th.writeTps : 0;
  const tps = busy && s.tokens_per_s ? s.tokens_per_s : own || 0;            // Stratas eigene Messung, sonst die der Suite
  spark.push({ v: tps, t: thinking }); if (spark.length > SPARK_N) spark.shift();
  // ruhige Anzeige: geglaettet (die Rohwerte kommen 4x pro Sekunde) und ganze Zahlen
  state.tpsSmooth = tps ? (state.tpsSmooth ? state.tpsSmooth * .7 + tps * .3 : tps) : 0;
  const shown = busy || th.live ? (state.tpsSmooth ? String(Math.round(state.tpsSmooth)) : '…') : '0';
  if ($('#mTps').textContent !== shown && (!state.tpsShownAt || Date.now() - state.tpsShownAt > 450 || shown === '0' || shown === '…')) { $('#mTps').textContent = shown; state.tpsShownAt = Date.now(); }
  $('#mPhase').textContent = s.starting ? 'startet …' : !s.up ? (s.auth ? 'kein Zugriff (API-Key)' : 'Strata aus') : thinking ? 'denkt nach' : th.live && th.mode === 'writing' ? 'schreibt die Antwort' : busy ? phaseDe(s.phase, s.tool) : (s.queued ? `${s.queued} wartend` : 'bereit');
  document.body.classList.toggle('is-thinking', !!thinking);
  $('#mThought').hidden = !(thinking && th.thought); if (thinking && th.thought) { const t = th.thought.length > 90 ? th.thought.slice(-90).replace(/^\S*\s/, '') : th.thought; $('#mThought').textContent = '„…' + t + '“'; }
  const tk = th.live ? th : th.done;
  const tn = tk ? (tk.thinkTokens != null ? tk.thinkTokens : tk.think) : null;
  $('#mThink').textContent = tn ? `· ≈ ${fmt(tn)} gedacht${tk.thinkSeconds ? ' in ' + tk.thinkSeconds.toFixed(0) + ' s' : ''}` : '';
  if (busy) {
    $('#mGen').textContent = fmt(s.generated) + (s.max_tokens ? ' / ' + fmt(s.max_tokens) : '');
    $('#mPrompt').textContent = fmt(s.prompt_tokens);
    $('#mMean').textContent = s.tokens_per_s_mean != null ? s.tokens_per_s_mean.toFixed(1) + ' T/s' : '–';
    $('#mElapsed').textContent = s.elapsed_s != null ? s.elapsed_s.toFixed(0) + ' s' : '–';
  }
  drawSpark();
  renderStatusChips();
  renderStrataButton();
  renderActivity();
  $('#strataWarn').hidden = !!(s.up || s.starting || !state.current);
}
$('#btnWarnStart').onclick = () => $('#btnStrata').click();
// Nachrichten aus dem Chat (z. B. "Bildmodelle verwalten")
function sendChatMode() { const fr = $('#chatFrame'); try { fr.contentWindow.postMessage({ type: 'strata-suite-mode', kind: state.kind === 'chat' ? 'chat' : 'project' }, '*'); } catch { } }
$('#chatFrame').addEventListener('load', sendChatMode);
window.addEventListener('message', (e) => { if (e.data && e.data.type === 'strata-suite' && e.data.ask === 'mode') sendChatMode(); });
window.addEventListener('message', (e) => { const d = e.data; if (d && d.type === 'strata-suite' && d.open === 'models') { showView('models'); setTimeout(() => { const c = $('#imgCard'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }, 300); } });
// ------------------------------------------------------------------ Statusleiste im Chat: was macht Strata, was macht das Bild?
const mmss = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function renderActivity() {
  const s = state.strata || {}, st = state.info && state.info.settings;
  $('#activity').hidden = true;                                        // ersetzt durch die Animation direkt im Chat (chat-inject.js)
  const name = st && st.model ? ((state.info.chatLabel) || (st.family + ' ' + st.model)) : 'Kein Modell';
  let cls = 'off', txt;
  if (s.pausedForImage) { cls = 'wait'; txt = `🧠 ${name} – macht Pause, solange das Bild entsteht (startet danach von selbst wieder)`; }
  else if (s.starting) { cls = 'wait'; txt = `🧠 ${name} – startet … (1–3 Minuten)`; }
  else if (s.stopping) { cls = 'wait'; txt = `🧠 ${name} – wird beendet …`; }
  else if (!s.up) { txt = `🧠 ${name} – aus (startet bei deiner nächsten Nachricht)`; }
  else if (s.busy) { cls = 'busy'; const tps = s.tokens_per_s ? ` · ${s.tokens_per_s.toFixed(0)} Tokens/s` : ''; txt = `🧠 ${name} – ${phaseDe(s.phase, s.tool)}${tps}${s.elapsed_s != null ? ' · ' + mmss(s.elapsed_s * 1000) : ''}`; }
  else { cls = 'ok'; txt = `🧠 ${name} – bereit${s.queued ? ` · ${s.queued} wartend` : ''}`; }
  $('#actStrata').className = 'act-item ' + cls; $('#actStrata .act-text').textContent = txt;
}
const IMG_PHASE = { prepare: 'bereitet vor', pausing: 'wartet, bis Strata Platz macht', loading: 'lädt das Bildmodell', sampling: 'malt', upscaling: 'vergrößert auf 2K', decoding: 'fertigt das Bild', done: 'fertig', error: 'fehlgeschlagen' };
let imgTimer = null;
function onImage(s) {
  if (!s || s.state === 'idle') return;
  state.img = s; state.imgHidden = false; renderImage();
  clearInterval(imgTimer); if (!/done|error/.test(s.state)) imgTimer = setInterval(renderImage, 1000);
  if (s.state === 'done') toast('Bild fertig');
}
$('#btnImgCancel').onclick = () => api('/api/images/cancel', {}).then((r) => toast(r.cancelled ? 'Bilderstellung abgebrochen' : 'Es lief gerade nichts')).catch((e) => toast(e.message, true));
function renderImgRunning() {
  const s = state.img; const run = s && !/done|error|idle/.test(s.state);
  $('#imgRunning').hidden = !run;
  if (run) $('#imgRunningTxt').textContent = `${s.model || 'Bild'} läuft${s.steps ? ` · Schritt ${s.step}/${s.steps}` : ''}${s.queued ? ` · ${s.queued} weitere warten` : ''}`;
}
function renderImage() {
  renderImgRunning();
  const s = state.img; const box = $('#actImg');
  if (!s || state.imgHidden) { box.hidden = true; return; }
  box.hidden = false; box.className = 'act-item act-img ' + (s.state === 'done' ? 'ok' : s.state === 'error' ? 'bad' : 'busy');
  const running = !/done|error/.test(s.state);
  const el = s.started ? mmss((running ? Date.now() : s.started + (s.seconds || 0) * 1000) - s.started) : '';
  const size = s.width ? ` · ${s.width}×${s.height}` : '';
  let pct = 0;
  if (s.steps) pct = s.hires ? (s.pass === 2 ? 50 + 50 * s.step / s.steps : 50 * s.step / s.steps) : 100 * s.step / s.steps;
  if (s.state === 'done') pct = 100;
  const stepTxt = s.steps && running ? ` · Schritt ${s.step}/${s.steps}${s.hires ? (s.pass === 2 ? ' (2K)' : ' (Entwurf)') : ''}` : '';
  const txt = s.state === 'error' ? `🎨 ${s.model || 'Bild'} – fehlgeschlagen: ${s.error || ''}`
    : `🎨 ${s.model} – ${IMG_PHASE[s.state] || s.state}${stepTxt}${size} · ${el}${s.queued ? ` · ${s.queued} weitere warten` : ''}${s.state === 'done' ? ' – klick aufs Bild zum Vergrößern' : ''}`;
  box.querySelector('.act-text').textContent = txt;
  box.querySelector('.act-bar').hidden = !running; box.querySelector('.act-bar i').style.width = Math.round(pct) + '%';
  const th = $('#actThumb'); const src = s.state === 'done' && s.images && s.images[0] ? s.images[0].url : s.preview;
  th.hidden = !src; if (src && th.getAttribute('src') !== src) th.src = src;
  th.onclick = () => { if (s.state === 'done' && s.images) openLightbox(s.images[0].url); };
}
$('#actImgClose').onclick = () => { state.imgHidden = true; renderImage(); };
function openLightbox(url) { const lb = $('#lightbox'); lb.querySelector('img').src = url; lb.hidden = false; }
$('#lbClose').onclick = () => { $('#lightbox').hidden = true; };
$('#lightbox').onclick = (e) => { if (e.target.id === 'lightbox') $('#lightbox').hidden = true; };
$('#lbFolder').onclick = () => api('/api/images/open', {}).catch((e) => toast(e.message, true));
api('/api/images/status').then((s) => { if (s && s.state && !/idle|done|error/.test(s.state)) onImage(s); }).catch(() => { });
function renderStrataButton() {
  const s = state.strata, b = $('#btnStrata'), st = state.info && state.info.settings;
  if (!state.info || !state.info.tools.strata) { b.className = 'btn strata-btn wait'; b.disabled = true; b.textContent = 'Strata wird eingerichtet …'; return; }
  if (s.starting) { b.className = 'btn strata-btn wait'; b.disabled = true; b.innerHTML = '<span class="spinner" style="display:inline-block;vertical-align:-2px"></span>&nbsp; Strata startet …'; return; }
  if (s.stopping) { b.className = 'btn strata-btn wait'; b.disabled = true; b.textContent = 'Strata wird beendet …'; return; }
  if (s.up) { b.className = 'btn strata-btn stop'; b.disabled = false; b.textContent = 'Strata beenden'; return; }
  b.className = 'btn strata-btn start'; b.disabled = false;
  b.textContent = st && st.model ? 'Strata starten' : 'Modell wählen & starten';
}
$('#btnStrata').onclick = async () => {
  const s = state.strata, st = state.info && state.info.settings;
  if (!st || !st.model) return showView('models');
  if (s.up) {
    if (s.busy) { const v = await dialog('<h2>Strata beenden?</h2><p class="muted">Der Agent arbeitet gerade – die Aufgabe wird abgebrochen.</p>', [['Abbrechen', ''], ['Beenden', 'ok', 'danger']]); if (v !== 'ok') return; }
    api('/api/strata/stop', {}).catch((e) => toast(e.message, true));
  } else api('/api/strata/start', {}).catch((e) => toast(e.message, true));
};
function phaseDe(p, tool) {
  if (!p) return 'arbeitet';
  const m = { 'reading the prompt': 'liest den Auftrag', 'writing': 'schreibt', 'thinking': 'denkt nach', 'generating': 'schreibt', 'saving the session': 'speichert' };
  for (const k of Object.keys(m)) if (p.toLowerCase().includes(k)) return m[k] + (tool ? ' · ' + tool : '');
  return p + (tool ? ' · ' + tool : '');
}
function drawSpark() {
  const c = $('#mSpark'); const dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth, h = c.clientHeight;
  if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const val = (p) => (typeof p === 'number' ? p : p.v) || 0;
  const max = Math.max(10, ...spark.map(val)) * 1.15;
  const x = (i) => w - (spark.length - 1 - i) * (w / (SPARK_N - 1));
  const y = (v) => h - 2 - (v / max) * (h - 6);
  const css = getComputedStyle(document.documentElement); const col = (n, f) => (css.getPropertyValue(n) || f).trim();
  g.strokeStyle = col('--line', '#30393d'); g.lineWidth = 1; g.beginPath(); g.moveTo(0, h - .5); g.lineTo(w, h - .5); g.stroke();
  if (spark.length < 2) return;
  spark.forEach((p, i) => { if (!i) return; const a0 = val(spark[i - 1]), a1 = val(p); if (!a0 && !a1) return;          // Flaeche je Abschnitt: Denken dunkler, Schreiben heller
    g.beginPath(); g.moveTo(x(i - 1), h); g.lineTo(x(i - 1), y(a0)); g.lineTo(x(i), y(a1)); g.lineTo(x(i), h); g.closePath();
    g.fillStyle = p.t ? col('--think-fill', '#263936') : col('--accent-soft', '#1d3430'); g.fill(); });
  g.beginPath(); spark.forEach((p, i) => i ? g.lineTo(x(i), y(val(p))) : g.moveTo(x(i), y(val(p))));
  g.strokeStyle = col('--accent', '#5db9a5'); g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke();
}
window.addEventListener('resize', drawSpark);

function renderStatusChips() {
  const s = state.strata; const st = state.info && state.info.settings;
  const strataDot = !s.up ? 'bad' : s.busy ? 'busy' : 'ok';
  $('#statusChips').innerHTML =
    `<span class="chip" title="KI-Engine"><span class="dot ${strataDot}"></span>Strata ${s.up ? (s.busy ? 'arbeitet' : 'bereit') : 'aus'}</span>` +
    `<span class="chip" title="Aktives Modell: ${esc(st && st.model ? st.family + ' ' + st.model : 'keins')}">Modell <b>${esc(st && st.model ? st.family + ' ' + st.model : 'keins')}</b></span>` +
    `<span class="chip" title="Agenten-Server (OpenCode)"><span class="dot ${state.ocUp ? 'ok' : 'warn'}"></span>Agent ${state.ocUp ? 'bereit' : 'startet …'}</span>`;
}

// ------------------------------------------------------------------ Live-Kanal
function connectLive() {
  const es = new EventSource('/api/live');
  es.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'strata') onStrata(m.s);
    else if (m.type === 'oc') { const was = state.ocUp; state.ocUp = m.up; renderStatusChips(); if (m.up && !was) { loadAgents(); refreshSessions(); } }
    else if (m.type === 'job') { renderJob(m.job); if (m.job.state !== 'running') { loadInfo(); if (m.job.title === 'Einrichtung') loadSetup(); } if (m.job.title === 'Einrichtung') setupLastLine(m.job); if (/^Bild/.test(m.job.title) && m.job.state !== 'running' && state.view === 'models') loadImages(); }
    else if (m.type === 'setup') { renderSetupSteps(m.steps); if (m.done) loadInfo(); }
    else if (m.type === 'gh-login') { state.ghLogin = m.s; renderGh(); if (m.s.state === 'done') { repoCache = null; loadSetup(); } }
    else if (m.type === 'info-changed') loadInfo();
    else if (m.type === 'network-changed') { if (state.view === 'settings') loadNetwork(); }
    else if (m.type === 'projects-changed') { loadProjects().then(() => { if (state.view === 'github') renderRepos(); }); }
    else if (m.type === 'catalog-changed') { loadCatalog(); loadAgents(); }
    else if (m.type === 'image-model') { if (state.view === 'models') loadImages(); toast('Bildmodell: ' + m.label); }
    else if (m.type === 'image') { onImage(m.s); if (m.s && m.s.state === 'done' && state.view === 'models') loadImages(); }
    else if (m.type === 'models-changed') { loadInfo(); if (state.view === 'models') { loadModels(); loadStrataCatalog(true); } }
    else if (m.type === 'shutdown') onShutdownStep(m.step, m.mode);
    else if (m.type === 'services-on') servicesOn();
    else if (m.type === 'update') { state.update = m.info; renderUpdate(); }
    else if (m.type === 'model-watch') { state.watch = Object.assign(state.watch || {}, { state: m.w }); renderWatch(); }
    else if (m.type === 'self-update') onSelfUpdate(m.from, m.to);
  };
  es.onerror = () => { if (shuttingDown) es.close(); };
}

// ------------------------------------------------------------------ Hintergrund-Jobs
const jobEls = new Map();
function renderJob(j) {
  let el = jobEls.get(j.id);
  if (!el) {
    el = document.createElement('div'); el.className = 'job';
    el.innerHTML = '<div class="row"><span class="ic"></span><b></b><button class="tg" title="Protokoll">▾</button><button class="x" title="Schließen">✕</button></div><div class="last"></div><pre></pre>';
    el.querySelector('.tg').onclick = () => el.classList.toggle('open');
    el.querySelector('.x').onclick = () => dismiss(j.id);
    $('#jobs').prepend(el); jobEls.set(j.id, el);
  }
  el.classList.toggle('failed', j.state === 'failed'); el.classList.toggle('done', j.state === 'done');
  el.querySelector('.ic').innerHTML = j.state === 'running' ? '<div class="spinner"></div>' : j.state === 'done' ? '<span class="state-ok" aria-label="fertig"></span>' : '<span class="state-bad" aria-label="fehlgeschlagen"></span>';
  el.querySelector('b').textContent = j.title;
  const last = (j.lines || []).filter(Boolean).slice(-1)[0] || '';
  el.querySelector('.last').textContent = last;
  const pre = el.querySelector('pre'); const atBottom = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 4;
  pre.textContent = (j.lines || []).join('\n'); if (atBottom) pre.scrollTop = pre.scrollHeight;
  if (j.state === 'failed') el.classList.add('open');
  if (j.state === 'done' && !j.id.startsWith('toast')) setTimeout(() => dismiss(j.id), 8000);
}
function dismiss(id) { const el = jobEls.get(id); if (el) { el.remove(); jobEls.delete(id); } }
async function loadJobs() {
  const jobs = await api('/api/jobs').catch(() => []);
  $('#jobHistory').innerHTML = jobs.slice().reverse().map((j) => `<div>${j.state === 'done' ? '✅' : j.state === 'failed' ? '⚠️' : '⏳'} ${esc(j.title)} <span>${new Date(j.started).toLocaleTimeString('de-DE')}</span></div>`).join('') || '<span class="muted">Noch nichts.</span>';
}

// ------------------------------------------------------------------ Dialog-Helfer
function dialog(html, buttons) {
  return new Promise((resolve) => {
    $('#dlgBody').innerHTML = html;
    $('#dlgActions').innerHTML = '';
    for (const [label, val, cls] of buttons) {
      const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = label; b.value = val;
      $('#dlgActions').append(b);
    }
    const d = $('#dlg');
    d.onclose = () => resolve(d.returnValue);
    d.returnValue = ''; d.showModal();
    const first = d.querySelector('input,textarea'); if (first) { first.focus(); if (first.select) first.select(); }
    // Enter im Eingabefeld = Hauptknopf (vorher hat Enter den ersten Knopf "Abbrechen" ausgeloest)
    d.querySelectorAll('input').forEach((inp) => inp.onkeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault(); const main = [...$('#dlgActions').querySelectorAll('button')].find((x) => /primary|danger/.test(x.className) && x.value) || [...$('#dlgActions').querySelectorAll('button')].pop();
      if (main) { d.returnValue = main.value; d.close(main.value); }
    });
  });
}

// ------------------------------------------------------------------ Projekte
async function loadProjects() {
  try { state.projects = await api('/api/projects'); } catch (e) { $('#projectList').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  renderProjects();
}
function renderProjects() {
  const f = $('#projectFilter').value.trim().toLowerCase();
  const list = state.projects.filter((p) => !f || p.name.toLowerCase().includes(f));
  $('#projectList').innerHTML = list.map((p) => {
    const badges = [];
    if (!p.git) badges.push('<span class="badge">kein Git</span>');
    else {
      if (p.branch) badges.push(`<span class="badge">⎇ ${esc(p.branch)}</span>`);
      if (p.changes) badges.push(`<span class="badge warn">${p.changes} Änderung${p.changes > 1 ? 'en' : ''}</span>`);
      if (!p.remote) badges.push('<span class="badge info">nur lokal</span>');
      else if (p.ahead > 0) badges.push(`<span class="badge warn">${p.ahead} nicht hochgeladen</span>`);
      else if (p.ahead === 0 && !p.changes) badges.push('<span class="badge ok">auf GitHub</span>');
    }
    return `<div class="proj ${state.current === p.name ? 'on' : ''}" data-name="${esc(p.name)}"><b>${esc(p.name)}</b><div class="meta">${badges.join('')}</div></div>`;
  }).join('') || `<div class="empty">${state.projects.length ? 'Nichts gefunden.' : 'Noch keine Projekte. Lege eins an oder hol dir eins von GitHub.'}</div>`;
  $$('#projectList .proj').forEach((el) => el.onclick = () => openProject(el.dataset.name));
}
$('#projectFilter').oninput = renderProjects;

// ------------------------------------------------------------------ Einfache Chats
async function loadChats() {
  try { const r = await api('/api/chats'); state.chats = r.chats; state.chatGroups = r.groups; state.chatCollapsed = r.collapsed || {}; } catch (e) { $('#chatList').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  renderChats();
}
function chatRow(c) {
  return `<div class="proj chat ${state.kind === 'chat' && state.current === c.name ? 'on' : ''}" data-name="${esc(c.name)}"><b>${esc(c.title)}</b><div class="meta"><small class="muted">${c.modified ? new Date(c.modified).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : ''}</small></div></div>`;
}
function renderChats() {
  const list = state.chats || [], groups = state.chatGroups || [], col = state.chatCollapsed || {};
  const pinned = list.filter((c) => c.pinned);
  let html = pinned.length ? `<div class="chat-sec">Angepinnt</div>${pinned.map(chatRow).join('')}` : '';
  for (const g of groups) {
    const inG = list.filter((c) => !c.pinned && c.group === g);
    html += `<div class="chat-group" data-group="${esc(g)}"><span>${col[g] ? '▸' : '▾'} ${esc(g)}</span><small class="muted">${inG.length}</small></div>`;
    if (!col[g]) html += inG.map(chatRow).join('') || '<div class="empty small">leer – Chat per Rechtsklick hierher verschieben</div>';
  }
  const rest = list.filter((c) => !c.pinned && (!c.group || !groups.includes(c.group)));
  if ((pinned.length || groups.length) && rest.length) html += '<div class="chat-sec">Chats</div>';
  html += rest.slice(0, 60).map(chatRow).join('');
  $('#chatList').innerHTML = html || '<div class="empty">Noch keine Chats.</div>';
  $$('#chatList .proj').forEach((el) => {
    el.onclick = () => openProject(el.dataset.name, { kind: 'chat' });
    el.oncontextmenu = (e) => { e.preventDefault(); chatMenu(e, el.dataset.name); };
  });
  $$('#chatList .chat-group').forEach((el) => {
    el.onclick = () => { const g = el.dataset.group; state.chatCollapsed = Object.assign({}, col, { [g]: !col[g] }); renderChats(); api('/api/chats/groups', { collapsed: state.chatCollapsed }).catch(() => { }); };
    el.oncontextmenu = (e) => { e.preventDefault(); groupMenu(e, el.dataset.group); };
  });
}
// kleines Rechtsklick-Menue
function ctxMenu(e, items) {
  closeCtx();
  const m = document.createElement('div'); m.className = 'ctx'; m.id = 'ctxMenu';
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : it.sub ? `<div class="ctx-item has-sub">${it.label} ▸<div class="ctx-sub">${it.sub.map((s2, k) => s2 === '-' ? '<hr>' : `<div class="ctx-item" data-i="${i}" data-k="${k}">${s2.label}</div>`).join('')}</div></div>`
    : `<div class="ctx-item ${it.danger ? 'danger' : ''}" data-i="${i}">${it.label}</div>`).join('');
  document.body.appendChild(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + 'px';
  m.onclick = (ev) => {
    const el = ev.target.closest('.ctx-item[data-i]'); if (!el) return;
    const it = items[el.dataset.i]; const fn = el.dataset.k != null ? it.sub[el.dataset.k].fn : it.fn;
    closeCtx(); if (fn) fn();
  };
  setTimeout(() => document.addEventListener('click', closeCtx, { once: true }), 0);
}
function closeCtx() { const m = $('#ctxMenu'); if (m) m.remove(); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCtx(); $('#lightbox').hidden = true; } });
window.addEventListener('blur', closeCtx);
async function askGroupName(title, value = '') {
  const v = await dialog(`<h2>${title}</h2><label>Name der Gruppe<input id="grpName" value="${esc(value)}" placeholder="z. B. D&amp;D-Charaktere"></label>`, [['Abbrechen', ''], ['OK', 'ok', 'primary']]);
  return v === 'ok' ? $('#grpName').value.trim() : '';
}
function chatMenu(e, name) {
  const c = (state.chats || []).find((x) => x.name === name) || {};
  const groups = state.chatGroups || [];
  const setMeta = (b) => api('/api/chats/meta', Object.assign({ name }, b)).then(loadChats).catch((er) => toast(er.message, true));
  ctxMenu(e, [
    { label: 'Öffnen', fn: () => openProject(name, { kind: 'chat' }) },
    { label: c.pinned ? '📌 Lösen' : '📌 Anpinnen', fn: () => setMeta({ pinned: !c.pinned }) },
    { label: '📁 In Gruppe verschieben', sub: groups.filter((g) => g !== c.group).map((g) => ({ label: esc(g), fn: () => setMeta({ group: g }) }))
      .concat(groups.length ? ['-'] : [], [{ label: 'Neue Gruppe …', fn: async () => { const g = await askGroupName('Neue Gruppe'); if (g) setMeta({ group: g }); } }], c.group ? [{ label: 'Aus der Gruppe nehmen', fn: () => setMeta({ group: '' }) }] : []) },
    { label: '✏️ Umbenennen', fn: async () => {
      const v = await dialog(`<h2>Chat umbenennen</h2><label>Name<input id="crName" value="${esc(c.title || '')}"></label>`, [['Abbrechen', ''], ['Speichern', 'ok', 'primary']]);
      if (v === 'ok') { await api('/api/chats/rename', { name, title: $('#crName').value }).catch((er) => toast(er.message, true)); loadChats(); }
    } },
    '-',
    { label: '🗑 Löschen', danger: true, fn: () => deleteChatAsk(name) },
  ]);
}
function groupMenu(e, g) {
  ctxMenu(e, [
    { label: '✏️ Gruppe umbenennen', fn: async () => { const to = await askGroupName('Gruppe umbenennen', g); if (to && to !== g) api('/api/chats/groups', { rename: g, to }).then(loadChats).catch((er) => toast(er.message, true)); } },
    { label: '🗑 Gruppe auflösen (Chats bleiben)', danger: true, fn: () => api('/api/chats/groups', { remove: g }).then(loadChats).catch((er) => toast(er.message, true)) },
  ]);
}
async function deleteChatAsk(name) {
  const v = await dialog(`<h2>„${esc(chatTitle(name))}“ löschen?</h2><p class="muted">Der Chat und alle Dateien, die der Agent darin angelegt hat, werden endgültig gelöscht.</p>`, [['Abbrechen', ''], ['Endgültig löschen', 'ok', 'danger']]);
  if (v !== 'ok') return;
  try { await api('/api/chats/delete', { name }); if (state.kind === 'chat' && state.current === name) resetChatView(); loadChats(); toast('Chat gelöscht'); } catch (e) { toast(e.message, true); }
}
async function newChatClick() {
  try { const r = await api('/api/chats/new', {}); await loadChats(); openProject(r.name, { kind: 'chat' }); } catch (e) { toast(e.message, true); }
}
$('#btnNewChat').onclick = newChatClick; $('#btnNewChat2').onclick = newChatClick;
const chatTitle = (name) => ((state.chats || []).find((c) => c.name === name) || {}).title || 'Neuer Chat';
$('#btnChatRename').onclick = async () => {
  const v = await dialog(`<h2>Chat umbenennen</h2><label>Name<input id="crName" value="${esc(chatTitle(state.current))}"></label>`, [['Abbrechen', ''], ['Speichern', 'ok', 'primary']]);
  if (v !== 'ok') return;
  await api('/api/chats/rename', { name: state.current, title: $('#crName').value }).catch((e) => toast(e.message, true));
  await loadChats(); $('#chatProject').textContent = chatTitle(state.current);
};
$('#btnChatDelete').onclick = () => deleteChatAsk(state.current);
$('#btnChatToProject').onclick = async () => {
  const sug = chatTitle(state.current).replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 50);
  const v = await dialog(`<h2>Chat als Projekt speichern</h2><label>Projektname<input id="cpName" value="${esc(sug)}"></label><p class="muted">Der Chat-Ordner wird zum Projekt (mit Git), alle Dateien kommen mit. Der bisherige Verlauf liegt danach im Projekt als <b>Chatverlauf.md</b> – der Agent kann ihn dort lesen und weitermachen.</p>`, [['Abbrechen', ''], ['Als Projekt speichern', 'ok', 'primary']]);
  if (v !== 'ok') return;
  const project = $('#cpName').value.trim(); if (!project) return;
  try { const r = await api('/api/chats/to-project', { name: state.current, project }); await Promise.all([loadChats(), loadProjects()]); openProject(r.project); toast('Projekt angelegt – sag dem Agenten z. B. „lies Chatverlauf.md und mach weiter“'); } catch (e) { toast(e.message, true); }
};
function resetChatView() {
  state.current = null; state.kind = null; $('#chatFrame').hidden = true; $('#chatFrame').src = 'about:blank'; $('#chatPlaceholder').hidden = false;
  $('#chatProject').textContent = 'Kein Projekt gewählt'; ['#btnChatToProject', '#btnChatRename', '#btnChatDelete'].forEach((s) => $(s).hidden = true); $('#btnUpload').hidden = false;
}

async function openProject(name, opts = {}) {
  showView('chat');
  const kind = opts.kind === 'chat' ? 'chat' : 'project';
  state.current = name; state.kind = kind; renderProjects(); renderChats(); renderActivity();
  $('#chatProject').textContent = kind === 'chat' ? chatTitle(name) : name;
  $('#chatInfo').textContent = 'öffne …';
  ['#sessionSelect', '#btnNewSession', '#btnUpload', '#btnExplorer', '#btnPopout'].forEach((s) => $(s).disabled = false);
  $('#btnUpload').hidden = kind === 'chat'; ['#btnChatToProject', '#btnChatRename', '#btnChatDelete'].forEach((s) => $(s).hidden = kind !== 'chat');
  ['#sessionSelect', '#btnNewSession'].forEach((s) => $(s).hidden = kind === 'chat');           // Chat = ein Gespräch; Projekte haben mehrere
  try {
    const r = await api('/api/projects/open', { name, kind, session: opts.session, fresh: !!opts.fresh });
    state.chatUrl = r.url; state.session = r.session;
    const fr = $('#chatFrame'); fr.hidden = false; $('#chatPlaceholder').hidden = true;
    if (fr.src !== r.url) fr.src = r.url;
    sendChatMode();
    const p = kind === 'project' && state.projects.find((x) => x.name === name);
    $('#chatInfo').textContent = p && p.branch ? '⎇ ' + p.branch : '';
    if (kind === 'chat') setTimeout(loadChats, 20000);                 // Titel kommt nach der ersten Antwort
    refreshSessions();
  } catch (e) {
    $('#chatInfo').textContent = '';
    $('#chatFrame').hidden = true; $('#chatPlaceholder').hidden = false;
    $('#chatPlaceholder').innerHTML = `<h2>Noch nicht bereit</h2><p>${esc(e.message)}</p><p class="hint">Der Agent startet gerade – das kann beim ersten Laden des Modells 1–3 Minuten dauern. Klick danach nochmal auf das Projekt.</p>`;
  }
}
async function refreshSessions() {
  if (!state.current || !state.ocUp) return;
  const list = await api('/api/projects/sessions', { name: state.current, kind: state.kind }).catch(() => []);
  state.sessions = list;
  $('#sessionSelect').innerHTML = list.map((s) => `<option value="${esc(s.id)}" ${s.id === state.session ? 'selected' : ''}>${s.busy ? '● ' : ''}${esc(s.title || s.id)}</option>`).join('');
}
$('#sessionSelect').onchange = (e) => openProject(state.current, { session: e.target.value, kind: state.kind });
$('#btnNewSession').onclick = () => state.kind === 'chat' ? newChatClick() : openProject(state.current, { fresh: true });
$('#btnExplorer').onclick = () => isServer() ? location.assign(`/api/projects/download?name=${encodeURIComponent(state.current)}&kind=${state.kind || ''}`) : api('/api/projects/explorer', { name: state.current, kind: state.kind }).catch((e) => toast(e.message, true));
$('#btnPopout').onclick = () => state.chatUrl && window.open(state.chatUrl, '_blank');
$('#btnUpload').onclick = () => uploadProject(state.current);
setInterval(() => { if (state.view === 'chat') refreshSessions(); }, 5000);

$('#btnNewProject').onclick = async () => {
  const v = await dialog('<h2>Neues Projekt</h2><label>Projektname<input id="npName" placeholder="z. B. Ascandir---Mein-Tool"></label><p class="muted">Es wird ein Ordner in „Projekte“ angelegt und Git eingerichtet.</p>',
    [['Abbrechen', ''], ['Anlegen', 'ok', 'primary']]);
  if (v !== 'ok') return;
  const name = $('#npName').value.trim(); if (!name) return;
  try { await api('/api/projects/new', { name }); await loadProjects(); openProject(name); } catch (e) { toast(e.message, true); }
};

async function uploadProject(name) {
  let c;
  try { c = await api('/api/projects/upload-check', { name }); } catch (e) { return toast(e.message, true); }
  const isNew = !c.remote;
  const files = c.files.length ? `<div class="filelist">${c.files.map(esc).join('<br>')}${c.fileCount > c.files.length ? '<br>…' : ''}</div>` : '<p class="muted">Keine neuen Änderungen – es wird nur hochgeladen, was schon committet ist.</p>';
  const secrets = c.secrets.length ? `<div class="alert">⚠ Diese Dateien sehen nach Passwörtern/Schlüsseln aus und werden <b>nicht</b> hochgeladen, solange sie dabei sind: ${c.secrets.map(esc).join(', ')}<br>Füge sie zur .gitignore hinzu.</div>` : '';
  const target = isNew
    ? `<label>Neues GitHub-Repo (Konto ${esc(c.login || '?')})<input id="upRepo" value="${esc(name)}"></label>
       <div class="radio-row"><label><input type="radio" name="vis" value="private" checked> privat</label><label><input type="radio" name="vis" value="public"> öffentlich</label></div>`
    : `<p class="muted">Ziel: ${esc(c.remote)} (${esc(c.branch)})</p>`;
  const v = await dialog(`<h2>„${esc(name)}“ hochladen</h2>${target}<label>Was hat sich geändert? (Commit-Nachricht)<input id="upMsg" value="Update"></label>
    <p class="muted">${c.fileCount} geänderte Datei(en):</p>${files}${secrets}`,
    [['Abbrechen', ''], [isNew ? 'Repo anlegen & hochladen' : 'Hochladen', 'ok', 'primary']]);
  if (v !== 'ok') return;
  const body = { name, message: $('#upMsg').value || 'Update' };
  if (isNew) { body.repoName = $('#upRepo').value.trim(); body.public = document.querySelector('input[name=vis]:checked').value === 'public'; }
  api('/api/projects/upload', body).catch((e) => toast(e.message, true));
}

// ------------------------------------------------------------------ GitHub
let repoCache = null;
async function loadRepos(force) {
  if (repoCache && !force) return renderRepos();
  $('#repoList').innerHTML = '<div class="empty">Lade Repos von GitHub …</div>';
  try { repoCache = await api('/api/github/repos'); } catch (e) { repoCache = { repos: [], error: e.message }; }
  renderRepos();
}
function renderRepos() {
  const d = repoCache || { repos: [] };
  $('#ghUser').textContent = d.login ? 'angemeldet als ' + d.login : '';
  if (d.needLogin) { $('#repoList').innerHTML = '<div class="empty">Du bist noch nicht bei GitHub angemeldet.<br><br><button class="btn primary" id="btnGhLogin2">Bei GitHub anmelden</button><div id="ghBox2" style="margin-top:12px"></div></div>'; $('#btnGhLogin2').onclick = () => { showView('setup'); startGh(); }; return; }
  if (d.error && !d.repos.length) { $('#repoList').innerHTML = `<div class="empty">${esc(d.error)}</div>`; return; }
  const f = $('#repoFilter').value.trim().toLowerCase();
  const local = new Set(state.projects.map((p) => p.name.toLowerCase()));
  const repos = d.repos.filter((r) => !f || r.name.toLowerCase().includes(f) || (r.description || '').toLowerCase().includes(f));
  $('#repoList').innerHTML = repos.map((r) => {
    const cloned = local.has(r.name.toLowerCase());
    return `<div class="repo"><b>${esc(r.name)}</b><p>${esc(r.description || 'Keine Beschreibung')}</p>
      <div class="row"><span class="badge ${r.isPrivate ? '' : 'info'}">${r.isPrivate ? 'privat' : 'öffentlich'}</span>
      <span class="muted">${r.updatedAt ? new Date(r.updatedAt).toLocaleDateString('de-DE') : ''}</span>
      ${cloned ? `<button class="btn small ok" data-open="${esc(r.name)}">Öffnen</button>` : `<button class="btn small primary" data-clone="${esc(r.nameWithOwner)}">Herunterladen</button>`}</div></div>`;
  }).join('') || '<div class="empty">Keine Repos gefunden.</div>';
  $$('#repoList [data-open]').forEach((b) => b.onclick = () => openProject(b.dataset.open));
  $$('#repoList [data-clone]').forEach((b) => b.onclick = async () => {
    b.disabled = true; b.textContent = 'lädt …';
    try { await api('/api/github/clone', { repo: b.dataset.clone }); } catch (e) { toast(e.message, true); b.disabled = false; }
  });
}
$('#repoFilter').oninput = renderRepos;
$('#btnReloadRepos').onclick = () => loadRepos(true);

// ------------------------------------------------------------------ Agenten & Plugins
let catalogCache = [];
let agentsLive = { agents: [], mcp: {} };
async function loadCatalog() {
  try { catalogCache = await api('/api/catalog'); } catch (e) { catalogCache = []; }
  renderCatalog();
}
function catalogItem(i) {
  return `
    <div class="item ${i.installed && i.enabled ? 'on' : ''}">
      <div class="row"><b>${esc(i.name)}</b><span class="kind">${i.type === 'mcp' ? 'Plugin' : i.type === 'skill' ? 'Skills' : 'Agent'} · ${esc(i.category || '')}</span>
        ${i.installed ? `<label class="switch" title="ein/aus" style="margin-left:auto"><input type="checkbox" data-en="${esc(i.id)}" data-type="${i.type}" ${i.enabled ? 'checked' : ''}><span></span></label>` : ''}</div>
      <p>${esc(i.description)}</p>${i.skills && i.skills.length ? `<small class="muted mono">${i.skills.map(esc).join(' · ')}</small>` : ''}${i.note ? `<div class="note">${esc(i.note)}</div>` : ''}
      <div class="actions">${i.installed
        ? `<button class="btn small ghost" data-rm="${esc(i.id)}" data-type="${i.type}">Entfernen</button>`
        : `<button class="btn small primary" data-add="${esc(i.id)}" data-type="${i.type}">Installieren</button>`}</div>
    </div>`;
}
function renderCatalog() {
  const f = state.catFilter, q = ($('#catQ').value || '').trim().toLowerCase();
  const items = catalogCache.filter((i) => (f === 'all' || (f === 'installed' ? i.installed : i.type === f)) &&
    (!q || (i.name + ' ' + i.description + ' ' + (i.category || '') + ' ' + i.id).toLowerCase().includes(q)));
  $('#catalogList').innerHTML = items.map(catalogItem).join('') || '<div class="empty">Nichts in dieser Ansicht.</div>';
  const pop = catalogCache.filter((i) => i.popular).sort((a, b) => (a.installed - b.installed) || ({ mcp: 0, skill: 1, agent: 2 }[a.type] - { mcp: 0, skill: 1, agent: 2 }[b.type]));
  $('#popularList').innerHTML = pop.map(catalogItem).join('');
  bindCatalog('#catalogList'); bindCatalog('#popularList');
}
function bindCatalog(root) {
  $$(root + ' [data-add]').forEach((b) => b.onclick = () => catalogAction('/api/catalog/set', { id: b.dataset.add, type: b.dataset.type, on: true }, b));
  $$(root + ' [data-rm]').forEach((b) => b.onclick = async () => {
    const v = await dialog(`<h2>„${esc(b.dataset.rm)}“ entfernen?</h2><p class="muted">Du kannst es jederzeit wieder installieren. Zum vorübergehenden Abschalten reicht der Schalter.</p>`, [['Abbrechen', ''], ['Entfernen', 'ok', 'danger']]);
    if (v === 'ok') catalogAction('/api/catalog/set', { id: b.dataset.rm, type: b.dataset.type, on: false }, b);
  });
  $$(root + ' [data-en]').forEach((c) => c.onchange = () => catalogAction('/api/catalog/enable', { id: c.dataset.en, type: c.dataset.type, on: c.checked }, c));
}
async function catalogAction(url, body, el) {
  el.disabled = true;
  try { await api(url, body); } catch (e) { toast(e.message, true); }
  loadCatalog();
}
$$('#catFilter button').forEach((b) => b.onclick = () => { state.catFilter = b.dataset.f; $$('#catFilter button').forEach((x) => x.classList.toggle('on', x === b)); renderCatalog(); });
$('#catQ').oninput = renderCatalog;
$('#btnSkillGh').onclick = async () => {
  const repo = $('#skillRepo').value.trim(); if (!repo) return toast('Bitte ein GitHub-Projekt eintragen', true);
  try { await api('/api/skills/github', { repo }); toast('Skills werden geladen …'); $('#skillRepo').value = ''; } catch (e) { toast(e.message, true); }
};

// ------------------------------------------------------------------ Plugin-Suche (offizielles MCP-Verzeichnis)
const PLUG_SUGGEST = ['github', 'git', 'docker', 'postgres', 'sqlite', 'figma', 'blender', 'unity', 'notion', 'obsidian', 'discord', 'stripe'];
$('#plugChips').innerHTML = '<small class="muted">Ideen:</small> ' + PLUG_SUGGEST.map((t) => `<button type="button" class="qchip" data-q="${t}">${t}</button>`).join('');
$$('#plugChips [data-q]').forEach((b) => b.onclick = () => { $('#plugQ').value = b.dataset.q; searchPlugins(); });
$('#plugSearchForm').onsubmit = (e) => { e.preventDefault(); searchPlugins(); };
let plugResults = [];
async function searchPlugins() {
  const q = $('#plugQ').value.trim();
  if (q.length < 2) { $('#plugResults').innerHTML = '<div class="empty">Mindestens 2 Buchstaben eingeben.</div>'; return; }
  $('#plugResults').innerHTML = '<div class="empty">Suche im MCP-Verzeichnis …</div>';
  let r; try { r = await api('/api/plugins/search?q=' + encodeURIComponent(q)); } catch (e) { $('#plugResults').innerHTML = `<div class="alert">Suche fehlgeschlagen: ${esc(e.message)}</div>`; return; }
  plugResults = r.results || [];
  const installed = new Set(catalogCache.filter((i) => i.registry).map((i) => i.registry));
  if (!plugResults.length) { $('#plugResults').innerHTML = `<div class="empty">Nichts gefunden für „${esc(q)}“. Versuch es auf Englisch (z. B. „database“ statt „Datenbank“).</div>`; return; }
  $('#plugResults').innerHTML = `<p class="muted">${plugResults.length} Treffer · Plugins stammen von Dritten und laufen mit deinen Rechten – installiere nur, was du brauchst und dem du vertraust.</p><div class="cat-grid">` +
    plugResults.map((p, n) => `
    <div class="item ${installed.has(p.name) ? 'on' : ''}">
      <div class="row"><b>${esc(p.title)}</b><span class="kind">${p.kind === 'remote' ? 'online' : p.kind === 'npm' ? 'npm' : p.kind === 'pypi' ? 'Python' : '–'}${p.version ? ' · v' + esc(p.version) : ''}</span></div>
      <small class="muted mono">${esc(p.name)}</small>
      <p>${esc(p.description || 'Keine Beschreibung.')}</p>
      ${p.inputs.some((i) => i.required) ? '<div class="note">braucht einen Zugang/Schlüssel des Anbieters</div>' : ''}
      ${!p.installable ? `<div class="note">${esc(p.reason || 'nicht direkt installierbar')}</div>` : ''}
      <div class="actions">${p.repo ? `<a class="btn small ghost" href="${esc(p.repo)}" target="_blank" rel="noopener">Quelle ↗</a>` : ''}
        ${installed.has(p.name) ? '<span class="badge ok">installiert</span>' : p.installable ? `<button class="btn small primary" data-pi="${n}">Installieren</button>` : ''}</div>
    </div>`).join('') + '</div>';
  $$('#plugResults [data-pi]').forEach((b) => b.onclick = () => installPlugin(plugResults[Number(b.dataset.pi)], b));
}
async function installPlugin(p, btn) {
  const fields = p.inputs.map((i, n) => `<label>${esc(i.label)}${i.required ? ' *' : ' <small>(optional)</small>'}
      ${i.description ? `<small class="muted">${esc(i.description)}</small>` : ''}
      <input id="pin${n}" type="${i.secret ? 'password' : 'text'}" value="${esc(i.def || '')}" autocomplete="off"></label>`).join('');
  const v = await dialog(`<h2>„${esc(p.title)}“ installieren?</h2>
    <p class="muted">${esc(p.description)}</p>
    <p class="muted">Läuft ${esc(p.where || '')}: <code>${esc(p.target || '')}</code></p>
    ${fields ? '<p class="muted">Der Anbieter braucht diese Angaben. Sie werden nur in deinem Programmordner gespeichert (Agenten-Einstellungen).</p>' + fields : ''}
    <div class="warn-note">Tipp: Jedes Plugin bringt Werkzeuge mit – zu viele machen lokale Modelle langsamer und unsicherer. Schalte es aus, wenn du es nicht brauchst.</div>`,
    [['Abbrechen', ''], ['Installieren', 'ok', 'primary']]);
  if (v !== 'ok') return;
  const values = {}; p.inputs.forEach((i, n) => { const el = document.getElementById('pin' + n); if (el) values[i.key] = el.value; });
  btn.disabled = true;
  try { await api('/api/plugins/install', { name: p.name, values }); toast('„' + p.title + '“ wird eingerichtet …'); } catch (e) { toast(e.message, true); btn.disabled = false; }
}

async function loadAgents() {
  try { agentsLive = await api('/api/agents'); } catch { agentsLive = { agents: [], mcp: {} }; }
  const a = agentsLive.agents || [], m = agentsLive.mcp || {};
  const tags = a.map((x) => `<span class="tag agent" title="${esc(x.description)}">${esc(x.name)}${x.mode === 'subagent' ? '' : ' ★'}</span>`)
    .concat(Object.entries(m).map(([k, v]) => {
      const st = v && v.status || '';
      return `<span class="tag mcp ${st === 'failed' ? 'failed' : ''} ${st === 'disabled' ? 'off' : ''}" title="${esc(st + (v && v.error ? ': ' + v.error : ''))}">${esc(k)}</span>`;
    }));
  $('#activeStrip').innerHTML = tags.join('');
  $('#liveAgents').innerHTML = tags.length ? tags.join('') + '<p class="muted" style="width:100%;margin:6px 0 0">★ = Haupt-Agent (im Chat mit Tab wählbar) · rot = Plugin konnte nicht starten (Maus drüber für Details)</p>'
    : '<div class="empty">Agenten-Server startet …</div>';
}
setInterval(() => { if (state.ocUp) loadAgents(); }, 15000);

$('#btnCreateAgent').onclick = async () => {
  try {
    await api('/api/catalog/agent', { name: $('#agName').value, description: $('#agDesc').value, mode: $('#agMode').value, prompt: $('#agPrompt').value });
    ['#agName', '#agDesc', '#agPrompt'].forEach((s) => $(s).value = '');
  } catch (e) { toast(e.message, true); }
};
$('#btnAddMcp').onclick = async () => {
  try { await api('/api/catalog/custom', { name: $('#mcpName').value, target: $('#mcpTarget').value }); $('#mcpName').value = ''; $('#mcpTarget').value = ''; }
  catch (e) { toast(e.message, true); }
};

// ------------------------------------------------------------------ Updates
const runUpdate = (what) => api('/api/update', { what }).catch((e) => toast(e.message, true));
$('#btnUpdateAddons').onclick = () => runUpdate('addons');
$('#btnUpdateAddons2').onclick = () => runUpdate('addons');
$('#btnUpdateOc').onclick = () => runUpdate('opencode');
$('#btnUpdateStrata').onclick = async () => {
  const v = await dialog('<h2>Strata aktualisieren?</h2><p class="muted">Strata wird dafür beendet, aktualisiert und neu gestartet. Laufende Agenten-Aufgaben werden abgebrochen.</p>', [['Abbrechen', ''], ['Aktualisieren', 'ok', 'primary']]);
  if (v === 'ok') runUpdate('strata');
};
$('#btnUpdateAll').onclick = async () => {
  const v = await dialog('<h2>Alles aktualisieren?</h2><p class="muted">Agenten, Plugins, OpenCode und Strata werden aktualisiert. Strata und der Agent werden dabei neu gestartet – laufende Aufgaben werden abgebrochen.</p>', [['Abbrechen', ''], ['Alles aktualisieren', 'ok', 'primary']]);
  if (v === 'ok') runUpdate('all');
};
async function loadVersions() {
  $('#versionInfo').textContent = 'Prüfe Versionen …';
  try {
    const v = await api('/api/versions');
    const oc = v.opencode;
    const ocTxt = oc.installed ? (oc.latest && oc.latest !== oc.installed ? `<b style="color:var(--warn)">Update verfügbar: ${esc(oc.installed)} → ${esc(oc.latest)}</b>` : `${esc(oc.installed)} (aktuell)`) : 'unbekannt';
    $('#versionInfo').innerHTML = `<div>OpenCode: ${ocTxt}</div><div style="margin-top:6px">Strata: ${esc(v.strata.installed || '?')}${v.strata.latest ? (v.strata.installed && v.strata.latest !== v.strata.installed ? ` → <b>${esc(v.strata.latest)} verfügbar</b> (Knopf „Strata aktualisieren“ – holt Terminal, Modellliste und Engine)` : ' (aktuell)') : ''}</div><pre class="filelist" style="white-space:pre-wrap">${esc(v.strata.text || '–')}</pre>`;
  } catch (e) { $('#versionInfo').textContent = e.message; }
}

// ------------------------------------------------------------------ Modelle
async function loadModels() {
  $('#modelList').innerHTML = '<div class="empty">Prüfe installierte Modelle …</div>';
  let list = [];
  try { list = await api('/api/models'); } catch (e) { $('#modelList').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  $('#modelList').innerHTML = list.map((m) => `
    <div class="model ${m.active ? 'on' : ''}"><div><b>${esc(m.label)}</b>${m.active ? ' <span class="badge ok">aktiv</span>' : ''}${m.uncensored ? ' <span class="badge uncens">unzensiert</span>' : ''}${m.isNew ? ' <span class="badge info">neu</span>' : ''}
      ${m.installed ? `<span class="badge info">installiert · ${m.gb} GB</span>` : '<span class="badge">nicht installiert</span>'}
      <small>${esc(m.note || '')}</small></div>
      ${m.active ? '' : `<button class="btn small ${m.installed ? '' : 'primary'}" data-use="${esc(m.family)}|${esc(m.model)}">${m.installed ? 'Verwenden' : 'Installieren & starten'}</button>`}
      ${m.installed ? '' : `<button class="btn small" data-dl="${esc(m.family)}|${esc(m.model)}">Nur installieren</button>`}
      ${m.installed ? `<button class="btn small danger" data-del="${esc(m.family)}|${esc(m.model)}" data-gb="${m.gb}" data-active="${m.active ? 1 : 0}">Löschen</button>` : ''}
    </div>`).join('');
  bindDownload('#modelList');
  $$('#modelList [data-use]').forEach((b) => b.onclick = async () => {
    const [family, model] = b.dataset.use.split('|');
    const v = await dialog(`<h2>Auf ${esc(family)} ${esc(model)} wechseln?</h2><p class="muted">Strata wird mit diesem Modell (neu) gestartet. Ist es noch nicht installiert, wird es jetzt heruntergeladen – das kann lange dauern. Laufende Agenten-Aufgaben werden abgebrochen.</p>`, [['Abbrechen', ''], ['Wechseln', 'ok', 'primary']]);
    if (v === 'ok') api('/api/model', { family, model }).catch((e) => toast(e.message, true));
  });
  $$('#modelList [data-del]').forEach((b) => b.onclick = async () => {
    const [family, model] = b.dataset.del.split('|');
    const v = await dialog(`<h2>${esc(family)} ${esc(model)} löschen?</h2><p class="muted">Die Modelldateien (${esc(b.dataset.gb)} GB) werden endgültig von der Platte gelöscht. Du kannst das Modell später wieder herunterladen.${b.dataset.active === '1' ? ' <b>Das ist dein aktives Modell:</b> Strata wird dafür beendet, danach wählst du ein anderes Modell.' : ''}</p>`, [['Abbrechen', ''], ['Endgültig löschen', 'ok', 'danger']]);
    if (v === 'ok') api('/api/models/delete', { family, model }).catch((e) => toast(e.message, true));
  });
}
$('#btnReloadModels').onclick = loadModels;
// ------------------------------------------------------------------ Bildgenerator
async function loadImages() {
  let s; try { s = await api('/api/images'); } catch (e) { $('#imgState').textContent = e.message; return; }
  $('#imgState').textContent = s.installing ? 'wird installiert …' : s.ready ? (s.inChat ? `✅ ${s.modelLabel} · im Chat aktiv` : `${s.modelLabel} · im Chat aus`) : 'noch kein Bildmodell installiert';
  $('#imgReady').hidden = !s.models.some((m) => m.installed);
  $('#imgModels').innerHTML = s.models.map((m) => {
    const badges = [m.active && m.installed ? '<span class="badge ok">aktiv</span>' : '', m.recommended ? '<span class="badge info">empfohlen</span>' : '', m.video ? '<span class="badge info">Video</span>' : m.edit ? '<span class="badge info">Charakter-Treue</span>' : '',
      m.uncensored ? '<span class="badge uncens">unzensiert</span>' : '', m.custom ? '<span class="badge">eigenes</span>' : '', `<span class="badge">${esc(m.speed)}</span>`].join(' ');
    const btns = m.installing ? '<span class="muted">lädt …</span>'
      : m.installed ? `${m.active || m.edit ? (m.edit ? `<span class="badge">${m.video ? 'für Videos & GIFs' : 'automatisch bei Referenzbildern'}</span>` : '') : `<button class="btn small primary" data-imguse="${m.id}">Verwenden</button>`}<button class="btn small ghost" data-imgdel="${m.id}" data-gb="${m.sizeGb || ''}" data-label="${esc(m.label)}">Löschen</button>`
      : `<button class="btn small primary" data-imginst="${m.id}" data-gb="${m.sizeGb || ''}" data-label="${esc(m.label)}">Installieren${m.sizeGb ? ' · ' + m.sizeGb + ' GB' : ''}</button>${m.custom ? `<button class="btn small ghost" data-imgdel="${m.id}" data-gb="" data-label="${esc(m.label)}">Entfernen</button>` : ''}`;
    return `<div class="img-model${m.active && m.installed ? ' active' : ''}"><div><b>${esc(m.label)}</b> ${badges}<br><small class="muted">${esc(m.info)}</small><br><small class="muted">Lizenz: ${esc(m.license)}${m.url ? ` · <a href="${esc(m.url)}" target="_blank" rel="noopener">Modellseite</a>` : ''}</small></div><div class="img-model-btns">${btns}</div></div>`;
  }).join('');
  $$('#imgModels [data-imginst]').forEach((b) => b.onclick = async () => {
    const v = await dialog(`<h2>${esc(b.dataset.label)} installieren?</h2><p class="muted">Lädt ${b.dataset.gb ? 'ca. ' + esc(b.dataset.gb) + ' GB' : 'das Modell'} herunter (in deinen Strata-Ordner unter modelle/bild) und macht es zu deinem Bildmodell. Strata läuft dabei weiter.</p>`, [['Abbrechen', ''], ['Installieren', 'ok', 'primary']]);
    if (v === 'ok') api('/api/images/install', { model: b.dataset.imginst, quant: ($('input[name=imgq]:checked') || {}).value }).then(() => { toast('Download läuft – Fortschritt unten rechts'); loadImages(); }).catch((e) => toast(e.message, true));
  });
  $$('#imgModels [data-imguse]').forEach((b) => b.onclick = () => api('/api/images/use', { model: b.dataset.imguse }).then(() => { toast('Bildmodell gewechselt'); loadImages(); }).catch((e) => toast(e.message, true)));
  $$('#imgModels [data-imgdel]').forEach((b) => b.onclick = async () => {
    const v = await dialog(`<h2>${esc(b.dataset.label)} löschen?</h2><p class="muted">Die Modelldateien${b.dataset.gb ? ' (ca. ' + esc(b.dataset.gb) + ' GB)' : ''} werden endgültig von der Platte gelöscht. Dateien, die ein anderes installiertes Bildmodell auch braucht, bleiben. Deine Bilder bleiben natürlich.</p>`, [['Abbrechen', ''], ['Endgültig löschen', 'ok', 'danger']]);
    if (v === 'ok') api('/api/images/delete', { model: b.dataset.imgdel }).then((r) => { toast(`Gelöscht – ${r.freedGb} GB frei`); loadImages(); }).catch((e) => toast(e.message, true));
  });
  if ($('#lnkChars')) $('#lnkChars').onclick = (e) => { e.preventDefault(); showView('chars'); };
  const chroma = s.models.find((m) => m.id === 'chroma');
  const act = s.models.find((m) => m.active);
  const finOpts = s.models.filter((m) => m.installed && !m.edit && !m.video && act && m.id !== act.id);
  $('#finishRow').hidden = !act || !act.installed || !finOpts.length;
  if (act) {
    $('#finishFrom').textContent = act.label;
    $('#finishSel').innerHTML = '<option value="">kein Nachschliff</option>' + finOpts.map((m) => `<option value="${m.id}">${esc(m.label)}-Look</option>`).join('');
    $('#finishSel').value = s.finishFor[act.id] || '';
    $('#finishSel').onchange = () => api('/api/images/finish', { model: act.id, finish: $('#finishSel').value }).then(() => toast('Nachschliff gespeichert')).catch((e) => toast(e.message, true));
    $('#finishStr').onchange = () => api('/api/images/finish', { model: act.id, finish: $('#finishSel').value, strength: Number($('#finishStr').value) }).then(() => toast('Stärke gespeichert')).catch((e) => toast(e.message, true));
  }
  $('#finishStr').value = s.finishStrength; $('#finishStrV').textContent = Number(s.finishStrength).toFixed(2);
  $('#finishStr').oninput = () => { $('#finishStrV').textContent = Number($('#finishStr').value).toFixed(2); };
  $('#chromaQRow').hidden = !(chroma && chroma.installed); $('#hiresMode').value = s.hiresMode || 'clean'; $('#chromaQuality').value = s.chromaQuality || 'max';
  $('#loraFamily').innerHTML = '<option value="">Modell: automatisch</option>' + s.loraFamilies.map((f) => `<option value="${f.id}">${esc(f.label)}</option>`).join('');
  $('#loraList').innerHTML = s.loras.map((l) => `<div class="img-model"><div><label class="toggle-row" style="margin:0"><input type="checkbox" data-loraon="${l.id}" ${l.on ? 'checked' : ''}> <b>${esc(l.label)}</b></label>
      <small class="muted">für ${esc(l.familyLabel)}${l.trigger ? ' · Stichwort: ' + esc(l.trigger) : ''}${l.url ? ` · <a href="${esc(l.url)}" target="_blank" rel="noopener">Seite</a>` : ''}${l.installing ? ' · lädt …' : l.installed ? '' : ' · <b>nicht geladen</b>'}</small></div>
      <div class="img-model-btns"><label class="muted" style="display:flex;gap:6px;align-items:center">Stärke <input type="number" min="-2" max="2" step="0.05" value="${l.weight}" data-lorawt="${l.id}" style="width:64px"></label>
      ${!l.installed && !l.installing ? `<button class="btn small primary" data-lorainst="${l.id}">Laden</button>` : ''}<button class="btn small ghost" data-loradel="${l.id}" data-label="${esc(l.label)}">Löschen</button></div></div>`).join('') || '<small class="muted">Noch keine LoRAs.</small>';
  $$('#loraList [data-loraon]').forEach((c) => c.onchange = () => api('/api/images/lora/set', { id: c.dataset.loraon, on: c.checked }).catch((e) => toast(e.message, true)));
  $$('#loraList [data-lorawt]').forEach((c) => c.onchange = () => api('/api/images/lora/set', { id: c.dataset.lorawt, weight: parseFloat(c.value) }).then(() => toast('Stärke gespeichert')).catch((e) => toast(e.message, true)));
  $$('#loraList [data-lorainst]').forEach((b) => b.onclick = () => api('/api/images/lora/install', { id: b.dataset.lorainst }).then(() => { toast('LoRA wird geladen'); loadImages(); }).catch((e) => toast(e.message, true)));
  $$('#loraList [data-loradel]').forEach((b) => b.onclick = async () => {
    const v = await dialog(`<h2>LoRA „${esc(b.dataset.label)}“ löschen?</h2><p class="muted">Die Datei wird endgültig von der Platte gelöscht.</p>`, [['Abbrechen', ''], ['Endgültig löschen', 'ok', 'danger']]);
    if (v === 'ok') api('/api/images/lora/delete', { id: b.dataset.loradel }).then(loadImages).catch((e) => toast(e.message, true));
  });
  $('#imgCustomKind').innerHTML = s.kinds.map((k) => `<option value="${k.id}">${esc(k.label)}</option>`).join('');
  $('#civitaiKeyState').textContent = s.civitaiKey ? 'Civitai-Schlüssel ist gespeichert (Feld leer lassen und Speichern = entfernen)' : '';
  const qwen = s.models.find((m) => m.id === 'qwen');
  $('#imgQuantRow').hidden = !(qwen && qwen.installed && qwen.active);
  const label = { Q8_0: 'beste Qualität', Q6_K: 'gut', Q4_K_M: 'klein' };
  $('#imgQuantRow').innerHTML = 'Qwen-Größe: ' + s.quants.map((x) => `<label><input type="radio" name="imgq" value="${x.q}" ${x.q === s.quant ? 'checked' : ''}> ${label[x.q]} · ${x.gb} GB</label>`).join('');
  $$('input[name=imgq]').forEach((r) => r.onchange = () => api('/api/images/install', { model: 'qwen', quant: r.value }).then(() => toast('Lade die andere Qwen-Größe – Fortschritt unten rechts')).catch((e) => toast(e.message, true)));
  if (!$('#imgReady').hidden) {
    $('#imgChat').checked = s.inChat;
    $('#imgQuality').value = s.quality || '2k';
    $$('#imgGallery [data-lb]').forEach((a) => a.onclick = (e) => { e.preventDefault(); openLightbox(a.dataset.lb); });
    $('#imgStyle').innerHTML = s.styles.map((x) => `<option value="${x.id}" ${x.id === s.style ? 'selected' : ''}>${esc(x.label)}</option>`).join('');
    $('#imgGallery').innerHTML = s.recent.map((im) => `<a href="${im.url}" data-lb="${im.url}" title="${esc(im.name)}"><img src="${im.url}" loading="lazy" alt=""></a>`).join('') || '<small class="muted">Noch keine Bilder – frag den Agenten im Chat oder probier den Schnelltest.</small>';
  }
}
$('#btnImgCustom').onclick = async () => {
  const url = $('#imgCustomUrl').value.trim(); if (!url) return toast('Bitte einen Link einfügen', true);
  $('#btnImgCustom').disabled = true;
  try { await api('/api/images/custom', { url, label: $('#imgCustomName').value.trim(), kind: $('#imgCustomKind').value }); $('#imgCustomUrl').value = ''; $('#imgCustomName').value = ''; toast('Modell wird geladen – Fortschritt unten rechts'); loadImages(); }
  catch (e) { toast(e.message, true); } finally { $('#btnImgCustom').disabled = false; }
};
$('#btnCivitaiKey').onclick = () => api('/api/images/civitai-key', { key: $('#civitaiKey').value }).then((r) => { $('#civitaiKey').value = ''; toast(r.set ? 'Schlüssel gespeichert' : 'Schlüssel entfernt'); loadImages(); }).catch((e) => toast(e.message, true));
$('#imgChat').onchange = () => api('/api/images/chat', { on: $('#imgChat').checked }).then(() => { toast($('#imgChat').checked ? 'Der Agent kann jetzt Bilder erzeugen' : 'Bilder im Chat aus'); loadImages(); }).catch((e) => toast(e.message, true));
$('#hiresMode').onchange = () => api('/api/images/hires-mode', { mode: $('#hiresMode').value }).then(() => toast('Gespeichert')).catch((e) => toast(e.message, true));
$('#chromaQuality').onchange = () => api('/api/images/chroma-quality', { quality: $('#chromaQuality').value }).then(() => toast('Chroma-Qualität gespeichert')).catch((e) => toast(e.message, true));
$('#btnLoraAdd').onclick = async () => {
  const url = $('#loraUrl').value.trim(); if (!url) return toast('Bitte einen Link einfügen', true);
  $('#btnLoraAdd').disabled = true;
  try { await api('/api/images/lora/add', { url, family: $('#loraFamily').value }); $('#loraUrl').value = ''; toast('LoRA wird geladen – Fortschritt unten rechts'); loadImages(); }
  catch (e) { toast(e.message, true); } finally { $('#btnLoraAdd').disabled = false; }
};
$('#imgQuality').onchange = () => api('/api/images/quality', { quality: $('#imgQuality').value }).then(() => toast('Bildgröße gespeichert')).catch((e) => toast(e.message, true));
$('#imgStyle').onchange = () => api('/api/images/style', { style: $('#imgStyle').value }).then(() => toast('Bildstil gespeichert')).catch((e) => toast(e.message, true));
$('#btnImgFolder').onclick = () => api('/api/images/open', {}).catch((e) => toast(e.message, true));
$('#btnImgTest').onclick = async () => {
  const prompt = $('#imgPrompt').value.trim(); if (!prompt) return toast('Bitte eine Beschreibung eingeben', true);
  $('#btnImgTest').disabled = true; $('#btnImgTest').textContent = 'Erzeuge …';
  try { const r = await api('/api/images/generate', { prompt }); toast(`Bild fertig in ${r.seconds} s`); loadImages(); }
  catch (e) { toast(e.message, true); }
  finally { $('#btnImgTest').disabled = false; $('#btnImgTest').textContent = 'Erzeugen'; }
};
function bindDownload(root) {
  $$(root + ' [data-dl]').forEach((b) => b.onclick = async () => {
    const [family, model] = b.dataset.dl.split('|');
    const gb = Number(b.dataset.gb || 0);
    const v = await dialog(`<h2>${esc(model)} nur installieren?</h2><p class="muted">Das Modell wird heruntergeladen${gb ? ` (ca. ${Math.round(gb)} GB)` : ''} und eingerichtet, aber <b>nicht gestartet</b>. Dein aktuelles Modell läuft so lange weiter. Danach findest du es hier und im Chat-Modellmenü.</p>`,
      [['Abbrechen', ''], ['Herunterladen', 'ok', 'primary']]);
    if (v === 'ok') api('/api/model', { family, model, start: false }).then(() => toast('Download läuft – Fortschritt unten rechts')).catch((e) => toast(e.message, true));
  });
}


// ------------------------------------------------------------------ Einstellungen / Info
async function loadInfo() {
  try { state.info = await api('/api/info'); } catch { return; }
  state.ocUp = state.info.ocUp;
  const s = state.info.settings;
  $('#curModel').textContent = s.model ? s.family + ' ' + s.model : 'noch keins gewählt';
  $('#rootInfo').textContent = 'Ordner: ' + state.info.root + ' · Version ' + state.info.version;
  renderStatusChips(); renderStrataButton();
  $('#cloudToggle').checked = !!s.allowCloud;
  document.body.dataset.os = state.info.os || 'windows';
  if (s.serverMode) { document.body.dataset.server = '1'; $('#btnExplorer').innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>'; $('#btnExplorer').title = 'Projekt herunterladen'; if (state.info.servicesOff && !shuttingDown) onShutdownStep('done', 'services'); }
  $$('input[name=vram]').forEach((r) => r.checked = Number(r.value) === Number(s.vramReserveMib || 0));
  $('#amdFast').checked = !!s.amdFastPrefill;
  $$('input[name=budget]').forEach((r) => r.checked = Number(r.value) === Number(s.vramBudgetMib || 0));
  if ((state.info.os || '') === 'linux') loadVram();
  if (!s.wizardDone && !state.wizardShown) { state.wizardShown = true; showView('setup'); }
}
$('#btnAgentRestart').onclick = () => api('/api/agent/restart', {}).catch((e) => toast(e.message, true));
$('#btnRepair').onclick = () => { api('/api/setup/run', {}).catch((e) => toast(e.message, true)); showView('setup'); };
$('#btnOpenRoot').onclick = () => api('/api/projects/explorer', { root: true }).catch((e) => toast(e.message, true));
$('#btnTerminal').onclick = () => api('/api/terminal', {}).then(() => toast('Terminal wird geöffnet')).catch((e) => toast(e.message, true));
async function loadVram() {
  let g; try { g = await api('/api/gpu'); } catch { return; }
  if (!g.vram) { $('#vramNow').textContent = 'keine AMD-Karte gefunden'; $('#vramBar').style.width = '0'; return; }
  const gb = (m) => (m / 1024).toFixed(1);
  $('#vramNow').textContent = `${gb(g.vram.used)} von ${gb(g.vram.total)} GB belegt · ${gb(g.vram.free)} GB frei`;
  const pct = Math.round(g.vram.used / g.vram.total * 100);
  $('#vramBar').style.width = pct + '%'; $('#vramBar').className = pct > 92 ? 'hot' : pct > 80 ? 'warm' : '';
  const st = g.strata || 0, rest = Math.max(0, g.vram.used - st), lim = g.budget || 0;
  const over = lim && st > lim + 512;
  const sum = `<div class="vram-sum"><div><span>Strata</span><b class="${over ? 'bad' : ''}">${gb(st)} GB${lim ? ` <small class="muted">von höchstens ${gb(lim)} GB</small>` : ''}</b></div>`
    + `<div><span>Desktop, Browser, Spiele …</span><b>${gb(rest)} GB</b></div><div><span>Frei</span><b>${gb(g.vram.free)} GB</b></div></div>`
    + (over ? '<small class="bad">Strata liegt über der Grenze – beim nächsten Start von Strata regelt die Suite das automatisch nach.</small>' : '');
  const others = (g.processes || []).filter((p) => !/^strata/i.test(p.name)).slice(0, 6);
  const list = g.exact === false ? '<small class="muted">Dein Linux-Kernel liefert keine genauen Werte pro Programm – darum nur die Summe.</small>'
    : others.length ? '<small class="muted">Größte andere Programme:</small><div class="vram-procs">' + others.map((p) => `<div><span>${esc(p.name)}</span><b>${p.mib >= 1024 ? gb(p.mib) + ' GB' : p.mib + ' MB'}</b></div>`).join('') + '</div>' : '';
  $('#vramProcs').innerHTML = sum + list;
}
$('#btnVramRefresh').onclick = loadVram;
$$('input[name=budget]').forEach((r) => r.onchange = async () => {
  try { await api('/api/gpu', { vramBudgetMib: Number(r.value) }); toast(Number(r.value) ? `Strata bekommt höchstens ${Number(r.value) / 1024} GB` : 'Keine Obergrenze'); loadInfo(); } catch (e) { toast(e.message, true); }
});
$('#amdFast').onchange = async () => {
  try { await api('/api/gpu', { amdFastPrefill: $('#amdFast').checked }); toast($('#amdFast').checked ? 'Schnelles Einlesen an' : 'Schnelles Einlesen aus'); loadInfo(); } catch (e) { toast(e.message, true); }
};
$$('input[name=vram]').forEach((r) => r.onchange = async () => {
  try { await api('/api/gpu', { vramReserveMib: Number(r.value) }); toast(Number(r.value) ? `Strata lässt ${Number(r.value) / 1024} GB Grafikspeicher frei` : 'Keine Grafikspeicher-Reserve'); loadInfo(); } catch (e) { toast(e.message, true); }
});
$('#btnStrataUi').onclick = () => state.info && window.open(state.info.strataUrl, '_blank');
$('#btnOcUi').onclick = () => state.info && window.open(state.info.opencodeUrl, '_blank');

// ------------------------------------------------------------------ Herunterfahren
let shuttingDown = false;
const isServer = () => !!(state.info && state.info.settings.serverMode);
$('#btnShutdown').onclick = async () => {
  if (isServer()) {
    const m = await dialog(`<h2>Was soll ausgehen?</h2>
      <p><b>Nur die Dienste:</b> Strata und die Agenten werden beendet, Grafikkarte und RAM sind frei. Der Server läuft weiter, und du kannst die Dienste hier wieder starten.</p>
      <p><b>Ganzer Rechner:</b> Alles wird sauber beendet, danach schaltet sich der Server aus.</p>
      <p class="muted">Laufende Aufgaben werden in beiden Fällen abgebrochen.</p>`,
      [['Abbrechen', ''], ['Nur die Dienste', 'services'], ['⏻ Ganzer Rechner', 'machine', 'danger']]);
    if (m !== 'services' && m !== 'machine') return;
    onShutdownStep('Beende Agenten …', m);
    try { await api('/api/shutdown', { mode: m }); } catch (e) { servicesOn(); toast(e.message, true); }
    return;
  }
  const v = await dialog(`<h2>Was soll ausgehen?</h2>
    <p><b>Nur die Suite:</b> Beendet die Agenten, Strata (gibt Grafikkarte und RAM frei) und diese Oberfläche. Der PC bleibt an.</p>
    <p><b>Ganzer PC:</b> Beendet erst alles sauber und schaltet dann den PC aus. Speichere vorher offene Arbeit in anderen Programmen.</p>
    <p class="muted">Laufende Aufgaben werden in beiden Fällen abgebrochen.</p>`,
    [['Abbrechen', ''], ['Nur die Suite', 'ok'], ['⏻ Ganzer PC', 'machine', 'danger']]);
  if (v === 'machine') { onShutdownStep('Beende Agenten …', v); try { await api('/api/shutdown', { mode: v }); } catch (e) { servicesOn(); toast(e.message, true); } return; }
  if (v !== 'ok') return;
  shuttingDown = true;
  $('#shutdownScreen').hidden = false; $('#sdStep').textContent = 'Beende Agenten …';
  try { await api('/api/shutdown', {}); } catch { }
  setTimeout(() => onShutdownStep('done'), 90000);
};
function onShutdownStep(step, mode) {
  if (mode === 'services' || mode === 'machine') {
    shuttingDown = mode === 'machine' && step !== 'error'; $('#shutdownScreen').hidden = false;
    const off = (mode === 'services' && step === 'done') || step === 'error';
    $('#btnServicesOn').hidden = !off;
    $('#sdTitle').textContent = step === 'error' ? 'Ausschalten hat nicht geklappt' : step !== 'done' ? 'Fahre herunter …' : mode === 'machine' ? (isServer() ? 'Der Server' : 'Der PC') + ' schaltet sich aus ✓' : 'Die Dienste sind aus ✓';
    $('#sdStep').textContent = step === 'error' ? 'Die Dienste sind aus, aber der Rechner läuft noch. ' + (isServer() ? 'Führ auf dem Server das Installationsskript nochmal aus, dann stimmt die Berechtigung wieder.' : 'Schalte ihn bitte über das Startmenü aus.')
      : step !== 'done' ? step : mode === 'machine' ? isServer() ? 'In etwa einer Minute ist er aus. Du kannst dieses Fenster schließen.' : 'Fragt noch ein Programm nach dem Speichern, antworte dort kurz.' : 'Der Server läuft weiter. SillyTavern und Foundry bekommen solange keine Antwort.';
    return;
  }
  if (!shuttingDown) { shuttingDown = true; $('#shutdownScreen').hidden = false; }
  if (step === 'done') { $('#sdTitle').textContent = 'Alles beendet ✓'; $('#sdStep').textContent = 'Strata, die Agenten und die Strata Suite sind aus. Du kannst dieses Fenster jetzt schließen.'; }
  else $('#sdStep').textContent = step;
}

function servicesOn() { shuttingDown = false; $('#shutdownScreen').hidden = true; $('#btnServicesOn').hidden = true; loadInfo(); }
$('#btnServicesOn').onclick = () => api('/api/services/start', {}).then(servicesOn).catch((e) => toast(e.message, true));

// ------------------------------------------------------------------ KI-Server (Server-Modus)
async function loadServer() {
  $('#idleCardDesk').hidden = isServer();
  if (!isServer()) { api('/api/server').then((s) => { const sel = $('#idleSelDesk'); if (![...sel.options].some((o) => Number(o.value) === s.idleStopMin)) sel.add(new Option(`nach ${s.idleStopMin} Minuten`, s.idleStopMin)); sel.value = String(s.idleStopMin); }).catch(() => { }); return; }
  let s; try { s = await api('/api/server'); } catch { return; }
  const sel = $('#idleSel'); if (![...sel.options].some((o) => Number(o.value) === s.idleStopMin)) sel.add(new Option(`nach ${s.idleStopMin} Minuten`, s.idleStopMin));
  sel.value = String(s.idleStopMin);
  $('#wakeCmd').textContent = `curl -fsSL http://${s.address}:${s.port}/ki-server-starter.sh | bash`;
  $('#srvMac').textContent = s.mac ? 'MAC-Adresse: ' + s.mac : '';
}
$('#idleSelDesk').onchange = (e) => api('/api/server/idle', { minutes: Number(e.target.value) }).then(() => toast('Gespeichert')).catch((x) => toast(x.message, true));
$('#idleSel').onchange = (e) => api('/api/server/idle', { minutes: Number(e.target.value) }).then(() => toast('Gespeichert')).catch((x) => toast(x.message, true));
$('#btnCopyWake').onclick = () => navigator.clipboard.writeText($('#wakeCmd').textContent).then(() => toast('Kopiert')).catch((x) => toast(x.message, true));
$('#btnNewPw').onclick = () => api('/api/server/password', { password: $('#newPw').value }).then(() => { $('#newPw').value = ''; toast('Passwort geändert'); }).catch((x) => toast(x.message, true));

// ------------------------------------------------------------------ Start
loadInfo(); loadProjects(); loadChats(); connectLive();
api('/api/jobs').then((jobs) => jobs.filter((j) => j.state === 'running').forEach(renderJob)).catch(() => { });

// ------------------------------------------------------------------ Einrichtungs-Assistent
state.ghLogin = { state: 'idle' };
async function loadSetup() {
  let d; try { d = await api('/api/setup'); } catch { return; }
  state.setup = d; state.gh = d.gh; if (d.ghLogin) state.ghLogin = d.ghLogin;
  renderSetupSteps(d.steps);
  $('#btnSetupRetry').hidden = d.running || d.steps.every((x) => x.done);
  renderGh(); renderWizModels();
  const toolsDone = d.steps.every((x) => x.done);
  $('#btnWizardDone').disabled = !toolsDone;
  $('#wizDoneText').textContent = toolsDone ? 'Alles bereit! Downloads laufen bei Bedarf im Hintergrund weiter.' : 'Sobald Schritt 1 fertig ist, kannst du loslegen – Download und GitHub laufen auch im Hintergrund weiter.';
  $('#ws1').className = 'wstep ' + (toolsDone ? 'done' : 'active');
  $('#ws2').className = 'wstep ' + (d.gh ? 'done' : toolsDone ? 'active' : '');
  $('#ws3').className = 'wstep ' + (d.model ? 'done' : toolsDone ? 'active' : '');
  $('#ws4').className = 'wstep ' + (toolsDone ? 'active' : '');
}
function renderSetupSteps(steps) {
  $('#setupSteps').innerHTML = (steps || []).map((x) => `<div>${x.state === 'running' ? '<span class="spinner"></span>' : x.done ? '✅' : '⬜'} ${esc(x.label)}</div>`).join('');
}
function setupLastLine(job) { const l = (job.lines || []).filter(Boolean).slice(-1)[0] || ''; $('#setupLast').textContent = l; if (job.state === 'failed') $('#btnSetupRetry').hidden = false; }
$('#btnSetupRetry').onclick = () => { $('#btnSetupRetry').hidden = true; api('/api/setup/run', {}).catch((e) => toast(e.message, true)); };
function startGh() { api('/api/github/login', {}).then((s) => { state.ghLogin = s; renderGh(); }).catch((e) => toast(e.message, true)); }
function renderGh() {
  const box = $('#ghBox'); if (!box) return;
  const L = state.ghLogin || {};
  const tools = state.info && state.info.tools;
  if (state.gh) { box.innerHTML = `<p>✅ Angemeldet als <b>${esc(state.gh.login)}</b>. Der Agent kann jetzt Repos anlegen und hochladen.</p>`; return; }
  if (L.state === 'done') { box.innerHTML = `<p>✅ Angemeldet${L.login ? ' als <b>' + esc(L.login) + '</b>' : ''}.</p>`; return; }
  if (!tools || !tools.gh) { box.innerHTML = '<p class="muted">Wird möglich, sobald die GitHub-CLI eingerichtet ist.</p>'; return; }
  if (L.state === 'waiting') {
    box.innerHTML = `<p>1. Kopiere diesen Code:</p><div class="gh-code">${esc(L.code)}</div> <button class="btn small" id="btnCopyCode">Kopieren</button>
      <p>2. Öffne die GitHub-Seite, füge den Code ein und erlaube den Zugriff. Diese Seite merkt automatisch, wenn es geklappt hat.</p>
      <button class="btn primary" id="btnGhOpen">github.com/login/device öffnen ↗</button>`;
    $('#btnCopyCode').onclick = () => navigator.clipboard.writeText(L.code).then(() => toast('Code kopiert'));
    $('#btnGhOpen').onclick = () => window.open(L.url, '_blank');
    return;
  }
  box.innerHTML = `${L.state === 'failed' ? `<div class="alert">Anmeldung hat nicht geklappt: ${esc(L.error || '')}<br>Probier es nochmal – oder öffne in den Einstellungen das <b>Terminal mit allen Werkzeugen</b> und gib <code>gh auth login</code> ein.</div>` : ''}
    <p class="muted">Damit der Agent deine Repos sehen, herunterladen und hochladen kann.</p>
    <button class="btn primary" id="btnGhStart" ${L.state === 'starting' ? 'disabled' : ''}>${L.state === 'starting' ? 'Hole Code …' : 'Bei GitHub anmelden'}</button>`;
  $('#btnGhStart').onclick = startGh;
}
async function renderWizModels() {
  const d = state.setup; const tools = state.info && state.info.tools;
  if (d && d.model) { $('#wizModels').innerHTML = `<p>✅ Gewählt: <b>${esc(d.model)}</b> – Fortschritt siehst du unten rechts. Wechseln kannst du im Tab „Modelle“.</p>`; return; }
  if (!tools || !tools.strata) { $('#wizModels').innerHTML = '<p class="muted">Wird möglich, sobald Strata eingerichtet ist.</p>'; return; }
  const models = [
    ['qwen', 'IQ2_XS', 'Qwen3.8-Flash-Next IQ2_XS', '~39 GB – schnell, gute Qualität', true],
    ['qwen', 'IQ3_S', 'Qwen3.8-Flash-Next IQ3_S', '~55 GB – beste Qualität, langsamer, braucht fast den ganzen RAM'],
    ['qwen', 'Q2_0', 'Qwen3.8-Flash-Next Q2_0', '~38 GB – am schnellsten'],
  ];
  $('#wizModels').innerHTML = models.map(([f, m, l, n, rec]) => `<div class="model"><div><b>${l}</b>${rec ? ' <span class="badge ok">empfohlen</span>' : ''}<small>${n}</small></div>
    <button class="btn small ${rec ? 'primary' : ''}" data-wm="${f}|${m}">Installieren & starten</button></div>`).join('') +
    '<p class="muted">Schon ein Modell im Ordner „modelle“? Dann wird es erkannt und nicht neu geladen.</p>';
  $$('#wizModels [data-wm]').forEach((b) => b.onclick = async () => {
    const [family, model] = b.dataset.wm.split('|');
    try { await api('/api/model', { family, model }); loadSetup(); } catch (e) { toast(e.message, true); }
  });
}
$('#btnWizardDone').onclick = async () => { await api('/api/setup/finish', {}).catch(() => { }); state.info.settings.wizardDone = true; showView('chat'); };

// ------------------------------------------------------------------ Heimnetz
async function loadNetwork() {
  let n; try { n = await api('/api/network'); } catch (e) { $('#netBox').textContent = e.message; return; }
  $$('input[name=access]').forEach((r) => r.checked = r.value === n.access);
  if (n.os === 'linux') $('#fwCmd').textContent = n.firewall === 'firewalld' ? `sudo firewall-cmd --permanent --add-port=${n.port}/tcp && sudo firewall-cmd --reload` : `sudo ufw allow ${n.port}/tcp`;
  const rows = [];
  const addrs = n.access === 'lan' ? n.addresses.map((a) => [a.address, a.name]) : [];
  if (!n.server) addrs.push(['127.0.0.1', 'nur auf diesem PC']);
  for (const [ip, name] of addrs) rows.push(`<div class="net-row"><code>http://${esc(ip)}:${n.port}/v1</code><small>${esc(name)}</small><button class="btn small" data-copy="http://${esc(ip)}:${n.port}/v1">Kopieren</button></div>`);
  rows.push(n.key
    ? `<div class="net-row"><small>API-Key</small><code id="keyVal" data-k="${esc(n.key)}">••••••••••••••••</code><button class="btn small" id="btnShowKey">Zeigen</button><button class="btn small" data-copy="${esc(n.key)}">Kopieren</button></div>`
    : `<div class="net-row"><small>API-Key</small><code>${n.access === 'lan' ? 'wird beim ersten Start von Strata erzeugt' : 'nicht nötig (nur dieser PC)'}</code></div>`);
  if (!n.up) rows.push('<p class="muted">Strata läuft gerade nicht – die Adressen gelten, sobald du Strata startest.</p>');
  $('#netBox').innerHTML = rows.join('');
  $$('#netBox [data-copy]').forEach((b) => b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Kopiert')));
  const sk = $('#btnShowKey'); if (sk) sk.onclick = () => { const k = $('#keyVal'); const show = sk.textContent === 'Zeigen'; k.textContent = show ? k.dataset.k : '••••••••••••••••'; sk.textContent = show ? 'Verbergen' : 'Zeigen'; };
}
$$('input[name=access]').forEach((r) => r.onchange = async () => {
  try { await api('/api/network/access', { access: r.value }); toast(r.value === 'lan' ? 'Strata ist jetzt im Heimnetz erreichbar' : 'Strata ist jetzt nur auf diesem PC erreichbar'); loadNetwork(); } catch (e) { toast(e.message, true); }
});

// ------------------------------------------------------------------ Strata-Suite-Update
async function checkSuiteUpdate(force) {
  try { state.update = await api('/api/update/check' + (force ? '?force=1' : '')); } catch (e) { state.update = { error: e.message }; }
  renderUpdate();
}
function renderUpdate() {
  const u = state.update || {};
  const badge = $('#btnUpdateBadge');
  badge.hidden = !u.available;
  if (u.available) badge.textContent = '⬆ Update ' + u.latest;
  const box = $('#suiteUpdate'); if (!box) return;
  if (u.error) { box.innerHTML = `<div>Strata Suite: <b>${esc(u.current || (state.info && state.info.version) || '?')}</b></div><span class="muted">${esc(u.error)}</span> <button class="btn small" id="btnCheckUpd">Erneut prüfen</button>`; }
  else if (u.available) box.innerHTML = `<div class="upd-avail">⬆ <b>Strata Suite ${esc(u.latest)}</b> ist da (du hast ${esc(u.current)}).</div>
      <button class="btn primary" id="btnDoSelfUpdate">Jetzt aktualisieren</button> <a href="${esc(u.page)}" target="_blank" class="muted">Was ist neu? ↗</a>`;
  else box.innerHTML = `<div>Strata Suite: <b>${esc(u.current || '–')}</b> ${u.latest ? '(aktuell)' : ''}</div><button class="btn small" id="btnCheckUpd">Nach Updates suchen</button>`;
  const c = $('#btnCheckUpd'); if (c) c.onclick = () => { box.innerHTML = '<span class="muted">Prüfe …</span>'; checkSuiteUpdate(true); };
  const d = $('#btnDoSelfUpdate'); if (d) d.onclick = askSelfUpdate;
}
$('#btnUpdateBadge').onclick = askSelfUpdate;
async function askSelfUpdate() {
  const u = state.update || {};
  const notes = (u.notes || '').trim();
  const v = await dialog(`<h2>Strata Suite ${esc(u.latest)} installieren?</h2>
    <p class="muted">Du hast ${esc(u.current)}. Das Update wird heruntergeladen und installiert, die Oberfläche startet danach neu.
    Strata läuft weiter, eine laufende Agenten-Aufgabe wird aber abgebrochen. Projekte, Modelle, Agenten und Einstellungen bleiben erhalten.</p>
    ${notes ? `<p><b>Was ist neu:</b></p><div class="filelist" style="white-space:pre-wrap;font-family:inherit">${esc(notes)}</div>` : ''}`,
    [['Später', ''], ['Jetzt aktualisieren', 'ok', 'primary']]);
  if (v !== 'ok') return;
  try { await api('/api/update/self', {}); } catch (e) { toast(e.message, true); }
}
let updating = false;
function onSelfUpdate(from, to) {
  if (updating) return; updating = true;
  shuttingDown = true;
  $('#shutdownScreen').hidden = false;
  $('#sdTitle').textContent = 'Aktualisiere auf ' + to + ' …';
  $('#sdStep').textContent = (state.info && state.info.os === 'linux' ? 'Die neue Version wird eingespielt.' : 'Das Setup installiert die neue Version.') + ' Diese Seite lädt sich danach von selbst neu.';
  const started = Date.now();
  const poll = setInterval(async () => {
    try {
      const r = await fetch('/api/ping', { cache: 'no-store' }); const j = await r.json();
      if (j.version && j.version !== from) { clearInterval(poll); location.reload(); }
    } catch { }
    if (Date.now() - started > 5 * 60000) { clearInterval(poll); $('#sdStep').textContent = 'Das dauert ungewöhnlich lange. Starte „Strata Suite“ notfalls über die Desktop-Verknüpfung neu.'; }
  }, 2000);
}
setTimeout(() => checkSuiteUpdate(false), 2500);

// ------------------------------------------------------------------ Cloud-Modelle erlauben / nur Strata
$('#cloudToggle').onchange = async (e) => {
  const on = e.target.checked;
  if (on) {
    const v = await dialog('<h2>Cloud-Modelle erlauben?</h2><p class="muted">Dann kannst du im Chat auch die kostenlosen Online-Modelle von OpenCode wählen (z. B. „Big Pickle“). Dein Code und deine Anweisungen werden dabei an deren Server geschickt – bei den Gratis-Modellen dürfen die Daten laut Anbieter auch zur Verbesserung der Modelle genutzt werden.</p>',
      [['Abbrechen', ''], ['Erlauben', 'ok', 'primary']]);
    if (v !== 'ok') { e.target.checked = false; return; }
  }
  try { await api('/api/cloud', { on }); toast(on ? 'Cloud-Modelle sind jetzt im Chat wählbar' : 'Der Agent nutzt jetzt nur noch Strata'); } catch (err) { toast(err.message, true); e.target.checked = !on; }
};

// ------------------------------------------------------------------ Modell-Wächter
async function loadWatch(markRead) {
  try { state.watch = await api('/api/watch'); } catch { return; }
  if (markRead && state.watch.state && state.watch.state.unread) { api('/api/watch/read', {}).catch(() => { }); state.watch.state.unread = 0; }
  renderWatch();
}
function renderWatch() {
  const w = state.watch || {}; const st = w.state;
  $('#btnWatchBadge').hidden = !(st && st.unread > 0);
  if (!$('#watchResults')) return;
  if (w.terms && document.activeElement !== $('#watchTerms')) $('#watchTerms').value = w.terms.map((t) => t.term).join('\n');
  if (!st) { $('#watchResults').innerHTML = '<span class="muted">Noch nicht geprüft – das passiert kurz nach dem Start automatisch.</span>'; $('#watchChecked').textContent = ''; return; }
  $('#watchChecked').textContent = 'zuletzt geprüft: ' + new Date(st.checked).toLocaleString('de-DE');
  const html = (st.results || []).map((r) => {
    if (!r.found.length) return `<div class="watch-row"><span>⏳</span><div><b>${esc(r.label)}</b><br><span class="muted">Noch nichts gefunden – weder bei Strata noch bei Hugging Face.</span></div></div>`;
    const head = r.strataReady
      ? `<span class="badge ok">für Strata verfügbar</span>`
      : `<span class="badge warn">veröffentlicht, aber noch kein Strata-Paket</span>`;
    const items = r.found.map((f) => `<li>${f.isNew ? '<span class="badge info">neu</span> ' : ''}<a href="${esc(f.url)}" target="_blank">${esc(f.title)}</a> <span class="muted">– ${esc(f.detail)}${f.date ? ' · ' + new Date(f.date).toLocaleDateString('de-DE') : ''}</span></li>`).join('');
    const hint = r.strataReady
      ? '<p class="muted">Strata kann es laden. Falls es unten noch nicht in der Liste steht: Einstellungen → „Nur Strata (KI-Engine)“ aktualisieren und danach hier unten über „Weiteres Strata-Modell hinzufügen“ eintragen – oder sag Claude Bescheid, dann kommt es fest in die Liste.</p>'
      : '<p class="muted">Sobald es ein Strata-Paket gibt, meldet sich der Wächter wieder.</p>';
    return `<div class="watch-row"><span>🆕</span><div><b>${esc(r.label)}</b> ${head}<ul>${items}</ul>${hint}</div></div>`;
  }).join('');
  const errs = (st.errors || []).length ? `<p class="muted">⚠ Nicht alle Quellen erreichbar: ${esc(st.errors.join(' · '))}</p>` : '';
  $('#watchResults').innerHTML = html + errs;
}
$('#btnWatchNow').onclick = async () => {
  $('#watchResults').innerHTML = '<span class="muted">Prüfe … (dauert ein paar Sekunden)</span>';
  try { const st = await api('/api/watch/check', {}); state.watch = Object.assign(state.watch || {}, { state: st }); renderWatch(); } catch (e) { toast(e.message, true); }
};
$('#btnWatchSave').onclick = async () => {
  const terms = $('#watchTerms').value.split(/\r?\n/).map((t) => t.trim()).filter(Boolean).map((t) => ({ term: t, label: t }));
  $('#watchResults').innerHTML = '<span class="muted">Speichere und prüfe …</span>';
  try { await api('/api/watch/terms', { terms }); await loadWatch(true); } catch (e) { toast(e.message, true); }
};
$('#btnWatchBadge').onclick = () => showView('models');
setTimeout(() => loadWatch(false), 3000);

// ------------------------------------------------------------------ Strata-Modellsuche
state.catF = 'all';
async function loadStrataCatalog(force) {
  if (!state.cat || force) $('#catResults').innerHTML = '<div class="empty">Lade die Modellliste von Strata … (beim ersten Mal ein paar Sekunden, Strata prüft dabei deinen PC)</div>';
  try { state.cat = await api('/api/catalog/strata' + (force ? '?force=1' : '')); } catch (e) { state.cat = { ok: false, error: e.message }; }
  renderStrataCatalog();
}
const VERDICT = { fits: ['passt auf deinen PC', 'ok'], tight: ['knapp – andere Programme schließen', 'warn'], slower: ['läuft, aber langsamer (zu groß für Grafik + RAM)', 'warn'], disk: ['zu wenig freier Speicherplatz', 'warn'], no: ['passt nicht auf diesen PC', 'warn'] };
function renderStrataCatalog() {
  const c = state.cat;
  if (!c) return;
  if (!c.ok) { $('#catResults').innerHTML = `<div class="empty">${esc(c.error || 'Modellliste nicht verfügbar')}</div>`; return; }
  const hw = c.hardware || {};
  $('#hwInfo').textContent = [(hw.gpus || []).map((g) => g.name + (g.vram_gb ? ` (${Math.round(g.vram_gb)} GB)` : '')).join(', '), hw.ram_gb ? Math.round(hw.ram_gb) + ' GB RAM' : ''].filter(Boolean).join(' · ');
  const st = state.info && state.info.settings || {};
  const words = $('#catSearch').value.toLowerCase().split(/\s+/).filter(Boolean);
  const f = state.catF;
  const list = (c.models || []).filter((m) => {
    if (f === 'fits' && m.verdict !== 'fits') return false;
    if (f === 'installed' && !m.installed) return false;
    if (f === 'recommended' && !m.recommended) return false;
    if (f === 'images' && !m.images) return false;
    if (f === 'uncensored' && !m.uncensored) return false;
    if (f === 'qwen4' && !m.isNew) return false;
    const hay = [m.family, m.family_title, m.model, m.about, m.credit, m.images ? 'bilder images vision' : '', m.family === 'coder' ? 'code coding programmieren' : '', m.uncensored ? 'unzensiert uncensored abliterated' : ''].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  if (!list.length) { $('#catResults').innerHTML = '<div class="empty">Nichts gefunden.</div>'; return; }
  const groups = {};
  for (const m of list) (groups[m.family_title] = groups[m.family_title] || []).push(m);
  $('#catResults').innerHTML = Object.entries(groups).map(([title, ms]) => `<div class="cat-group"><h4>${esc(title)} <span class="muted">· ${ms.length}</span></h4>` + ms.map((m) => {
    const active = m.family === st.family && String(m.model).toLowerCase() === String(st.model || '').toLowerCase();
    const v = VERDICT[m.verdict] || [m.words || m.verdict, 'warn'];
    const key = esc(m.family) + '|' + esc(m.model);
    return `<div class="model ${active ? 'on' : ''}"><div><b>${esc(m.model)}</b>
        ${active ? '<span class="badge ok">aktiv</span>' : ''}${m.installed ? '<span class="badge info">installiert</span>' : ''}${m.recommended ? '<span class="badge ok">empfohlen</span>' : ''}
        <span class="badge ${v[1]}">${esc(v[0])}</span>${m.uncensored ? '<span class="badge uncens">unzensiert</span>' : ''}${m.nvidiaOnly ? '<span class="badge warn">für NVIDIA gebaut</span>' : ''}${m.isNew ? '<span class="badge info">neu</span>' : ''}${m.images ? '<span class="badge">liest Bilder</span>' : ''}${m.experimental ? '<span class="badge warn">experimentell</span>' : ''}${m.update ? '<span class="badge warn">neuere Datei verfügbar</span>' : ''}
        <small>${esc(m.about || '')}</small>
        <small>Download ${m.download_gb ? m.download_gb.toFixed(1) + ' GB' : '–'} · braucht ca. ${m.fit_gb ? m.fit_gb.toFixed(1) + ' GB' : '–'} Speicher${m.spill_gb ? ' · ' + m.spill_gb.toFixed(1) + ' GB davon langsamer auf der Platte' : ''}${m.credit ? ' · ' + esc(m.credit) : ''}</small></div>
        ${active ? '' : `<button class="btn small ${m.installed ? '' : 'primary'}" data-cuse="${key}" data-inst="${m.installed ? 1 : 0}" data-gb="${m.download_gb || 0}">${m.installed ? 'Verwenden' : 'Installieren & starten'}</button>`}
        ${m.installed ? '' : `<button class="btn small" data-dl="${key}" data-gb="${m.download_gb || 0}">Nur installieren</button>`}
        ${m.installed ? `<button class="btn small danger" data-cdel="${key}" data-active="${active ? 1 : 0}">Löschen</button>` : ''}
      </div>`;
  }).join('') + '</div>').join('');
  bindDownload('#catResults');
  $$('#catResults [data-cuse]').forEach((b) => b.onclick = async () => {
    const [family, model] = b.dataset.cuse.split('|');
    const inst = b.dataset.inst === '1';
    const v = await dialog(`<h2>${inst ? 'Auf' : ''} ${esc(model)} ${inst ? 'wechseln' : 'installieren'}?</h2><p class="muted">${inst ? 'Strata wird mit diesem Modell neu gestartet.' : `Das Modell wird heruntergeladen (ca. ${Math.round(b.dataset.gb)} GB in deinen Strata-Ordner) und Strata danach damit gestartet. Das kann je nach Internet lange dauern – den Fortschritt siehst du unten rechts.`} Laufende Agenten-Aufgaben werden abgebrochen.</p>`,
      [['Abbrechen', ''], [inst ? 'Wechseln' : 'Installieren & starten', 'ok', 'primary']]);
    if (v === 'ok') api('/api/model', { family, model }).catch((e) => toast(e.message, true));
  });
  $$('#catResults [data-cdel]').forEach((b) => b.onclick = async () => {
    const [family, model] = b.dataset.cdel.split('|');
    const v = await dialog(`<h2>${esc(model)} löschen?</h2><p class="muted">Die Modelldateien werden endgültig von der Platte gelöscht. Du kannst das Modell später wieder herunterladen.${b.dataset.active === '1' ? ' <b>Das ist dein aktives Modell:</b> Strata wird dafür beendet.' : ''}</p>`, [['Abbrechen', ''], ['Endgültig löschen', 'ok', 'danger']]);
    if (v === 'ok') api('/api/models/delete', { family, model }).catch((e) => toast(e.message, true));
  });
}
$('#catSearch').oninput = renderStrataCatalog;
$$('#catChips button').forEach((b) => b.onclick = () => { state.catF = b.dataset.f; $$('#catChips button').forEach((x) => x.classList.toggle('on', x === b)); renderStrataCatalog(); });
$('#btnCatReload').onclick = () => loadStrataCatalog(true);
