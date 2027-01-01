#!/usr/bin/env bash
# Baut "Ascandir-Strata-Suite-Setup-<Version>.exe" (Linux: mono + llvm-windres, Windows-Programme fuer .NET Framework 4.x)
# Aufruf:  bash build/build.sh            -> Version aus der Datei VERSION
# Ergebnis: dist/Ascandir-Strata-Suite-Setup-<Version>.exe (Windows) und dist/Ascandir-Strata-Suite-Linux.tar.gz (Linux)
set -euo pipefail
cd "$(dirname "$0")/.."
VER="$(tr -d ' \r\n' < VERSION)"
TMP="build/tmp"; OUT="dist"
rm -rf "$TMP" "$OUT"; mkdir -p "$TMP/app" "$OUT"

WINDRES="$(command -v llvm-windres || ls /usr/bin/llvm-windres-* 2>/dev/null | sort -V | tail -1 || true)"
[ -n "$WINDRES" ] || { echo "llvm-windres fehlt (Paket: llvm)"; exit 1; }
command -v mcs >/dev/null || { echo "mcs fehlt (Paket: mono-devel)"; exit 1; }

echo "==> Version $VER"
# 1) Windows-Ressourcen (Icon + Manifest ohne Admin-Abfrage)
cp app/control-center/launcher/icon.ico setup/app.manifest setup/app.rc "$TMP/"
(cd "$TMP" && "$WINDRES" --no-preprocess app.rc -O res -o app.res)

# 2) Programmdateien + Starter-EXE
cp -r app/control-center "$TMP/app/"
rm -f "$TMP/app/control-center/settings.json" "$TMP/app/control-center/"*.log
echo "$VER" > "$TMP/app/control-center/version.txt"
mcs -nologo -sdk:4.5 -target:winexe -optimize+ -win32res:"$TMP/app.res" -r:System.Windows.Forms.dll \
    -out:"$TMP/app/Ascandir Strata Suite.exe" app/control-center/launcher/StrataSuite.cs
(cd "$TMP/app" && zip -qr ../payload.zip .)

# 3) Setup-EXE mit eingebettetem Programmpaket
sed "s/\"0.0.0-dev\"/\"$VER\"/" setup/Setup.cs > "$TMP/Setup.cs"
grep -q "\"$VER\"" "$TMP/Setup.cs" || { echo "Version konnte nicht eingesetzt werden"; exit 1; }
mcs -nologo -sdk:4.5 -target:winexe -optimize+ -win32res:"$TMP/app.res" -resource:"$TMP/payload.zip",payload.zip \
    -r:System.Windows.Forms.dll -r:System.Drawing.dll -r:System.IO.Compression.dll -r:System.IO.Compression.FileSystem.dll \
    -out:"$OUT/Ascandir-Strata-Suite-Setup-$VER.exe" "$TMP/Setup.cs"

# 4) Linux-Paket (CachyOS & Co.): wird von linux/install.sh und vom Updater geladen
L="$TMP/linux/strata-suite"; mkdir -p "$L/linux"
cp -r app/control-center "$L/"
rm -rf "$L/control-center/launcher" "$L/control-center/settings.json" "$L/control-center/"*.log
echo "$VER" > "$L/control-center/version.txt"
cp linux/Strata-Suite.sh linux/Deinstallieren.sh "$L/"
cp linux/update.sh linux/install.sh linux/install-server.sh linux/dienst.sh "$L/linux/"
chmod 755 "$L"/*.sh "$L"/linux/*.sh
tar --owner=0 --group=0 -czf "$OUT/Ascandir-Strata-Suite-Linux.tar.gz" -C "$TMP/linux" strata-suite

ls -la "$OUT"
echo "==> fertig: $OUT/Ascandir-Strata-Suite-Setup-$VER.exe und $OUT/Ascandir-Strata-Suite-Linux.tar.gz"
