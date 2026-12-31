# Welche Strata-Modelle sind wirklich installiert, und welche Dateien gehören zu welchem Modell?
# Nutzt Stratas eigene Prüfung (Startdatei strata-<modell>.json + deren Dateien), damit Varianten im selben Ordner
# (z. B. alle Qwen4-35B-A3B-Größen) auseinandergehalten werden.
#   strata_models.py status
#   strata_models.py delete <family> <model> <datenordner>    löscht nur die Dateien, die kein anderes installiertes Modell braucht
# Wird von der Strata Suite mit Stratas eigenem Python im Strata-Terminal-Ordner gestartet.
import json, os, shutil, sys
sys.path.insert(0, os.getcwd())


def size_of(p):
    try:
        if p.is_file():
            return p.stat().st_size
        if p.is_dir():
            return sum(f.stat().st_size for f in p.rglob("*") if f.is_file())
    except OSError:
        pass
    return 0


def files_of(fp, cfg_path):
    out = []
    for p in list(fp.weights) + [fp.pack, fp.mmproj, fp.mtp]:
        if p is None:
            continue
        if not p.is_absolute() and cfg_path is not None:
            p = cfg_path.parent / p
        out.append(p.resolve())
    return out


def main():
    from pathlib import Path
    from strata_cli.launch.catalog import Catalog
    from strata_control import discovery
    cat = Catalog()
    rows = cat.rows(cat.hardware())

    def footprint_of(cfg_path):
        cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
        return discovery.footprint(cfg, cfg_path)

    if sys.argv[1] == "status":
        res = {}
        for r in rows:
            if getattr(r, "custom", False) or not r.installed:
                continue
            path = cat.installed_config(str(r.id))
            total = 0
            if path is not None:
                try:
                    total = sum(size_of(p) for p in files_of(footprint_of(path), path))
                except Exception:  # noqa: BLE001
                    pass
            res[f"{r.family}|{r.model}".lower()] = {"installed": True, "bytes": total, "config": str(path) if path else None}
        print(json.dumps({"ok": True, "models": res}))
        return

    if sys.argv[1] == "delete":
        family, model, root = sys.argv[2], sys.argv[3], Path(sys.argv[4]).resolve()
        row = next((r for r in rows if r.family == family and str(r.model).lower() == model.lower()), None)
        if row is None:
            return print(json.dumps({"ok": False, "error": "Strata kennt dieses Modell nicht"}))
        path = cat.installed_config(str(row.id))
        if path is None:
            return print(json.dumps({"ok": False, "error": "Modell ist nicht installiert"}))
        mine = files_of(footprint_of(path), path)
        # was andere installierte Modelle brauchen, bleibt (gemeinsame Tabellen, Bild-Leser, ...)
        keep = set()
        for d in cat.installed_configs():
            other = Path(d["path"])
            if other.resolve() == path.resolve():
                continue
            try:
                keep.update(files_of(footprint_of(other), other))
            except Exception:  # noqa: BLE001
                pass
        deleted, kept, freed = [], [], 0
        for p in mine:
            shared = any(p == k or p in k.parents or k in p.parents for k in keep)
            if shared:
                kept.append(str(p))
                continue
            if root not in p.parents:                    # nur innerhalb des Modellordners der Suite
                kept.append(str(p))
                continue
            if p.exists():
                freed += size_of(p)
                shutil.rmtree(p) if p.is_dir() else p.unlink()
                deleted.append(str(p))
                # leere Ordner darüber aufräumen (nicht über den Modellordner hinaus)
                q = p.parent
                while q != root and root in q.parents and q.is_dir() and not any(q.iterdir()):
                    q.rmdir()
                    q = q.parent
        path.unlink()                                    # die Startdatei: danach gilt das Modell als nicht installiert
        print(json.dumps({"ok": True, "deleted": deleted, "kept": kept, "freed": freed, "config": str(path)}))
        return
    print(json.dumps({"ok": False, "error": "unbekannter Befehl"}))


try:
    main()
except Exception as e:  # noqa: BLE001
    print(json.dumps({"ok": False, "error": f"{type(e).__name__}: {e}"}))
