#!/usr/bin/env bash
# Legt auf diesem PC den Starter "KI-Server" an: weckt den Server per Wake-on-LAN und oeffnet die Strata Suite im Browser.
# Entfernen: ~/.local/share/ascandir-ki-server und ~/.local/share/applications/ascandir-ki-server.desktop loeschen
set -euo pipefail
MAC="__MAC__"; BCAST="__BCAST__"; URL="__URL__"
command -v python3 >/dev/null || { echo "python3 fehlt (CachyOS: sudo pacman -S python)"; exit 1; }
DATA="${XDG_DATA_HOME:-$HOME/.local/share}"; DIR="$DATA/ascandir-ki-server"; mkdir -p "$DIR" "$DATA/applications"
cat > "$DIR/start.sh" <<EOS
#!/usr/bin/env bash
up() { curl -fsS --max-time 2 "$URL/api/ping" >/dev/null 2>&1; }
say() { command -v notify-send >/dev/null && notify-send -i network-server "KI-Server" "\$1" || echo "\$1"; }
if ! up; then
  say "Wecke den Server auf ..."
  for _ in \$(seq 1 60); do
    python3 - <<'PY'
import socket
p = b"\xff" * 6 + bytes.fromhex("$MAC".replace(":", "")) * 16
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
for a in ("$BCAST", "255.255.255.255"):
    try: s.sendto(p, (a, 9))
    except OSError: pass
PY
    up && break; sleep 2
  done
  up || { say "Der Server meldet sich nicht. Ist er am Strom und Wake-on-LAN im BIOS an?"; exit 1; }
fi
xdg-open "$URL" >/dev/null 2>&1 &
EOS
chmod +x "$DIR/start.sh"
cat > "$DATA/applications/ascandir-ki-server.desktop" <<EOS
[Desktop Entry]
Type=Application
Name=KI-Server
Comment=KI-Server aufwecken und die Strata Suite öffnen
Exec="$DIR/start.sh"
Icon=network-server
Terminal=false
Categories=Development;Utility;
EOS
echo "Fertig: Im Startmenü gibt es jetzt „KI-Server“."
