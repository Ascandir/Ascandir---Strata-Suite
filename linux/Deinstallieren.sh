#!/usr/bin/env bash
# Ascandir - Strata Suite - Deinstallation unter Linux
# Beendet alles, entfernt die Starter und den Programmordner. Projekte und KI-Modelle kann man behalten.
ROOT="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
DESKTOP_ID="ascandir-strata-suite.desktop"
have() { command -v "$1" >/dev/null 2>&1; }
GUI=0; [ -t 0 ] || { [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && { have kdialog || have zenity; } && GUI=1; }
yes_no() {  # yes_no "Frage" -> 0 = ja
  if [ "$GUI" = 1 ] && have kdialog; then kdialog --title "Strata Suite deinstallieren" --yesno "$1"; return $?; fi
  if [ "$GUI" = 1 ]; then zenity --question --title "Strata Suite deinstallieren" --text "$1"; return $?; fi
  local a; printf '%s (j/n): ' "$1"; read -r a; case "$a" in [jJyY]*) return 0 ;; *) return 1 ;; esac
}
msg() { if [ "$GUI" = 1 ] && have kdialog; then kdialog --title "Strata Suite" --msgbox "$1"; elif [ "$GUI" = 1 ]; then zenity --info --text "$1"; else echo "$1"; fi; }

[ -f "$ROOT/control-center/server.js" ] || { msg "Das sieht nicht nach einem Strata-Suite-Ordner aus: $ROOT"; exit 1; }
yes_no "Strata Suite aus $ROOT entfernen?" || exit 0
KEEP_P=0; KEEP_M=0
[ -d "$ROOT/Projekte" ] && [ -n "$(ls -A "$ROOT/Projekte" 2>/dev/null)" ] && yes_no "Deine Projekte (Ordner Projekte) behalten?" && KEEP_P=1
[ -d "$ROOT/modelle" ] && [ -n "$(ls -A "$ROOT/modelle" 2>/dev/null)" ] && yes_no "Die heruntergeladenen KI-Modelle (Ordner modelle, viele GB) behalten?" && KEEP_M=1

PORT="$(grep -o '"port": *[0-9]*' "$ROOT/control-center/settings.json" 2>/dev/null | head -1 | grep -o '[0-9]*$')"; PORT="${PORT:-4100}"
if curl -fsS --max-time 2 "http://127.0.0.1:$PORT/api/ping" >/dev/null 2>&1; then
  curl -fsS -X POST --max-time 5 "http://127.0.0.1:$PORT/api/shutdown" >/dev/null 2>&1
  for _ in $(seq 1 120); do curl -fsS --max-time 1 "http://127.0.0.1:$PORT/api/ping" >/dev/null 2>&1 || break; sleep 1; done
elif [ -x "$ROOT/strata/terminal/current/bin/strata" ]; then
  STRATA_DATA_DIR="$ROOT/strata" XDG_CONFIG_HOME="$ROOT/opencode/config" "$ROOT/strata/terminal/current/bin/strata" launch --stop >/dev/null 2>&1
fi

for f in "$APPS_DIR/$DESKTOP_ID" "$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")/$DESKTOP_ID"; do
  [ -f "$f" ] && grep -q "X-Ascandir-Root=$ROOT\$" "$f" && rm -f "$f"
done
have update-desktop-database && update-desktop-database "$APPS_DIR" >/dev/null 2>&1

if grep -q '"serverMode": *true' "$ROOT/control-center/settings.json" 2>/dev/null; then
  sudo systemctl disable --now strata-suite strata-suite-wol 2>/dev/null
  sudo rm -f /etc/systemd/system/strata-suite.service /etc/systemd/system/strata-suite-wol.service /etc/sudoers.d/strata-suite
  sudo systemctl daemon-reload
fi

cd / || exit 1
shopt -s dotglob nullglob
for e in "$ROOT"/*; do
  n="$(basename "$e")"
  [ "$KEEP_P" = 1 ] && [ "$n" = Projekte ] && continue
  [ "$KEEP_M" = 1 ] && [ "$n" = modelle ] && continue
  rm -rf -- "$e"
done
rmdir "$ROOT" 2>/dev/null
if [ -d "$ROOT" ]; then msg "Strata Suite ist entfernt. Behalten in $ROOT: $( [ $KEEP_P = 1 ] && echo 'Projekte ')$( [ $KEEP_M = 1 ] && echo 'modelle')"
else msg "Strata Suite ist vollständig entfernt."; fi
