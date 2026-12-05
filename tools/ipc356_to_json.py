#!/usr/bin/env python3
"""IPC-D-356 netlist -> JSON (AP-02).

Only the Python standard library is used.

Format notes (KiCad IPC-D-356 export, as used for GPSDO V4.2):
  * Records ``317`` = through-hole pad, ``327`` = SMD pad, ``999`` = end, ``P`` = parameter.
  * Fixed columns (0-based): net name ``[3:17]``, ref ``[20:26]``, pin ``[26:31]`` (leading ``-`` removed).
  * Net names are cut to their **last 14 characters**; a space is written as ``?``.
  * Coordinates in units of 0.0001 in (``UNITS CUST 0``); converted to mm here (Y keeps the KiCad sign,
    i.e. it matches the PosY column of the KiCad ``.pos`` files).
  * Access code ``A00`` = all layers (THT), ``A01`` = top, ``A02`` = bottom.
  * Ref ``VIA`` records are vias and are ignored for nets/pins (only counted).

CLI:
  ipc356_to_json.py INPUT.ipc|ARCHIVE.zip:MEMBER -o OUT.json
      [--pos top.pos --pos bottom.pos --bom BOM.csv]   # optional: enrich components
      [--parts-out parts.json]                          # write merged BOM/.pos part list
"""
import argparse
import csv
import io
import json
import re
import sys
import zipfile
from collections import OrderedDict

INCH_TENTHOUSANDTH_MM = 0.00254
NAME_FIELD_LEN = 14

_TAIL_RE = re.compile(
    r"A(?P<acc>\d\d)X(?P<x>[+-]\d+)Y(?P<y>[+-]\d+)X(?P<sx>\d+)Y(?P<sy>\d+)R(?P<rot>\d+)S(?P<s>\d)")
_DRILL_RE = re.compile(r"D(?P<d>\d{4})(?P<plated>[PU])")

ACCESS_SIDE = {"00": "both", "01": "top", "02": "bottom"}


def _mm(v):
    return round(int(v) * INCH_TENTHOUSANDTH_MM, 4)


def classify_net(raw, pin_count):
    """Return (kind, possibly_truncated).

    kind: ``named`` (user net label, e.g. ``+12V``, ``VCC?LOGIC``, also single-pin ones like ``+5C``),
    ``auto`` (KiCad auto name ``Net-(REF-PAD)`` / ``N-0000x``, >= 2 pins),
    ``unconnected`` (auto-named single-pin net, KiCad ``unconnected-(REF-PIN-PADn)``).
    Names are cut to 14 chars, so auto names are recognised by the trailing ``)`` / ``N-<digits>``.
    """
    truncated = len(raw) >= NAME_FIELD_LEN
    auto_like = (raw.endswith(")") or re.match(r"^N-\d+$", raw, re.I) is not None
                 or "unconnected" in raw.lower())
    if auto_like:
        kind = "unconnected" if pin_count <= 1 else "auto"
    else:
        kind = "named"
    return kind, truncated


def parse_ipc356(text):
    records = []
    vias = 0
    params = []
    for lineno, line in enumerate(text.splitlines(), 1):
        line = line.rstrip("\r\n")
        if not line.strip():
            continue
        if line.startswith("P"):
            params.append(line.strip())
            continue
        if line.startswith("C"):
            continue
        code = line[:3]
        if code == "999":
            break
        if code not in ("317", "327"):
            continue
        name = line[3:17].rstrip()
        ref = line[20:26].strip()
        pin = line[26:31].strip()
        if ref == "VIA":
            vias += 1
            continue
        if pin.startswith("-"):
            pin = pin[1:]
        m = _TAIL_RE.search(line, 31)
        if not m:
            raise ValueError("line %d: cannot parse coordinates: %r" % (lineno, line))
        drill = _DRILL_RE.search(line, 31, m.start())
        records.append({
            "net": name,
            "ref": ref,
            "pin": pin,
            "type": "THT" if code == "317" else "SMD",
            "side": ACCESS_SIDE.get(m.group("acc"), "A" + m.group("acc")),
            "x_mm": _mm(m.group("x")),
            "y_mm": _mm(m.group("y")),
            "drill_mm": _mm(drill.group("d")) if drill else None,
            "line": lineno,
        })
    return records, vias, params


def build_netlist(records, vias=0, source=None):
    # unique pins (ref, pin); multiple records per pad (e.g. THT mounting hole + top/bottom SMD rings)
    pins = OrderedDict()
    conflicts = []
    for r in records:
        key = (r["ref"], r["pin"])
        p = pins.get(key)
        if p is None:
            pins[key] = dict(r, records=1)
            continue
        p["records"] += 1
        if p["net"] != r["net"]:
            conflicts.append({"pin": "%s.%s" % key, "nets": [p["net"], r["net"]]})
        if r["type"] == "THT" and p["type"] != "THT":
            p.update(type="THT", side="both", x_mm=r["x_mm"], y_mm=r["y_mm"], drill_mm=r["drill_mm"])

    nets = OrderedDict()
    for (ref, pin), p in pins.items():
        nets.setdefault(p["net"], []).append(OrderedDict([
            ("ref", ref), ("pin", pin), ("x_mm", p["x_mm"]), ("y_mm", p["y_mm"]),
            ("side", p["side"]), ("type", p["type"])]))

    net_out = OrderedDict()
    for name in sorted(nets, key=_natkey):
        plist = sorted(nets[name], key=lambda q: (_natkey(q["ref"]), _natkey(q["pin"])))
        kind, trunc = classify_net(name, len(plist))
        net_out[name] = OrderedDict([
            ("name_raw", name),
            ("name", name.replace("?", " ")),
            ("kind", kind),
            ("possibly_truncated", trunc),
            ("single_pin", len(plist) == 1),
            ("pin_count", len(plist)),
            ("pins", plist),
        ])

    comps = OrderedDict()
    for (ref, pin), p in pins.items():
        c = comps.setdefault(ref, OrderedDict([("pins", OrderedDict())]))
        c["pins"][pin] = OrderedDict([("net", p["net"]), ("x_mm", p["x_mm"]), ("y_mm", p["y_mm"]),
                                      ("side", p["side"]), ("type", p["type"])])
    comp_out = OrderedDict()
    for ref in sorted(comps, key=_natkey):
        c = comps[ref]
        c["pins"] = OrderedDict(sorted(c["pins"].items(), key=lambda kv: _natkey(kv[0])))
        types = {v["type"] for v in c["pins"].values()}
        comp_out[ref] = OrderedDict([
            ("pin_count", len(c["pins"])),
            ("mount", "THT" if types == {"THT"} else "SMD" if types == {"SMD"} else "mixed"),
            ("pins", c["pins"]),
        ])

    summary = OrderedDict([
        ("nets", len(net_out)),
        ("pins", len(pins)),
        ("components", len(comp_out)),
        ("pad_records", len(records)),
        ("via_records_ignored", vias),
        ("unconnected_nets", sum(1 for n in net_out.values() if n["kind"] == "unconnected")),
        ("auto_named_nets", sum(1 for n in net_out.values() if n["kind"] == "auto")),
        ("named_nets", sum(1 for n in net_out.values() if n["kind"] == "named")),
        ("single_pin_nets", sum(1 for n in net_out.values() if n["single_pin"])),
        ("pin_net_conflicts", conflicts),
    ])
    return OrderedDict([
        ("source", source),
        ("format", OrderedDict([
            ("units", "mm (converted from 0.0001 in)"),
            ("name_note", "IPC net names are the last 14 chars of the KiCad name; '?' = space. "
                          "'name' has '?' replaced by ' '. Match topologically (pin sets)."),
            ("side", "top|bottom = SMD pad layer; both = through-hole"),
        ])),
        ("summary", summary),
        ("nets", net_out),
        ("components", comp_out),
    ])


def _natkey(s):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", str(s))]


# ---------------------------------------------------------------- BOM / .pos
def parse_pos(text):
    """KiCad .pos (ASCII). Values with spaces are written with '_' by KiCad, so split() is safe."""
    out = OrderedDict()
    for line in text.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        t = line.split()
        if len(t) < 7:
            raise ValueError("bad .pos line: %r" % line)
        ref, val, pkg = t[0], " ".join(t[1:-5]), t[-5]
        x, y, rot, side = float(t[-4]), float(t[-3]), float(t[-2]), t[-1]
        out[ref] = OrderedDict([("value_pos", val), ("package", pkg), ("pos_x_mm", x), ("pos_y_mm", y),
                                ("rot_deg", rot), ("side", side)])
    return out


def parse_bom(text):
    """KiCad BOM CSV as exported here: each line is ONE quoted CSV field that itself contains a CSV row."""
    rows = []
    for outer in csv.reader(io.StringIO(text)):
        if not outer:
            continue
        inner_line = ",".join(outer) if len(outer) > 1 else outer[0]
        inner = next(csv.reader(io.StringIO(inner_line), skipinitialspace=True))
        rows.append(inner)
    if not rows:
        return OrderedDict()
    header = rows[0]
    idx = {h: i for i, h in enumerate(header)}
    out = OrderedDict()
    for r in rows[1:]:
        refs = [x.strip() for x in r[idx["References"]].split(",") if x.strip()]
        extra = [x.strip() for x in r[idx["Quantity"] + 1:] if x.strip()] if "Quantity" in idx else []
        for ref in refs:
            out[ref] = OrderedDict([("value", r[idx["Value"]]), ("footprint", r[idx["Footprint"]]),
                                    ("bom_line", r[0]), ("bom_extra", extra or None)])
    return out


def merge_parts(bom, pos, netlist=None):
    refs = set(bom) | set(pos) | (set(netlist["components"]) if netlist else set())
    out = OrderedDict()
    for ref in sorted(refs, key=_natkey):
        b, p = bom.get(ref, {}), pos.get(ref, {})
        side = p.get("side")
        x = p.get("pos_x_mm")
        board_x = (-x if (side == "bottom" and x is not None) else x)
        ipc = netlist["components"].get(ref) if netlist else None
        e = OrderedDict([
            ("value", b.get("value") or p.get("value_pos")),
            ("footprint", b.get("footprint") or p.get("package")),
            ("side", side),
            ("x_mm", board_x),
            ("y_mm", p.get("pos_y_mm")),
            ("rot_deg", p.get("rot_deg")),
            ("pos_x_raw_mm", x),
            ("in_bom", ref in bom),
            ("in_pos", ref in pos),
        ])
        if b.get("bom_extra"):
            e["bom_extra"] = b["bom_extra"]
        if netlist is not None:
            e["in_ipc"] = ipc is not None
            e["ipc_pin_count"] = ipc["pin_count"] if ipc else None
            e["ipc_mount"] = ipc["mount"] if ipc else None
        out[ref] = e
    return out


def read_input(spec):
    """Plain path, or ``archive.zip:member`` (read directly from the zip)."""
    if ".zip:" in spec:
        zpath, member = spec.split(".zip:", 1)
        with zipfile.ZipFile(zpath + ".zip") as z:
            return z.read(member).decode("utf-8", "replace")
    with open(spec, encoding="utf-8", errors="replace") as f:
        return f.read()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", help="IPC-D-356 file, or ARCHIVE.zip:MEMBER")
    ap.add_argument("-o", "--output", help="output JSON (default: stdout)")
    ap.add_argument("--pos", action="append", default=[], help="KiCad .pos file (repeatable)")
    ap.add_argument("--bom", help="KiCad BOM CSV")
    ap.add_argument("--parts-out", help="write merged BOM/.pos part list JSON")
    ap.add_argument("--source-name", help="value for the 'source' field (default: input path)")
    a = ap.parse_args(argv)

    records, vias, _ = parse_ipc356(read_input(a.input))
    nl = build_netlist(records, vias, a.source_name or a.input)

    pos = OrderedDict()
    for pth in a.pos:
        with open(pth, encoding="utf-8") as f:
            pos.update(parse_pos(f.read()))
    bom = OrderedDict()
    if a.bom:
        with open(a.bom, encoding="utf-8-sig") as f:
            bom = parse_bom(f.read())
    if pos or bom:
        parts = merge_parts(bom, pos, nl)
        for ref, c in nl["components"].items():
            p = parts.get(ref, {})
            for k in ("value", "footprint", "x_mm", "y_mm", "rot_deg", "side"):
                c[k if k not in ("x_mm", "y_mm", "rot_deg") else {"x_mm": "x", "y_mm": "y", "rot_deg": "rot"}[k]] = p.get(k)
            c.move_to_end("pins")
        if a.parts_out:
            with open(a.parts_out, "w", encoding="utf-8") as f:
                json.dump(OrderedDict([("sources", OrderedDict([("bom", a.bom), ("pos", a.pos)])),
                                       ("count", len(parts)), ("parts", parts)]), f, indent=1)
                f.write("\n")

    s = json.dumps(nl, indent=1, ensure_ascii=False) + "\n"
    if a.output:
        with open(a.output, "w", encoding="utf-8") as f:
            f.write(s)
    else:
        sys.stdout.write(s)
    sm = nl["summary"]
    print("%s: %d nets, %d pins, %d components, %d vias ignored" %
          (a.input, sm["nets"], sm["pins"], sm["components"], sm["via_records_ignored"]), file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
