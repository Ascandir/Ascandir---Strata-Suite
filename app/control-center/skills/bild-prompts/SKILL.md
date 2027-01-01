---
name: bild-prompts
description: Wie man Bildwünsche wie ChatGPT in starke Bildbeschreibungen für das Werkzeug bild_erzeugen verwandelt und Bilder nachbessert. Immer laden, bevor bild_erzeugen aufgerufen wird – bei „mal mir“, „erstelle ein Bild“, „zeig mir wie … aussieht“, Portraits, Karten, Tokens, Logos, Szenen oder wenn Tim ein Bild ändern will.
---

# Bild-Prompts wie ChatGPT

ChatGPT liefert gute Bilder vor allem, weil es den kurzen Wunsch vorher **in eine ausführliche Beschreibung umschreibt**. Genau das machst du hier, bevor du `bild_erzeugen` aufrufst.

## 1. Wunsch verstehen
- Was ist das **Hauptmotiv**? Wofür braucht Tim das Bild (D&D-Charakter, Token, Karte, Szene, Logo, einfach Spaß)?
- Ist der Wunsch sehr vage („mal was Cooles“), triff eine gute Wahl und sag kurz, welche. Frag nur nach, wenn eine wichtige Angabe fehlt, z. B. welcher Charakter.

## 2. Beschreibung schreiben (auf Englisch, 2–4 Sätze, in dieser Reihenfolge)
1. **Hauptmotiv:** wer oder was, mit Aussehen, Alter, Kleidung, Ausrüstung, Ausdruck und Haltung.
2. **Umgebung:** Ort, Hintergrund, Tageszeit, Wetter.
3. **Bildaufbau:** Ausschnitt (close-up portrait, full body, wide shot), Blickwinkel (eye level, low angle, top-down), was im Vordergrund ist.
4. **Licht und Stimmung:** z. B. warm candlelight, golden hour, moody fog, bright and cheerful.

Regeln:
- Konkret statt allgemein: nicht „a warrior“, sondern „a scarred half-orc warrior with a braided black beard, dented steel pauldrons and a two-handed axe resting on his shoulder“.
- Ergänze stimmige Details, aber nichts, was Tim ausgeschlossen hat.
- Kein „no …“ und keine Verneinungen: Das Bildmodell versteht sie nicht. Beschreib nur, was zu sehen sein soll.
- Text im Bild in Anführungszeichen und kurz halten: `a wooden tavern sign that reads "The Prancing Pony"`.
- **Keine Stilwörter.** Den Stil hängt die Suite selbst an (Standard: wie ChatGPT, poliert, natürliche Farben, weiches Licht). Nur wenn Tim einen Stil nennt, setz `stil`: `foto`, `fantasy`, `anime`, `comic`, `pixel`, `chatgpt` oder `keiner`.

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

## 5. Nachbessern
- Tim sagt, was ihm nicht passt („Bart rot“, „dunkler“, „er soll lächeln“): Nimm die **letzte Beschreibung**, ändere **nur diese Stelle** und ruf `bild_erzeugen` mit **demselben seed** auf. So bleibt der Rest des Bildes möglichst gleich.
- „Andere Variante“, „nochmal anders“ oder „zeig mir mehrere“: seed weglassen, bei mehreren `anzahl: 3`.
- Ganz neues Motiv: neue Beschreibung, kein seed.
- Wird eine Änderung nach zwei Versuchen nicht besser, sag es ehrlich und schlag eine andere Formulierung oder einen neuen seed vor.

## Beispiele

**Tim:** „Mal mir meinen Charakter Magnus, ein alter Zwergenschmied“
→ `prompt`: "An elderly dwarf blacksmith named Magnus with a long grey braided beard, soot-stained leather apron and strong scarred forearms, holding a glowing hammer over an anvil. He stands in a cramped stone forge with hanging tools and a roaring furnace behind him. Medium shot at eye level, sparks flying in the foreground. Warm orange firelight against cool blue shadows, proud and focused mood."
→ `format` hoch

**Tim danach:** „Super, aber er soll lächeln und der Bart rot sein“
→ dieselbe Beschreibung, nur „long grey braided beard“ → „long red braided beard“ und „proud and focused mood“ → „warm, proud smile“, **gleicher seed**.

**Tim:** „Eine Taverne als Battlemap“
→ `prompt`: "A top-down view of a cozy medieval tavern interior: a long wooden bar along the north wall, round tables with stools, a stone fireplace in one corner, barrels and crates near a back door, a staircase leading up. Clear readable layout with visible floor planks. Even warm lighting from lanterns."
→ `format` quer
