#!/usr/bin/env bash
# Ascandir - Strata Suite - Update unter Linux (wird von der Suite selbst gestartet, aus dem temp-Ordner)
#   update.sh <Programmordner> <Paket.tar.gz> [Port]
# Wartet, bis die Suite beendet ist, spielt das neue Paket ein und startet die Suite wieder.
# Einstellungen, Projekte, Modelle und Werkzeuge bleiben erhalten.
ROOT="$1"; PKG="$2"; PORT="${3:-4100}"
LOG="$ROOT/control-center/update.log"
exec >>"$LOG" 2>&1
echo "[$(date -Is)] Update mit $PKG"
[ -d "$ROOT/control-center" ] && [ -f "$PKG" ] || { echo "Ordner oder Paket fehlt"; exit 1; }
for _ in $(seq 1 120); do curl -fsS --max-time 1 "http://127.0.0.1:$PORT/api/ping" >/dev/null 2>&1 || break; sleep 0.5; done
WORK="$(mktemp -d "$ROOT/.update-XXXXXX")"
if tar -xzf "$PKG" -C "$WORK" && [ -f "$WORK/strata-suite/control-center/server.js" ]; then
  rm -rf "$ROOT/control-center/public" "$ROOT/control-center/tools"
  cp -a "$WORK/strata-suite/." "$ROOT/"
  chmod +x "$ROOT"/*.sh "$ROOT"/linux/*.sh 2>/dev/null || true
  echo "Neue Version: $(cat "$ROOT/control-center/version.txt")"
else
  echo "Paket ungueltig - alte Version bleibt"
fi
rm -rf "$WORK"; rm -f "$PKG"
if [ "${STRATA_SUITE_NO_START:-0}" = 1 ]; then echo "[$(date -Is)] fertig, der Systemdienst startet neu"; exit 0; fi
# die Oberflaeche ist noch im Browser offen und laedt sich selbst neu
"$ROOT/Strata-Suite.sh" --no-browser
echo "[$(date -Is)] fertig"
