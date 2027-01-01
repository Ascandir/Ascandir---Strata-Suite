#!/usr/bin/env bash
# Ascandir - Strata Suite - Systemdienst im Server-Modus (wird von systemd gestartet, siehe install-server.sh)
# Haelt die Suite im Vordergrund. Endet sie mit Code 75, liegt ein Update bereit: einspielen und neu starten.
# Strata laeuft dabei weiter, weil der Dienst selbst nicht endet.
main() {
  local ROOT CC PORT code pkg upd
  ROOT="$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)"; CC="$ROOT/control-center"
  PORT="$(grep -o '"port": *[0-9]*' "$CC/settings.json" 2>/dev/null | head -1 | grep -o '[0-9]*$')"; PORT="${PORT:-4100}"
  cd "$CC" || exit 1
  "$ROOT/tools/node/bin/node" server.js >/dev/null &          # Protokoll steht in control-center.log
  local pid=$!
  trap 'kill -TERM $pid 2>/dev/null' TERM INT
  wait $pid; code=$?
  trap - TERM INT
  [ "$code" = 75 ] || exit "$code"
  pkg="$(cat "$ROOT/temp/update-bereit" 2>/dev/null)"; rm -f "$ROOT/temp/update-bereit"
  upd="$ROOT/temp/strata-suite-update.sh"; cp "$ROOT/linux/update.sh" "$upd"
  STRATA_SUITE_NO_START=1 bash "$upd" "$ROOT" "$pkg" "$PORT"
  exec bash "$ROOT/linux/dienst.sh"
}
main "$@"; exit
