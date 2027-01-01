# Ascandir - Strata Suite

Die lokale KI-Werkstatt: eine Weboberfläche für [Strata](https://github.com/Niko1221/Strata) (lokale KI auf dem eigenen PC) und den Coding-Agenten [OpenCode](https://opencode.ai). Damit lassen sich Programme bauen, GitHub-Projekte bearbeiten und hochladen. Außerdem stellt die Suite Strata als API im Heimnetz bereit, etwa für SillyTavern oder Foundry-Module.

## Installation unter Windows

1. Unter **[Releases](https://github.com/Ascandir/Ascandir---Strata-Suite/releases/latest)** die Datei `Ascandir-Strata-Suite-Setup-<Version>.exe` herunterladen.
2. Starten. Weil die Datei nicht signiert ist, warnt Windows: „Weitere Informationen“ → „Trotzdem ausführen“.
3. Den Installationsordner wählen. **Alles** landet dort, auch Modelle, Caches und Einstellungen. Nichts kommt nach AppData.
4. Danach öffnet sich die Oberfläche und richtet den Rest ein: Git, GitHub-CLI, OpenCode, Strata und die Grundausstattung an Agenten. Zum Schluss meldest du dich bei GitHub an und wählst ein KI-Modell.

## Installation unter Linux (CachyOS, Arch, Fedora, Ubuntu …)

Im Terminal (z. B. Konsole) eingeben:

```bash
curl -fsSL https://raw.githubusercontent.com/Ascandir/Ascandir---Strata-Suite/main/linux/install.sh | bash
```

1. Das Skript fragt nach dem **Installationsordner** (Vorgabe `~/Gaming/AI/Strata`). **Alles** landet dort: Programm, eigenes Node.js, GitHub-CLI, OpenCode, Strata, KI-Modelle, Einstellungen und Caches. Außerhalb kommen nur die Starter im Startmenü und auf dem Desktop dazu.
2. Fehlt Git, bietet das Skript `sudo pacman -S --needed git` an (das Passwort tippst du selbst ein).
3. Danach öffnet sich die Oberfläche im Browser und richtet den Rest ein – genau wie unter Windows.

Starten: im Startmenü unter **Entwicklung → Ascandir - Strata Suite** (Rechtsklick: Terminal mit allen Werkzeugen, Programmordner, Deinstallieren) oder `<Ordner>/Strata-Suite.sh`.
Grafikkarte (AMD): Es reicht der normale Kernel-Treiber (amdgpu/Mesa), ROCm muss nicht extra installiert werden. Unter **Einstellungen → Grafikkarte** lässt Strata standardmäßig 2 GB Grafikspeicher für den Desktop frei.
Heimnetz: Blockt die Firewall andere Geräte, einmal `sudo ufw allow 8080/tcp` eingeben.
Das Installationsskript ein zweites Mal ausführen = reparieren. Deinstallieren: `<Ordner>/Deinstallieren.sh`.

## Eigener KI-Server (Ubuntu Server, ohne Desktop)

Für einen zweiten Rechner, der nur die KI macht. Gedacht für AMD-Karten mit 16 GB und 64 GB RAM.

1. **Ubuntu Server 26.04 LTS** installieren und dabei „OpenSSH Server“ anhaken. Den Rechner per Netzwerkkabel anschließen.
2. Auf dem Server (oder per `ssh`) als normaler Benutzer eingeben:

```bash
curl -fsSL https://raw.githubusercontent.com/Ascandir/Ascandir---Strata-Suite/main/linux/install-server.sh | bash
```

3. Am eigenen PC `http://<Server-IP>:4100` öffnen, mit dem gewählten Passwort anmelden und ein Modell auswählen.

- **API für SillyTavern/Foundry:** `http://<Server-IP>:8090/v1`, den Key zeigt die Suite unter Einstellungen. Diese Adresse startet Strata bei Bedarf selbst.
- **Leerlauf:** Nach 10 Minuten ohne Arbeit beendet sich Strata (Einstellungen → KI-Server).
- **Herunterfahren** fragt, ob nur die Dienste oder der ganze Rechner ausgehen sollen.
- **Aufwecken:** Unter Einstellungen → KI-Server steht ein Befehl, der am Linux-PC den Starter „KI-Server“ anlegt. Wake-on-LAN muss im BIOS erlaubt sein.
- Die Verbindung ist unverschlüsselt (http) und fürs Heimnetz gedacht. **Im Router keine Ports dafür freigeben.**

## Updates

Die Suite prüft beim Start und danach alle paar Stunden, ob es hier ein neueres Release gibt. Wenn ja, erscheint oben **„⬆ Update“**. Ein Klick installiert das Update, und die Oberfläche startet neu. Strata läuft dabei weiter. Projekte, Modelle, Agenten und Einstellungen bleiben erhalten.

## Funktionen

- **Strata starten und beenden** per Knopf, mit Live-Anzeige des Schreibtempos (Token/s)
- **Agent-Chat** pro Projekt: OpenCode mit Websuche, Recherche-, Tester- und GitHub-Agent
- **Projekte:** lokale Liste, GitHub-Repos per Klick herunterladen und hochladen. Dateien, die nach Passwörtern oder Schlüsseln aussehen, werden dabei blockiert.
- **Agenten & Plugins:** Katalog, ein- und ausschalten, eigene anlegen, per Klick aktualisieren
- **Bildgenerator im Chat** (lokal, Modelle wählbar: Chroma1-HD, Z-Image Turbo, Qwen-Image oder eigene von Civitai/Hugging Face): Bild beschreiben, ansehen, nachbessern lassen
- **Skills** (SKILL.md, wie bei Claude): UI-Design-Skills und Ponytail per Klick, beliebige Skills von GitHub
- **Plugin-Suche** im offiziellen MCP-Verzeichnis (tausende Plugins) mit Installation per Klick, dazu eine Auswahl der beliebtesten Coding-Plugins und -Agenten
- **Modelle:** Strata-Modellsuche über alles, was Strata laden kann, mit Einschätzung für den eigenen PC; installieren, wechseln, löschen. Gewechselt werden kann auch direkt in der Modellauswahl im Chat: Die Suite startet Strata dann mit dem gewählten Modell neu.
- **Modell-Wächter:** meldet, sobald es ein gesuchtes Modell gibt (Standard: Qwen4-Coding-Modell), bei Strata oder auf Hugging Face
- **Heimnetz-API:** OpenAI-kompatibel mit API-Key, Adressen zum Kopieren
- **Herunterfahren:** beendet Agenten, Strata und die Oberfläche sauber
- **Deinstallieren** über Windows „Apps“ bzw. unter Linux mit `Deinstallieren.sh`. Projekte und Modelle können dabei erhalten bleiben.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `app/control-center/server.js` | Lokaler Server (Node.js, keine Zusatzpakete), Port 4100, nur `127.0.0.1` (im Server-Modus im Heimnetz, mit Passwort) |
| `app/control-center/public/` | Weboberfläche (Dark Mode) |
| `app/control-center/catalog.json` | Katalog der Agenten und Plugins |
| `app/control-center/launcher/` | Starter-EXE (C#) und Icon |
| `setup/Setup.cs` | Setup, stilles Update (`/update <ordner>`) und Deinstallation |
| `app/control-center/server-mode.js` | Server-Modus: Anmeldung, API-Tor (Port 8090), Leerlauf |
| `linux/` | Linux: Installer (`install.sh`), Starter, Update- und Deinstallationsskript |
| `build/build.sh` | Baut die Setup-EXE (mono + llvm-windres) und das Linux-Paket |
| `.github/workflows/release.yml` | Baut und veröffentlicht ein Release, sobald sich `VERSION` auf `main` ändert |

## Neue Version veröffentlichen

1. Änderungen machen und die Nummer in `VERSION` erhöhen (z. B. `1.1.1`).
2. Einen Abschnitt `## 1.1.1` in `CHANGELOG.md` schreiben. Er wird im Updater als „Was ist neu“ angezeigt.
3. Nach `main` pushen.
4. GitHub Actions baut das Setup und legt das Release `v1.1.1` an. Alle installierten Suiten bieten das Update dann an.
