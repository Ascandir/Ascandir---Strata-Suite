#!/usr/bin/env node
// Ascandir - Strata Suite: Bild-Werkzeug fuer den Agenten (MCP-Server ueber stdin/stdout, ohne Zusatzpakete).
// Der Agent ruft "bild_erzeugen" auf, dieses Skript fragt die Suite (POST /api/images/generate) und gibt das Ergebnis zurueck.
'use strict';
const http = require('http');
const SUITE = process.env.SUITE_URL || 'http://127.0.0.1:4100';

const TOOL = {
  name: 'bild_erzeugen',
  description: 'Erzeugt ein Bild auf Tims PC (lokales Bildmodell, in 2K dauert es je nach Modell 1 bis 6 Minuten; Tim sieht den Fortschritt live über dem Chat). '
    + 'Nutze es, wenn Tim ein Bild, eine Illustration, ein Portrait, eine Karte, ein Logo o. ä. haben will. '
    + 'prompt immer auf Englisch und ausführlich. Zum Nachbessern denselben seed wie beim letzten Bild angeben und nur die Beschreibung anpassen. '
    + 'Die Antwort enthält Markdown, mit dem du Tim das Bild zeigst.',
  inputSchema: {
    type: 'object',
    properties: {
      prompt: { type: 'string', description: 'Lange, gegliederte Bildbeschreibung auf Englisch (200–300 Wörter) mit den Abschnitten aus dem Skill bild-prompts: Einleitungssatz, CHARACTER, CLOTHING/ARMOR, WEAPONS AND EQUIPMENT, POSE AND COMPOSITION, ENVIRONMENT, LIGHTING AND ATMOSPHERE. Keinen Stil-Abschnitt – den hängt die Suite an' },
      format: { type: 'string', enum: ['hoch', 'quer', 'quadrat'], description: 'Bildformat: hoch (Figur, Portrait), quer (Szene, Landschaft, Karte), quadrat (Token, Icon, Logo). Die Suite rendert dann automatisch in Tims Standardgröße (2K)' },
      width: { type: 'integer', description: 'NUR angeben, wenn Tim ausdrücklich eine Auflösung nennt (z. B. „1920x1080“). Sonst weglassen und format benutzen' },
      height: { type: 'integer', description: 'NUR angeben, wenn Tim ausdrücklich eine Auflösung nennt. Sonst weglassen und format benutzen' },
      seed: { type: 'integer', description: 'Zufallszahl: gleicher seed + leicht geänderte Beschreibung = gleiches Bild mit Änderung. Weglassen = neues Bild' },
      anzahl: { type: 'integer', description: 'Wie viele Varianten (1-4), Standard 1', default: 1 },
      vorlage: { type: 'string', description: 'Ein vorhandenes Bild anpassen statt neu malen: "anhang" = das Bild, das Tim zuletzt in den Chat gelegt hat; "letztes" = das zuletzt erzeugte Bild; oder die Adresse eines Bildes aus dem Chat (…/bilder/…png). Dann bleibt Aufbau, Pose und Stil weitgehend gleich' },
      bereich: { type: 'array', items: { type: 'array', items: { type: 'number' } }, description: 'Nur mit vorlage, für höchste Originaltreue: NUR diese Bereiche werden neu gemalt, alles andere bleibt wie in der Vorlage. Liste von Rechtecken [x, y, breite, höhe] in Prozent des Bildes (0–100, von links oben), großzügig um die Stelle, z. B. [[30, 25, 40, 25]] für den Oberkörper in der Bildmitte' },
      staerke: { type: 'number', description: 'Nur mit vorlage: wie stark geändert wird. Ohne bereich (ganzes Bild): 0.2–0.3 kleine Änderung, 0.35–0.45 mittlere, 0.5–0.6 große (Standard 0.35). Mit bereich (nur dort): 0.5–0.75 (Standard 0.65)' },
      referenzen: { type: 'array', items: { type: 'string' }, description: 'Referenzbilder für GLEICHES GESICHT / GLEICHE FIGUR in einem neuen Bild (1–3): "anhang", "letztes", Adressen von Bildern aus dem Chat oder "charakter:Name". Dann malt das Bearbeitungsmodell (Qwen-Image-Edit) und prompt ist eine Anweisung, z. B. "Show the same woman from image 1 sitting in a tavern ..."' },
      charakter: { type: 'string', description: 'Name eines gespeicherten Charakters (siehe Werkzeug charaktere_liste): Beschreibung und Referenzbilder werden automatisch benutzt, damit die Figur gleich aussieht' },
      nachschliff: { type: 'string', description: 'Optional: Modell-Kürzel, dessen LOOK über das fertige Bild gelegt wird (z. B. modell chroma für die Treue + nachschliff zimage für den Z-Image-Stil). aus = Tims Standard-Nachschliff abschalten. Meist weglassen – Tim stellt das in der Suite ein' },
      modell: { type: 'string', description: 'Bildmodell-Kürzel. Weglassen = Tims Standard. Beim Nachbessern dasselbe wie beim letzten Bild' },
      negativ: { type: 'string', description: 'Nur für Modelle, die es verstehen (siehe unten): was NICHT im Bild sein soll, englische Stichworte' },
      stil: { type: 'string', enum: ['chatgpt', 'foto', 'fantasy', 'anime', 'comic', 'pixel', 'keiner'], description: 'Nur angeben, wenn Tim einen bestimmten Stil will. Sonst gilt sein Standard-Stil aus der Suite (meist chatgpt: poliert, natürliche Farben, weiches Licht)' },
    },
    required: ['prompt'],
  },
};

const CHAR_SAVE = {
  name: 'charakter_speichern',
  description: 'Speichert einen Charakter (z. B. Tims D&D-Figur), damit er in späteren Bildern gleich aussieht: Name, eine feste englische Beschreibung des Aussehens (Gesicht, Haare, Augen, Körperbau, typische Kleidung – 60–120 Wörter) und ein Referenzbild (am besten ein klares Bild mit gut sichtbarem Gesicht). Mehrmals aufrufen = weiteres Referenzbild (höchstens 3). Nur auf Tims Wunsch oder wenn er ein Bild als „so sieht X aus“ bestätigt.',
  inputSchema: { type: 'object', properties: {
    name: { type: 'string', description: 'Name des Charakters, z. B. "Magnus"' },
    beschreibung: { type: 'string', description: 'Feste Beschreibung des Aussehens auf Englisch' },
    bild: { type: 'string', description: '"letztes", "anhang" oder Adresse eines Bildes aus dem Chat' },
    ersetzen: { type: 'boolean', description: 'true = bisherige Referenzbilder ersetzen' } }, required: ['name'] },
};
const VIDEO = {
  name: 'video_erzeugen',
  description: 'Macht auf Tims PC ein kurzes Video (2–7 Sekunden, MP4) aus einem Bild – oder nur aus Text – und auf Wunsch ein GIF. Dauert etwa 3–10 Minuten. '
    + 'Nutze es, wenn Tim ein Bild „lebendig machen“, „animieren“, ein GIF oder ein kleines Video will. prompt auf Englisch: beschreib, WAS SICH BEWEGT und wie (Figur, Haare, Stoff, Kamera), ruhig und konkret, z. B. "She slowly turns her head toward the camera and smiles, her hair and veils sway gently in a warm breeze, lanterns flicker, slow push-in camera move."',
  inputSchema: { type: 'object', properties: {
    prompt: { type: 'string', description: 'Bewegung und Szene auf Englisch (2–5 Sätze), bei Bild als Start: das Bild kurz beschreiben und dann die Bewegung' },
    bild: { type: 'string', description: 'Startbild: "letztes", "anhang" oder Adresse eines Bildes aus dem Chat. Weglassen = Video nur aus Text' },
    dauer: { type: 'number', description: 'Länge in Sekunden, 2–7 (Standard 5)' },
    gif: { type: 'boolean', description: 'Zusätzlich ein GIF erzeugen (z. B. für Discord)' },
    format: { type: 'string', enum: ['hoch', 'quer', 'quadrat'], description: 'Nur ohne Startbild' },
    seed: { type: 'integer' } }, required: ['prompt'] },
};
const CHAR_SHEET = {
  name: 'charakterbogen',
  description: 'Liest oder ändert den Charakterbogen eines Charakters aus Tims Reiter „Charaktere“ (D&D 5e 2024, Pathfinder 1e oder Pathfinder 2e). '
    + 'LESEN (nur name): liefert alle Werte inkl. berechneter Boni (Modifikatoren, Fertigkeiten, RK, Rettungswürfe, Zauber-SG) – nutze das, wenn Tim Fragen zu seinem Charakter hat oder du Regeln auf ihn anwendest. '
    + 'ÄNDERN nur auf Tims ausdrücklichen Wunsch (z. B. „bau mir einen Charakter“, „trag das ein“, „Stufenaufstieg“): felder mit Feldname → Wert; nur die genannten Felder werden geändert. Gibt es den Charakter noch nicht, wird er angelegt. '
    + 'Feldnamen: ab_str/ab_dex/ab_con/ab_int/ab_wis/ab_cha (5e und PF1: Attributswert wie 16; PF2: direkt der Modifikator wie 3), '
    + '5e: save_str … save_cha = true für geübte Rettungswürfe, sk_<fertigkeit> = 0/1/2 (–/geübt/Expertise); PF1: sk_<fertigkeit> = Ränge, cs_<fertigkeit> = true für Klassenfertigkeit; '
    + 'PF2: sk_<fertigkeit>, fort_rank, ref_rank, will_rank, perception_rank, armor_rank usw. = U/T/E/M/L; skm_<fertigkeit> = sonstiger Bonus. Die übrigen Feldnamen (level, class, hp_max, ac, feats, spells …) nennt die Lese-Antwort. '
    + 'Berechnete Werte NICHT eintragen, die rechnet die Suite selbst. Listen (Angriffe, Talente, Zauber, Ausrüstung) als Text mit einer Zeile pro Eintrag.',
  inputSchema: { type: 'object', properties: {
    name: { type: 'string', description: 'Name des Charakters' },
    system: { type: 'string', enum: ['dnd5e2024', 'pf1e', 'pf2e'], description: 'Regelsystem – nur beim Anlegen oder wenn Tim es ändern will' },
    felder: { type: 'object', description: 'Nur zum Ändern: Feldname → Wert', additionalProperties: true },
    aussehen: { type: 'string', description: 'Optische Beschreibung auf Deutsch (für Tim lesbar) – nur auf Wunsch ändern' } }, required: ['name'] },
};
const CHAR_IMPORT = {
  name: 'charakter_importieren',
  description: 'Übernimmt einen fertigen Charakter aus einer Datei in Tims Reiter „Charaktere“ – exakt, ohne Raten: Foundry-VTT-Export eines dnd5e-Charakters (z. B. aus dem Ascandir Character Creator) → D&D 5e (2024), Path-Companion-JSON → Pathfinder 1e, Pathbuilder-2e-JSON („Export JSON“) → Pathfinder 2e. '
    + 'Nur auf Tims Wunsch („nimm den auf“, „trag den ein“). datei: "anhang" für die im Chat angehängte oder eingefügte JSON, oder der volle Pfad einer .json-Datei. Gibt es den Namen schon, wird ein neuer Charakter mit Zusatz (2) angelegt – außer modus "ersetzen" (dann bleiben die Bilder, Bogen wird überschrieben; vorher Tim fragen).',
  inputSchema: { type: 'object', properties: {
    datei: { type: 'string', description: '"anhang" oder voller Pfad zur .json-Datei' },
    name: { type: 'string', description: 'Optional: anderer Name als in der Datei' },
    modus: { type: 'string', enum: ['neu', 'ersetzen'], description: 'Standard neu' } }, required: ['datei'] },
};
const CHAR_LIST = { name: 'charaktere_liste', description: 'Zeigt die gespeicherten Charaktere aus Tims Reiter „Charaktere“: Regelsystem, Klasse/Stufe, Aussehen und Zahl der Referenzbilder. Für die vollen Werte: charakterbogen.', inputSchema: { type: 'object', properties: {} } };
function suiteReq(method, p, obj) {
  const body = obj ? JSON.stringify(obj) : null;
  return new Promise((resolve, reject) => {
    const req = http.request(new URL(p, SUITE), { method, headers: body ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } : {} }, (res) => {
      let t = ''; res.setEncoding('utf8'); res.on('data', (d) => t += d);
      res.on('end', () => { let j = null; try { j = JSON.parse(t); } catch { } if (res.statusCode !== 200) return reject(new Error((j && j.error) || ('Suite antwortet mit ' + res.statusCode))); resolve(j); });
    });
    req.on('error', (e) => reject(new Error('Strata Suite nicht erreichbar: ' + e.message)));
    req.end(body || undefined);
  });
}
function callSuite(args) {
  const body = JSON.stringify({ finish: args.nachschliff, refs: args.referenzen, character: args.charakter, init: args.vorlage, strength: args.staerke, area: args.bereich, format: args.format, model: args.modell, negative: args.negativ, prompt: args.prompt, width: args.width, height: args.height, seed: args.seed, n: args.anzahl, style: args.stil });
  return new Promise((resolve, reject) => {
    const u = new URL('/api/images/generate', SUITE);
    const req = http.request(u, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => {
      let t = ''; res.setEncoding('utf8'); res.on('data', (d) => t += d);
      res.on('end', () => { let j = null; try { j = JSON.parse(t); } catch { } if (res.statusCode !== 200 || !j) return reject(new Error((j && j.error) || ('Suite antwortet mit ' + res.statusCode))); resolve(j); });
    });
    req.on('error', (e) => reject(new Error('Strata Suite nicht erreichbar: ' + e.message)));
    req.end(body);
  });
}

// installierte Modelle in die Werkzeugbeschreibung schreiben, damit der Agent weiss, was es gibt
function getModels() {
  return new Promise((resolve) => {
    http.get(new URL('/api/images', SUITE), (res) => {
      let t = ''; res.setEncoding('utf8'); res.on('data', (d) => t += d);
      res.on('end', () => { try { resolve(JSON.parse(t)); } catch { resolve(null); } });
    }).on('error', () => resolve(null)).setTimeout(5000, function () { this.destroy(); resolve(null); });
  });
}
async function toolList() {
  const s = await getModels(); const t = JSON.parse(JSON.stringify(TOOL));
  const inst = s && Array.isArray(s.models) ? s.models.filter((m) => m.installed) : [];
  if (inst.length) {
    t.inputSchema.properties.modell.enum = inst.map((m) => m.id);
    t.description += '\nInstallierte Bildmodelle (Kürzel: Name): ' + inst.map((m) => `${m.id}: ${m.label}${m.active ? ' [Standard]' : ''}${m.uncensored ? ', unzensiert' : ''}${m.custom ? ', eigenes ' + (m.kind === 'sd15' ? 'SD-1.5' : 'SDXL') + '-Modell, Stichwort-Prompts' : ''}${m.id === 'chroma' || m.custom ? ', versteht negativ' : ''}`).join('; ');
  }
  const chars = await suiteReq('GET', '/api/characters').catch(() => []);
  if (Array.isArray(chars) && chars.length) {
    t.inputSchema.properties.charakter.enum = chars.map((c) => c.name);
    t.description += '\nGespeicherte Charaktere: ' + chars.map((c) => `${c.name} (${c.images.length} Referenzbild${c.images.length === 1 ? '' : 'er'})`).join(', ');
  }
  if (!inst.some((m) => m.id === 'qwenedit')) t.description += '\nHinweis: Qwen-Image-Edit ist nicht installiert – referenzen gehen erst, wenn Tim es unter Modelle → Bildgenerator installiert. charakter wirkt bis dahin nur über die gespeicherte Beschreibung.';
  return [t, CHAR_SAVE, CHAR_LIST, CHAR_SHEET, CHAR_IMPORT, VIDEO];
}

function send(msg) { process.stdout.write(JSON.stringify(msg) + '\n'); }

async function handle(m) {
  if (m.method === 'initialize') {
    return send({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: (m.params && m.params.protocolVersion) || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'strata-suite-bilder', version: '1.0.0' } } });
  }
  if (m.method === 'ping') return send({ jsonrpc: '2.0', id: m.id, result: {} });
  if (m.method === 'tools/list') return send({ jsonrpc: '2.0', id: m.id, result: { tools: await toolList() } });
  if (m.method === 'tools/call' && m.params && m.params.name === 'charakter_speichern') {
    const a = m.params.arguments || {};
    try { const r = await suiteReq('POST', '/api/characters/save', { name: a.name, description: a.beschreibung, image: a.bild, replace: !!a.ersetzen });
      return send({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: `Charakter „${r.name}“ gespeichert (${r.images} Referenzbild${r.images === 1 ? '' : 'er'}). Für neue Bilder dieser Figur: bild_erzeugen mit charakter: "${r.name}".` }] } });
    } catch (e) { return send({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'Speichern fehlgeschlagen: ' + e.message }] } }); }
  }
  if (m.method === 'tools/call' && m.params && m.params.name === 'video_erzeugen') {
    const a = m.params.arguments || {};
    try {
      const r = await suiteReq('POST', '/api/videos/generate', { prompt: a.prompt, image: a.bild, seconds: a.dauer, gif: !!a.gif, format: a.format, seed: a.seed });
      const text = `Video fertig in ${r.seconds} s mit ${r.model} (${r.width}x${r.height}, ${r.videoSeconds} Sekunden, seed ${r.seed}${r.fromImage ? ', aus Bild ' + r.fromImage : ''}).\n`
        + `Sag Tim kurz, wie lange es gedauert hat (${Math.floor(r.seconds / 60) ? Math.floor(r.seconds / 60) + ' Min. ' : ''}${r.seconds % 60} Sek.).\n`
        + `Zeig es Tim, indem du genau diese Zeilen unverändert in deine Antwort schreibst:\n[▶ Video ansehen](${r.video.url})\n${r.gif ? `![GIF](${r.gif.url})\n` : ''}\n`
        + `Gespeichert unter: ${r.video.file}${r.gif ? ', ' + r.gif.file : ''}`;
      return send({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text }] } });
    } catch (e) { return send({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'Video fehlgeschlagen: ' + e.message }] } }); }
  }
  if (m.method === 'tools/call' && m.params && m.params.name === 'charakter_importieren') {
    const a = m.params.arguments || {};
    try {
      const r = await suiteReq('POST', '/api/characters/import-chat', { file: a.datei, name: a.name, mode: a.modus === 'ersetzen' ? 'replace' : 'new' });
      const s = await suiteReq('GET', '/api/characters/sheet?name=' + encodeURIComponent(r.name));
      const text = `Importiert aus ${r.source}: „${r.name}“ (${r.fields} Felder).${r.notes && r.notes.length ? '\nHinweise: ' + r.notes.join(' ') : ''}\n${s.summary}\n\nSag Tim kurz, was übernommen wurde und was er prüfen sollte. Er findet den Charakter im Reiter „Charaktere“; ein Referenzbild kann er dort hochladen.`;
      return send({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text }] } });
    } catch (e) { return send({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'Import fehlgeschlagen: ' + e.message }] } }); }
  }
  if (m.method === 'tools/call' && m.params && m.params.name === 'charakterbogen') {
    const a = m.params.arguments || {};
    try {
      if (a.felder || a.system || a.aussehen) await suiteReq('POST', '/api/characters/save', { name: a.name, system: a.system, sheet: a.felder || undefined, merge: true, looks: a.aussehen });
      const r = await suiteReq('GET', '/api/characters/sheet?name=' + encodeURIComponent(a.name));
      const text = `${a.felder || a.system || a.aussehen ? 'Gespeichert. ' : ''}Charakter ${r.name}\n${r.summary}\n${r.looks ? 'Aussehen: ' + r.looks + '\n' : ''}`
        + (r.fields.length ? `\nMögliche Feldnamen: ${r.fields.join(', ')}` : '\nNoch kein Regelsystem – zum Anlegen system setzen (dnd5e2024, pf1e oder pf2e).');
      return send({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text }] } });
    } catch (e) { return send({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'Charakterbogen: ' + e.message }] } }); }
  }
  if (m.method === 'tools/call' && m.params && m.params.name === 'charaktere_liste') {
    const list = await suiteReq('GET', '/api/characters').catch(() => []);
    const SYS = { dnd5e2024: 'D&D 5e (2024)', pf1e: 'Pathfinder 1e', pf2e: 'Pathfinder 2e' };
    const text = list.length ? list.map((c) => `- ${c.name}${c.system ? ` (${SYS[c.system]}${c.sheet.class ? ', ' + c.sheet.class : ''}${c.sheet.level ? ' Stufe ' + c.sheet.level : ''}${c.sheet.species || c.sheet.race || c.sheet.ancestry ? ', ' + (c.sheet.species || c.sheet.race || c.sheet.ancestry) : ''})` : ''}: ${c.images.length} Bild(er), die ersten ${Math.min(3, c.images.length)} sind Referenzen. Aussehen: ${c.looks || '(keins)'}. Bildbeschreibung (englisch): ${c.description || '(keine)'}`).join('\n') : 'Noch keine Charaktere gespeichert.';
    return send({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text }] } });
  }
  if (m.method === 'tools/call') {
    const a = (m.params && m.params.arguments) || {};
    try {
      const r = await callSuite(a);
      const md = r.images.map((im, i) => `![${r.images.length > 1 ? 'Variante ' + (i + 1) : 'Bild'}](${im.url})`).join('\n');
      const text = `Bild fertig in ${r.seconds} s mit ${r.modelLabel}${r.switchedFrom ? ` (statt ${r.switchedFrom}, weil Referenzbilder benutzt wurden)` : ''}${r.character ? ` für Charakter ${r.character}` : ''}${r.edited ? ` (angepasst nach Vorlage, Stärke ${r.strength}${r.area ? ', nur Bereich ' + JSON.stringify(r.area) : ''})` : ''} (modell ${r.model}, ${r.width}x${r.height}, seed ${r.seed}, Stil: ${r.styleLabel}).\n`
        + `Sag Tim in deiner Antwort kurz, wie lange es gedauert hat (${Math.floor(r.seconds / 60) ? Math.floor(r.seconds / 60) + ' Min. ' : ''}${r.seconds % 60} Sek.).\n`
        + `Zeig es Tim, indem du genau dieses Markdown unverändert in deine Antwort schreibst (nicht umschreiben, keine andere Adresse):\n${md}\n\n`
        + `Gespeichert unter: ${r.images.map((im) => im.file).join(', ')}\n`
        + `Zum Nachbessern: seed ${r.seed} und modell ${r.model} wiederverwenden und die Beschreibung anpassen. Verwendete Beschreibung: ${r.prompt}`;
      return send({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text }] } });
    } catch (e) {
      return send({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'Bild fehlgeschlagen: ' + e.message }] } });
    }
  }
  if (m.id !== undefined) send({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Unbekannte Methode: ' + m.method } });
}

let buf = ''; const pending = new Set();
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) !== -1) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    const pr = handle(m).catch(() => { }); pending.add(pr); pr.then(() => pending.delete(pr));
  }
});
process.stdin.on('end', () => Promise.all([...pending]).then(() => process.exit(0)));
