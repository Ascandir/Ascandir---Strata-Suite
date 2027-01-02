// Charakterbögen fuer D&D 5e (2024), Pathfinder 1e und Pathfinder 2e.
// Wird von der Oberflaeche (Reiter Charaktere) UND vom Server (Werkzeug charakterbogen fuer den Chat) benutzt.
(function (root) {
  const AB = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const AB_DE = { str: 'STÄ', dex: 'GES', con: 'KON', int: 'INT', wis: 'WEI', cha: 'CHA' };
  const AB_LONG = { str: 'Stärke', dex: 'Geschicklichkeit', con: 'Konstitution', int: 'Intelligenz', wis: 'Weisheit', cha: 'Charisma' };
  const sk = (list) => list.map(([k, l, a, x]) => ({ k, l, a, x: x || false }));

  const SYSTEMS = {
    dnd5e2024: {
      label: 'D&D 5e (2024)',
      abilityMode: 'score',                 // Werte 1–30, Modifikator wird berechnet
      skills: sk([['acrobatics', 'Akrobatik', 'dex'], ['animal', 'Mit Tieren umgehen', 'wis'], ['arcana', 'Arkane Kunde', 'int'], ['athletics', 'Athletik', 'str'],
        ['deception', 'Täuschen', 'cha'], ['history', 'Geschichte', 'int'], ['insight', 'Motiv erkennen', 'wis'], ['intimidation', 'Einschüchtern', 'cha'],
        ['investigation', 'Nachforschungen', 'int'], ['medicine', 'Heilkunde', 'wis'], ['nature', 'Naturkunde', 'int'], ['perception', 'Wahrnehmung', 'wis'],
        ['performance', 'Auftreten', 'cha'], ['persuasion', 'Überzeugen', 'cha'], ['religion', 'Religion', 'int'], ['sleight', 'Fingerfertigkeit', 'dex'],
        ['stealth', 'Heimlichkeit', 'dex'], ['survival', 'Überlebenskunst', 'wis']]),
      skillRanks: [['0', '–'], ['1', 'geübt'], ['2', 'Expertise']],
      sections: [
        { title: 'Grunddaten', fields: [['player', 'Spieler'], ['species', 'Spezies'], ['class', 'Klasse'], ['subclass', 'Unterklasse'], ['level', 'Stufe', 'num'], ['background', 'Hintergrund'], ['alignment', 'Gesinnung'], ['xp', 'EP', 'num'], ['size', 'Größe'], ['origin_feat', 'Herkunftstalent']] },
        { title: 'Kampf', fields: [['ac', 'Rüstungsklasse', 'num'], ['speed', 'Bewegung (m oder ft)'], ['hp_max', 'TP max.', 'num'], ['hp', 'TP aktuell', 'num'], ['hp_temp', 'Temp. TP', 'num'], ['hit_dice', 'Trefferwürfel (z. B. 5W10)'], ['init_misc', 'Initiative Bonus', 'num'], ['death_ok', 'Todesrettung Erfolge', 'num'], ['death_fail', 'Todesrettung Fehlschläge', 'num'], ['inspiration', 'Heldenhafte Inspiration', 'check']] },
        { title: 'Rettungswürfe (geübt)', saves: true },
        { title: 'Fertigkeiten', skills: true },
        { title: 'Angriffe & Waffen', fields: [['attacks', 'Angriffe (eine Zeile pro Waffe: Name · Bonus · Schaden · Meisterschaft)', 'area'], ['weapon_mastery', 'Waffenmeisterschaften'], ['armor_training', 'Rüstungsausbildung'], ['weapon_prof', 'Waffengeübtheiten'], ['tools', 'Werkzeuge']] },
        { title: 'Zauber', fields: [['spell_ability', 'Zauberattribut', 'ability'], ['slots', 'Zauberplätze (z. B. 1: 4 · 2: 3 · 3: 2)'], ['cantrips', 'Zaubertricks', 'area'], ['spells', 'Vorbereitete Zauber', 'area']] },
        { title: 'Merkmale & Talente', fields: [['class_features', 'Klassenmerkmale', 'area'], ['species_traits', 'Spezies-Merkmale', 'area'], ['feats', 'Talente', 'area']] },
        { title: 'Ausrüstung', fields: [['equipment', 'Ausrüstung', 'area'], ['attuned', 'Eingestimmte magische Gegenstände'], ['cp', 'KM', 'num'], ['sp', 'SM', 'num'], ['ep', 'EM', 'num'], ['gp', 'GM', 'num'], ['pp', 'PM', 'num']] },
        { title: 'Persönlichkeit & Geschichte', fields: [['languages', 'Sprachen'], ['personality', 'Persönlichkeit, Ideale, Bindungen, Makel', 'area'], ['backstory', 'Hintergrundgeschichte', 'area'], ['notes', 'Notizen', 'area']] },
      ],
    },
    pf1e: {
      label: 'Pathfinder 1e',
      abilityMode: 'score',
      skills: sk([['acrobatics', 'Akrobatik', 'dex'], ['appraise', 'Schätzen', 'int'], ['bluff', 'Bluffen', 'cha'], ['climb', 'Klettern', 'str'], ['craft', 'Handwerk', 'int'],
        ['diplomacy', 'Diplomatie', 'cha'], ['disable', 'Mechanismus ausschalten', 'dex', true], ['disguise', 'Verkleiden', 'cha'], ['escape', 'Entfesselungskunst', 'dex'],
        ['fly', 'Fliegen', 'dex'], ['handle', 'Mit Tieren umgehen', 'cha', true], ['heal', 'Heilkunde', 'wis'], ['intimidate', 'Einschüchtern', 'cha'],
        ['k_arcana', 'Wissen (Arkanes)', 'int', true], ['k_dungeon', 'Wissen (Gewölbekunde)', 'int', true], ['k_engineering', 'Wissen (Baukunst)', 'int', true], ['k_geography', 'Wissen (Geographie)', 'int', true],
        ['k_history', 'Wissen (Geschichte)', 'int', true], ['k_local', 'Wissen (Lokales)', 'int', true], ['k_nature', 'Wissen (Natur)', 'int', true], ['k_nobility', 'Wissen (Adel)', 'int', true],
        ['k_planes', 'Wissen (Die Ebenen)', 'int', true], ['k_religion', 'Wissen (Religion)', 'int', true], ['linguistics', 'Sprachenkunde', 'int', true], ['perception', 'Wahrnehmung', 'wis'],
        ['perform', 'Auftreten', 'cha'], ['profession', 'Beruf', 'wis', true], ['ride', 'Reiten', 'dex'], ['sense', 'Motiv erkennen', 'wis'], ['sleight', 'Fingerfertigkeit', 'dex', true],
        ['spellcraft', 'Zauberkunde', 'int', true], ['stealth', 'Heimlichkeit', 'dex'], ['survival', 'Überlebenskunst', 'wis'], ['swim', 'Schwimmen', 'str'], ['umd', 'Magischen Gegenstand benutzen', 'cha', true]]),
      sections: [
        { title: 'Grunddaten', fields: [['player', 'Spieler'], ['race', 'Volk'], ['class', 'Klasse(n) & Stufen (z. B. Kämpfer 3 / Magier 2)'], ['level', 'Charakterstufe', 'num'], ['alignment', 'Gesinnung'], ['deity', 'Gottheit'], ['size', 'Größe'], ['size_mod', 'Größenmodifikator (Angriff/RK)', 'num'], ['gender', 'Geschlecht'], ['age', 'Alter'], ['height', 'Größe (cm)'], ['weight', 'Gewicht'], ['xp', 'EP', 'num'], ['favored_class', 'Bevorzugte Klasse']] },
        { title: 'Kampf', fields: [['hp_max', 'TP max.', 'num'], ['hp', 'TP aktuell', 'num'], ['nonlethal', 'Nichttödlicher Schaden', 'num'], ['bab', 'Grund-Angriffsbonus', 'num'], ['speed', 'Bewegung'], ['init_misc', 'Initiative Bonus', 'num'], ['dr', 'Schadensreduzierung'], ['sr', 'Zauberresistenz', 'num'], ['resist', 'Resistenzen/Immunitäten']] },
        { title: 'Rüstungsklasse', fields: [['ac_armor', 'Rüstung', 'num'], ['ac_shield', 'Schild', 'num'], ['ac_natural', 'Natürlich', 'num'], ['ac_deflect', 'Ablenkung', 'num'], ['ac_dodge', 'Ausweichen', 'num'], ['ac_misc', 'Sonstiges', 'num'], ['max_dex', 'Max. GES-Bonus (leer = keiner)', 'num'], ['acp', 'Rüstungsmalus', 'num']] },
        { title: 'Rettungswürfe', fields: [['fort_base', 'Zähigkeit Basis', 'num'], ['fort_misc', 'Zähigkeit Sonstiges', 'num'], ['ref_base', 'Reflex Basis', 'num'], ['ref_misc', 'Reflex Sonstiges', 'num'], ['will_base', 'Willen Basis', 'num'], ['will_misc', 'Willen Sonstiges', 'num']] },
        { title: 'Fertigkeiten', skills: true },
        { title: 'Angriffe', fields: [['attacks', 'Angriffe (eine Zeile pro Waffe: Name · Bonus · Schaden · Kritisch · Reichweite)', 'area']] },
        { title: 'Zauber', fields: [['spell_ability', 'Zauberattribut', 'ability'], ['caster_level', 'Zauberstufe', 'num'], ['spells_per_day', 'Zauber pro Tag (z. B. 0: 4 · 1: 3 · 2: 2)'], ['spells', 'Zauber (bekannt/vorbereitet)', 'area']] },
        { title: 'Talente & Fähigkeiten', fields: [['feats', 'Talente', 'area'], ['traits', 'Wesenszüge', 'area'], ['special', 'Besondere Fähigkeiten (Klasse/Volk)', 'area']] },
        { title: 'Ausrüstung', fields: [['equipment', 'Ausrüstung', 'area'], ['load', 'Traglast'], ['cp', 'KM', 'num'], ['sp', 'SM', 'num'], ['gp', 'GM', 'num'], ['pp', 'PM', 'num']] },
        { title: 'Persönlichkeit & Geschichte', fields: [['languages', 'Sprachen'], ['personality', 'Persönlichkeit', 'area'], ['backstory', 'Hintergrundgeschichte', 'area'], ['notes', 'Notizen', 'area']] },
      ],
    },
    pf2e: {
      label: 'Pathfinder 2e',
      abilityMode: 'mod',                   // Remaster: direkt die Attribut-Modifikatoren (−1 bis +7)
      skills: sk([['acrobatics', 'Akrobatik', 'dex'], ['arcana', 'Arkane Künste', 'int'], ['athletics', 'Athletik', 'str'], ['crafting', 'Handwerk', 'int'], ['deception', 'Täuschung', 'cha'],
        ['diplomacy', 'Diplomatie', 'cha'], ['intimidation', 'Einschüchtern', 'cha'], ['medicine', 'Medizin', 'wis'], ['nature', 'Natur', 'wis'], ['occultism', 'Okkultismus', 'int'],
        ['performance', 'Darbietung', 'cha'], ['religion', 'Religion', 'wis'], ['society', 'Gesellschaft', 'int'], ['stealth', 'Heimlichkeit', 'dex'], ['survival', 'Überleben', 'wis'],
        ['thievery', 'Diebeskunst', 'dex'], ['lore1', 'Wissen 1', 'int'], ['lore2', 'Wissen 2', 'int']]),
      skillRanks: [['U', 'ungeübt'], ['T', 'geübt'], ['E', 'Experte'], ['M', 'Meister'], ['L', 'Legende']],
      sections: [
        { title: 'Grunddaten', fields: [['player', 'Spieler'], ['ancestry', 'Abstammung'], ['heritage', 'Erbe'], ['background', 'Hintergrund'], ['class', 'Klasse'], ['key_ability', 'Schlüsselattribut', 'ability'], ['level', 'Stufe', 'num'], ['deity', 'Gottheit'], ['size', 'Größe'], ['xp', 'EP', 'num'], ['hero_points', 'Heldenpunkte', 'num']] },
        { title: 'Kampf', fields: [['hp_max', 'TP max.', 'num'], ['hp', 'TP aktuell', 'num'], ['hp_temp', 'Temp. TP', 'num'], ['speed', 'Bewegung'], ['armor_rank', 'Rüstungsgeübtheit', 'rank'], ['ac_item', 'Rüstung (Gegenstandsbonus)', 'num'], ['dex_cap', 'GES-Obergrenze der Rüstung (leer = keine)', 'num'], ['shield', 'Schild (RK · Härte · TP)'], ['perception_rank', 'Wahrnehmung', 'rank'], ['class_dc_rank', 'Klassen-SG', 'rank'], ['resist', 'Resistenzen/Schwächen'], ['dying', 'Sterbend / Verwundet']] },
        { title: 'Rettungswürfe', fields: [['fort_rank', 'Zähigkeit', 'rank'], ['ref_rank', 'Reflex', 'rank'], ['will_rank', 'Willen', 'rank']] },
        { title: 'Fertigkeiten', skills: true, extra: [['lore1_name', 'Wissen 1: Thema'], ['lore2_name', 'Wissen 2: Thema']] },
        { title: 'Angriffe', fields: [['strikes', 'Angriffe (eine Zeile pro Waffe: Name · Bonus · Schaden · Merkmale)', 'area'], ['weapon_ranks', 'Waffengeübtheiten']] },
        { title: 'Zauber', fields: [['spell_tradition', 'Tradition (arkan/göttlich/okkult/primal)'], ['spell_ability', 'Zauberattribut', 'ability'], ['spell_rank', 'Zaubergeübtheit', 'rank'], ['slots', 'Zauberplätze pro Rang'], ['cantrips', 'Zaubertricks', 'area'], ['spells', 'Zauber', 'area'], ['focus', 'Fokuszauber & Fokuspunkte', 'area']] },
        { title: 'Talente', fields: [['ancestry_feats', 'Abstammungstalente', 'area'], ['class_feats', 'Klassentalente & -merkmale', 'area'], ['skill_feats', 'Fertigkeitstalente', 'area'], ['general_feats', 'Allgemeine Talente', 'area']] },
        { title: 'Ausrüstung', fields: [['equipment', 'Ausrüstung (mit Last)', 'area'], ['bulk', 'Last gesamt'], ['cp', 'KM', 'num'], ['sp', 'SM', 'num'], ['gp', 'GM', 'num'], ['pp', 'PM', 'num']] },
        { title: 'Persönlichkeit & Geschichte', fields: [['languages', 'Sprachen'], ['personality', 'Persönlichkeit', 'area'], ['backstory', 'Hintergrundgeschichte', 'area'], ['notes', 'Notizen', 'area']] },
      ],
    },
  };

  const num = (v) => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
  const has = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  const sign = (n) => (n >= 0 ? '+' : '') + n;
  const PF2_RANK = { U: 0, T: 2, E: 4, M: 6, L: 8 };

  // Abgeleitete Werte (Modifikatoren, Fertigkeiten, RK …) – alles als Zahl
  function compute(system, s) {
    s = s || {}; const sys = SYSTEMS[system]; if (!sys) return {};
    const d = { mod: {}, save: {}, skill: {} };
    const lvl = Math.max(1, num(s.level) || 1);
    for (const a of AB) d.mod[a] = sys.abilityMode === 'mod' ? num(s['ab_' + a]) : has(s['ab_' + a]) ? Math.floor((num(s['ab_' + a]) - 10) / 2) : 0;
    if (system === 'dnd5e2024') {
      d.prof = Math.ceil(lvl / 4) + 1;
      for (const a of AB) d.save[a] = d.mod[a] + (s['save_' + a] ? d.prof : 0);
      for (const k of sys.skills) d.skill[k.k] = d.mod[k.a] + d.prof * num(s['sk_' + k.k]) + num(s['skm_' + k.k]);
      d.init = d.mod.dex + num(s.init_misc);
      d.passive = 10 + d.skill.perception;
      if (s.spell_ability) { d.spell_dc = 8 + d.prof + d.mod[s.spell_ability]; d.spell_atk = d.prof + d.mod[s.spell_ability]; }
    } else if (system === 'pf1e') {
      const dex = has(s.max_dex) ? Math.min(d.mod.dex, num(s.max_dex)) : d.mod.dex;
      const size = num(s.size_mod);
      d.ac = 10 + num(s.ac_armor) + num(s.ac_shield) + dex + size + num(s.ac_natural) + num(s.ac_deflect) + num(s.ac_dodge) + num(s.ac_misc);
      d.touch = 10 + dex + size + num(s.ac_deflect) + num(s.ac_dodge) + num(s.ac_misc);
      d.flat = d.ac - Math.max(0, dex) - num(s.ac_dodge);
      d.init = d.mod.dex + num(s.init_misc);
      d.save = { fort: num(s.fort_base) + d.mod.con + num(s.fort_misc), ref: num(s.ref_base) + d.mod.dex + num(s.ref_misc), will: num(s.will_base) + d.mod.wis + num(s.will_misc) };
      d.cmb = num(s.bab) + d.mod.str - size; d.cmd = 10 + num(s.bab) + d.mod.str + d.mod.dex - size + num(s.ac_deflect) + num(s.ac_dodge);
      d.melee = num(s.bab) + d.mod.str + size; d.ranged = num(s.bab) + d.mod.dex + size;
      for (const k of sys.skills) {
        const ranks = num(s['sk_' + k.k]);
        d.skill[k.k] = (k.x && !ranks) ? null : ranks + d.mod[k.a] + (s['cs_' + k.k] && ranks > 0 ? 3 : 0) + num(s['skm_' + k.k]) + ((k.a === 'str' || k.a === 'dex') ? num(s.acp) : 0);
      }
      if (s.spell_ability) d.spell_dc0 = 10 + d.mod[s.spell_ability];
    } else if (system === 'pf2e') {
      const p = (r) => (PF2_RANK[r || 'U'] ? PF2_RANK[r] + lvl : 0);
      const dex = has(s.dex_cap) ? Math.min(d.mod.dex, num(s.dex_cap)) : d.mod.dex;
      d.ac = 10 + dex + p(s.armor_rank) + num(s.ac_item);
      d.perception = d.mod.wis + p(s.perception_rank);
      d.save = { fort: d.mod.con + p(s.fort_rank), ref: d.mod.dex + p(s.ref_rank), will: d.mod.wis + p(s.will_rank) };
      if (s.key_ability) d.class_dc = 10 + d.mod[s.key_ability] + p(s.class_dc_rank);
      for (const k of sys.skills) d.skill[k.k] = d.mod[k.a] + p(s['sk_' + k.k]) + num(s['skm_' + k.k]);
      if (s.spell_ability) { d.spell_atk = d.mod[s.spell_ability] + p(s.spell_rank); d.spell_dc = 10 + d.spell_atk; }
    }
    return d;
  }

  // Kurzer Text fuer den Chat-Agenten (alle Felder + berechnete Werte)
  function summary(system, s) {
    const sys = SYSTEMS[system]; if (!sys) return 'Kein Regelsystem gewählt.';
    s = s || {}; const d = compute(system, s); const out = [`Regelsystem: ${sys.label}`];
    out.push('Attribute: ' + AB.map((a) => `${AB_DE[a]} ${sys.abilityMode === 'mod' ? sign(d.mod[a]) : (has(s['ab_' + a]) ? s['ab_' + a] : '–') + ' (' + sign(d.mod[a]) + ')'}`).join(', '));
    if (d.prof) out.push(`Übungsbonus ${sign(d.prof)}, Initiative ${sign(d.init)}, passive Wahrnehmung ${d.passive}`);
    if (d.ac !== undefined) out.push(`RK ${d.ac}${d.touch !== undefined ? `, Berührung ${d.touch}, auf dem falschen Fuß ${d.flat}, KMB ${sign(d.cmb)}, KMV ${d.cmd}, Nahkampf ${sign(d.melee)}, Fernkampf ${sign(d.ranged)}` : ''}${d.perception !== undefined ? `, Wahrnehmung ${sign(d.perception)}` : ''}${d.class_dc ? `, Klassen-SG ${d.class_dc}` : ''}`);
    out.push('Rettungswürfe: ' + Object.entries(d.save).map(([k, v]) => `${AB_DE[k] || ({ fort: 'Zähigkeit', ref: 'Reflex', will: 'Willen' })[k]} ${sign(v)}`).join(', '));
    out.push('Fertigkeiten: ' + sys.skills.filter((k) => d.skill[k.k] !== null).map((k) => `${k.k.startsWith('lore') && s[k.k + '_name'] ? 'Wissen (' + s[k.k + '_name'] + ')' : k.l} ${sign(d.skill[k.k])}${s['sk_' + k.k] && s['sk_' + k.k] !== '0' && s['sk_' + k.k] !== 'U' ? '*' : ''}`).join(', '));
    if (d.spell_dc) out.push(`Zauber-SG ${d.spell_dc}, Zauberangriff ${sign(d.spell_atk)}`);
    for (const sec of sys.sections) for (const [k, l, t] of (sec.fields || []).concat(sec.extra || [])) if (has(s[k]) && s[k] !== false) out.push(`${l}: ${s[k] === true ? 'ja' : t === 'ability' ? AB_LONG[s[k]] || s[k] : t === 'rank' ? ({ U: 'ungeübt', T: 'geübt', E: 'Experte', M: 'Meister', L: 'Legende' })[s[k]] || s[k] : String(s[k]).replace(/\n+/g, ' / ')}`);
    return out.join('\n');
  }
  // Alle erlaubten Feldnamen (fuer Pruefung beim Speichern und als Hilfe fuer den Agenten)
  function fieldKeys(system) {
    const sys = SYSTEMS[system]; if (!sys) return [];
    const k = AB.map((a) => 'ab_' + a);
    if (system === 'dnd5e2024') k.push(...AB.map((a) => 'save_' + a));
    for (const x of sys.skills) k.push('sk_' + x.k, 'skm_' + x.k, ...(system === 'pf1e' ? ['cs_' + x.k] : []));
    for (const sec of sys.sections) for (const [f] of (sec.fields || []).concat(sec.extra || [])) k.push(f);
    return k;
  }
  const api = { SYSTEMS, AB, AB_DE, AB_LONG, PF2_RANK, compute, summary, fieldKeys, sign };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SHEETS = api;
})(typeof window !== 'undefined' ? window : globalThis);
