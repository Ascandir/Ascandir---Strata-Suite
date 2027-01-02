// Charaktere aus Dateien übernehmen – ohne KI, Feld für Feld:
//  - Foundry VTT dnd5e: „Daten exportieren" eines Charakters (z. B. gebaut mit Ascandir - Character Creator) → D&D 5e (2024)
//  - Path Companion: JSON-Export → Pathfinder 1e
//  - Pathbuilder 2e: „Export JSON" → Pathfinder 2e
// Ergebnis: { system, name, sheet, looks, source, notes[] } im Format von public/sheets.js
'use strict';
const SHEETS = require('./public/sheets.js');

const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const mod = (score) => Math.floor((num(score) - 10) / 2);
const txt = (html) => String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const lines = (arr) => arr.filter(Boolean).join('\n');
const uniq = (arr) => [...new Set(arr.filter(Boolean))];

function detect(j) {
  if (!j || typeof j !== 'object') return null;
  if (j.characterInfo && j.abilities && j.skills) return 'pathcompanion';
  const b = j.build || (j.success !== undefined ? j.build : null);
  if (b && b.abilities && (b.proficiencies || b.class)) return 'pathbuilder';
  if (j.system && j.system.abilities && Array.isArray(j.items) && (j.type === 'character' || j.type === 'npc')) {
    if (j.system.abilities.str && 'value' in j.system.abilities.str && j.system.skills && j.system.skills.acr) return 'foundry-dnd5e';
    return 'foundry-other';
  }
  return null;
}

// ---------------------------------------------------------------- Foundry dnd5e
const DND_SKILLS = { acr: 'acrobatics', ani: 'animal', arc: 'arcana', ath: 'athletics', dec: 'deception', his: 'history', ins: 'insight', itm: 'intimidation',
  inv: 'investigation', med: 'medicine', nat: 'nature', prc: 'perception', prf: 'performance', per: 'persuasion', rel: 'religion', slt: 'sleight', ste: 'stealth', sur: 'survival' };
const DND_SIZE = { tiny: 'Winzig', sm: 'Klein', med: 'Mittelgroß', lg: 'Groß', huge: 'Riesig', grg: 'Gigantisch' };
const DE = { lgt: 'leichte Rüstung', med: 'mittelschwere Rüstung', hvy: 'schwere Rüstung', shl: 'Schilde', sim: 'einfache Waffen', mar: 'Kriegswaffen',
  slashing: 'Hieb', piercing: 'Stich', bludgeoning: 'Wucht', fire: 'Feuer', cold: 'Kälte', lightning: 'Blitz', thunder: 'Schall', acid: 'Säure', poison: 'Gift', necrotic: 'Nekrotisch', radiant: 'Gleißend', psychic: 'Psychisch', force: 'Energie',
  cleave: 'Spalten', graze: 'Streifen', nick: 'Kerbe', push: 'Stoßen', sap: 'Schwächen', slow: 'Verlangsamen', topple: 'Umstoßen', vex: 'Plagen',
  common: 'Gemeinsprache', dwarvish: 'Zwergisch', elvish: 'Elfisch', giant: 'Riesisch', gnomish: 'Gnomisch', goblin: 'Goblinisch', halfling: 'Halblingisch', orc: 'Orkisch',
  abyssal: 'Abyssisch', celestial: 'Celestisch', draconic: 'Drakonisch', deep: 'Tiefensprache', infernal: 'Infernalisch', primordial: 'Urtümlich', sylvan: 'Sylvanisch', undercommon: 'Gemeinsprache der Unterreiche', druidic: 'Druidisch', cant: 'Diebessprache', sign: 'Gemeinsame Zeichensprache' };
const de = (k) => DE[String(k).toLowerCase()] || k;
function fromFoundryDnd5e(a) {
  const s = a.system || {}, items = a.items || [], out = {}, notes = [];
  const byType = (t) => items.filter((i) => i.type === t);
  for (const k of SHEETS.AB) {
    const ab = (s.abilities || {})[k] || {};
    if (ab.value != null) out['ab_' + k] = String(ab.value);
    if (num(ab.proficient) >= 1) out['save_' + k] = true;
  }
  const classes = byType('class'), subs = byType('subclass');
  const level = classes.reduce((n, c) => n + num(c.system && c.system.levels), 0) || num(s.details && s.details.level) || 1;
  out.level = String(level);
  out.class = classes.map((c) => c.name + (classes.length > 1 ? ' ' + num(c.system.levels) : '')).join(' / ');
  if (subs.length) out.subclass = subs.map((x) => x.name).join(' / ');
  out.hit_dice = classes.map((c) => { const d = (c.system.hd && (c.system.hd.denomination || c.system.hd)) || c.system.hitDice || ''; return `${num(c.system.levels)}${String(d).replace(/^d/i, 'W')}`; }).join(' + ');
  const sp = byType('race')[0] || byType('species')[0]; if (sp) out.species = sp.name;
  const bg = byType('background')[0]; if (bg) out.background = bg.name;
  const det = s.details || {};
  if (det.alignment) out.alignment = det.alignment;
  if (det.xp && det.xp.value != null) out.xp = String(det.xp.value);
  const size = s.traits && s.traits.size; if (size) out.size = DND_SIZE[size] || size;
  const at = s.attributes || {};
  if (at.hp) { if (at.hp.max != null) out.hp_max = String(at.hp.max); else if (at.hp.value != null) out.hp_max = String(at.hp.value); if (at.hp.value != null) out.hp = String(at.hp.value); if (num(at.hp.temp)) out.hp_temp = String(at.hp.temp); }
  if (at.movement) { const w = at.movement.walk; if (w) out.speed = `${w} ${at.movement.units === 'm' ? 'm' : 'ft'}`; }
  if (at.init && num(at.init.bonus)) out.init_misc = String(num(at.init.bonus));
  if (at.death) { if (num(at.death.success)) out.death_ok = String(at.death.success); if (num(at.death.failure)) out.death_fail = String(at.death.failure); }
  if (at.inspiration) out.inspiration = true;
  if (at.spellcasting && SHEETS.AB.includes(at.spellcasting)) out.spell_ability = at.spellcasting;
  // Rüstungsklasse: fester Wert, sonst aus getragener Rüstung und Schild geschätzt
  const dex = mod(out.ab_dex);
  if (at.ac && at.ac.calc === 'flat' && at.ac.flat != null) out.ac = String(at.ac.flat);
  else {
    const worn = items.filter((i) => i.type === 'equipment' && i.system && i.system.equipped && i.system.armor);
    const armor = worn.find((i) => i.system.type && ['light', 'medium', 'heavy'].includes(i.system.type.value));
    const shield = worn.find((i) => i.system.type && i.system.type.value === 'shield');
    let ac = armor ? num(armor.system.armor.value) + Math.min(dex, armor.system.armor.dex == null ? 99 : num(armor.system.armor.dex)) : 10 + dex;
    if (shield) ac += num(shield.system.armor.value);
    out.ac = String(ac); notes.push('RK aus Rüstung und Schild geschätzt – Klassen-Merkmale wie „Ungepanzerte Verteidigung" bitte prüfen.');
  }
  for (const [fk, sk] of Object.entries(DND_SKILLS)) {
    const v = num(((s.skills || {})[fk] || {}).value);
    if (v >= 2) out['sk_' + sk] = '2'; else if (v >= 1) out['sk_' + sk] = '1';
  }
  const weapons = byType('weapon');
  const dmg = (w) => { const d = w.system.damage || {}; if (d.base && d.base.number) return `${d.base.number}W${d.base.denomination}${d.base.types && d.base.types.length ? ' ' + d.base.types.map(de).join('/') : ''}`; if (Array.isArray(d.parts) && d.parts[0]) return String(d.parts[0][0]).replace(/d/g, 'W') + (d.parts[0][1] ? ' ' + d.parts[0][1] : ''); return ''; };
  out.attacks = lines(weapons.map((w) => [w.name, dmg(w), w.system.mastery ? 'Meisterschaft: ' + de(w.system.mastery) : ''].filter(Boolean).join(' · ')));
  const mast = uniq(weapons.map((w) => w.system.mastery).filter(Boolean).map(de)); if (mast.length) out.weapon_mastery = mast.join(', ');
  const tr = s.traits || {};
  const profList = (p) => p ? uniq([].concat(p.value || []).map(de).concat(p.custom ? String(p.custom).split(';').map((x) => x.trim()) : [])).join(', ') : '';
  if (profList(tr.armorProf)) out.armor_training = profList(tr.armorProf);
  if (profList(tr.weaponProf)) out.weapon_prof = profList(tr.weaponProf);
  if (profList(tr.languages)) out.languages = profList(tr.languages);
  const tools = uniq(byType('tool').map((t) => t.name).concat(Object.keys(s.tools || {}))); if (tools.length) out.tools = tools.join(', ');
  const spells = byType('spell');
  out.cantrips = lines(spells.filter((x) => num(x.system.level) === 0).map((x) => x.name));
  out.spells = lines(spells.filter((x) => num(x.system.level) > 0).sort((a, b) => num(a.system.level) - num(b.system.level)).map((x) => `${num(x.system.level)}. Grad: ${x.name}`));
  const slots = []; for (let l = 1; l <= 9; l++) { const sl = (s.spells || {})['spell' + l]; const m = sl && (sl.override != null ? sl.override : sl.max != null ? sl.max : sl.value); if (num(m)) slots.push(`${l}: ${num(m)}`); }
  if (slots.length) out.slots = slots.join(' · ');
  const feats = byType('feat');
  const ftype = (f) => (f.system && f.system.type && f.system.type.value) || '';
  out.class_features = lines(feats.filter((f) => ftype(f) === 'class' || ftype(f) === 'subclass').map((f) => f.name));
  out.species_traits = lines(feats.filter((f) => ftype(f) === 'race' || ftype(f) === 'species').map((f) => f.name));
  out.feats = lines(feats.filter((f) => !['class', 'subclass', 'race', 'species', 'background'].includes(ftype(f))).map((f) => f.name));
  const origin = feats.find((f) => f.system && f.system.type && f.system.type.subtype === 'origin'); if (origin) out.origin_feat = origin.name;
  const gear = items.filter((i) => ['equipment', 'consumable', 'loot', 'container', 'backpack', 'tool', 'weapon'].includes(i.type));
  out.equipment = lines(gear.map((i) => `${i.name}${num(i.system && i.system.quantity) > 1 ? ' ×' + num(i.system.quantity) : ''}${i.system && i.system.equipped ? ' (angelegt)' : ''}`));
  const att = gear.filter((i) => i.system && (i.system.attuned || i.system.attunement === 'attuned')).map((i) => i.name); if (att.length) out.attuned = att.join(', ');
  const cur = s.currency || {}; for (const k of ['cp', 'sp', 'ep', 'gp', 'pp']) if (num(cur[k])) out[k] = String(num(cur[k]));
  out.personality = lines([det.trait && 'Wesenszüge: ' + txt(det.trait), det.ideal && 'Ideale: ' + txt(det.ideal), det.bond && 'Bindungen: ' + txt(det.bond), det.flaw && 'Makel: ' + txt(det.flaw)]);
  out.backstory = txt(det.biography && (det.biography.value || det.biography.public));
  const looks = lines([txt(det.appearance), [det.gender, det.age && det.age + ' Jahre', det.height, det.weight, det.eyes && 'Augen: ' + det.eyes, det.hair && 'Haare: ' + det.hair, det.skin && 'Haut: ' + det.skin].filter(Boolean).join(', ')]);
  return { system: 'dnd5e2024', name: a.name, sheet: out, looks, notes };
}

// ---------------------------------------------------------------- Path Companion (PF1)
const PF1_SKILLS = { 'Acrobatics': 'acrobatics', 'Appraise': 'appraise', 'Bluff': 'bluff', 'Climb': 'climb', 'Craft': 'craft', 'Diplomacy': 'diplomacy', 'Disable Device': 'disable',
  'Disguise': 'disguise', 'Escape Artist': 'escape', 'Fly': 'fly', 'Handle Animal': 'handle', 'Heal': 'heal', 'Intimidate': 'intimidate', 'Knowledge (arcana)': 'k_arcana',
  'Knowledge (dungeoneering)': 'k_dungeon', 'Knowledge (engineering)': 'k_engineering', 'Knowledge (geography)': 'k_geography', 'Knowledge (history)': 'k_history',
  'Knowledge (local)': 'k_local', 'Knowledge (nature)': 'k_nature', 'Knowledge (nobility)': 'k_nobility', 'Knowledge (planes)': 'k_planes', 'Knowledge (religion)': 'k_religion',
  'Linguistics': 'linguistics', 'Perception': 'perception', 'Perform': 'perform', 'Profession': 'profession', 'Ride': 'ride', 'Sense Motive': 'sense', 'Sleight of Hand': 'sleight',
  'Spellcraft': 'spellcraft', 'Stealth': 'stealth', 'Survival': 'survival', 'Swim': 'swim', 'Use Magic Device': 'umd' };
const PF1_SIZE = { fine: 8, diminutive: 4, tiny: 2, small: 1, medium: 0, large: -1, huge: -2, gargantuan: -4, colossal: -8 };
function fromPathCompanion(j) {
  const ci = j.characterInfo || {}, out = {}, notes = [];
  for (const k of SHEETS.AB) { const a = (j.abilities || {})[k]; if (a && a.total != null) out['ab_' + k] = String(a.total); }
  const li = ci.levelInfo || {}; const lvKeys = Object.keys(li).filter((k) => /^\d+$/.test(k)).sort((a, b) => a - b);
  const count = {}; for (const k of lvKeys) { const c = li[k].class; if (c) count[c] = (count[c] || 0) + 1; }
  out.class = Object.entries(count).map(([c, n]) => `${c} ${n}`).join(' / ');
  out.level = String(num(li.level) || lvKeys.length || 1);
  if (ci.race) out.race = ci.race.name || ci.race.race || '';
  if (ci.alignment) out.alignment = ci.alignment;
  if (ci.deity && ci.deity.name) out.deity = ci.deity.name;
  const size = (ci.size && (ci.size.total || ci.size.baseSize)) || (ci.race && ci.race.size) || '';
  if (size) { out.size = size[0].toUpperCase() + size.slice(1); const sm = PF1_SIZE[String(size).toLowerCase()]; if (sm) out.size_mod = String(sm); }
  if (ci.favoredClass) out.favored_class = Object.keys(ci.favoredClass).join(', ');
  const def = j.defense || {}, off = j.offense || {};
  if (def.hp) { if (def.hp.total != null) out.hp_max = String(def.hp.total); if (def.hp.current != null) out.hp = String(def.hp.current); }
  if (off.bab != null) out.bab = String(off.bab);
  if (off.speed && off.speed.base) out.speed = `${off.speed.baseArmorTotal || off.speed.base} ft`;
  const dexM = mod(out.ab_dex), conM = mod(out.ab_con), wisM = mod(out.ab_wis), strM = mod(out.ab_str);
  if (off.initiative && off.initiative.total != null && off.initiative.total - dexM) out.init_misc = String(off.initiative.total - dexM);
  const ac = def.ac || {};
  if (ac.armorACBonus) out.ac_armor = String(ac.armorACBonus);
  if (ac.shieldACBonus) out.ac_shield = String(ac.shieldACBonus);
  if (ac.maxDexBonus != null && ac.maxDexBonus < 50 && (ac.armorACBonus || ac.shieldACBonus)) out.max_dex = String(ac.maxDexBonus);
  if (ac.ACPenalty) out.acp = String(ac.ACPenalty);
  if (ac.total != null) { const part = SHEETS.compute('pf1e', out).ac; const diff = ac.total - part; if (diff) out.ac_misc = String(diff); }
  const sv = def.saves || {};
  for (const [k, am] of [['fort', conM], ['ref', dexM], ['will', wisM]]) {
    const s = sv[k === 'ref' ? 'reflex' : k]; if (!s) continue;
    out[k + '_base'] = String(num(s.base)); const misc = num(s.total) - num(s.base) - am; if (misc) out[k + '_misc'] = String(misc);
  }
  if (def.dr && def.dr.total && Object.keys(def.dr.total).length) out.dr = Object.entries(def.dr.total).map(([k, v]) => `${v}/${k}`).join(', ');
  for (const [name, sk] of Object.entries(j.skills || {})) {
    const base = sk.baseName || name.replace(/\d+$/, ''); const key = PF1_SKILLS[base] || PF1_SKILLS[name]; if (!key || out['sk_' + key]) continue;
    const ranks = num(sk.ranks); if (ranks) out['sk_' + key] = String(ranks);
    if (sk.classSkill) out['cs_' + key] = true;
  }
  // sonstige Boni so setzen, dass die Summe genau Path Companions Wert trifft
  const calc = SHEETS.compute('pf1e', out);
  for (const [name, sk] of Object.entries(j.skills || {})) {
    const base = sk.baseName || name.replace(/\d+$/, ''); const key = PF1_SKILLS[base] || PF1_SKILLS[name]; if (!key || sk.total == null) continue;
    const have = calc.skill[key]; if (have == null) continue;
    const diff = num(sk.total) - have; if (diff && !out['skm_' + key]) out['skm_' + key] = String(diff);
  }
  const atk = (off.attacks && off.attacks.attacks) || [];
  const eq = j.equipment || {};
  out.attacks = lines((eq.weapons || []).map((w) => { const a = atk.find((x) => x.name === w.name); const db = Math.floor(a ? num(a.damageBonus) : strM);
    return [w.name, a ? SHEETS.sign(num(a.attackBonus)) : '', w.damage ? w.damage + (db ? SHEETS.sign(db) : '') : '', w.critical, w.range ? w.range + ' ft' : ''].filter(Boolean).join(' · '); }));
  const spellBlocks = Object.values(j.spells || {});
  if (spellBlocks.length) {
    const sp = spellBlocks[0];
    if (SHEETS.AB.includes(sp.ability)) out.spell_ability = sp.ability;
    if (sp.casterLevel) out.caster_level = String(sp.casterLevel);
    const last = lvKeys.length ? li[lvKeys[lvKeys.length - 1]] : null;
    const spd = last && Array.isArray(last.SpellsPerDay) ? last.SpellsPerDay : [];
    if (spd.length) out.spells_per_day = spd.map((n, i) => `${i}: ${n}`).join(' · ');
    const nm = (x) => (typeof x === 'string' ? x : x && x.name) || '';
    out.spells = lines(spellBlocks.map((b) => {
      const rows = [];
      for (const [l, arr] of Object.entries(b.preparedSpells || {})) if (arr && arr.length) rows.push(`Vorbereitet ${l}. Grad: ${uniq(arr.map(nm)).join(', ')}`);
      for (const [l, arr] of Object.entries(b.knownSpells || {})) if (arr && arr.length) rows.push(`Bekannt ${l}. Grad: ${uniq(arr.map(nm)).join(', ')}`);
      return (spellBlocks.length > 1 ? b.className + ':\n' : '') + rows.join('\n');
    }));
  }
  const feats = [], special = [];
  for (const k of lvKeys) { for (const f of li[k].Feats || []) feats.push(f.name); for (const f of li[k]['Class Features'] || []) if (!f.hidden) special.push(f.name); }
  for (const f of (ci.race && ci.race.features) || []) special.push(f.name);
  out.feats = lines(uniq(feats)); out.special = lines(uniq(special));
  out.traits = lines((ci.traits || []).map((t) => t.name + (t.type ? ` (${t.type})` : '')));
  out.equipment = lines([...(eq.weapons || []).map((w) => w.name), ...(eq.armor || []).map((a) => a.name + (a.equipped === 'equipped' ? ' (angelegt)' : '')),
    ...(eq.gear || []).map((g) => `${g.value || g.name}${num(g.count) > 1 ? ' ×' + num(g.count) : ''}`)]);
  for (const [k, f] of [['pp', 'platinum'], ['gp', 'gold'], ['sp', 'silver'], ['cp', 'copper']]) if (num(eq[f])) out[k] = String(num(eq[f]));
  if (ci.languages && ci.languages.length) out.languages = ci.languages.join(', ');
  const looks = lines([ci.gender, ci.age && 'Alter: ' + ci.age, ci.height && 'Größe: ' + ci.height, ci.weight && 'Gewicht: ' + ci.weight, ci.hair && 'Haare: ' + ci.hair, ci.eyes && 'Augen: ' + ci.eyes, txt(ci.appearance || ci.description)]);
  return { system: 'pf1e', name: ci.characterName || j.name, sheet: out, looks, notes };
}

// ---------------------------------------------------------------- Pathbuilder 2e
const PF2_SKILLS = ['acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery'];
const RANK = (n) => ({ 0: 'U', 2: 'T', 4: 'E', 6: 'M', 8: 'L' })[num(n)] || 'U';
const PF2_SIZE = { 0: 'Winzig', 1: 'Klein', 2: 'Mittelgroß', 3: 'Groß', 4: 'Riesig', 5: 'Gigantisch' };
function fromPathbuilder(j) {
  const b = j.build || j, out = {}, notes = [];
  const abil = b.abilities || {};
  const vals = SHEETS.AB.map((k) => num(abil[k]));
  const asScores = vals.some((v) => v > 7);                  // ältere Exporte: Attributswerte (z. B. 18), neuere: Modifikatoren
  for (const k of SHEETS.AB) out['ab_' + k] = String(asScores ? mod(abil[k]) : num(abil[k]));
  for (const [k, v] of [['ancestry', b.ancestry], ['heritage', b.heritage], ['background', b.background], ['class', b.class + (b.dualClass ? ' / ' + b.dualClass : '')], ['deity', b.deity]]) if (v && v !== 'Not set') out[k] = String(v);
  out.level = String(num(b.level) || 1);
  if (SHEETS.AB.includes(b.keyability)) out.key_ability = b.keyability;
  if (b.sizeName || b.size != null) out.size = b.sizeName || PF2_SIZE[b.size] || String(b.size);
  const at = b.attributes || {}; const lvl = num(b.level) || 1;
  const con = Number(out.ab_con);
  const hp = num(at.ancestryhp) + num(at.bonushp) + (num(at.classhp) + num(at.bonushpPerLevel) + con) * lvl; if (hp) out.hp_max = String(hp);
  if (at.speed) out.speed = `${num(at.speed) + num(at.speedBonus)} ft`;
  const pr = b.proficiencies || {};
  out.perception_rank = RANK(pr.perception); out.class_dc_rank = RANK(pr.classDC);
  out.fort_rank = RANK(pr.fortitude); out.ref_rank = RANK(pr.reflex); out.will_rank = RANK(pr.will);
  for (const s of PF2_SKILLS) if (num(pr[s])) out['sk_' + s] = RANK(pr[s]);
  (b.lores || []).slice(0, 2).forEach(([name, p], i) => { out[`lore${i + 1}_name`] = name; if (num(p)) out[`sk_lore${i + 1}`] = RANK(p); });
  if ((b.lores || []).length > 2) notes.push('Mehr als zwei Wissensfertigkeiten – die weiteren stehen in den Notizen.');
  const worn = (b.armor || []).find((a) => a.worn) || null;
  out.armor_rank = RANK(worn ? pr[String(worn.prof || 'unarmored').toLowerCase()] : pr.unarmored);
  const act = b.acTotal || {};
  if (act.acTotal) { const part = SHEETS.compute('pf2e', out).ac; const item = num(act.acTotal) - num(act.shieldBonus) - part; if (item) out.ac_item = String(item); }
  if (act.shieldBonus) out.shield = `+${act.shieldBonus} RK (Schild)`;
  out.weapon_ranks = [['simple', 'einfach'], ['martial', 'Kriegswaffen'], ['advanced', 'fortgeschritten'], ['unarmed', 'waffenlos']].filter(([k]) => num(pr[k])).map(([k, l]) => `${l}: ${RANK(pr[k])}`).join(', ');
  out.strikes = lines((b.weapons || []).map((w) => [w.display || w.name, w.attack != null ? SHEETS.sign(num(w.attack)) : '', w.die ? `${w.die.replace(/^d/, '1W').replace(/(\d)d/, '$1W')}${num(w.damageBonus) ? SHEETS.sign(num(w.damageBonus)) : ''}${w.damageType ? ' ' + w.damageType : ''}` : ''].filter(Boolean).join(' · ')));
  const sc = (b.spellCasters || [])[0];
  if (sc) {
    if (sc.magicTradition) out.spell_tradition = sc.magicTradition;
    if (SHEETS.AB.includes(sc.ability)) out.spell_ability = sc.ability;
    if (num(sc.proficiency)) out.spell_rank = RANK(sc.proficiency);
    if (Array.isArray(sc.perDay)) out.slots = sc.perDay.map((n, i) => (i && num(n) ? `${i}: ${n}` : '')).filter(Boolean).join(' · ');
    const all = b.spellCasters.flatMap((c) => (c.spells || []).map((s) => ({ c: c.name, l: num(s.spellLevel), list: s.list || [] })));
    out.cantrips = lines(uniq(all.filter((x) => x.l === 0).flatMap((x) => x.list)));
    out.spells = lines(all.filter((x) => x.l > 0).map((x) => `${x.l}. Rang: ${x.list.join(', ')}`));
  }
  const focus = []; for (const [trad, byAb] of Object.entries(b.focus || {})) for (const [ab, f] of Object.entries(byAb || {})) { const names = [].concat(f.focusCantrips || [], f.focusSpells || []); if (names.length) focus.push(`${trad} (${ab}): ${names.join(', ')}`); }
  if (focus.length || b.focusPoints) out.focus = lines([...focus, b.focusPoints ? `Fokuspunkte: ${b.focusPoints}` : '']);
  const feats = b.feats || []; const ft = (f) => String(f[2] || '').toLowerCase();
  const fname = (f) => `${f[0]}${f[1] ? ' (' + f[1] + ')' : ''}${f[3] ? ' – Stufe ' + f[3] : ''}`;
  out.ancestry_feats = lines(feats.filter((f) => /ancestry|heritage/.test(ft(f))).map(fname));
  out.class_feats = lines([...feats.filter((f) => /class|archetype/.test(ft(f))).map(fname), ...(b.specials || []).map((s) => 'Merkmal: ' + s)]);
  out.skill_feats = lines(feats.filter((f) => /skill/.test(ft(f))).map(fname));
  out.general_feats = lines(feats.filter((f) => !/ancestry|heritage|class|archetype|skill/.test(ft(f))).map(fname));
  out.equipment = lines([...(b.weapons || []).map((w) => w.display || w.name), ...(b.armor || []).map((a) => (a.display || a.name) + (a.worn ? ' (angelegt)' : '')),
    ...(b.equipment || []).map((e) => Array.isArray(e) ? `${e[0]}${num(e[1]) > 1 ? ' ×' + num(e[1]) : ''}` : String(e.name || e))]);
  const m = b.money || {}; for (const k of ['cp', 'sp', 'gp', 'pp']) if (num(m[k])) out[k] = String(num(m[k]));
  if (b.languages && b.languages.length) out.languages = b.languages.filter((l) => l && l !== 'None selected').join(', ');
  out.notes = lines([(b.lores || []).length > 2 ? 'Weitere Wissensfertigkeiten: ' + b.lores.slice(2).map(([n, p]) => `${n} (${RANK(p)})`).join(', ') : '', b.alignment ? 'Gesinnung: ' + b.alignment : '']);
  const looks = [b.gender && b.gender !== 'Not set' ? b.gender : '', b.age && b.age !== 'Not set' ? 'Alter: ' + b.age : ''].filter(Boolean).join(', ');
  return { system: 'pf2e', name: b.name, sheet: out, looks, notes };
}

const SOURCES = { 'foundry-dnd5e': 'Foundry VTT (dnd5e)', pathcompanion: 'Path Companion', pathbuilder: 'Pathbuilder 2e' };
function importCharacter(j) {
  const kind = detect(j);
  if (!kind) throw new Error('Das Format kenne ich nicht. Erkannt werden: Foundry-VTT-Export eines dnd5e-Charakters („Daten exportieren"), Path-Companion-JSON (PF1) und Pathbuilder-2e-JSON („Export JSON").');
  if (kind === 'foundry-other') throw new Error('Das ist ein Foundry-Charakter aus einem anderen System als dnd5e. Für Pathfinder 1e nimm bitte den Path-Companion-Export, für Pathfinder 2e den Pathbuilder-Export.');
  const r = kind === 'foundry-dnd5e' ? fromFoundryDnd5e(j) : kind === 'pathcompanion' ? fromPathCompanion(j) : fromPathbuilder(j);
  for (const [k, v] of Object.entries(r.sheet)) if (v === '' || v == null) delete r.sheet[k];
  r.name = String(r.name || 'Importierter Charakter').trim().slice(0, 40);
  r.source = SOURCES[kind];
  return r;
}
module.exports = { importCharacter, detect };
