#!/usr/bin/env node
// Ascandir - Strata Suite: Bild-Werkzeug fuer den Agenten (MCP-Server ueber stdin/stdout, ohne Zusatzpakete).
// Der Agent ruft "bild_erzeugen" auf, dieses Skript fragt die Suite (POST /api/images/generate) und gibt das Ergebnis zurueck.
'use strict';
const http = require('http');
const SUITE = process.env.SUITE_URL || 'http://127.0.0.1:4100';

const TOOL = {
  name: 'bild_erzeugen',
  description: 'Erzeugt ein Bild auf Tims PC (lokales Bildmodell Qwen-Image, dauert meist 20-60 Sekunden). '
    + 'Nutze es, wenn Tim ein Bild, eine Illustration, ein Portrait, eine Karte, ein Logo o. ä. haben will. '
    + 'prompt immer auf Englisch und ausführlich. Zum Nachbessern denselben seed wie beim letzten Bild angeben und nur die Beschreibung anpassen. '
    + 'Die Antwort enthält Markdown, mit dem du Tim das Bild zeigst.',
  inputSchema: {
    type: 'object',
    properties: {
      prompt: { type: 'string', description: 'Bildbeschreibung auf Englisch: Motiv, Stil, Licht, Farben, Blickwinkel, Details' },
      width: { type: 'integer', description: 'Breite in Pixeln (256-2048, Vielfaches von 32). Standard 1024. Hochformat 832, Querformat 1216', default: 1024 },
      height: { type: 'integer', description: 'Höhe in Pixeln (256-2048, Vielfaches von 32). Standard 1024. Hochformat 1216, Querformat 832', default: 1024 },
      seed: { type: 'integer', description: 'Zufallszahl: gleicher seed + leicht geänderte Beschreibung = gleiches Bild mit Änderung. Weglassen = neues Bild' },
      anzahl: { type: 'integer', description: 'Wie viele Varianten (1-4), Standard 1', default: 1 },
      stil: { type: 'string', enum: ['chatgpt', 'foto', 'fantasy', 'anime', 'comic', 'pixel', 'keiner'], description: 'Nur angeben, wenn Tim einen bestimmten Stil will. Sonst gilt sein Standard-Stil aus der Suite (meist chatgpt: poliert, natürliche Farben, weiches Licht)' },
    },
    required: ['prompt'],
  },
};

function callSuite(args) {
  const body = JSON.stringify({ prompt: args.prompt, width: args.width, height: args.height, seed: args.seed, n: args.anzahl, style: args.stil });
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

function send(msg) { process.stdout.write(JSON.stringify(msg) + '\n'); }

async function handle(m) {
  if (m.method === 'initialize') {
    return send({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: (m.params && m.params.protocolVersion) || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'strata-suite-bilder', version: '1.0.0' } } });
  }
  if (m.method === 'ping') return send({ jsonrpc: '2.0', id: m.id, result: {} });
  if (m.method === 'tools/list') return send({ jsonrpc: '2.0', id: m.id, result: { tools: [TOOL] } });
  if (m.method === 'tools/call') {
    const a = (m.params && m.params.arguments) || {};
    try {
      const r = await callSuite(a);
      const md = r.images.map((im, i) => `![${r.images.length > 1 ? 'Variante ' + (i + 1) : 'Bild'}](${im.url})`).join('\n');
      const text = `Bild fertig in ${r.seconds} s (${r.width}x${r.height}, seed ${r.seed}, Stil: ${r.styleLabel}).\n`
        + `Zeig es Tim, indem du genau dieses Markdown in deine Antwort schreibst:\n${md}\n\n`
        + `Gespeichert unter: ${r.images.map((im) => im.file).join(', ')}\n`
        + `Zum Nachbessern: seed ${r.seed} wiederverwenden und die Beschreibung anpassen. Verwendete Beschreibung: ${r.prompt}`;
      return send({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text }] } });
    } catch (e) {
      return send({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'Bild fehlgeschlagen: ' + e.message }] } });
    }
  }
  if (m.id !== undefined) send({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Unbekannte Methode: ' + m.method } });
}

let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) !== -1) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    handle(m).catch(() => { });
  }
});
process.stdin.on('end', () => process.exit(0));
