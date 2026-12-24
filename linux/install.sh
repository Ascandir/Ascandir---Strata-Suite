#!/usr/bin/env bash
# Ascandir - Strata Suite - Installer fuer Linux (CachyOS, Arch, Fedora, Ubuntu ...)
#
# Installieren (im Terminal):
#   curl -fsSL https://raw.githubusercontent.com/Ascandir/Ascandir---Strata-Suite/main/linux/install.sh | bash
#
# - Der Installationsordner ist frei waehlbar. ALLES landet dort: Programm, Node.js, GitHub-CLI, OpenCode,
#   Strata, KI-Modelle, Einstellungen, Caches. Ausserhalb kommen nur die zwei Starter (Startmenue + Desktop) dazu.
# - Ein zweites Mal ausfuehren = reparieren/aktualisieren (Einstellungen, Projekte und Modelle bleiben).
#
# Optional (z. B. fuer Tests):  STRATA_SUITE_DIR=/pfad  STRATA_SUITE_TARBALL=/datei.tar.gz  NODE_TARBALL=/node.tar.gz
#                               STRATA_SUITE_NO_START=1  STRATA_SUITE_NO_SHORTCUTS=1
set -euo pipefail

REPO="Ascandir/Ascandir---Strata-Suite"
PKG_URL="${STRATA_SUITE_URL:-https://github.com/$REPO/releases/latest/download/Ascandir-Strata-Suite-Linux.tar.gz}"
APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
DESKTOP_ID="ascandir-strata-suite.desktop"

say()  { printf '\033[1;35m==>\033[0m %s\n' "$*"; }
info() { printf '    %s\n' "$*"; }
die()  { printf '\033[1;31mFehler:\033[0m %s\n' "$*" >&2; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }
HAS_TTY=0
if [ -r /dev/tty ] && ( : </dev/tty ) 2>/dev/null; then exec 3</dev/tty; HAS_TTY=1; fi
ask() {   # ask "Frage" "Vorgabe" -> Antwort auf stdout
  local q="$1" def="$2" a=""
  if [ "$HAS_TTY" = 1 ]; then printf '%s [%s]: ' "$q" "$def" >&2; IFS= read -r a <&3 || a=""
  elif [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && have kdialog; then a="$(kdialog --title 'Strata Suite' --inputbox "$q" "$def" 2>/dev/null || true)"
  elif [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && have zenity; then a="$(zenity --entry --title 'Strata Suite' --text "$q" --entry-text "$def" 2>/dev/null || true)"
  fi
  printf '%s' "${a:-$def}"
}
yes_no() {  # yes_no "Frage" J|N
  local a; a="$(ask "$1 (j/n)" "$2")"; case "$a" in [jJyY]*) return 0 ;; *) return 1 ;; esac
}

printf '\n\033[1m  Ascandir - Strata Suite  ·  Linux-Installation\033[0m\n\n'
[ "$(uname -s)" = Linux ] || die "Dieses Skript ist fuer Linux. Unter Windows bitte das Setup (.exe) aus den Releases nehmen."
case "$(uname -m)" in x86_64|amd64) NODE_ARCH=x64 ;; aarch64|arm64) NODE_ARCH=arm64 ;; *) die "Prozessor $(uname -m) wird nicht unterstuetzt." ;; esac
for t in curl tar; do have "$t" || die "$t fehlt. Bitte installieren (CachyOS/Arch: sudo pacman -S $t)."; done

# ------------------------------------------------------------ Installationsordner
OLD=""
if [ -f "$APPS_DIR/$DESKTOP_ID" ]; then OLD="$(sed -n 's/^X-Ascandir-Root=//p' "$APPS_DIR/$DESKTOP_ID" | head -1)"; fi
DEF="${OLD:-$HOME/Gaming/AI/Strata}"
if [ -n "${STRATA_SUITE_DIR:-}" ]; then ROOT="$STRATA_SUITE_DIR"
else
  [ -n "$OLD" ] && info "Bisherige Installation gefunden: $OLD"
  info "In diesem Ordner landet ALLES (auch die KI-Modelle, rechne mit 40-120 GB)."
  ROOT="$(ask 'Installationsordner' "$DEF")"
fi
ROOT="${ROOT/#\~/$HOME}"
case "$ROOT" in /*) ;; *) ROOT="$PWD/$ROOT" ;; esac
ROOT="${ROOT%/}"
[ "$ROOT" != "$HOME" ] && [ "$ROOT" != "/" ] || die "Bitte einen eigenen Unterordner waehlen, nicht $ROOT selbst."
mkdir -p "$ROOT" || die "Ordner $ROOT kann nicht angelegt werden."
[ -w "$ROOT" ] || die "In $ROOT darf ich nicht schreiben."
say "Installiere nach: $ROOT"
FREE_GB=$(df -Pk "$ROOT" | awk 'NR==2 {print int($4/1024/1024)}')
[ "${FREE_GB:-999}" -ge 60 ] || info "Achtung: dort sind nur noch ${FREE_GB} GB frei – fuer ein KI-Modell braucht es meist 40 GB oder mehr."

# laeuft die Suite gerade? -> sauber beenden
PORT="$(grep -o '"port": *[0-9]*' "$ROOT/control-center/settings.json" 2>/dev/null | head -1 | grep -o '[0-9]*$' || true)"; PORT="${PORT:-4100}"
if curl -fsS --max-time 2 "http://127.0.0.1:$PORT/api/ping" 2>/dev/null | grep -q strata-suite; then
  say "Die Strata Suite laeuft noch – beende sie fuer das Update ..."
  curl -fsS -X POST --max-time 5 "http://127.0.0.1:$PORT/api/shutdown" >/dev/null 2>&1 || true
  for _ in $(seq 1 120); do curl -fsS --max-time 1 "http://127.0.0.1:$PORT/api/ping" >/dev/null 2>&1 || break; sleep 1; done
fi

# ------------------------------------------------------------ Git (vom System)
if ! have git; then
  say "Git fehlt (wird fuer GitHub gebraucht)."
  if have pacman && yes_no "Jetzt mit 'sudo pacman -S --needed git' installieren? Dein Passwort tippst du selbst ein" j; then
    sudo pacman -S --needed --noconfirm git || info "Git konnte nicht installiert werden – spaeter: sudo pacman -S git"
  else info "Bitte spaeter selbst installieren (CachyOS: sudo pacman -S git)."; fi
fi

# ------------------------------------------------------------ Programm
WORK="$(mktemp -d "$ROOT/.install-XXXXXX")"; trap 'rm -rf "$WORK"' EXIT
if [ -n "${STRATA_SUITE_TARBALL:-}" ]; then cp "$STRATA_SUITE_TARBALL" "$WORK/pkg.tar.gz"
else say "Lade die neueste Strata Suite ..."; curl -fL --retry 3 --progress-bar -o "$WORK/pkg.tar.gz" "$PKG_URL" || die "Download fehlgeschlagen: $PKG_URL"; fi
mkdir -p "$WORK/pkg"; tar -xzf "$WORK/pkg.tar.gz" -C "$WORK/pkg" || die "Paket ist beschaedigt."
SRC="$WORK/pkg/strata-suite"; [ -f "$SRC/control-center/server.js" ] || die "Paket enthaelt keine Strata Suite."
rm -rf "$ROOT/control-center/public" "$ROOT/control-center/tools"
cp -a "$SRC/." "$ROOT/"
chmod +x "$ROOT"/*.sh "$ROOT"/linux/*.sh 2>/dev/null || true
VER="$(cat "$ROOT/control-center/version.txt" 2>/dev/null || echo '?')"
info "Version $VER"

# ------------------------------------------------------------ Node.js (eigenes, im Programmordner)
if [ ! -x "$ROOT/tools/node/bin/node" ]; then
  mkdir -p "$ROOT/tools/node"
  if [ -n "${NODE_TARBALL:-}" ]; then cp "$NODE_TARBALL" "$WORK/node.tar.gz"
  else
    say "Lade Node.js (LTS) ..."
    # erst ganz herunterladen, dann auswerten (sonst bricht curl ab, wenn die Auswertung frueh fertig ist)
    NV=""
    if curl -fsSL --retry 3 -o "$WORK/node-index.json" https://nodejs.org/dist/index.json; then
      NV="$(tr '}' '\n' < "$WORK/node-index.json" | grep -E '"lts": *"' | sed -n 's/.*"version": *"\(v[0-9.]*\)".*/\1/p' | sed -n 1p || true)"
    fi
    if [ -z "$NV" ] && curl -fsSL --retry 3 -o "$WORK/node-sums.txt" https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt; then   # Notloesung: neueste 24er-LTS
      NV="$(sed -n 's/.*node-\(v[0-9.]*\)-linux-.*/\1/p' "$WORK/node-sums.txt" | sed -n 1p || true)"
    fi
    [ -n "$NV" ] || die "Konnte die aktuelle Node.js-Version nicht ermitteln (nodejs.org erreichbar?)."
    curl -fL --retry 3 --progress-bar -o "$WORK/node.tar.gz" "https://nodejs.org/dist/$NV/node-$NV-linux-$NODE_ARCH.tar.gz" || die "Node.js-Download fehlgeschlagen."
  fi
  tar -xzf "$WORK/node.tar.gz" -C "$ROOT/tools/node" --strip-components=1 || die "Node.js konnte nicht entpackt werden."
fi
"$ROOT/tools/node/bin/node" --version >/dev/null || die "Node.js startet nicht."
info "Node.js $("$ROOT/tools/node/bin/node" --version)"

# ------------------------------------------------------------ Starter (Startmenue + Desktop)
ICON="$ROOT/control-center/public/icon.svg"
write_desktop() {  # write_desktop Datei
  cat > "$1" <<EOF
[Desktop Entry]
Type=Application
Version=1.5
Name=Ascandir - Strata Suite
GenericName=Lokale KI & Coding-Agent
Comment=Strata starten, mit dem Coding-Agenten arbeiten, Projekte auf GitHub
Exec="$ROOT/Strata-Suite.sh"
Path=$ROOT
Icon=$ICON
Terminal=false
Categories=Development;Utility;
Keywords=KI;AI;LLM;Strata;OpenCode;Agent;
StartupNotify=false
Actions=terminal;folder;uninstall;
X-Ascandir-Root=$ROOT

[Desktop Action terminal]
Name=Terminal mit allen Werkzeugen
Exec="$ROOT/Strata-Suite.sh" --terminal

[Desktop Action folder]
Name=Programmordner öffnen
Exec=xdg-open "$ROOT"

[Desktop Action uninstall]
Name=Deinstallieren …
Exec="$ROOT/Deinstallieren.sh"
EOF
  chmod +x "$1"
}
if [ "${STRATA_SUITE_NO_SHORTCUTS:-0}" != 1 ]; then
  mkdir -p "$APPS_DIR"; write_desktop "$APPS_DIR/$DESKTOP_ID"
  DESK="$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")"
  if [ -d "$DESK" ] && [ "$DESK" != "$HOME" ]; then
    write_desktop "$DESK/$DESKTOP_ID"
    have gio && gio set "$DESK/$DESKTOP_ID" metadata::trusted true 2>/dev/null || true
  fi
  have update-desktop-database && update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
  have kbuildsycoca6 && kbuildsycoca6 >/dev/null 2>&1 || true
  info "Starter angelegt: Startmenü (Entwicklung) und Desktop."
fi

say "Fertig! Version $VER ist installiert in $ROOT"
info "Starten: im Startmenü „Ascandir - Strata Suite“ – oder:  \"$ROOT/Strata-Suite.sh\""
info "Beim ersten Start richtet sich alles von selbst ein (GitHub-CLI, OpenCode, Strata, Agenten)."
if [ "${STRATA_SUITE_NO_START:-0}" != 1 ]; then
  say "Starte die Strata Suite ..."
  "$ROOT/Strata-Suite.sh" || true
fi
