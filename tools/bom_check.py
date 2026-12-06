#!/usr/bin/env python3
"""BOM-Abgleich Design ↔ production/jlcpcb/parts_selection.csv (AP-27 F-52, Paket C-8).

Sammelt alle LCSC-Nummern (`supplierPartNumbers.jlcpcb`, im Code `jlc(...)`/`lcsc(...)`) aus einem gebauten
circuit.json (v5) und vergleicht sie mit der CSV:

  * jede LCSC-Nummer des Designs steht in der CSV (Spalte `lcsc`),
  * jede LCSC-Nummer der CSV wird im Design verwendet (Ausnahme: reine Handteile wie die Frontplatten-LED),
  * jeder Ref des Designs ist in der `refs`-Spalte der zugehörigen CSV-Zeile genannt (Bereiche wie R22–R75 werden
    aufgelöst; nur Warnung, die Spalte ist Freitext),
  * Typenzählung (eindeutige LCSC, die JLC bestückt) nach `library_type` – mit --md wird die Zahl in
    parts_selection.md („Laut CSV sind das **N** (B basic / P preferred / E extended“) geprüft.

    cd hardware/tscircuit && npm run build          # oder: npx tsci build check/ap27.tsx --disable-parts-engine --ignore-errors
    python3 -I tools/bom_check.py hardware/tscircuit/dist/index/circuit.json \\
        --csv production/jlcpcb/parts_selection.csv --md production/jlcpcb/parts_selection.md

Zählregel (C-9, AP-27 F-54): Ein LCSC-Typ zählt als JLC-bestückt, sobald **eine** seiner CSV-Zeilen `assembly = jlc` hat
(Teile in mehreren Zeilen, z. B. AO3400A C20917: Q01 Unterseite/Hand + Q02 Oberseite/JLC). `library_type` kommt aus den
jlc-Zeilen; widersprechen sich die Zeilen eines Typs (library_type), ist das ein Fehler. Vorher entschied die erste Zeile.

Exit 0 = PASS (Design und CSV decken sich, Zählung in md stimmt), 1 = Abweichung.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from collections import Counter, defaultdict

REF_RE = re.compile(r"\b([A-Z]+)(\d+)(?:\s*[–-]\s*\1?(\d+))?\b")


def design_parts(path: str) -> dict[str, list[str]]:
    with open(path, encoding="utf-8") as f:
        cj = json.load(f)
    out: dict[str, list[str]] = defaultdict(list)
    for e in cj:
        if e.get("type") != "source_component":
            continue
        for c in (e.get("supplier_part_numbers") or {}).get("jlcpcb", []) or []:
            out[c].append(e["name"])
    return {k: sorted(v, key=lambda r: (re.sub(r"\d", "", r), int(re.sub(r"\D", "", r) or 0))) for k, v in out.items()}


def expand_refs(text: str) -> set[str]:
    refs = set()
    for pre, a, b in REF_RE.findall(text):
        if b:
            refs |= {f"{pre}{i}" for i in range(int(a), int(b) + 1)}
        else:
            refs.add(f"{pre}{a}")
    return refs


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("circuit_json")
    ap.add_argument("--csv", default="production/jlcpcb/parts_selection.csv")
    ap.add_argument("--md", default=None, help="parts_selection.md: Typenzahl prüfen")
    a = ap.parse_args()

    design = design_parts(a.circuit_json)
    with open(a.csv, encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    by_lcsc: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        if r["lcsc"] and r["lcsc"] != "-":
            by_lcsc[r["lcsc"]].append(r)

    fail = False
    missing = {c: refs for c, refs in design.items() if c not in by_lcsc}
    unused = {c: [r["group_id"] for r in rs] for c, rs in by_lcsc.items() if c not in design}
    dup = {c: [r["group_id"] for r in rs] for c, rs in by_lcsc.items() if len(rs) > 1}
    print(f"Design: {len(design)} LCSC-Typen, {sum(map(len, design.values()))} Bauteile mit LCSC-Nummer")
    print(f"CSV:    {len(rows)} Zeilen, {len(by_lcsc)} LCSC-Typen")
    for c, refs in sorted(missing.items()):
        print(f"FEHLT in CSV: {c} ({' '.join(refs)})")
        fail = True
    for c, g in sorted(unused.items()):
        if all(r["assembly"] == "hand" for r in by_lcsc[c]):
            print(f"Info: {c} (CSV {', '.join(g)}) nur Handteil, nicht auf der Platine")
            continue
        print(f"UNBENUTZT in Design: {c} (CSV {', '.join(g)})")
        fail = True
    for c, g in sorted(dup.items()):
        print(f"Info: {c} in mehreren CSV-Gruppen ({', '.join(g)}), zählt als ein Typ")
    warn = 0
    for c, refs in sorted(design.items()):
        if c not in by_lcsc:
            continue
        named = set().union(*(expand_refs(r["refs"]) for r in by_lcsc[c]))
        miss = [r for r in refs if r not in named]
        if miss:
            warn += 1
            print(f"Hinweis: {c} ({by_lcsc[c][0]['group_id']}): Refs nicht in der refs-Spalte: {' '.join(miss)}")

    jlc_types = {}
    for c, rs in by_lcsc.items():
        jl = [r for r in rs if r["assembly"] == "jlc"]
        if not jl:
            continue
        libs = {r["library_type"] for r in jl}
        if len(libs) > 1:
            print(f"FEHLER: {c} library_type widersprüchlich in {', '.join(r['group_id'] for r in jl)}: {sorted(libs)}")
            fail = True
        jlc_types[c] = sorted(libs)[0]
        if len(rs) > len(jl):
            print(f"Info: {c} gemischt bestückt ({', '.join(r['group_id'] + '=' + r['assembly'] for r in rs)}), zählt als JLC-Typ")
    cnt = Counter(jlc_types.values())
    total = len(jlc_types)
    print(f"JLC-bestückte Typen (CSV, assembly = jlc): {total} = {cnt.get('basic', 0)} basic / "
          f"{cnt.get('preferred', 0)} preferred / {cnt.get('extended', 0)} extended")
    if a.md:
        with open(a.md, encoding="utf-8") as f:
            md = f.read()
        m = re.search(r"Laut CSV sind das \*\*(\d+)\*\* \((\d+) basic / (\d+) preferred / (\d+) extended", md)
        if not m:
            print("md: Zählzeile „Laut CSV sind das **N** (B basic / P preferred / E extended“ nicht gefunden")
            fail = True
        else:
            got = tuple(map(int, m.groups()))
            want = (total, cnt.get("basic", 0), cnt.get("preferred", 0), cnt.get("extended", 0))
            ok = got == want
            print(f"md: {got[0]} = {got[1]}/{got[2]}/{got[3]} – {'stimmt' if ok else f'soll {want[0]} = {want[1]}/{want[2]}/{want[3]}'}")
            fail |= not ok
    print(f"bom_check: {'FAIL' if fail else 'PASS'} ({warn} Hinweise)")
    return 1 if fail else 0


if __name__ == "__main__":
    sys.exit(main())
