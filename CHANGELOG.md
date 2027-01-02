# Changelog

## 1.29.2
- Die Meldung „Strata denkt nach …“ oben im Chatfenster ist in der Suite weg – das Engine-Band zeigt dasselbe schon. Nur wenn du den Chat über ↗ in einem eigenen Tab öffnest (ohne Band), erscheint sie weiterhin

## 1.29.1
- Tempo-Anzeige: dreistellige (und vierstellige) Zahlen laufen nicht mehr über „Token/s“ und „denkt nach“ – die Zahl hat eine eigene, feste Spalte, Text und Gedanke stehen sauber daneben

## 1.29.0
- **Charaktere importieren** – Knopf „Importieren“ im Reiter Charaktere, Feld für Feld und ohne KI-Raten:
  - **D&D 5e:** Foundry-VTT-Export eines dnd5e-Charakters (Rechtsklick auf den Charakter → „Daten exportieren“), z. B. gebaut mit dem Ascandir Character Creator. Attribute, geübte Rettungswürfe, Fertigkeiten inkl. Expertise, Klassen mit Stufen und Unterklasse, Spezies, Hintergrund, TP, Bewegung, Waffen mit Meisterschaft, Zauber und Zauberplätze, Klassen- und Spezies-Merkmale, Talente (inkl. Herkunftstalent), Ausrüstung, Geld, Sprachen, Persönlichkeit, Hintergrundgeschichte und Aussehen
  - **Pathfinder 1e:** Path-Companion-JSON. RK (mit Berührung/auf dem falschen Fuß), Rettungswürfe, KMB/KMV, Initiative und alle Fertigkeiten kommen exakt so heraus wie in Path Companion
  - **Pathfinder 2e:** Pathbuilder-JSON („Export JSON“). Geübtheiten, Wissensfertigkeiten, RK, TP, Angriffe, Zauber und Fokuszauber, Talente nach Art sortiert, Ausrüstung
  - Gibt es den Charakter schon, wählst du: als neuen anlegen oder ersetzen (Bilder und Bildbeschreibung bleiben)
- **Auch im Chat:** Häng die Datei an und sag „nimm den in meine Charaktere auf“ – das neue Werkzeug `charakter_importieren` übernimmt sie genauso exakt. Bei Text oder Screenshots trägt der Agent Abschnitt für Abschnitt ein und sagt dir danach, was fehlt

## 1.28.1
- **Engine-Band springt nicht mehr:** Tempo, Denk-Zeile und Status haben jetzt feste Plätze – ein langer Gedanke verschiebt nichts mehr, „Agent bereit“ bleibt, wo es ist
- Das Tempo wird geglättet und als ganze Zahl gezeigt (statt viermal pro Sekunde mit Nachkommastelle zu flackern)
- „≈ … gedacht in … s“ steht jetzt direkt neben dem Tempo und ist damit auch in schmaleren Fenstern immer zu sehen
- Status in zwei festen Zeilen: oben Strata und Agent, darunter das Modell (lange Namen werden mit „…“ gekürzt, der volle Name steht im Tooltip)

## 1.28.0
- **Ein Chat = ein Gespräch:** Im Chat gibt es keine zweite Reiter-Leiste mehr. OpenCodes Sitzungs-Reiter und „Neue Sitzung“ sind bei Chats ausgeblendet – ein neues Gespräch beginnst du mit „Neuer Chat“ links. Alles, was am Chat hängt (Anpinnen, Gruppen, Umbenennen, „Als Projekt speichern“), bleibt wie gewohnt
- **Projekte behalten mehrere Gespräche**, gewählt an einer Stelle: oben in der Suite-Leiste („Neues Gespräch“ und die Auswahl daneben). OpenCodes doppelte Reiter und der Start-Knopf sind weg, der Knopf für die Änderungs-Ansicht (Review) bleibt

## 1.27.0
- **Chatfenster im neuen Design:** OpenCodes eigenes Chatfenster trägt jetzt die Farben und Schriften der Suite – Basalt-Lagen statt Grau, Grünspan statt Blau, Atkinson Hyperlegible Next im Text, Bricolage in Überschriften der Antworten
  - Deine Nachrichten stehen auf einem eigenen, grünlichen Grund
  - Das Eingabefeld hat einen klar sichtbaren Rand und beim Schreiben einen grünen Fokus-Rahmen
  - Sitzungs-Reiter, Werkzeug-Zeilen, Menüs, Bildlaufleisten und Links passen zum Rest der Suite
  - Der Chat startet immer im dunklen Schema (stellst du in OpenCode selbst um, bleibt deine Wahl)
- Knopf „Denkschritte“ und Bildmodell-Wahl im Chat mit eigenen Symbolen statt Emoji; Chat-Titel ohne Emoji

## 1.26.0
- **Neues Design „Kernprobe“:** die ganze Suite neu gestaltet – Basalt-Schichten statt violetter Karten, ein Akzent (Grünspan) nur für Aktionen, eigene Schriften (Bricolage Grotesque für Überschriften, Atkinson Hyperlegible Next für Text – besonders gut lesbar, lokal mitgeliefert)
  - **Navigationsleiste links** statt der Reiter oben
  - **Engine-Band oben auf jeder Seite:** Strata-Zustand, Modell, Tempo, Werte und der Verlauf als Linie am unteren Rand
  - Chats und Projekte nur noch im Chat – die anderen Seiten haben die volle Breite
  - Plugins, Modelle und Repos als ruhige Listen statt Kartenwände; eigene Symbole statt Emoji
  - Besser lesbar: Eingabefelder mit deutlich sichtbarem Rand, sichtbarer Tastatur-Fokus, alle Texte mit ausreichendem Kontrast; passt sich an schmale Fenster an
- **Denk-Tokens:** Während das Modell nachdenkt, zeigt die Suite „denkt nach“, wie schnell es denkt, wie viele Denk-Tokens es schon verbraucht hat und den letzten Gedanken live. Im Verlauf sind Denk-Abschnitte als eigene, dunklere Schicht zu sehen; auch die Anzeige im Chat nennt „≈ … gedacht“

## 1.25.0
- **Neuer Reiter „Charaktere“:** alle deine Figuren an einem Ort – mit Referenzbildern, optischer Beschreibung und Charakterbogen
  - **Bilder:** hochladen (auch per Ziehen), sortieren, löschen; bis zu 8 Bilder, die ersten 3 benutzt die Bild-KI als Referenz fürs gleiche Gesicht. „Porträt aus dem Aussehen malen“ malt ein Bild, das du als Referenz übernehmen kannst
  - **Aussehen:** freie Beschreibung auf Deutsch, dazu optional eine englische Bildbeschreibung (ohne sie wird das Aussehen benutzt)
  - **Charakterbogen für D&D 5e (2024), Pathfinder 1e und Pathfinder 2e:** Attribute, Rettungswürfe, alle Fertigkeiten, Kampfwerte, Angriffe, Zauber, Talente, Ausrüstung, Geld, Hintergrund. Modifikatoren, Übungsbonus, Fertigkeitswerte, RK (PF1 mit Berührung/auf dem falschen Fuß, KMB/KMV), Rettungswürfe und Zauber-SG werden automatisch berechnet. Speichert von selbst
  - Regelsystem wechseln: Attribute werden umgerechnet, Grunddaten bleiben
- **Der Chat kennt die Bögen:** neues Werkzeug `charakterbogen` – frag z. B. „wie hoch ist Magnus' RK?“ oder „bau mir einen Stufe-3-Hexenmeister in 5e 2024 und trag ihn ein“. Eingetragen wird nur, wenn du es willst
- Der Reiter „Agent“ heißt jetzt **„Chat“**
- Die Charakter-Liste unter Modelle → Bildgenerator ist in den neuen Reiter umgezogen

## 1.24.0
- **Nachschliff – Chroma malt, Z-Image macht den Look:** Nach dem Malen kann ein zweites Bildmodell das fertige Bild leicht übermalen. Aufbau, Figuren, Haltung und Anzahl bleiben wie bei Chroma (das sich an die Beschreibung hält), Licht, Haut, Materialien und der ganze Stil kommen von Z-Image. Für Chroma ist Z-Image Turbo als Nachschliff voreingestellt, sobald es installiert ist
- Einstellbar unter Modelle → Bildgenerator: welches Modell den Look liefert und wie stark (0,3 = nur der Look, 0,5 = stärker übermalt). Gilt pro Bildmodell
- Der Agent kann den Nachschliff für ein einzelnes Bild abschalten, wenn du das willst („diesmal reines Chroma“)
- Unter dem Bild steht dann z. B. „Chroma1-HD + Z-Image Turbo-Look“

## 1.23.1
- **D&D-Völker im Bild:** Bildmodelle (vor allem Z-Image) kennen Tiefling, Drachenblütige, Halborks & Co. kaum und malen sonst Menschen. Der Skill „Bild-Prompts“ hat jetzt eine Vorlage fürs Aussehen aller gängigen 5e-Völker (Hörner, Hautfarbe, Ohren, Größe, Schuppen, Schwanz …) – der Agent beschreibt das Volk immer sichtbar, statt nur den Namen zu nennen

## 1.23.0
- **Neues Bildmodell Z-Image (Base):** der Z-Image-Look, aber das volle, nicht abgekürzte Modell (Turbo ist eine schnelle Kurzfassung davon). Hält sich deutlich genauer an die Beschreibung und beachtet die Negativ-Liste. Langsamer (28 Schritte statt 9), dafür teilt es sich Textverständnis und VAE mit Turbo – nur ~7 GB zusätzlich
- **Z-Image bekommt Beschreibungen so, wie es sie mag:** Fließtext ohne Abschnitts-Überschriften und ohne Meta-Wörter („masterpiece“, „Unreal Engine“) – so empfiehlt es der offizielle Prompt-Helfer von Z-Image. Die Suite wandelt die gegliederten Beschreibungen automatisch um und nimmt für Z-Image einen eigenen, passenden ChatGPT-Stil-Text
- Z-Image Turbo mit den offiziellen 9 statt 8 Schritten
- Skill „Bild-Prompts“: bei Z-Image das Wichtigste zuerst, was fehlen soll positiv beschreiben

## 1.22.0
- **Bilderstellung abbrechen:** in der Bild-Animation im Chat gibt es jetzt „⏹ Abbrechen“ (bei mehreren Bildern: alle wartenden gleich mit), ebenso im Tab Modelle → Bildgenerator, solange ein Bild oder Video läuft. Das Bildprogramm wird sofort beendet, der Grafikspeicher freigegeben und Strata danach wieder gestartet; der Agent bekommt Bescheid und versucht es nicht von selbst erneut

## 1.21.4
- **Herunterfahren fragt jetzt auch am eigenen PC nach:** nur die Suite oder der ganze PC (bisher nur im Server-Modus)
- **Fix: Strata ging am PC im Leerlauf aus, obwohl SillyTavern oder Foundry es noch nutzten.** Kurze Anfragen, die direkt an Strata gehen, zählen jetzt als Arbeit
- **Fix:** Die Einstellung „Strata im Leerlauf“ war am PC unsichtbar
- **Fix: „Nur die Dienste“ bei laufenden Bildern:** wartende Bilder und Videos werden mit abgebrochen und starten Strata danach nicht wieder

## 1.21.3
- **Strata geht jetzt auch am Desktop im Leerlauf aus** (bisher nur im Server-Modus): nach **5 Minuten** ohne Arbeit wird Strata beendet und der Grafikspeicher ist frei für Spiele. Die nächste Nachricht im Chat startet es von selbst wieder. Bilder und Videos zählen als Arbeit. Einstellbar unter Einstellungen → „Strata im Leerlauf“ (nie / 5 / 10 / 20 / 30 / 60 Minuten)

## 1.21.2
- Die längere Wartezeit fürs Bild-Werkzeug wird jetzt auch bei bestehenden Installationen beim Start übernommen

## 1.21.1
- **Fix: Strata und Bildmodell gleichzeitig im Grafikspeicher.** Bei mehreren Bildern hintereinander (z. B. vorne/links/rechts/hinten) hat die Suite Strata nach jedem Bild wieder gestartet – während das nächste Bild schon lief. Jetzt:
  - Strata startet erst wieder, wenn **kein** Bild/Video mehr wartet (4 Bilder = 1× Pause, 1× Neustart)
  - Startet Strata gerade noch, wartet das nächste Bild ab und pausiert Strata dann, statt beide Modelle zu laden
  - Anfragen aus dem Chat starten Strata nicht, solange Bilder/Videos laufen
- Skill „Bild-Prompts“: mehrere Bilder (Ansichten, Varianten) schickt der Agent gleichzeitig in einer Antwort ab – das spart die Neustarts dazwischen
- Wartezeit für das Bild-Werkzeug auf 60 Minuten erhöht (für mehrere Bilder in der Warteschlange) – gilt ab 1.21.2 auch für bestehende Installationen

## 1.21.0
- **Neues Bildmodell FLUX.2 Klein 9B** (~19 GB): das aktuelle Modell der FLUX-Macher und bei der Genauigkeit klar vorne – hält sich an Anzahl, Farben, Anordnung und „wer trägt was“. Sehr schnell (4 Schritte), Textverständnis (Qwen3 8B) im Arbeitsspeicher. Kann auch selbst mit Referenzbildern arbeiten (gleiche Figur, Bild anpassen), ohne auf Qwen-Image-Edit umzuschalten. Lizenz: nur nicht-kommerziell; Nacktheit wurde beim Training herausgefiltert
- Skill „Bild-Prompts“ kennt Klein 9B und wann es die beste Wahl ist

## 1.20.0
- **Neu: Server-Modus** für einen eigenen KI-Rechner ohne Desktop (Ubuntu Server). Ein Befehl installiert alles als Systemdienst, bedient wird im Browser vom eigenen PC aus, geschützt mit Passwort. Anleitung im README
- **Strata beendet sich im Server-Modus nach 10 Minuten ohne Arbeit** (einstellbar) und startet bei der nächsten Nachricht von selbst wieder – auch wenn sie von SillyTavern oder Foundry kommt
- **Herunterfahren fragt im Server-Modus nach:** nur die Dienste oder der ganze Rechner
- **Server aufwecken:** Starter fürs Startmenü am eigenen Linux-PC, der den Server per Wake-on-LAN weckt und die Oberfläche öffnet
- Projekte lassen sich im Server-Modus als Archiv herunterladen
- Neues Modell in der Liste: Qwen3.8-Flash-Next IQ3_XXS

## 1.19.2
- **Dauer im Chat:** unter jedem erzeugten Bild und Video steht jetzt klein, wie lange es gedauert hat, mit welchem Modell und in welcher Größe (z. B. „⏱ 3 Min. 12 Sek. · Chroma1-HD · 1408×2048“). Der Agent nennt die Dauer außerdem in seiner Antwort
- Dauer, Modell, Größe und Seed werden zu jedem Bild als kleine .json-Datei daneben gespeichert

## 1.19.1
- **Fix: waagerechte Streifen in Bildern.** Die kamen vom zweiten Malschritt in 2K: Chroma und andere FLUX-Modelle sind auf ~1 Megapixel trainiert und bekommen darüber feine waagerechte Linien – mal mehr, mal weniger, je nach Bild. Jetzt wird immer in ~1 MP gemalt und danach mit einem **KI-Hochskalierer (RealESRGAN, ~64 MB, lädt beim ersten Mal)** sauber auf 2K gebracht. Das gilt auch beim Anpassen mit Vorlage
- Wer lieber den alten Weg will (mehr neu gemalte Details, aber Streifen möglich): Modelle → Bildgenerator → „Weg zu 2K“ → „Mehr Details“

## 1.19.0
- **Videos und GIFs aus Bildern:** neues Modell **Wan 2.2 Fast (Video)** (Wan 2.2 TI2V 5B in der schnellen 3-Schritte-Fassung, ~17 GB, Apache 2.0). Im Chat z. B. „mach das letzte Bild lebendig“ oder „mach daraus ein GIF“ – der Agent beschreibt die Bewegung und die Suite macht ein 2–7 Sekunden langes Video (16 Bilder/s, ~480p), auf Wunsch zusätzlich ein GIF. Geht auch ganz ohne Bild, nur aus Text
- Videos laufen direkt im Chat als Player (mit Vor-/Zurückspulen), GIFs erscheinen als Bild; gespeichert wird im Bilder-Ordner als MP4/GIF
- Umwandeln in MP4/GIF übernimmt ffmpeg – ist es nicht installiert, lädt die Suite es automatisch in ihren eigenen Ordner
- Die Animation im Chat zeigt auch den Fortschritt beim Video („Animiert dein Bild …“)

## 1.18.0
- **Gleiche Figur, gleiches Gesicht – Charaktere:**
  - Neues Bildmodell **Qwen-Image-Edit 2511** (Charakter-Treue, ~22 GB): malt dieselbe Figur nach Referenzbildern in neuen Szenen, Posen und Outfits oder gleicht das Gesicht in einem anderen Bild an. Die Suite nimmt es automatisch, sobald Referenzbilder im Spiel sind; das Textverständnis läuft im Arbeitsspeicher
  - **Charaktere speichern:** Name, feste Beschreibung und bis zu 3 Referenzbilder – im Chat einfach „speicher das als Magnus“, später „mal Magnus in der Taverne“. Übersicht und Löschen unter Modelle → Bildgenerator → Charaktere
  - **Chroma-Look mit gleichem Gesicht:** Chroma malt die Szene, danach gleicht Qwen-Image-Edit das Gesicht an den gespeicherten Charakter an
  - Mehrere Figuren in einem Bild mit mehreren Referenzen
- Skill „Bild-Prompts“ beschreibt die Abläufe; das Bild-Werkzeug kennt die gespeicherten Charaktere

## 1.17.0
- **Chroma auf maximale Detailtreue getrimmt:**
  - Textverständnis (T5) jetzt in voller Genauigkeit (fp16 statt Q8) – Chroma versteht lange, gegliederte Beschreibungen genauer. Läuft im Arbeitsspeicher/Prozessor und spart dafür Grafikspeicher (einmalig ~9,8 GB Download, die alte kleinere Datei wird gelöscht)
  - Einstellung wie von stable-diffusion.cpp für Chroma empfohlen (DiT-Maske aus)
  - Neue **Chroma-Qualität „Maximal“** (Standard): Sampler res_2s mit Beta-Zeitplan – feinere Details und sauberere Strukturen, dafür langsamer. „Standard“ ist etwa doppelt so schnell
- **LoRAs:** kleine Zusatzdateien von Civitai oder Hugging Face, die einem Bildmodell mehr Realismus, mehr Details oder einen Stil beibringen – per Link hinzufügen, an/aus schalten, Stärke einstellen. Sie gelten automatisch für jedes Bild mit dem passenden Modell, Stichwörter der LoRA werden mitgegeben
- **Chroma-Varianten als eigenes Modell:** Fotorealismus-Feinabstimmungen von Chroma (z. B. „Uncanny Photorealism“) lassen sich jetzt per Link hinzufügen; sie nutzen Chromas Textverständnis und VAE mit

## 1.16.1
- **ChatGPT-Bildstil nach ChatGPTs eigener Vorlage:** Der Agent schreibt Bildbeschreibungen jetzt so, wie ChatGPT es intern macht – lang (200–300 Wörter) und gegliedert in Figur, Kleidung/Rüstung, Ausrüstung, Pose und Bildaufbau, Umgebung sowie Licht und Farbpalette, dazu eine Negativ-Liste passend zum Bild (z. B. „glattrasiert, Schwert, Schild fehlt“). Neues Beispiel: der Paladin mit Kriegshammer
- Stil „Wie ChatGPT“ übernimmt ChatGPTs Stilbeschreibung (AAA-Fantasy-RPG-Charakterkunst, fotorealistische Darstellung, echte Metallreflexe, Leder- und Stoffstruktur, Stickerei, globale Beleuchtung) und die passende allgemeine Negativ-Liste (falsche Hände, abgeschnittene Füße, Plastik-Look, flaches Licht …)

## 1.16.0
- **Bildmodell direkt im Chat wechseln:** unten im Chat neben der Modellauswahl gibt es jetzt „🎨 [Bildmodell] ▾“. Ein Klick zeigt alle installierten Bildmodelle (mit „unzensiert“ und Tempo) – auswählen, fertig. Das gewählte Modell gilt ab dem nächsten Bild als Standard; „Bildmodelle verwalten …“ springt in der Suite direkt zum Bildgenerator

## 1.15.1
- **Fix: Chats umbenennen ging nicht:** im Namensfeld hat die Enter-Taste den ersten Knopf („Abbrechen“) ausgelöst statt „Speichern“. Jetzt speichert Enter – das gilt für alle Eingabefenster der Suite (neues Projekt, neue Gruppe usw.)
- Umbenennen gilt jetzt auch im Chat selbst (Reiter oben), und ein Umbenennen dort übernimmt die Chat-Liste links

## 1.15.0
- **Originaltreue beim Anpassen deutlich höher:**
  - **Nur einen Bereich ändern:** der Agent (der das Bild sehen kann) markiert die Stelle, um die es geht – nur dort wird neu gemalt, alles außerhalb bleibt wie im Original (weich auslaufende Maske, keine harten Kanten)
  - Mit Vorlage wird jetzt direkt in 2K gemalt statt in zwei Durchgängen – der zweite Durchgang hat das Bild bisher noch einmal verändert
  - Vorsichtigere Standard-Stärke fürs ganze Bild (0,35 statt 0,45); im markierten Bereich 0,65
- Skill „Bild-Prompts“: wann ein Bereich markiert wird und wie man ihn schätzt

## 1.14.0
- **Bilder anpassen statt neu malen:** Bisher hat der Agent bei „pass das Bild an, aber lass das meiste gleich“ ein ganz neues Bild gemalt – das Bild-Werkzeug konnte nur aus Text malen. Jetzt kann es eine **Vorlage** nehmen (Bild-zu-Bild): das Bild, das du in den Chat gelegt hast (z. B. von ChatGPT), dein zuletzt erzeugtes Bild oder ein beliebiges Bild aus dem Chat. Aufbau, Pose, Licht und Stil bleiben dabei weitgehend erhalten, die **Stärke** (0,2 fast gleich bis 0,8 stark verändert) bestimmt, wie viel sich ändert
- Format und Seitenverhältnis kommen automatisch aus der Vorlage, gerendert wird wie gewohnt in 2K
- Skill „Bild-Prompts“: der Agent beschreibt beim Anpassen das ganze Bild mit der Änderung, wählt die Stärke passend und korrigiert sie, wenn die Änderung nicht durchkommt oder das Bild zu anders wird. Auch kleine Korrekturen an eigenen Bildern laufen jetzt über die Vorlage – stabiler als nur der gleiche Seed

## 1.13.0
- **Bild-Animation ist jetzt Teil des Chats:** die Karte erscheint direkt unter dem Aufruf des Bild-Werkzeugs im Verlauf (scrollt mit) statt über dem Chat zu schweben. Ist das Bild in der Antwort, verschwindet die Karte
- **Kleinere Vorschau:** Karte und Bilder im Chat sind kleiner – zum Vergrößern einfach anklicken
- **„Denkt nach“ ohne Einzelheiten:** im Verlauf steht nur noch „Denkt nach“. Ein Klick darauf (oder oben rechts auf „🧠 Denkschritte“) öffnet eine Liste mit den genauen Denkschritten, nach Fragen sortiert und live, solange das Modell denkt

## 1.12.2
- **Bilder in den Chat legen:** Qwen4-35B-A3B (alle Varianten, auch die unzensierten) und Qwen3.8-Flash-Next haben einen eingebauten Bildleser – der Chat wusste das bisher nicht und hat Bilder abgelehnt. Jetzt kannst du Bilder anhängen (Büroklammer/＋ oder reinziehen) und z. B. fragen „was ist auf dem Bild?“ oder „mach mir so einen Charakter“

## 1.12.1
- **„Wie ChatGPT“ noch näher an ChatGPT:** statt gemalter Optik jetzt fotorealistisch gerenderte Fantasy-Szene – echte Hautstruktur, einzelne Haarsträhnen, scharfe Filigran-Metallarbeiten, Low-Key-Kinolicht, Filmlook mit Farbgrading, feines Filmkorn, durchgehend scharf statt verschwommenem Hintergrund. Die Negativ-Liste hält jetzt auch den weichen „Digital Painting“-Look fern
- **Chroma1-HD gründlicher:** 40 statt 30 Schritte, etwas stärkere Führung (CFG 4,5) und ein kräftigerer 2K-Durchgang, der mehr Details hinzufügt statt nur zu vergrößern (dauert dafür länger)

## 1.12.0
- **Fix: Strata startete nicht mehr** („nachgeregelt um 4988 MB“). Die Nachregelung der Grafikspeicher-Grenze aus 1.10.0 hat sich verschätzt und Strata so wenig Platz gelassen, dass das Modell nicht mehr passte. Jetzt: zwei Messungen (die kleinere zählt), höchstens 2 GB Nachregelung, und passt das Modell damit nicht, startet Strata automatisch ohne. Alte Nachregelungen werden verworfen
- Strata wird nicht mehr extra gestartet, nur weil der Chat nebenbei einen Titel vergeben will
- **Rechtsklick auf einen Chat:** Öffnen, Anpinnen, in eine Gruppe verschieben (oder neue Gruppe), Umbenennen, Löschen. Gruppen lassen sich auf- und zuklappen, per Rechtsklick umbenennen oder auflösen; angepinnte Chats stehen oben
- **Animation direkt im Chat** statt der Leiste darüber (wie bei ChatGPT/Gemini): eine Karte mit schimmerndem Rahmen, in der das Bild beim Malen langsam scharf wird, mit Schritt, Zeit und Fortschritt. Oben im Chat zeigt ein kleiner Hinweis, was Strata macht (liest ein, denkt nach, schreibt · Tokens/s, startet, Pause fürs Bild)
- **Klick auf ein Bild im Chat** = groß ansehen, mit „Speichern“

## 1.11.1
- **Bildstil „Wie ChatGPT“ neu abgestimmt** (nach einem Vergleich mit einem echten ChatGPT-Bild): statt glatter, fast Anime-artiger Illustration jetzt detailreiche, halb-realistische Fantasy-Malerei mit Kinolicht aus echten Lichtquellen, Hautstruktur, aufwendigen Stoffen und Schmuck, Tiefe im Hintergrund und dynamischem Blickwinkel. Bei Chroma und eigenen Modellen hält eine passende Negativ-Liste Anime-, Comic- und Plastik-Look fern
- **Skill „Bild-Prompts“:** der Agent beschreibt jetzt wie ChatGPT eine ganze Filmszene in sechs Teilen (Figur mit echten Details, Kleidung und Material, Pose in Bewegung, Ort mit Tiefe, Kamera, Licht) – mit neuem Beispiel

## 1.11.0
- **Bilder erscheinen jetzt direkt im Chat.** Die Chat-Oberfläche hat Bilder von der Suite blockiert (Sicherheitsregel: nur Bilder von der eigenen Adresse) – darum stand dort nur der Bildtitel. Der Chat läuft jetzt über einen kleinen Vermittler der Suite, der die Bilder unter derselben Adresse ausliefert
- **Statusleiste über dem Chat:** zeigt immer, was gerade passiert – „🧠 Qwen4 … schreibt · 35 Tokens/s“, „macht Pause, solange das Bild entsteht“, „🎨 Chroma1-HD – malt · Schritt 12/30 · 2048×1408 · 1:12“ mit Fortschrittsbalken und Live-Vorschau, die sich beim Malen langsam schärft. Fertige Bilder dort anklicken = groß ansehen
- **Bilder standardmäßig in 2K** (längste Seite 2048 Pixel): erst in der Größe gemalt, für die die Modelle trainiert sind, dann mit einem zweiten Durchgang sauber auf 2K vergrößert – so gibt es keine doppelten Körper oder verzerrten Bilder. Nennst du eine Auflösung („in 1920x1080“), gilt die. Umschaltbar im Tab Modelle → Bildgenerator (2K / Normal)
- Der Agent sagt nicht mehr „Hier ist das Bild“, bevor es fertig ist, und meldet Fehler ehrlich
- Mitgelieferte Skills werden nach einem Update automatisch aufgefrischt

## 1.10.0
- **Einfache Chats:** neuer Bereich „💬 Chats“ links – einfach losreden, ohne Projekt (Ideen, Fragen, D&D-Charakter bauen …). Jeder Chat hat einen eigenen kleinen Ordner, bekommt automatisch einen Titel und lässt sich umbenennen oder löschen
- **„Als Projekt speichern“:** wird aus einem Chat doch was Größeres, macht ein Klick ein Projekt (mit Git) daraus – alle Dateien kommen mit, der bisherige Verlauf liegt als Chatverlauf.md im Projekt
- **Grafikspeicher-Anzeige korrigiert:** Die Werte pro Programm waren viel zu hoch (die Summe lag über der Größe der Karte), weil der Kernel auch ausgelagerte und mit dem Desktop geteilte Puffer mitzählt. Jetzt zählt nur, was wirklich im Grafikspeicher liegt. Neu: übersichtlich Strata / Desktop & Programme / frei
- **Obergrenze für Strata wird jetzt eingehalten:** Strata nahm sich mehr als die Reserve versprach. Die Suite misst nach dem Start nach, startet Strata bei Überschreitung einmal mit passender Reserve neu und merkt sich die Korrektur für dieses Modell

## 1.9.0
- **Bildmodelle zur Auswahl** (Tab Modelle → Bildgenerator): installieren, wechseln und löschen wie bei den Sprachmodellen
  - **Chroma1-HD** (neu, empfohlen): unzensiert, Apache 2.0, sehr gute Qualität bei Foto, Fantasy, Anime und Kunst – gründlicher (30 Schritte), dafür langsamer; ~15 GB
  - **Z-Image Turbo** (neu): weitgehend ungefiltert, Apache 2.0, schnell (8 Schritte), sehr realistische Fotos; ~11 GB
  - **Qwen-Image 2.1 Turbo** wie bisher (bleibt installiert, wer es schon hat)
- **Eigenes Modell per Link:** Civitai-Modellseite oder Hugging-Face-Datei einfügen – SDXL, Pony, Illustrious oder SD 1.5. Optional ein Civitai-API-Schlüssel, falls Civitai den Download sonst verweigert (bleibt lokal, wird nirgends angezeigt)
- **Im Chat wechseln:** „mach das mit Chroma“ – der Agent kennt die installierten Modelle und bleibt beim Nachbessern beim selben Modell; Chroma und eigene Modelle verstehen auch „was nicht im Bild sein soll“
- Skill „Bild-Prompts“ kennt jetzt die Eigenheiten der Modelle (z. B. Stichwort-Prompts für Pony/Illustrious)

## 1.8.1
- **Bilder im ChatGPT-Stil:** neuer Standard-Bildstil „Wie ChatGPT“ (poliert, natürliche Farben, weiches Kinolicht, klare Bildaufteilung); dazu Foto, Fantasy-Gemälde, Anime, Comic, Pixel Art oder kein Zusatz – Standard wählbar im Tab Modelle, im Chat kannst du jederzeit einen anderen Stil verlangen
- **Skill „Bild-Prompts wie ChatGPT“:** der Agent schreibt deine kurzen Wünsche wie ChatGPT in ausführliche Bildbeschreibungen um, wählt das passende Format (Portrait, Szene, D&D-Token, Battlemap) und bessert gezielt nach. Wird mit dem Bildgenerator automatisch installiert

## 1.8.0
- **Bildgenerator im Chat:** Sag dem Agenten einfach, was du sehen willst („mal mir einen Zwergenschmied in seiner Schmiede“). Er erzeugt das Bild, zeigt es direkt im Chat und bessert nach, wenn du sagst, was dir nicht passt (gleicher Seed, angepasste Beschreibung)
- Läuft lokal auf der Grafikkarte: Qwen-Image-2.1-Turbo (dasselbe Bildmodell und dieselben Dateien mit Prüfsummen wie bei Strata) über das fertig gebaute stable-diffusion.cpp mit Vulkan – Windows und Linux, nichts zu kompilieren
- Reicht der Grafikspeicher nicht für beides, pausiert die Suite Strata für das Bild kurz und startet es danach wieder
- Tab Modelle → „Bildgenerator“: Installieren (Qualität wählbar, ~10–14 GB), Bilder im Chat ein/aus, Schnelltest, Galerie; alle Bilder liegen im Programmordner unter „Bilder“

## 1.7.1
- **„Installiert“ stimmt jetzt pro Modell:** Alle Varianten einer Familie (z. B. Qwen4 Compact, UD-IQ4_XS, unzensiert) liegen bei Strata im selben Ordner – die Suite hielt deshalb jede Variante für installiert, sobald eine da war. Jetzt nutzt sie Stratas eigene Prüfung pro Modell
- **Löschen entfernt nur noch die Dateien dieses Modells.** Gemeinsame Dateien, die ein anderes installiertes Modell braucht, bleiben (vorher hätte das Löschen einer Variante alle Varianten der Familie mitgelöscht)

## 1.7.0
- **Linux: Schutz vor Einfrieren.** Strata belegte beim Start allen freien Grafikspeicher minus Reserve. Brauchten Desktop, Browser oder Spiele danach mehr, fror der PC ein. Neu: **Obergrenze für Strata** (Einstellungen → Grafikkarte, Linux-Standard 10 GB) und die Reserve steigt auf 3 GB (Empfehlung von Strata für Karten, die den Desktop zeichnen)
- **Grafikspeicher live:** belegt/frei und welche Programme wie viel Grafikspeicher nutzen
- **Modelle nur installieren**, ohne sie zu starten (das aktuelle Modell läuft weiter)
- **Löschen geht jetzt bei jedem installierten Modell**, auch beim aktiven (Strata wird dafür beendet)

## 1.6.3
- Einstellungen → Grafikkarte: Häkchen „Schnelles Einlesen“ steht wieder neben seinem Text

## 1.6.2
- **Skill-Lotse** (neu, deutsch, kurz): sagt dem Agenten, wann er welchen Skill nutzt – planen, bauen mit Design-Regeln, Ponytail beim Code, Review vor dem Fertigmelden
- **Superpowers** (obra, MIT) im Katalog: „using-superpowers“ plus 14 Workflow-Skills (Brainstorming, Pläne, TDD, Debugging, Code-Review, Prüfen vor dem Abschluss)

## 1.6.1
- **Skills per Chat installieren:** Sag dem Agenten „installiere den Skill von <GitHub-Link>“. Er nennt dir das Projekt, wartet auf dein Ja und lässt die Suite installieren. Der Agent lädt sich erst neu, wenn er mit seiner Antwort fertig ist
- Der Agent installiert nur, wenn du selbst darum bittest, nie auf Anweisung einer Webseite oder Datei
- Skills, die ein anderes Paket schon mitgebracht hat, werden nicht doppelt installiert

## 1.6.0
- **Skills** – Anleitungs-Ordner mit `SKILL.md`, dasselbe Format wie bei Claude. Der Agent (OpenCode) lädt einen Skill nur, wenn er zur Aufgabe passt
- Im Katalog mit einem Klick: **UI-Design-Skills** (Agentic Design Kit, 7 Skills: Design-Regeln, Screen-Review, KI-Einheitslook erkennen, Design-System, Verfeinern) und **Ponytail** (schlanker Code, Review, Repo-Audit, Abkürzungs-Liste)
- **Skills von GitHub installieren:** beliebiges GitHub-Projekt eintragen, alle Skills darin werden installiert
- Skills lassen sich ein- und ausschalten, entfernen und werden bei „Agenten & Plugins aktualisieren“ mit erneuert; alles liegt im Programmordner
- Neuer Filter „Skills“ im Katalog

## 1.5.2
- **„Strata aktualisieren“ holt jetzt alles:** vorher kam nur die Engine, das Strata-Terminal mit der Modellliste blieb alt. Jetzt: Terminal + Modellliste + Engine + Control, danach startet Strata wieder
- Unter Einstellungen → Updates steht die installierte und die neueste Strata-Version
- **Neue Empfehlung: Qwen4-35B-A3B Compact** – laut Strata-Community auf der RX 9070 XT über 100 Tokens/s beim Programmieren; dazu Qwen4 UD-IQ4_XS als genauere Variante. Qwen3.8-Flash-Next bleibt wählbar
- **Schnelles Einlesen für AMD RX 9000** (Einstellungen → Grafikkarte, freiwillig): liest lange Texte etwa doppelt so schnell ein
- Strata-Daten („Strata-Home“) bleiben jetzt auch im Programmordner

## 1.5.1
- **Qwen4-35B-A3B** (neuestes Qwen, Dez. 2026) als Vorschlag in der Modellliste – Strata-Version „Compact“ für 16-GB-Karten, stark beim Programmieren
- **Unzensierte Modelle:** Muse-Glimmer 1.5 30B (passt ganz auf die Grafikkarte, gut für Rollenspiel) und Qwen4-35B-A3B unzensiert als Vorschläge; in der Strata-Modellsuche neuer Filter „🔓 Unzensiert“ (24 Varianten) und „🆕 Qwen4“
- Modelle, die nur für NVIDIA-Karten gebaut sind, werden in der Suche gekennzeichnet
- Linux-Installer: Abbruch beim Ermitteln der Node.js-Version behoben

## 1.5.0
- **Läuft jetzt auch unter Linux (CachyOS & Co.):** Installation mit einem Befehl im Terminal, Installationsordner frei wählbar, alles bleibt im Programmordner (eigenes Node.js, GitHub-CLI, OpenCode, Strata, Modelle). Starter im Startmenü und auf dem Desktop, Deinstallationsskript, Ein-Klick-Update wie unter Windows
- **Grafikkarte:** neue Einstellung, wie viel Grafikspeicher Strata für Desktop und Spiele frei lässt (Linux: standardmäßig 2 GB, damit der Desktop nicht hängt)
- **Plugin-Suche** im offiziellen MCP-Verzeichnis: suchen, ansehen, per Klick installieren – braucht ein Plugin einen Schlüssel, fragt die Suite danach
- **Beliebt fürs Programmieren:** neue Vorschläge – DeepWiki (fremden Code verstehen), Code-Suche auf GitHub (grep.app), Chrome DevTools, offizieller GitHub-Server (nutzt deine Anmeldung) sowie die Agenten Fehlersucher, Planer, Sicherheits-Prüfer und Aufräumer
- Katalog durchsuchbar, „Terminal mit allen Werkzeugen“ unter Einstellungen → Dienste & Wartung

## 1.4.0
- **Strata-Modellsuche** im Tab „Modelle“: alle Modelle, die Strata herunterladen und starten kann (Qwen4, Qwen3.8-Flash-Next und Varianten, Inkling, Hy4, Ling u. a.), mit Download-Größe, Speicherbedarf und Stratas Einschätzung für deinen PC („passt“, „knapp“, „langsamer“)
- Suchen nach Namen und Stichworten, Filter „Passt auf meinen PC“, „Installiert“, „Empfohlen“, „Liest Bilder“
- Direkt aus der Suche installieren & starten, wechseln oder löschen – ersetzt das Feld „Weiteres Modell hinzufügen“

## 1.3.0
- **Modell-Wächter:** Die Suite prüft beim Start und alle 6 Stunden, ob es ein Qwen4-Coding-Modell gibt – in der offiziellen Strata-Modellliste und bei Hugging Face (Qwen, Strata-Pakete, ISTA-DASLab). Bei einem Fund erscheint oben „🧠 Neues Modell!“, Details stehen im Tab „Modelle“
- Suchbegriffe sind änderbar (z. B. weitere Modelle beobachten), „Jetzt prüfen“ per Knopf

## 1.2.0
- **Modell-Schnellwechsel im Chat:** In der Modellauswahl stehen alle installierten Strata-Modelle. Wählst du ein anderes und schickst eine Nachricht, beendet die Suite Strata, startet es mit dem gewählten Modell neu und reicht deine Nachricht danach weiter (1–3 Minuten, Fortschritt unten rechts)
- **Strata startet automatisch:** Ist Strata aus und du schreibst im Chat, startet die Suite es von selbst
- Der Agent muss für einen Modellwechsel nicht mehr neu geladen werden – laufende Sitzungen bleiben erhalten

## 1.1.2
- Modell-Auswahl im Chat: Strata-Modell erschien doppelt (Strata merkt sich jedes früher genutzte Modell). Jetzt steht nur das aktive Modell drin, mit Größe im Namen (z. B. „Qwen3.8-Flash-Next IQ2_XS (Strata, local)“)

## 1.1.1
- **Strata erscheint jetzt im Chat:** Strata trägt sich im neuen OpenCode-Format ein, der Chat liest aber das alte – die Suite trägt Strata jetzt in beiden Formaten ein (auch bei bestehenden Installationen, automatisch beim Start)
- **Nur Strata als Standard:** Die kostenlosen Cloud-Modelle von OpenCode (z. B. „Big Pickle“) sind gesperrt, damit der Agent nie still in die Cloud ausweicht. Unter Einstellungen → „KI für den Agenten“ kannst du sie bewusst erlauben
- **Hinweis im Chat**, wenn Strata aus ist – mit Start-Knopf
- **Hochladen** holt vorher automatisch den neuesten Stand von GitHub (keine Konflikte mehr, wenn am selben Branch woanders etwas geändert wurde)

## 1.1.0
- Neuer Name: **Ascandir - Strata Suite** (vorher „Strata Control Center“) – eine bestehende Installation wird beim Update übernommen
- **Ein-Klick-Updater:** Die Suite prüft GitHub auf neue Versionen, zeigt oben „⬆ Update“ und installiert das Update per Klick – Strata läuft dabei weiter
- Releases werden automatisch über GitHub Actions gebaut
- GitHub-Reiter: Nach „Herunterladen“ wechselt der Knopf sofort auf „Öffnen“

## 1.0.1
- GitHub-Reiter: Knopf-Anzeige nach dem Herunterladen korrigiert

## 1.0.0
- Erste Version: Setup mit frei wählbarem Ordner, Ersteinrichtung (Git, GitHub-CLI, OpenCode, Strata fürs Heimnetz, Grundausstattung an Agenten)
- Schreibtempo live, Projekte, GitHub, Agenten & Plugins, Modelle, Updates, Heimnetz-Zugriff mit API-Key, Herunterfahren
