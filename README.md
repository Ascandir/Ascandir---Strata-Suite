# Ascandir - Strata Suite

Die lokale KI-Werkstatt: eine Weboberfläche für [Strata](https://github.com/Niko1221/Strata) (lokale KI auf dem eigenen PC) und den Coding-Agenten [OpenCode](https://opencode.ai). Damit lassen sich Programme bauen, GitHub-Projekte bearbeiten und hochladen. Außerdem stellt die Suite Strata als API im Heimnetz bereit, etwa für SillyTavern oder Foundry-Module.

## Installation

1. Unter **[Releases](https://github.com/Ascandir/Ascandir---Strata-Suite/releases/latest)** die Datei `Ascandir-Strata-Suite-Setup-<Version>.exe` herunterladen.
2. Starten. Weil die Datei nicht signiert ist, warnt Windows: „Weitere Informationen“ → „Trotzdem ausführen“.
3. Den Installationsordner wählen. **Alles** landet dort, auch Modelle, Caches und Einstellungen. Nichts kommt nach AppData.
4. Danach öffnet sich die Oberfläche und richtet den Rest ein: Git, GitHub-CLI, OpenCode, Strata und die Grundausstattung an Agenten. Zum Schluss meldest du dich bei GitHub an und wählst ein KI-Modell.

## Updates

Die Suite prüft beim Start und danach alle paar Stunden, ob es hier ein neueres Release gibt. Wenn ja, erscheint oben **„⬆ Update“**. Ein Klick installiert das Update, und die Oberfläche startet neu. Strata läuft dabei weiter. Projekte, Modelle, Agenten und Einstellungen bleiben erhalten.

## Funktionen

- **Strata starten und beenden** per Knopf, mit Live-Anzeige des Schreibtempos (Token/s)
- **Agent-Chat** pro Projekt: OpenCode mit Websuche, Recherche-, Tester- und GitHub-Agent
- **Projekte:** lokale Liste, GitHub-Repos per Klick herunterladen und hochladen. Dateien, die nach Passwörtern oder Schlüsseln aussehen, werden dabei blockiert.
- **Agenten & Plugins:** Katalog, ein- und ausschalten, eigene anlegen, per Klick aktualisieren
- **Modelle:** installieren, wechseln, löschen
- **Heimnetz-API:** OpenAI-kompatibel mit API-Key, Adressen zum Kopieren
- **Herunterfahren:** beendet Agenten, Strata und die Oberfläche sauber
- **Deinstallieren** über Windows „Apps“. Projekte und Modelle können dabei erhalten bleiben.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `app/control-center/server.js` | Lokaler Server (Node.js, keine Zusatzpakete), Port 4100, nur `127.0.0.1` |
| `app/control-center/public/` | Weboberfläche (Dark Mode) |
| `app/control-center/catalog.json` | Katalog der Agenten und Plugins |
| `app/control-center/launcher/` | Starter-EXE (C#) und Icon |
| `setup/Setup.cs` | Setup, stilles Update (`/update <ordner>`) und Deinstallation |
| `build/build.sh` | Baut die Setup-EXE (mono + llvm-windres) |
| `.github/workflows/release.yml` | Baut und veröffentlicht ein Release bei jedem Tag `v*` |

## Neue Version veröffentlichen

1. Änderungen machen und die Nummer in `VERSION` erhöhen (z. B. `1.1.1`).
2. Einen Abschnitt `## 1.1.1` in `CHANGELOG.md` schreiben. Er wird als „Was ist neu“ im Updater angezeigt.
3. Committen und pushen, dann den Tag setzen: `git tag v1.1.1 && git push origin v1.1.1`
4. GitHub Actions baut das Setup und legt das Release an. Alle installierten Suiten bieten das Update dann an.
