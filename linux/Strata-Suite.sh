#!/usr/bin/env bash
# Ascandir - Strata Suite - Starter fuer Linux
# Startet den Suite-Server im Hintergrund (falls er noch nicht laeuft) und oeffnet die Oberflaeche im Browser.
#   --no-browser   nur den Server starten
#   --terminal     ein Terminal mit allen Werkzeugen (strata, opencode, git, gh, node) oeffnen
ROOT="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
CC="$ROOT/control-center"
PORT="$(grep -o '"port": *[0-9]*' "$CC/settings.json" 2>/dev/null | head -1 | grep -o '[0-9]*$')"; PORT="${PORT:-4100}"
URL="http://127.0.0.1:$PORT"
ping() { curl -fsS --max-time 2 "$URL/api/ping" 2>/dev/null | grep -q strata-suite; }
notify() { command -v notify-send >/dev/null 2>&1 && notify-send -i "$CC/public/icon.svg" "Strata Suite" "$1" || echo "$1" >&2; }

if grep -q '"serverMode": *true' "$CC/settings.json" 2>/dev/null; then
  echo "Hier laeuft die Suite als Systemdienst. Neu starten: sudo systemctl restart strata-suite"; exit 0
fi
if ! ping; then
  NODE="$ROOT/tools/node/bin/node"; [ -x "$NODE" ] || NODE="$(command -v node || true)"
  [ -n "$NODE" ] || { notify "Node.js fehlt – bitte den Installer erneut ausführen."; exit 1; }
  cd "$CC" || exit 1
  # eigene Sitzung: laeuft weiter, wenn das Terminal/der Starter geschlossen wird
  setsid "$NODE" server.js >>"$CC/console.log" 2>&1 < /dev/null &
  for _ in $(seq 1 80); do ping && break; sleep 0.25; done
  ping || { notify "Die Strata Suite startet nicht – Details: $CC/control-center.log"; exit 1; }
fi

case "${1:-}" in
  --no-browser) exit 0 ;;
  --terminal) curl -fsS -X POST -H 'content-type: application/json' -d '{}' "$URL/api/terminal" >/dev/null || notify "Terminal konnte nicht geöffnet werden."; exit 0 ;;
esac
xdg-open "$URL" >/dev/null 2>&1 &
