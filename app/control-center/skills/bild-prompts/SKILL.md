---
name: bild-prompts
description: Wie man Bildwünsche wie ChatGPT in starke Bildbeschreibungen für das Werkzeug bild_erzeugen verwandelt und Bilder nachbessert. Immer laden, bevor bild_erzeugen aufgerufen wird – bei „mal mir“, „erstelle ein Bild“, „zeig mir wie … aussieht“, Portraits, Karten, Tokens, Logos, Szenen oder wenn Tim ein Bild ändern will.
---

# Bild-Prompts wie ChatGPT

ChatGPT liefert gute Bilder vor allem, weil es den kurzen Wunsch vorher **in eine ausführliche Beschreibung umschreibt**. Genau das machst du hier, bevor du `bild_erzeugen` aufrufst.

## 1. Wunsch verstehen
- Was ist das **Hauptmotiv**? Wofür braucht Tim das Bild (D&D-Charakter, Token, Karte, Szene, Logo, einfach Spaß)?
- Ist der Wunsch sehr vage („mal was Cooles“), triff eine gute Wahl und sag kurz, welche. Frag nur nach, wenn eine wichtige Angabe fehlt, z. B. welcher Charakter.

## 2. Beschreibung schreiben – so wie ChatGPT es intern macht
ChatGPT schreibt aus einem kurzen Wunsch eine **lange, gegliederte Bildbeschreibung auf Englisch** (etwa 200–300 Wörter). Genau das machst du auch – mit diesen Abschnitten, jeweils als eigene Zeile mit Überschrift in Großbuchstaben:

```
A highly detailed, photorealistic fantasy character portrait of <wer, in einem Satz, mit Ort>.

CHARACTER: Alter, Körperbau, Größe, Gesicht (Kiefer, Wangenknochen, Sommersprossen, Narben), Haar (Farbe, Länge, Frisur), Augenfarbe, Ausdruck und Blickrichtung – und was der Ausdruck vermittelt.

CLOTHING / ARMOR: jedes Teil einzeln mit Material, Farbe, Oberfläche (graviert, genietet, bestickt, abgenutzt, Kratzer) und wie es getragen wird. Abzeichen/Wappen genau beschreiben und sagen, wo sie sich wiederholen.

WEAPONS AND EQUIPMENT: was in welcher Hand, wie es gehalten wird, Material und Details. (Weglassen, wenn es nichts gibt.)

POSE AND COMPOSITION: Ganzkörper oder Ausschnitt ("full-body, head to toe" / "portrait from the waist up"), Haltung, Stand, was die Hände machen, Kamerahöhe ("camera slightly below eye level, subtle heroic low-angle"), Figur im Vordergrund und dominiert das Bild, was Umhang/Haare/Stoffe machen.

ENVIRONMENT: konkreter Ort mit Architektur/Natur, 2–3 markante Dinge im Hintergrund, Boden (nass, Laub, Teppiche), Hintergrund leicht unscharf.

LIGHTING AND ATMOSPHERE: Tageszeit, Lichtquelle und Richtung ("warm late-afternoon sunlight from the upper right"), wo es Glanzlichter und Reflexe gibt, Dunst, Schatten, Farbpalette als Liste von 5–6 Farben.
```

Regeln:
- Konkret statt allgemein, jedes sichtbare Teil mit Material und Farbe. Ergänze stimmige Details, aber nichts, was Tim ausgeschlossen hat.
- **Keinen Stil-Abschnitt** schreiben (kein „ART STYLE“, keine Wörter wie „Unreal Engine“, „photorealistic rendering“): den hängt die Suite passend zum gewählten Stil selbst an (Standard „Wie ChatGPT“). Nur wenn Tim einen anderen Stil nennt, setz `stil`: `foto`, `fantasy`, `anime`, `comic`, `pixel`, `chatgpt` oder `keiner`.
- Kein „no …“ in `prompt`. Was **nicht** ins Bild soll, kommt in **`negativ`** (wirkt bei Chroma und eigenen Modellen): kurze englische Stichworte **passend zu diesem Bild**, z. B. was leicht falsch wird („clean-shaven, smiling, sword, missing shield, cropped weapon“). Allgemeines wie „blurry, extra fingers, watermark“ ergänzt die Suite selbst.
- Text im Bild in Anführungszeichen und kurz: `a wooden tavern sign that reads "The Prancing Pony"`.
- Nicht länger als ~300 Wörter – sehr lange Texte schneidet das Bildmodell ab.

## D&D-Völker: immer beschreiben, nie nur den Namen
Bildmodelle (vor allem Z-Image) kennen die D&D-Völker kaum und malen sonst einen normalen Menschen. Schreib **den Volksnamen UND sein Aussehen** in CHARACTER – Größe, Haut, Ohren, Hörner, Augen, Schwanz, Besonderheiten. Vorlagen (anpassen an Tims Wunsch):
- **Hochelf / Elf:** tall slender build, long pointed ears that sweep back, fine angular features, high cheekbones, almond-shaped eyes
- **Halbelf:** human build with slightly pointed ears, subtly fine features
- **Zwerg:** short and very stocky, about 1.3 m tall, broad shoulders, thick arms, large hands, a long thick braided beard (auch bei Frauen oft Zöpfe statt Bart)
- **Halbling:** only about 1 m tall, childlike proportions but an adult face, curly hair, bare hairy feet
- **Gnom:** very small (about 1 m), large bright eyes, big pointed nose, wild hair, mischievous expression
- **Halbork:** tall and muscular, grey-green skin, small tusks protruding from the lower jaw, heavy brow, slightly pointed ears
- **Tiefling:** skin in a shade of red, purple or blue (Farbe nennen), two curved horns growing from the forehead, solid-colored eyes without visible pupils (gold, red or silver), a long thin tail with a pointed tip, pointed teeth
- **Drachenblütiger (Dragonborn):** a humanoid dragon with a reptilian head and snout, no hair, covered in scales (Farbe nennen, z. B. bronze), a frill or horn crest, clawed hands, tall and powerful, no tail
- **Aasimar:** human-like with a faint golden glow to the skin, luminous eyes without pupils, a subtle halo of light
- **Goliath:** 2.3 m tall giant-kin, grey stone-like skin with dark patches and tribal markings, bald, very muscular
- **Tabaxi:** a humanoid cat with fur (Muster nennen), feline face, whiskers, cat ears, slit pupils, a long tail
- **Genasi:** Element sichtbar machen – fire: red-orange skin and flickering flame hair; water: blue-green skin and flowing water-like hair; earth: stone-textured skin; air: pale blue skin and drifting hair
- **Tortle, Kenku, Aarakocra, Lizardfolk, Firbolg, Warforged usw.:** genauso – Tiergestalt, Haut/Fell/Federn/Schuppen, Kopfform, Größe ausdrücklich beschreiben
- Steht das Volk im Satz vorne („a tiefling sorceress“), zusätzlich im Ausgang das Wichtigste wiederholen („her curved horns and crimson skin clearly visible“), damit es nicht untergeht.
- Bei Z-Image hilft es außerdem, Nicht-Menschliches als Maske/Kostüm zu vermeiden: „real horns growing from her skull“, „natural scaled skin“.

## Bildmodell (`modell`)
- Ohne `modell` gilt Tims Standard aus der Suite. Welche Modelle installiert sind, steht in der Beschreibung von `bild_erzeugen`.
- Will Tim ein bestimmtes Modell („nimm Chroma“, „mach das mit Z-Image“, „mit meinem Pony-Modell“), setz `modell` auf dessen Kürzel. Beim **Nachbessern immer dasselbe Modell** wie beim letzten Bild nehmen.
- **chroma** und **zimage** sind unzensiert, **qwen** hat einen Inhaltsfilter und ist am besten bei Text im Bild und Logos.
- **zimage** (Z-Image Turbo) und **zimagebase** (Z-Image Base): gleicher Look; **zimagebase** hält sich deutlich genauer an die Beschreibung und beachtet `negativ`, ist aber langsamer. Wenn Tim den Z-Image-Stil mag und Turbo die Beschreibung nicht trifft → `zimagebase`.
  Für beide gilt: **wichtigste Dinge zuerst** (wer, wie viele, was tun sie, Farben, Text), dann Details. Schreib **Fließtext ohne Abschnitts-Überschriften** und ohne Wörter wie „masterpiece“, „8K“, „Unreal Engine“ (die Suite entfernt Überschriften sonst selbst). Bei Turbo wirkt `negativ` nicht – was fehlen soll, positiv beschreiben („bare feet“ statt „no shoes“).
- **klein9b** (FLUX.2 Klein 9B) hält sich am genauesten an die Beschreibung (Anzahl, Farben, wer trägt was, Anordnung) und ist sehr schnell – erste Wahl, wenn es auf Genauigkeit ankommt und keine Nacktheit im Spiel ist. Es kann auch `referenzen` (gleiche Figur) selbst; dann bleibt es beim Modell und der prompt ist eine Anweisung wie bei Qwen-Image-Edit.
- **chroma** und eigene Modelle verstehen `negativ` (was NICHT im Bild sein soll, englische Stichworte, z. B. `"helmet, armor, text"`). Nur setzen, wenn Tim etwas ausschließt oder ein Fehler immer wieder auftaucht – sonst nimmt die Suite eine gute Standardliste.
- **Eigene Modelle (SDXL, Pony, Illustrious, SD 1.5)** mögen **kürzere Beschreibungen mit Stichworten**, getrennt durch Kommas: `"1 dwarf, old blacksmith, red braided beard, leather apron, glowing hammer, stone forge, sparks, warm firelight, medium shot"`. Bei **Pony**-Modellen vorne `"score_9, score_8_up, score_7_up, "` anfügen, bei **Illustrious** `"masterpiece, best quality, "`.

**Nachschliff (`nachschliff`):** Tim kann in der Suite einstellen, dass nach dem Malen ein zweites Modell den Look drüberlegt – Standard: Chroma malt (hält sich an die Beschreibung), Z-Image Turbo gibt den Z-Image-Look. Das passiert automatisch, du musst nichts angeben. Nur wenn Tim es für ein Bild ausdrücklich anders will: `nachschliff: "aus"` (reines Chroma) oder ein anderes Modell-Kürzel. Schreib die Beschreibung trotzdem gegliedert wie oben – für den Nachschliff wird sie automatisch umgewandelt.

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

## Mehrere Bilder auf einmal (Ansichten, Varianten)
Will Tim mehrere Bilder (z. B. eine Figur von vorne, links, rechts und hinten, oder 3 Varianten): **ruf `bild_erzeugen` für alle Bilder in EINER Antwort gleichzeitig auf** (mehrere Werkzeug-Aufrufe in derselben Nachricht), nicht nacheinander mit Warten dazwischen. Dann macht Strata nur einmal Pause, die Suite malt alle Bilder hintereinander und Strata startet danach einmal wieder – nacheinander aufgerufen kostet jedes Bild einen kompletten Neustart von Strata.
- Ansichten derselben Figur: in jedem prompt dieselbe Beschreibung, nur die Ansicht ändern ("front view", "left side profile view", "right side profile view", "back view, seen from behind"), gleicher `seed`, gleiches `modell`; ist die Figur als Charakter gespeichert, `charakter` setzen.

## Videos und GIFs
Will Tim ein Bild „lebendig machen“, animieren, ein GIF oder ein kurzes Video: **`video_erzeugen`** (Modell Wan 2.2 Fast, muss installiert sein).
- `bild`: meist `"letztes"` oder `"anhang"` – das Bild ist das erste Bild des Videos. Ohne `bild` entsteht das Video nur aus Text.
- `prompt` (Englisch, 2–5 Sätze): kurz, was zu sehen ist, dann **was sich bewegt und wie** – Figur (dreht den Kopf, lächelt, atmet, tanzt langsam), Haare und Stoff (wehen, schwingen), Umgebung (Flammen flackern, Staub, Regen), Kamera („slow push-in“, „gentle orbit“, „static camera“). Ruhige, einfache Bewegungen werden am besten; schnelle Action und viele Personen gehen oft schief.
- `dauer`: 2–7 Sekunden (Standard 5). `gif: true`, wenn Tim ein GIF will (z. B. für Discord).
- Zeig das Ergebnis mit den Zeilen aus der Antwort des Werkzeugs (Video-Link wird im Chat als Player angezeigt, GIF als Bild).

## Gleiche Figur, gleiches Gesicht (Charaktere)
Bildmodelle malen bei jedem Bild ein neues Gesicht – auch mit gleicher Beschreibung. Dafür gibt es **Charaktere** und das Bearbeitungsmodell **Qwen-Image-Edit 2511** (`qwenedit`), das eine Figur nach Referenzbildern gleich hält.
1. **Charakter festhalten:** Gefällt Tim ein Bild einer wiederkehrenden Figur (sein D&D-Charakter, eine NSC), biete an, sie zu speichern – und speichere nur, wenn er ja sagt: `charakter_speichern` mit `name`, `beschreibung` (feste englische Beschreibung des Aussehens, 60–120 Wörter: Alter, Gesicht, Haare, Augen, Körperbau, Narben/Tattoos, typische Kleidung) und `bild: "letztes"` oder `"anhang"`. Bestes Referenzbild: Gesicht gut sichtbar, von vorn oder leicht seitlich. Die ersten 3 Bilder sind die Referenzen (z. B. Gesicht nah + Ganzkörper).
2. **Neues Bild derselben Figur:** `bild_erzeugen` mit `charakter: "Name"`.
   - Ist `qwenedit` installiert, malt es automatisch damit. `prompt` ist dann eine **Anweisung auf Englisch**: "Show the same person from image 1 …" + die neue Szene mit den Abschnitten aus Punkt 2 (Kleidung, Pose, Ort, Licht) + am Ende "Keep the face, hair, eye color, skin tone and body proportions exactly the same as in image 1."
   - Ohne `qwenedit` hilft nur die gespeicherte Beschreibung (die Suite setzt sie vorne ein) – das Gesicht ähnelt dann, ist aber nicht gleich. Sag Tim, dass Qwen-Image-Edit das löst.
3. **Chroma-Look UND gleiches Gesicht** (wenn Tim die Chroma-Optik will): zwei Schritte.
   a) Chroma malt die neue Szene: `bild_erzeugen` mit `charakter: "Name"` **und `modell: "chroma"`** (dann ohne Referenzbilder, nur mit Beschreibung).
   b) Gesicht angleichen: `bild_erzeugen` mit `referenzen: ["letztes", "charakter:Name"]` und `prompt`: "Replace the face and hair of the person in image 1 with the face and hair of the person in image 2. Keep everything else in image 1 exactly the same: pose, clothing, armor, background, lighting and style."
5. Tim pflegt seine Charaktere auch selbst im Reiter **Charaktere** der Suite (Referenzbilder – die ersten 3 zählen –, Aussehen auf Deutsch, englische Bildbeschreibung, Charakterbogen). `charaktere_liste` zeigt das Aussehen; fehlt die englische Bildbeschreibung, schreib sie aus dem Aussehen für den prompt selbst – und speichere sie mit `charakter_speichern` nur, wenn Tim das will. Den Charakterbogen (Volk, Klasse, Ausrüstung) liest du mit `charakterbogen`, wenn er fürs Bild hilft (z. B. welche Waffe und Rüstung die Figur trägt).
4. Mehrere Figuren in einem Bild: `referenzen: ["charakter:A", "charakter:B"]` und im prompt "the man from image 1 and the woman from image 2 …".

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

**Tim:** „Mal mir einen erfahrenen menschlichen Paladin mit Kriegshammer und Schild vor einer Burg, im ChatGPT-Stil“
→ `prompt`:
"A highly detailed, photorealistic fantasy character portrait of a formidable mature human knight standing proudly in the courtyard of a magnificent medieval stone fortress.
CHARACTER: A tall, broad-shouldered man in his early 40s with a strong muscular build, a rugged face, defined jawline and prominent cheekbones, a neatly trimmed dark brown beard and mustache, and thick medium-length dark brown hair swept back. Deep brown eyes with a serious, confident expression, gazing slightly upward into the distance, conveying authority and unwavering resolve.
ARMOR: Ornate full plate armor with a warm antique bronze and weathered steel finish: layered articulated pauldrons, overlapping vambraces, intricate gauntlets, elaborate knee guards and armored sabatons, engraved geometric patterns, rivets, scratches and signs of use, dark chainmail beneath. An ivory-white tabard with golden embroidered borders and a large golden sun-and-compass emblem on the chest, a matching sunburst medallion on his right shoulder. A heavy deep burgundy cloak with golden embroidery flows behind him across the pavement. A wide dark brown leather belt with a bronze buckle, straps and pouches.
WEAPONS AND EQUIPMENT: His right hand grips a massive warhammer with a leather-wrapped shaft, its heavy rectangular head resting on the ground beside his foot. His left arm holds a weathered kite-shaped shield of dark steel with a bronze frame, rivets and the same golden sun-and-compass emblem.
POSE AND COMPOSITION: Full-body, head to toe, feet slightly apart, relaxed but powerful stance of a veteran commander. Camera slightly below eye level for a subtle heroic low angle; he dominates the foreground, the cloak spreads around his legs.
ENVIRONMENT: Massive grey Gothic stone walls, pointed arches, towers and battlements, two ivory-and-burgundy heraldic banners with the golden emblem. Large slightly wet paving slabs with reflections and a few autumn leaves. Background softly blurred.
LIGHTING AND ATMOSPHERE: Warm late-afternoon sunlight from the upper right, golden highlights on the bronze armor, soft reflections on the wet stone, subtle haze. Palette: antique bronze, aged steel, ivory white, deep burgundy, muted gold, cool grey stone."
→ `negativ`: "clean-shaven, young face, smiling, sword, spear, missing shield, missing warhammer, bright silver armor, gold-plated armor, oversized shoulder pads, cropped weapon, cropped shield"
→ `format` hoch

**Tim:** „Eine große, atemberaubend hübsche D&D-Hochelfe mit platinblonden Haaren im Bauchtänzerinnen-Outfit“
→ `prompt`: gleicher Aufbau – "A highly detailed, photorealistic fantasy character portrait of a tall, breathtakingly beautiful high elf belly dancer in a lantern-lit silk tent." dann CHARACTER (Alter wirkt Mitte 20, lange wellige platinblonde Haare bis zur Taille, lange spitze Ohren, blaue Augen, feine Sommersprossen, selbstbewusstes halbes Lächeln, goldener Stirnreif, zartes Tattoo an der Seite), CLOTHING (burgunderrote Seide mit Goldstickerei, juwelenbesetztes Oberteil, Hüftgürtel mit gehämmerten Goldmünzen und Saphirtropfen, durchscheinende rote Schleier an den Armen, Armreifstapel), POSE AND COMPOSITION (ein Arm hinter dem Kopf, Hüfte mitten in der Bewegung, Schleier wirbeln, Kamera deutlich von unten, Kopf leicht zurückgelegt), ENVIRONMENT (Seidenzelt mit roten Kissen, nächtlicher Wüstenpalast dahinter), LIGHTING (warmes Licht hängender Messinglaternen, tiefe Schatten, goldenes Streiflicht im Haar; Palette burgundy, gold, warm amber, deep night blue, ivory).
→ `negativ`: "short hair, dark hair, round ears, static pose" · `format` hoch

**Tim danach:** „Super, aber sie soll lächeln“ → `vorlage: "letztes"`, `bereich` um das Gesicht, gleiche Beschreibung mit „warm, open smile“.

**Tim:** „Eine Taverne als Battlemap“
→ `prompt`: "A top-down view of a cozy medieval tavern interior. LAYOUT: a long wooden bar along the north wall, round tables with stools, a stone fireplace in one corner, barrels and crates near a back door, a staircase leading up. DETAILS: visible floor planks, worn rugs, mugs and candles on the tables. LIGHTING: even warm light from lanterns and the fireplace."
→ `format` quer, `stil` fantasy
