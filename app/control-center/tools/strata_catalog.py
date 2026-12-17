# Liest Stratas eigene Modellliste (alles, was Strata herunterladen und starten kann) und gibt sie als JSON aus.
# Wird von der Strata Suite mit Stratas eigenem Python im Strata-Terminal-Ordner gestartet.
import dataclasses, json, sys, os
sys.path.insert(0, os.getcwd())
try:
    from strata_cli.launch.catalog import Catalog
    cat = Catalog()
    hw = cat.hardware()
    rows = cat.rows(hw)
    out = []
    for r in rows:
        d = dataclasses.asdict(r)
        if not d.get("offered", True) or d.get("custom"):
            continue
        out.append({k: d.get(k) for k in ("family", "family_title", "model", "id", "about", "download_gb", "fit_gb", "need_vram_gb",
                                          "need_ram_gb", "spill_gb", "verdict", "words", "experimental", "images", "installed",
                                          "recommended", "update", "credit")})
    gpus = [{"name": g.get("name"), "vram_gb": g.get("vram_gb")} for g in (hw.get("gpus") or [])]
    print(json.dumps({"ok": True, "hardware": {"ram_gb": hw.get("ram_gb"), "gpus": gpus}, "models": out}))
except Exception as e:  # noqa: BLE001
    print(json.dumps({"ok": False, "error": f"{type(e).__name__}: {e}"}))
