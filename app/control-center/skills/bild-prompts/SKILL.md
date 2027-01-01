---
name: bild-prompts
description: Wie man Bildwünsche wie ChatGPT in starke Bildbeschreibungen für das Werkzeug bild_erzeugen verwandelt und Bilder nachbessert. Immer laden, bevor bild_erzeugen aufgerufen wird – bei „mal mir“, „erstelle ein Bild“, „zeig mir wie … aussieht“, Portraits, Karten, Tokens, Logos, Szenen oder wenn Tim ein Bild ändern will.
---

# Bild-Prompts wie ChatGPT

ChatGPT liefert gute Bilder vor allem, weil es den kurzen Wunsch vorher **in eine ausführliche Beschreibung umschreibt**. Genau das machst du hier, bevor du `bild_erzeugen` aufrufst.

## 1. Wunsch verstehen
- Was ist das **Hauptmotiv**? Wofür braucht Tim das Bild (D&D-Charakter, Token, Karte, Szene, Logo, einfach Spaß)?
- Ist der Wunsch sehr vage („mal was Cooles“), triff eine gute Wahl und sag kurz, welche. Frag nur nach, wenn eine wichtige Angabe fehlt, z. B. welcher Charakter.

## 2. Beschreibung schreiben (auf Englisch, 4–6 Sätze, in dieser Reihenfolge)
ChatGPT-Bilder wirken so gut, weil die Beschreibung **eine ganze Filmszene** ist, nicht nur eine Figur. Schreib immer alle sechs Teile:
1. **Hauptmotiv:** wer oder was, mit Aussehen, Gesicht, Ausdruck, Haar (Farbe, Länge, Frisur), Körperbau und Haltung. Kleine echte Details: Sommersprossen, eine Narbe, Tätowierungen, Schmuck im Haar.
2. **Kleidung und Material:** jedes Teil mit Stoff, Farbe und Verzierung („deep crimson silk with gold embroidery“, „hammered gold coins“, „sheer burgundy veils“).
3. **Pose und Bewegung:** eine lebendige Pose mitten in der Bewegung („arms raised above her head, hips turned mid-dance, veils swirling“).
4. **Ort mit Tiefe:** ein konkreter Ort mit Vorder- und Hintergrund („a lantern-lit silk tent with cushions, a desert palace glowing in the night behind her“).
5. **Kamera:** Blickwinkel und Ausschnitt („low-angle three-quarter shot from slightly below“, „close-up portrait“, „full body wide shot“).
6. **Licht:** echte Lichtquellen in der Szene und ihre Farbe („warm glow from hanging brass lanterns, deep shadows, golden rim light on her hair“).

Regeln:
- Konkret statt allgemein: nicht „a warrior“, sondern „a scarred half-orc warrior with a braided black beard, dented steel pauldrons and a two-handed axe resting on his shoulder“.
- Ergänze stimmige Details, aber nichts, was Tim ausgeschlossen hat.
- Kein „no …“ und keine Verneinungen in `prompt`: Das Bildmodell versteht sie nicht. Was weg soll, gehört in `negativ` (wenn das Modell es versteht).
- Text im Bild in Anführungszeichen und kurz halten: `a wooden tavern sign that reads "The Prancing Pony"`.
- **Keine Stilwörter** wie „anime“, „illustration“, „cartoon“. Den Stil hängt die Suite selbst an (Standard „Wie ChatGPT“: fotorealistisch gerenderte Fantasy-Szene mit Kinolicht und Filmlook). Nur wenn Tim einen Stil nennt, setz `stil`: `foto`, `fantasy`, `anime`, `comic`, `pixel`, `chatgpt` oder `keiner`.

## Bildmodell (`modell`)
- Ohne `modell` gilt Tims Standard aus der Suite. Welche Modelle installiert sind, steht in der Beschreibung von `bild_erzeugen`.
- Will Tim ein bestimmtes Modell („nimm Chroma“, „mach das mit Z-Image“, „mit meinem Pony-Modell“), setz `modell` auf dessen Kürzel. Beim **Nachbessern immer dasselbe Modell** wie beim letzten Bild nehmen.
- **chroma** und **zimage** sind unzensiert, **qwen** hat einen Inhaltsfilter und ist am besten bei Text im Bild und Logos.
- **chroma** und eigene Modelle verstehen `negativ` (was NICHT im Bild sein soll, englische Stichworte, z. B. `"helmet, armor, text"`). Nur setzen, wenn Tim etwas ausschließt oder ein Fehler immer wieder auftaucht – sonst nimmt die Suite eine gute Standardliste.
- **Eigene Modelle (SDXL, Pony, Illustrious, SD 1.5)** mögen **kürzere Beschreibungen mit Stichworten**, getrennt durch Kommas: `"1 dwarf, old blacksmith, red braided beard, leather apron, glowing hammer, stone forge, sparks, warm firelight, medium shot"`. Bei **Pony**-Modellen vorne `"score_9, score_8_up, score_7_up, "` anfügen, bei **Illustrious** `"masterpiece, best quality, "`.

## 3. Format wählen
Setz `format` – die Suite rendert dann automatisch in Tims Standardgröße (2K). **width/height nur, wenn Tim selbst eine Auflösung nennt** („in 1920x1080“, „4K“ = 3840x2160 ist zu groß, dann 2560x1440 nehmen und das sagen).
| Bild | format |
| --- | --- |
| Figur, Portrait, Charakter, Handy-Hintergrund | hoch |
| Szene, Landschaft, Karte, Banner, Desktop-Hintergrund | quer |
| Token, Icon, Logo, alles andere | quadrat |

Für D&D-Tokens: Kopf und Schultern, Blick zur Kamera, schlichter Hintergrund, `format` quadrat.
Für Karten: `top-down view`, klare Wege und Räume, `format` quer.

## 4. Zeigen
- Während das Bild entsteht, sieht Tim über dem Chat, was passiert (Modell, Schritt, Vorschau). Schreib **vor** dem Aufruf nur kurz, was du malst – **nie „Hier ist das Bild“, bevor das Werkzeug fertig ist.**
- Hat das Werkzeug einen Fehler gemeldet, sag das ehrlich, statt ein Bild zu beschreiben.
- Schreib das Markdown, das das Werkzeug zurückgibt (`![Bild](http://127.0.0.1:…)`), in deine Antwort, damit Tim das Bild direkt sieht.
- Nenn darunter in einem Satz auf Deutsch, was zu sehen ist, und biete eine Änderung an.
- Merk dir **seed** und **Beschreibung** jedes Bildes.

## 5. Nachbessern und Bilder anpassen
- **Tim will ein vorhandenes Bild ändern, aber das meiste soll gleich bleiben** (ein angehängtes Bild, z. B. von ChatGPT, oder ein Bild von dir): nimm `vorlage`:
  - Bild, das Tim in den Chat gelegt hat → `vorlage: "anhang"`; dein letztes Bild → `vorlage: "letztes"` (oder die Adresse des Bildes aus dem Chat)
  - `prompt`: beschreib das **ganze Bild so, wie es danach aussehen soll** – die Vorlage möglichst genau (Figur, Gesicht, Haar, Kleidung, Schmuck, Pose, Ort, Licht) **mit der gewünschten Änderung**. Du kannst das Bild sehen: beschreib, was du siehst.
  - **Betrifft die Änderung nur eine Stelle** (Gesicht, Haare, Oberkörper, Kleidungsstück, Hintergrund links …): setz **`bereich`** – dann bleibt alles außerhalb **genau** wie im Original. Schätz das Rechteck im Bild in Prozent `[x, y, breite, höhe]` von links oben, lieber etwas großzügiger (10–15 % Rand). Mehrere Stellen = mehrere Rechtecke. `staerke` dann 0.55–0.75.
  - Ohne `bereich` (Änderung betrifft das ganze Bild, z. B. Licht, Stil, Tageszeit): `staerke` 0.2–0.3 für kleine, 0.35–0.45 für mittlere, 0.5–0.6 für große Änderungen. Das ganze Bild verändert sich dabei etwas.
  - Kommt die Änderung nicht durch → nächster Versuch `staerke` 0.1 höher (oder `bereich` etwas größer). Wird zu viel anders → 0.1 niedriger.
  - Kein `format`, kein `seed` nötig: Format und Aufbau kommen aus der Vorlage.
- **Kleine Korrekturen an deinem letzten Bild** („Bart rot“, „etwas dunkler“): am besten auch `vorlage: "letztes"` – mit `bereich` um die Stelle, wenn es nur eine Stelle ist. Das hält das Bild stabiler als nur der gleiche seed.
- Ohne Vorlage: Nimm die **letzte Beschreibung**, ändere **nur die Stelle**, die Tim stört, und ruf `bild_erzeugen` mit **demselben seed** auf.
- „Andere Variante“, „nochmal anders“ oder „zeig mir mehrere“: seed weglassen, bei mehreren `anzahl: 3`.
- Ganz neues Motiv: neue Beschreibung, kein seed.
- Wird eine Änderung nach zwei Versuchen nicht besser, sag es ehrlich und schlag eine andere Formulierung oder einen neuen seed vor.

## Beispiele

**Tim:** „Eine große, atemberaubend hübsche D&D-Hochelfe mit platinblonden Haaren im Bauchtänzerinnen-Outfit, im ChatGPT-Stil“
→ `prompt`: "A tall, breathtakingly beautiful high elf woman with long wavy platinum blonde hair falling to her waist, long pointed ears, striking blue eyes, subtle freckles and a confident half-smile, a delicate gold circlet on her forehead and a faint swirling tattoo on her side. She wears an ornate belly dancer outfit of deep burgundy silk with gold embroidery, a jeweled top, a low-slung hip belt hung with hammered gold coins and sapphire drops, sheer crimson veils trailing from her arms and stacks of gold bangles. She dances with one arm raised behind her head and her hips turned mid-motion, veils swirling around her. She stands in a lantern-lit silk tent with red cushions, a desert palace glowing in the night behind her. Dramatic low-angle shot from below, her head tilted back with a confident, seductive expression. Warm glow from hanging brass lanterns, deep soft shadows and golden rim light in her hair."
→ `format` hoch, `stil` chatgpt

**Tim:** „Mal mir meinen Charakter Magnus, ein alter Zwergenschmied“
→ `prompt`: "An elderly dwarf blacksmith named Magnus with a long grey braided beard threaded with iron rings, a weathered face with deep wrinkles and a burn scar on one cheek, strong scarred forearms. He wears a soot-stained leather apron over a rolled-up linen shirt and heavy boots. He raises a glowing hammer over an anvil, mid-strike, sparks bursting around him. He works in a cramped stone forge with hanging tools, a roaring furnace and stacked weapons behind him. Medium shot at eye level, slightly from the side. Warm orange firelight from the furnace against cool blue shadows, glowing embers in the air."
→ `format` hoch

**Tim danach:** „Super, aber er soll lächeln und der Bart rot sein“
→ dieselbe Beschreibung, nur „long grey braided beard“ → „long red braided beard“ und ein „warm, proud smile“ ergänzen, **gleicher seed**, **gleiches modell**.

**Tim:** „Eine Taverne als Battlemap“
→ `prompt`: "A top-down view of a cozy medieval tavern interior: a long wooden bar along the north wall, round tables with stools, a stone fireplace in one corner, barrels and crates near a back door, a staircase leading up. Clear readable layout with visible floor planks and worn rugs. Even warm lighting from lanterns and the fireplace."
→ `format` quer, `stil` fantasy
