# Strata Suite – Design „Kernprobe“ (ab 1.26.0)

Vorschlag, noch nicht von Tim abgenommen. Neue Oberflächen halten sich an diese Werte (Quelle: `public/style.css`, Abschnitt `:root`).

## Richtung
Basalt-Schichten statt Karten-Stapel: Tiefe entsteht durch hellere Lagen, nicht durch Schatten oder Leuchten.
Ein Akzent (Grünspan) nur für Aktionen und Auswahl. Zustandsfarben nur für Zustände.
**Nicht:** Violett, Verläufe auf Flächen oder Knöpfen, Glühen, Emoji als Bedienelemente, Kartenraster für gleichartige Listen, Pillen für alles.

## Werte
- Lagen: Basalt `#15191b` (Grund) · Schiefer `#1b2023` (Leiste, Band, Flächen) · Tuff `#232a2d` (Hover, Knöpfe) · Bims `#2c3438` (Menüs)
- Linien `#30393d` / `#435055`, Feldrand `#66757a` (≥ 3:1 auf allen Lagen)
- Schrift `#e8e4d9`, zweitrangig `#c3c6bf`, gedämpft `#959e9d` (≥ 4,8:1 auf allen Lagen)
- Akzent `#5db9a5` (Schrift darauf `#0c201c`, 7,2:1), Auswahl-Grund `#1d3430`
- Denken `#a9c7bf` (gedämpfter Ton für Gedanken, Fläche `#2a3d3a`)
- Zustände: ok `#8cca8f`, Warnung `#dea844`, Fehler `#e86d5f`, Info `#94b8da`, Kategorie (unzensiert) `#d8a0c4`
- Schriften: Bricolage Grotesque (Überschriften, große Zahlen), Atkinson Hyperlegible Next (Text, 14,5 px). Beide SIL OFL, in `public/fonts`.
- Radien 6 (Knöpfe, Felder) · 10 (Flächen innen) · 12 (Flächen). Pillen nur für Schalter.
- Knöpfe 28 / 36 hoch. Felder 36 hoch.
- Schatten nur für Menüs, Dialoge und Meldungen.

## Bausteine
- Navigation: Leiste links (Symbol + Name), aktive Seite mit Auswahl-Grund.
- Engine-Band oben auf jeder Seite: Strata-Zustand, Tempo, Denk-Tokens, Verlauf als „Sediment-Linie“ (Denken dunklere Lage, Schreiben heller). Das ist das eine auffällige Element, alles andere bleibt ruhig.
- Gleichartige Einträge (Plugins, Modelle, Repos) sind Zeilen mit Trennlinie in einer Fläche. Die Aktion in der Zeile ist leiser (Umriss) als die Hauptaktion der Seite.
- Symbole: eigene Linien-Symbole, 1,7 Strich, 17–22 px.
