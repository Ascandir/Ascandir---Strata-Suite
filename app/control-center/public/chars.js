// Reiter "Charaktere": Referenzbilder, Aussehen, Charakterbogen (D&D 5e 2024, Pathfinder 1e, Pathfinder 2e)
(function () {
  const S = window.SHEETS;
  let list = []; let cur = null; let tab = 'look'; let saveT = null; let dirty = false;
  const sysLabel = (k) => (S.SYSTEMS[k] ? S.SYSTEMS[k].label : 'kein System');

  window.loadChars = async function (select) {
    try { list = await api('/api/characters'); } catch (e) { toast(e.message, true); return; }
    if (select) cur = list.find((c) => c.name === select) || null;
    else if (cur) cur = list.find((c) => c.name === cur.name) || null;
    renderCards(); renderEdit();
  };

  function renderCards() {
    const q = ($('#charSearch').value || '').toLowerCase();
    const shown = list.filter((c) => !q || (c.name + ' ' + (c.sheet.class || '') + ' ' + (c.sheet.species || c.sheet.race || c.sheet.ancestry || '')).toLowerCase().includes(q));
    $('#charCards').innerHTML = shown.map((c) => {
      const sub = [c.system ? sysLabel(c.system) : '', [c.sheet.species || c.sheet.race || c.sheet.ancestry, c.sheet.class, c.sheet.level ? 'Stufe ' + c.sheet.level : ''].filter(Boolean).join(' · ')].filter(Boolean).join('<br>');
      return `<button class="char-card${cur && cur.name === c.name ? ' on' : ''}" data-char="${esc(c.name)}">
        ${c.images[0] ? `<img src="${c.images[0]}" alt="">` : `<span class="char-noimg">${esc(c.name.slice(0, 1).toUpperCase())}</span>`}
        <span><b>${esc(c.name)}</b><small class="muted">${sub || 'noch leer'}</small></span></button>`;
    }).join('') || `<div class="empty">${list.length ? 'Nichts gefunden.' : 'Noch keine Charaktere. Leg oben rechts einen an – oder sag im Chat „speicher das als Magnus“.'}</div>`;
    $$('#charCards [data-char]').forEach((b) => b.onclick = async () => { await flush(); cur = list.find((c) => c.name === b.dataset.char); renderCards(); renderEdit(); });
  }

  // ---------------------------------------------------------------- Speichern (automatisch)
  function markDirty() { dirty = true; $('#charSaveState') && ($('#charSaveState').textContent = '… speichert'); clearTimeout(saveT); saveT = setTimeout(flush, 700); }
  async function flush() {
    clearTimeout(saveT); if (!dirty || !cur) return; dirty = false;
    try {
      const r = await api('/api/characters/save', { name: cur.name, full: true, description: cur.description, looks: cur.looks, system: cur.system, sheet: cur.sheet });
      Object.assign(cur, { sheet: r.sheet }); if ($('#charSaveState')) $('#charSaveState').textContent = '✓ gespeichert';
      const i = list.findIndex((c) => c.name === cur.name); if (i >= 0) list[i] = cur; renderCards();
    } catch (e) { toast(e.message, true); if ($('#charSaveState')) $('#charSaveState').textContent = '⚠ nicht gespeichert'; }
  }
  window.addEventListener('beforeunload', () => { if (dirty) flush(); });

  // ---------------------------------------------------------------- Editor
  function renderEdit() {
    const el = $('#charEdit');
    if (!cur) { el.innerHTML = '<div class="empty">Wähle links einen Charakter oder leg einen neuen an.</div>'; return; }
    el.innerHTML = `<div class="char-head">
        <h2>${esc(cur.name)}</h2>
        <select id="charSystem" title="Regelsystem">${['', ...Object.keys(S.SYSTEMS)].map((k) => `<option value="${k}"${cur.system === k ? ' selected' : ''}>${k ? S.SYSTEMS[k].label : '– Regelsystem wählen –'}</option>`).join('')}</select>
        <span class="muted" id="charSaveState"></span>
        <span style="flex:1"></span>
        <button class="btn small ghost" id="charRename">Umbenennen</button>
        <button class="btn small ghost" id="charDelete">Löschen</button>
      </div>
      <div class="char-tabs"><button data-ct="look"${tab === 'look' ? ' class="on"' : ''}>Bilder &amp; Aussehen</button><button data-ct="sheet"${tab === 'sheet' ? ' class="on"' : ''}>Charakterbogen</button></div>
      <div id="charBody"></div>`;
    $('#charSystem').onchange = async () => {
      const v = $('#charSystem').value;
      if (cur.system && v !== cur.system && Object.keys(cur.sheet || {}).length) {
        const ok = await dialog(`<h2>Regelsystem wechseln?</h2><p class="muted">Der Bogen von ${esc(cur.name)} ist für ${esc(sysLabel(cur.system))} ausgefüllt. Attribute werden umgerechnet, Grunddaten, Listen und Notizen bleiben. Fertigkeiten, Geübtheiten und Rettungswürfe musst du in ${esc(sysLabel(v))} neu eintragen. Name, Aussehen und Bilder bleiben.</p>`, [['Abbrechen', ''], ['Wechseln', 'ok', 'danger']]);
        if (ok !== 'ok') { $('#charSystem').value = cur.system; return; }
      }
      await flush(); tab = 'sheet'; api('/api/characters/save', { name: cur.name, system: v }).then(() => loadChars(cur.name)).catch((e) => toast(e.message, true));
    };
    $('#charRename').onclick = async () => {
      const v = await dialog(`<h2>Charakter umbenennen</h2><input class="search" id="dlgCharName" value="${esc(cur.name)}" style="width:100%">`, [['Abbrechen', ''], ['Umbenennen', 'ok', 'primary']]);
      const nn = v === 'ok' ? document.getElementById('dlgCharName').value.trim() : '';
      if (!nn || nn === cur.name) return;
      await flush();
      api('/api/characters/save', { name: cur.name, rename: nn }).then(() => loadChars(nn)).catch((e) => toast(e.message, true));
    };
    $('#charDelete').onclick = async () => {
      const v = await dialog(`<h2>Charakter „${esc(cur.name)}“ löschen?</h2><p class="muted">Charakterbogen, Aussehen und alle Referenzbilder werden <b>endgültig</b> gelöscht. Bilder, die schon im Chat erzeugt wurden, bleiben.</p>`, [['Abbrechen', ''], ['Endgültig löschen', 'ok', 'danger']]);
      if (v === 'ok') { dirty = false; api('/api/characters/delete', { name: cur.name }).then(() => { cur = null; loadChars(); toast('Charakter gelöscht'); }).catch((e) => toast(e.message, true)); }
    };
    $$('#charEdit [data-ct]').forEach((b) => b.onclick = () => { tab = b.dataset.ct; renderEdit(); });
    if (tab === 'look') renderLook(); else renderSheet();
  }

  // ---------------------------------------------------------------- Bilder & Aussehen
  function renderLook() {
    const b = $('#charBody');
    b.innerHTML = `<div class="char-section"><h3>Referenzbilder <small class="muted">– die ersten 3 benutzt die Bild-KI, damit ${esc(cur.name)} gleich aussieht (klares Gesicht, verschiedene Ansichten sind ideal). Bis zu 8 Bilder.</small></h3>
        <div class="char-gallery" id="charGallery">${cur.images.map((u, i) => `<div class="char-img${i < 3 ? ' ref' : ''}">
          <img src="${u}" data-lb="${u}" alt="">${i < 3 ? '<span class="ref-badge">Referenz ' + (i + 1) + '</span>' : ''}
          <div class="char-img-btns">
            <button class="btn small ghost" data-im="left" data-f="${esc(cur.files[i])}" title="Nach links" aria-label="Nach links"${i === 0 ? ' disabled' : ''}>‹</button>
            <button class="btn small ghost" data-im="front" data-f="${esc(cur.files[i])}" title="Als Hauptbild nach vorn" aria-label="Als Hauptbild nach vorn"${i === 0 ? ' disabled' : ''}><span class="star">★</span></button>
            <button class="btn small ghost" data-im="right" data-f="${esc(cur.files[i])}" title="Nach rechts" aria-label="Nach rechts"${i === cur.images.length - 1 ? ' disabled' : ''}>›</button>
            <button class="btn small ghost" data-im="delete" data-f="${esc(cur.files[i])}" title="Bild löschen" aria-label="Bild löschen"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/></svg></button></div></div>`).join('')}
          <label class="char-drop" id="charDrop"><input type="file" id="charFile" accept="image/png,image/jpeg" multiple hidden>
            <span>Bild hochladen<br><small class="muted">oder hierher ziehen</small></span></label>
        </div>
        <div class="char-paint"><button class="btn" id="charPaint">Porträt aus dem Aussehen malen</button><small class="muted" id="charPaintState">Malt mit deinem Bildmodell ein Porträt (dauert ein paar Minuten). Gefällt es dir, übernimmst du es als Referenz.</small></div>
        <div id="charPaintOut"></div>
      </div>
      <div class="char-section"><h3>Aussehen <small class="muted">– für dich, so ausführlich du willst</small></h3>
        <textarea id="charLooks" rows="7" placeholder="z. B. Groß gewachsener Tiefling, rote Haut, nach hinten geschwungene schwarze Hörner mit Goldringen, goldene Augen ohne Pupillen, kurze dunkle Haare, Narbe über der linken Augenbraue. Trägt einen abgewetzten dunkelblauen Mantel über einem Kettenhemd …">${esc(cur.looks)}</textarea></div>
      <div class="char-section"><h3>Bildbeschreibung (Englisch) <small class="muted">– wird beim Malen vor jede Beschreibung gesetzt. Leer = das Aussehen oben wird benutzt. Tipp: im Chat „schreib die Bildbeschreibung für ${esc(cur.name)} aus dem Aussehen“</small></h3>
        <textarea id="charDesc" rows="4" placeholder="Tall male tiefling, crimson skin, black horns curving backwards with gold rings, solid gold eyes …">${esc(cur.description)}</textarea></div>`;
    $('#charLooks').oninput = () => { cur.looks = $('#charLooks').value; markDirty(); };
    $('#charDesc').oninput = () => { cur.description = $('#charDesc').value; markDirty(); };
    $$('#charGallery [data-lb]').forEach((i) => i.onclick = () => openLightbox(i.dataset.lb));
    $$('#charGallery [data-im]').forEach((btn) => btn.onclick = async () => {
      if (btn.dataset.im === 'delete') {
        const v = await dialog('<h2>Bild löschen?</h2><p class="muted">Das Referenzbild wird endgültig gelöscht.</p>', [['Abbrechen', ''], ['Endgültig löschen', 'ok', 'danger']]);
        if (v !== 'ok') return;
      }
      api('/api/characters/image', { name: cur.name, file: btn.dataset.f, action: btn.dataset.im }).then((r) => { Object.assign(cur, { images: r.images, files: r.files }); renderLook(); renderCards(); }).catch((e) => toast(e.message, true));
    });
    const up = async (files) => {
      for (const f of files) {
        if (!/^image\/(png|jpeg)$/.test(f.type)) { toast('Nur PNG oder JPG: ' + f.name, true); continue; }
        try {
          const r = await fetch('/api/characters/upload?name=' + encodeURIComponent(cur.name), { method: 'POST', body: f });
          const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Fehler ' + r.status); Object.assign(cur, { images: j.images, files: j.files });
        } catch (e) { toast(e.message, true); }
      }
      renderLook(); renderCards();
    };
    $('#charFile').onchange = () => up([...$('#charFile').files]);
    const drop = $('#charDrop');
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); up([...e.dataTransfer.files]); };
    $('#charPaint').onclick = paint;
  }
  async function paint() {
    await flush();
    if (!cur.looks && !cur.description) return toast('Schreib zuerst das Aussehen – danach wird gemalt.', true);
    const btn = $('#charPaint'); btn.disabled = true; $('#charPaintState').textContent = 'Malt … Fortschritt siehst du unten rechts.';
    const name = cur.name;
    try {
      const r = await api('/api/images/generate', { character: name, format: 'hoch', prompt: 'Character portrait, head and upper body, facing the viewer with a slight three-quarter turn, face clearly visible and in sharp focus, neutral expression, simple softly lit background.' });
      if (!cur || cur.name !== name) return;
      const im = r.images[0];
      $('#charPaintOut').innerHTML = `<div class="char-paint-res"><img src="${im.url}" data-lb="${im.url}" alt=""><div><p>Fertig in ${r.seconds} s mit ${esc(r.modelLabel)}.</p>
        <button class="btn primary" id="charTake">Als Referenz übernehmen</button> <button class="btn ghost" id="charAgain">Nochmal malen</button></div></div>`;
      $('#charPaintOut [data-lb]').onclick = () => openLightbox(im.url);
      $('#charTake').onclick = () => api('/api/characters/save', { name, image: im.url }).then(() => { $('#charPaintOut').innerHTML = ''; loadChars(name); toast('Als Referenz gespeichert'); }).catch((e) => toast(e.message, true));
      $('#charAgain').onclick = paint;
    } catch (e) { toast(e.message, true); }
    finally { if ($('#charPaint')) { $('#charPaint').disabled = false; $('#charPaintState').textContent = 'Malt mit deinem Bildmodell ein Porträt (dauert ein paar Minuten). Gefällt es dir, übernimmst du es als Referenz.'; } }
  }

  // ---------------------------------------------------------------- Charakterbogen
  const v = (k) => (cur.sheet[k] == null ? '' : cur.sheet[k]);
  const setv = (k, val) => { if (val === '' || val === false || val == null) delete cur.sheet[k]; else cur.sheet[k] = val; markDirty(); updateComputed(); };
  const sg = S.sign;
  function abilitySelect(k) { return `<select data-k="${k}"><option value=""></option>${S.AB.map((a) => `<option value="${a}"${v(k) === a ? ' selected' : ''}>${S.AB_LONG[a]}</option>`).join('')}</select>`; }
  function rankSelect(k, ranks) { return `<select data-k="${k}">${ranks.map(([r, l]) => `<option value="${r}"${String(v(k) || ranks[0][0]) === r ? ' selected' : ''}>${l}</option>`).join('')}</select>`; }
  function field([k, l, t]) {
    const sys = S.SYSTEMS[cur.system];
    if (t === 'area') return `<label class="sf wide"><span>${esc(l)}</span><textarea data-k="${k}" rows="4">${esc(v(k))}</textarea></label>`;
    if (t === 'check') return `<label class="sf check"><input type="checkbox" data-k="${k}"${v(k) ? ' checked' : ''}> <span>${esc(l)}</span></label>`;
    if (t === 'ability') return `<label class="sf"><span>${esc(l)}</span>${abilitySelect(k)}</label>`;
    if (t === 'rank') return `<label class="sf"><span>${esc(l)}</span>${rankSelect(k, sys.skillRanks)}</label>`;
    return `<label class="sf${t === 'num' ? ' num' : ''}"><span>${esc(l)}</span><input data-k="${k}"${t === 'num' ? ' inputmode="numeric"' : ''} value="${esc(v(k))}"></label>`;
  }
  function renderSheet() {
    const b = $('#charBody'); const sys = S.SYSTEMS[cur.system];
    if (!sys) { b.innerHTML = `<div class="empty">Wähle oben das Regelsystem – <b>D&amp;D 5e (2024)</b>, <b>Pathfinder 1e</b> oder <b>Pathfinder 2e</b>.<br><br>Oder sag im Chat: „Bau mir ${esc(cur.name)} als Stufe-3-Tiefling-Hexenmeister in D&amp;D 5e 2024 und trag ihn in den Charakterbogen ein.“</div>`; return; }
    let html = '<div class="sheet-calc" id="sheetCalc"></div>';
    html += `<div class="char-section"><h3>Attribute <small class="muted">${sys.abilityMode === 'mod' ? '– Modifikatoren eintragen (z. B. +4)' : '– Werte eintragen (z. B. 16), der Modifikator wird berechnet'}</small></h3><div class="abil">${S.AB.map((a) => `<label class="ab"><span>${S.AB_DE[a]}</span><input data-k="ab_${a}" value="${esc(v('ab_' + a))}" inputmode="numeric"><b data-calc="mod.${a}"></b></label>`).join('')}</div></div>`;
    for (const sec of sys.sections) {
      html += `<div class="char-section"><h3>${esc(sec.title)}</h3>`;
      if (sec.saves) html += `<div class="saves">${S.AB.map((a) => `<label class="sf check"><input type="checkbox" data-k="save_${a}"${v('save_' + a) ? ' checked' : ''}> <span>${S.AB_LONG[a]}</span> <b data-calc="save.${a}"></b></label>`).join('')}</div>`;
      else if (sec.skills) {
        if (sec.extra) html += `<div class="sgrid">${sec.extra.map(field).join('')}</div>`;
        html += `<table class="skills"><thead><tr><th>Fertigkeit</th><th>${cur.system === 'pf1e' ? 'Ränge' : 'Geübtheit'}</th>${cur.system === 'pf1e' ? '<th title="Klassenfertigkeit (+3 ab 1 Rang)">Klasse</th>' : ''}<th>Sonst.</th><th>Gesamt</th></tr></thead><tbody>`
          + sys.skills.map((k) => `<tr><td>${esc(k.l)}${k.k.startsWith('lore') && v(k.k + '_name') ? ' (' + esc(v(k.k + '_name')) + ')' : ''} <small class="muted">${S.AB_DE[k.a]}${k.x ? ' · nur geübt' : ''}</small></td>
            <td>${sys.skillRanks ? rankSelect('sk_' + k.k, sys.skillRanks) : `<input data-k="sk_${k.k}" value="${esc(v('sk_' + k.k))}" inputmode="numeric">`}</td>
            ${cur.system === 'pf1e' ? `<td><input type="checkbox" data-k="cs_${k.k}"${v('cs_' + k.k) ? ' checked' : ''}></td>` : ''}
            <td><input data-k="skm_${k.k}" value="${esc(v('skm_' + k.k))}" inputmode="numeric"></td><td><b data-calc="skill.${k.k}"></b></td></tr>`).join('') + '</tbody></table>';
      } else html += `<div class="sgrid">${sec.fields.map(field).join('')}</div>`;
      html += '</div>';
    }
    b.innerHTML = html;
    $$('#charBody [data-k]').forEach((inp) => {
      const k = inp.dataset.k;
      const ev = inp.tagName === 'SELECT' || inp.type === 'checkbox' ? 'onchange' : 'oninput';
      inp[ev] = () => setv(k, inp.type === 'checkbox' ? inp.checked : inp.value);
    });
    updateComputed();
  }
  function updateComputed() {
    if (!cur || !S.SYSTEMS[cur.system] || !$('#sheetCalc')) return;
    const d = S.compute(cur.system, cur.sheet);
    $$('#charBody [data-calc]').forEach((el) => { const [a, b] = el.dataset.calc.split('.'); const x = d[a] && d[a][b]; el.textContent = x == null ? '–' : sg(x); });
    const chips = [];
    const add = (l, x, raw) => { if (x != null && !isNaN(x)) chips.push(`<span class="calc"><small>${l}</small><b>${raw ? x : sg(x)}</b></span>`); };
    if (cur.system === 'dnd5e2024') { add('Übungsbonus', d.prof); add('Initiative', d.init); add('Passive Wahrn.', d.passive, true); if (cur.sheet.ac) add('RK', cur.sheet.ac, true); add('Zauber-SG', d.spell_dc, true); add('Zauberangriff', d.spell_atk); }
    if (cur.system === 'pf1e') { add('RK', d.ac, true); add('Berührung', d.touch, true); add('Falscher Fuß', d.flat, true); add('Initiative', d.init); add('Zähigkeit', d.save.fort); add('Reflex', d.save.ref); add('Willen', d.save.will); add('Nahkampf', d.melee); add('Fernkampf', d.ranged); add('KMB', d.cmb); add('KMV', d.cmd, true); }
    if (cur.system === 'pf2e') { add('RK', d.ac, true); add('Wahrnehmung', d.perception); add('Zähigkeit', d.save.fort); add('Reflex', d.save.ref); add('Willen', d.save.will); add('Klassen-SG', d.class_dc, true); add('Zauber-SG', d.spell_dc, true); add('Zauberangriff', d.spell_atk); }
    $('#sheetCalc').innerHTML = chips.join('') + '<small class="muted calc-note">wird automatisch berechnet</small>';
  }

  // ---------------------------------------------------------------- Neu / Suche
  $('#btnCharNew').onclick = async () => {
    const r = await dialog(`<h2>Neuer Charakter</h2><p><input class="search" id="dlgCharName" placeholder="Name, z. B. Magnus" style="width:100%"></p>
      <p><select id="dlgCharSys" style="width:100%">${Object.keys(S.SYSTEMS).map((k) => `<option value="${k}">${S.SYSTEMS[k].label}</option>`).join('')}<option value="">kein Regelsystem (nur Bilder &amp; Aussehen)</option></select></p>`, [['Abbrechen', ''], ['Anlegen', 'ok', 'primary']]);
    if (r !== 'ok') return;
    const name = document.getElementById('dlgCharName').value.trim(); const sys = document.getElementById('dlgCharSys').value; if (!name) return toast('Bitte einen Namen eingeben', true);
    if (list.some((c) => c.name.toLowerCase() === name.toLowerCase())) return toast('Einen Charakter „' + name + '“ gibt es schon', true);
    await flush();
    api('/api/characters/save', { name, system: sys }).then(() => { tab = 'look'; loadChars(name); }).catch((e) => toast(e.message, true));
  };
  // ---------------------------------------------------------------- Importieren (Foundry dnd5e, Path Companion, Pathbuilder)
  $('#btnCharImport').onclick = () => { $('#charImportFile').value = ''; $('#charImportFile').click(); };
  $('#charImportFile').onchange = async () => {
    const f = $('#charImportFile').files[0]; $('#charImportFile').value = ''; if (!f) return;      // zurücksetzen: dieselbe Datei erneut wählen geht dann auch
    const post = async (q) => { const r = await fetch('/api/characters/import?' + q, { method: 'POST', body: f }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Fehler ' + r.status); return j; };
    try {
      const d = await post('dry=1');
      const btns = d.exists ? [['Abbrechen', ''], ['Als neuen anlegen', 'new'], ['Bestehenden ersetzen', 'replace', 'danger']] : [['Abbrechen', ''], ['Importieren', 'new', 'primary']];
      const v = await dialog(`<h2>${esc(d.name)} importieren?</h2><p>${esc(d.systemLabel)} aus ${esc(d.source)}${d.info ? ' – ' + esc(d.info) : ''}. ${d.fields} Felder werden übernommen.</p>`
        + (d.exists ? `<p class="muted">Einen Charakter „${esc(d.name)}“ gibt es schon. <b>Ersetzen</b> überschreibt seinen Charakterbogen endgültig (Bilder und Bildbeschreibung bleiben). <b>Als neuen anlegen</b> legt „${esc(d.name)} (2)“ an.</p>` : '')
        + (d.notes && d.notes.length ? `<p class="muted">${d.notes.map(esc).join('<br>')}</p>` : ''), btns);
      if (!v) return;
      await flush();
      const r = await post('mode=' + v); tab = 'sheet'; await loadChars(r.name);
      toast(`${r.name} importiert – ${r.fields} Felder`);
    } catch (e) { toast(e.message, true); }
  };
  $('#charSearch').oninput = renderCards;
})();
