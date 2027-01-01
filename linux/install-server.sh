#!/usr/bin/env bash
# Ascandir - Strata Suite - Installer fuer einen eigenen KI-Server ohne Desktop (Ubuntu Server 24.04 / 26.04, Debian)
#
#   curl -fsSL https://raw.githubusercontent.com/Ascandir/Ascandir---Strata-Suite/main/linux/install-server.sh | bash
#
# Als normaler Benutzer ausfuehren (nicht root). sudo fragt selbst nach dem Passwort.
# Ein zweites Mal ausfuehren = reparieren/aktualisieren; Projekte, Modelle und Einstellungen bleiben.
# Ausserhalb des Programmordners entstehen nur: zwei Systemdienste, eine sudo-Regel (Ausschalten) und evtl. Firewall-Freigaben.
set -euo pipefail
main() {
REPO_RAW="${STRATA_SUITE_RAW:-https://raw.githubusercontent.com/Ascandir/Ascandir---Strata-Suite/main}"
UNIT=/etc/systemd/system/strata-suite.service
WOL=/etc/systemd/system/strata-suite-wol.service
SUDOERS=/etc/sudoers.d/strata-suite
say()  { printf '\n\033[1;35m==>\033[0m %s\n' "$*"; }
info() { printf '    %s\n' "$*"; }
die()  { printf '\033[1;31mFehler:\033[0m %s\n' "$*" >&2; exit 1; }
ja()   { local a; printf '%s (j/n) [j]: ' "$1"; IFS= read -r a <&3 || a=""; case "${a:-j}" in [jJyY]*) return 0 ;; *) return 1 ;; esac; }

[ "$(uname -s)-$(uname -m)" = Linux-x86_64 ] || die "Dieses Skript ist fuer 64-Bit-Linux auf AMD/Intel."
command -v apt-get >/dev/null || die "Dieses Skript ist fuer Ubuntu Server/Debian. Auf anderen Systemen: linux/install.sh"
[ "$(id -u)" != 0 ] || die "Bitte als normaler Benutzer ausfuehren, nicht als root und nicht mit sudo."
( : </dev/tty ) 2>/dev/null || die "Bitte direkt in einem Terminal (oder per SSH) ausfuehren."
exec 3</dev/tty
printf '\n\033[1m  Ascandir - Strata Suite  ·  KI-Server einrichten\033[0m\n'
sudo -v </dev/tty || die "Ohne sudo-Rechte geht es nicht."

say "Installiere Systempakete (Git, Vulkan-Treiber fuer Bilder, ffmpeg ...)"
sudo apt-get update -q
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -q curl git tar unzip python3 iproute2 ethtool ffmpeg libgomp1 libvulkan1 mesa-vulkan-drivers vulkan-tools
for g in render video; do getent group "$g" >/dev/null && sudo usermod -aG "$g" "$USER"; done

# Ubuntu Server richtet bei LVM oft nur 100 GB ein und laesst den Rest der Platte ungenutzt
DEV="$(findmnt -no SOURCE / || true)"
if VG="$(sudo lvs --noheadings -o vg_name "$DEV" 2>/dev/null | tr -d ' ')" && [ -n "$VG" ]; then
  FREI="$(sudo vgs --noheadings --units g --nosuffix -o vg_free "$VG" | tr -d ' ' | cut -d. -f1 | cut -d, -f1)"
  if [ "${FREI:-0}" -ge 5 ]; then
    say "Auf deiner Platte sind noch $FREI GB nicht zugewiesen (das macht Ubuntu Server standardmaessig so)."
    if ja "Diesen Platz fuer das System und die KI-Modelle freigeben?"; then sudo lvextend -r -l +100%FREE "$DEV" || info "Hat nicht geklappt - weiter mit dem vorhandenen Platz."; fi
  fi
fi

OLD="$(sed -n 's/^# Ordner=//p' "$UNIT" 2>/dev/null | head -1 || true)"; DEF="${OLD:-$HOME/Strata}"
say "Installationsordner (hier landet alles, auch die KI-Modelle; rechne mit 100 GB und mehr)"
printf 'Ordner [%s]: ' "$DEF"; IFS= read -r ROOT <&3 || ROOT=""; ROOT="${ROOT:-$DEF}"; ROOT="${ROOT/#\~/$HOME}"; ROOT="${ROOT%/}"
case "$ROOT" in /*) ;; *) die "Bitte einen vollstaendigen Pfad angeben, z. B. $HOME/Strata" ;; esac
[[ "$ROOT" =~ ^[A-Za-z0-9/._-]+$ ]] || die "Bitte nur Buchstaben, Ziffern, Punkt, Minus und Unterstrich im Pfad verwenden."
[ -d "$ROOT" ] || mkdir -p "$ROOT" 2>/dev/null || { sudo mkdir -p "$ROOT" && sudo chown "$USER:" "$ROOT"; }

# Passwort fuer die Weboberflaeche
PW=""; CONF="$ROOT/control-center/settings.json"
if ! grep -q '"passHash"' "$CONF" 2>/dev/null || ! ja "Das bisherige Passwort der Weboberflaeche behalten?"; then
  say "Passwort fuer die Weboberflaeche (mindestens 8 Zeichen, die Eingabe bleibt unsichtbar)"
  while :; do
    printf 'Passwort: '; IFS= read -rs PW <&3; printf '\nNochmal:  '; IFS= read -rs PW2 <&3; echo
    [ "${#PW}" -ge 8 ] || { info "Zu kurz."; continue; }
    [ "$PW" = "$PW2" ] && break; info "Die beiden Eingaben sind verschieden."
  done
fi

[ -f "$UNIT" ] && sudo systemctl stop strata-suite || true
say "Installiere die Strata Suite"
SKRIPT="$(mktemp)"; trap 'rm -f "$SKRIPT"' EXIT
curl -fsSL "$REPO_RAW/linux/install.sh" -o "$SKRIPT"
STRATA_SUITE_DIR="$ROOT" STRATA_SUITE_NO_START=1 STRATA_SUITE_NO_SHORTCUTS=1 bash "$SKRIPT"
printf '%s' "$PW" | "$ROOT/tools/node/bin/node" "$ROOT/control-center/server-mode.js" einrichten "$CONF"

say "Richte den Systemdienst ein (startet beim Hochfahren von selbst)"
sudo tee "$UNIT" >/dev/null <<UNITEOF
# Ordner=$ROOT
[Unit]
Description=Ascandir - Strata Suite (KI-Server)
Wants=network-online.target
After=network-online.target

[Service]
User=$USER
ExecStart=/usr/bin/env bash $ROOT/linux/dienst.sh
Restart=on-failure
RestartSec=3
TimeoutStopSec=60
LimitMEMLOCK=infinity
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
UNITEOF
# der Knopf "Ganzen Rechner ausschalten" darf genau diesen einen Befehl ohne Passwort
TMPS="$(mktemp)"; echo "$USER ALL=(root) NOPASSWD: /usr/bin/systemctl poweroff" > "$TMPS"
sudo visudo -cqf "$TMPS" && sudo install -m 440 -o root -g root "$TMPS" "$SUDOERS"; rm -f "$TMPS"

IFACE="$(ip -4 route show default | awk '{for (i=1;i<NF;i++) if ($i=="dev") {print $(i+1); exit}}' || true)"
IP="$(ip -4 -o addr show dev "$IFACE" scope global | awk '{split($4,a,"/"); print a[1]; exit}' || true)"
if [ -n "$IFACE" ] && sudo ethtool "$IFACE" 2>/dev/null | grep -q 'Supports Wake-on:.*g'; then
  sudo tee "$WOL" >/dev/null <<WOLEOF
[Unit]
Description=Wake-on-LAN fuer den KI-Server
After=network.target
[Service]
Type=oneshot
ExecStart=/usr/sbin/ethtool -s $IFACE wol g
[Install]
WantedBy=multi-user.target
WOLEOF
  sudo systemctl daemon-reload; sudo systemctl enable --now strata-suite-wol >/dev/null 2>&1 && info "Wake-on-LAN ist an (im BIOS muss es auch erlaubt sein)."
else info "Wake-on-LAN geht ueber diesen Netzwerkanschluss nicht (WLAN?) - per Kabel anschliessen und das Skript nochmal starten."; fi

if sudo ufw status 2>/dev/null | grep -q '^Status: active'; then
  NETZ="$(ip -4 route show dev "$IFACE" scope link | awk 'NR==1{print $1}' || true)"
  for p in 4100 4101 8090; do sudo ufw allow from "$NETZ" to any port "$p" proto tcp >/dev/null; done; info "Firewall: freigegeben fuer $NETZ."
fi
sudo systemctl daemon-reload; sudo systemctl enable strata-suite >/dev/null 2>&1; sudo systemctl restart strata-suite

say "Pruefe die Grafikkarte"
sudo -u "$USER" vulkaninfo --summary 2>/dev/null | grep -m1 -i 'deviceName.*RADV' | sed 's/^[[:space:]]*/    /' || info "Keine AMD-Karte ueber Vulkan gefunden - nach einem Neustart (sudo reboot) nochmal pruefen: vulkaninfo --summary"
for _ in $(seq 1 40); do curl -fsS --max-time 2 http://127.0.0.1:4100/api/ping >/dev/null 2>&1 && OK=1 && break; sleep 0.5; done
[ "${OK:-0}" = 1 ] || die "Die Suite antwortet nicht. Protokoll: $ROOT/control-center/control-center.log  ·  sudo systemctl status strata-suite"
say "Fertig! Im Browser deines PCs oeffnen:  http://$IP:4100"
info "Gib dem Server im Router eine feste IP-Adresse, damit die Adresse gleich bleibt."
info "API fuer SillyTavern/Foundry:  http://$IP:8090/v1  (den Key zeigt die Suite unter Einstellungen)"
}
main "$@"; exit
