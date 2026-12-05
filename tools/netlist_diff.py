#!/usr/bin/env python3
"""Topological netlist diff (AP-03 / VV-01).

Compares a reference netlist (AP-02 JSON, e.g. ``hardware/reference/v4_2_netlist.json``) with a target
netlist and reports every deviation that is not explained by the change list ``hardware/intended_changes.json``.

Matching is done on connectivity (sets of ``REF.PIN``), never on net names: the IPC-D-356 net names are
truncated to their last 14 characters. Names are only shown as hints.

Accepted input formats (both sides):
  * AP-02 format: ``{"nets": {name_raw: {"name": ..., "kind": ..., "pins": [{"ref": .., "pin": ..}, ...]}}}``
  * simple format: ``{"nets": {NAME: ["REF.PIN", ...]}, "components": ["REF", ...]}``
    (``components`` is optional and declares parts that have no connected pin; tscircuit exports use this format)

Usage:
  python3 -I tools/netlist_diff.py TARGET.json [--ref REF.json] [--changes CHG.json] [-o report.md]
Exit code: 0 = no unexplained deviation, 1 = unexplained deviations / unusable change entries, 2 = input error.
Only the Python standard library is used (the change list is JSON; PyYAML is not required).
"""
import argparse
import json
import os
import re
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DEFAULT_REF = os.path.join(ROOT, "hardware", "reference", "v4_2_netlist.json")
DEFAULT_CHANGES = os.path.join(ROOT, "hardware", "intended_changes.json")
IPC_NAME_LEN = 14  # IPC-D-356 keeps only the last 14 characters of a net name

CHANGE_TYPES = ("remove_part", "add_part", "rename_ref", "move_pin", "add_net", "merge_nets")


class InputError(Exception):
    pass


# --------------------------------------------------------------------------------------------- model
def norm_pin(pin):
    """Pin names to numbers where possible: 'pin12' -> '12', ' 3 ' -> '3'."""
    p = str(pin).strip()
    m = re.fullmatch(r"(?i)pin_?(\d+)", p)
    return m.group(1) if m else p


def parse_pin(s):
    s = str(s).strip()
    if "." not in s:
        raise InputError("Pin '%s' ist nicht im Format REF.PIN" % s)
    ref, pin = s.split(".", 1)
    if not ref or not pin:
        raise InputError("Pin '%s' ist nicht im Format REF.PIN" % s)
    return (ref.strip(), norm_pin(pin))


def fmt_pin(p):
    return "%s.%s" % p


def _pin_sort_key(p):
    def k(s):
        return [(0, int(t), "") if t.isdigit() else (1, 0, t) for t in re.findall(r"\d+|\D+", s)]
    return (k(p[0]), k(p[1]))


def sorted_pins(pins):
    return sorted(pins, key=_pin_sort_key)


class Netlist:
    """nets: name -> set(pin); kinds: name -> kind ('named'/'auto'/'unconnected'/None); parts: set(ref)."""

    def __init__(self, source=""):
        self.source = source
        self.nets = {}
        self.kinds = {}
        self.display = {}
        self.parts = set()
        self.warnings = []

    def copy(self):
        n = Netlist(self.source)
        n.nets = {k: set(v) for k, v in self.nets.items()}
        n.kinds = dict(self.kinds)
        n.display = dict(self.display)
        n.parts = set(self.parts)
        return n

    def all_pins(self):
        out = set()
        for v in self.nets.values():
            out |= v
        return out

    def all_parts(self):
        return self.parts | {p[0] for p in self.all_pins()}


def load_netlist(path_or_doc, source=None):
    if isinstance(path_or_doc, dict):
        doc, source = path_or_doc, source or "<dict>"
    else:
        source = source or path_or_doc
        try:
            with open(path_or_doc, encoding="utf-8") as f:
                doc = json.load(f)
        except (OSError, ValueError) as e:
            raise InputError("Netzliste '%s' nicht lesbar: %s" % (path_or_doc, e))
    if not isinstance(doc, dict) or not isinstance(doc.get("nets"), dict):
        raise InputError("'%s': Objekt mit Schlüssel 'nets' erwartet" % source)
    nl = Netlist(source)
    for name, val in doc["nets"].items():
        if isinstance(val, dict):  # AP-02 format
            raw_pins = val.get("pins", [])
            nl.kinds[name] = val.get("kind")
            nl.display[name] = val.get("name", name)
        elif isinstance(val, list):
            raw_pins = val
            nl.kinds[name] = None
            nl.display[name] = name
        else:
            raise InputError("'%s': Netz '%s' hat unbekanntes Format" % (source, name))
        pins = set()
        for rp in raw_pins:
            if isinstance(rp, dict):
                if "ref" not in rp or "pin" not in rp:
                    raise InputError("'%s': Pin ohne ref/pin in Netz '%s'" % (source, name))
                pins.add((str(rp["ref"]).strip(), norm_pin(rp["pin"])))
            else:
                pins.add(parse_pin(rp))
        nl.nets[name] = pins
    comps = doc.get("components")
    if isinstance(comps, dict):
        nl.parts |= set(comps)
    elif isinstance(comps, list):
        nl.parts |= {str(c) for c in comps}
    seen = {}
    for name, pins in nl.nets.items():
        for p in pins:
            if p in seen:
                nl.warnings.append("Pin %s steht in mehreren Netzen (%s, %s) – Netze werden verbunden"
                                   % (fmt_pin(p), seen[p], name))
            else:
                seen[p] = name
    return nl


def validate_reference_doc(doc):
    """Independent consistency check of the AP-02 output format. Returns a list of problems."""
    probs = []
    nets, comps, summ = doc.get("nets"), doc.get("components"), doc.get("summary", {})
    if not isinstance(nets, dict) or not isinstance(comps, dict):
        return ["'nets' oder 'components' fehlt"]
    pin_net = {}
    for key, n in nets.items():
        for f in ("name", "kind", "pins", "pin_count", "single_pin", "possibly_truncated"):
            if f not in n:
                probs.append("Netz %s: Feld %s fehlt" % (key, f))
        pins = n.get("pins", [])
        if n.get("pin_count") != len(pins):
            probs.append("Netz %s: pin_count %s != %d" % (key, n.get("pin_count"), len(pins)))
        if n.get("single_pin") != (len(pins) == 1):
            probs.append("Netz %s: single_pin inkonsistent" % key)
        if n.get("name") != key.replace("?", " "):
            probs.append("Netz %s: name '%s' != Rohname mit Leerzeichen" % (key, n.get("name")))
        if n.get("possibly_truncated") != (len(key) >= IPC_NAME_LEN):
            probs.append("Netz %s: possibly_truncated inkonsistent" % key)
        if n.get("kind") not in ("named", "auto", "unconnected"):
            probs.append("Netz %s: kind '%s' unbekannt" % (key, n.get("kind")))
        if not pins:
            probs.append("Netz %s: keine Pins" % key)
        for p in pins:
            pk = (p.get("ref"), str(p.get("pin")))
            if pk in pin_net:
                probs.append("Pin %s.%s in Netz %s und %s" % (pk + (pin_net[pk], key)))
            pin_net[pk] = key
            if p.get("ref") == "VIA":
                probs.append("VIA als Pin in Netz %s" % key)
    comp_pins = set()
    for ref, c in comps.items():
        cp = c.get("pins", {})
        if c.get("pin_count") != len(cp):
            probs.append("Bauteil %s: pin_count %s != %d" % (ref, c.get("pin_count"), len(cp)))
        for pin, pd in cp.items():
            comp_pins.add((ref, pin))
            if pin_net.get((ref, pin)) != pd.get("net"):
                probs.append("Bauteil %s Pin %s: Netz '%s' != Netzliste '%s'"
                             % (ref, pin, pd.get("net"), pin_net.get((ref, pin))))
    for pk in set(pin_net) - comp_pins:
        probs.append("Pin %s.%s fehlt in components" % pk)
    for k, v in (("nets", len(nets)), ("pins", len(pin_net)), ("components", len(comps))):
        if summ.get(k) != v:
            probs.append("summary.%s = %s, gezählt %d" % (k, summ.get(k), v))
    return probs


# ------------------------------------------------------------------------------------- connectivity
class UnionFind:
    def __init__(self):
        self.p = {}

    def find(self, x):
        self.p.setdefault(x, x)
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]
            x = self.p[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.p[rb] = ra


class Group:
    """Connected component of pins with the net names it was built from."""

    def __init__(self, pins, names):
        self.pins = frozenset(pins)
        self.names = sorted(names)

    def label(self, nl=None):
        if not self.names:
            return "(ohne Name)"
        shown = [(nl.display.get(n, n) if nl else n) for n in self.names]
        return " = ".join("`%s`" % s for s in shown)


def components(nl):
    uf = UnionFind()
    for name, pins in nl.nets.items():
        node = ("__net__", name)
        uf.find(node)
        for p in pins:
            uf.union(node, p)
    pins_by, names_by = defaultdict(set), defaultdict(set)
    for name in nl.nets:
        names_by[uf.find(("__net__", name))].add(name)
    for p in nl.all_pins():
        pins_by[uf.find(p)].add(p)
    return [Group(pins_by[r], names_by[r]) for r in names_by if pins_by[r]]


# ------------------------------------------------------------------------------------- change list
def load_changes(path):
    if path is None or not os.path.exists(path):
        return []
    try:
        if path.endswith((".yaml", ".yml")):
            try:
                import yaml  # optional
            except ImportError:
                raise InputError("PyYAML nicht installiert – Änderungsliste als JSON anlegen")
            with open(path, encoding="utf-8") as f:
                doc = yaml.safe_load(f) or {}
        else:
            with open(path, encoding="utf-8") as f:
                doc = json.load(f)
    except (OSError, ValueError) as e:
        raise InputError("Änderungsliste '%s' nicht lesbar: %s" % (path, e))
    changes = doc.get("changes", []) if isinstance(doc, dict) else doc
    if not isinstance(changes, list):
        raise InputError("Änderungsliste: 'changes' muss eine Liste sein")
    out = []
    for i, c in enumerate(changes):
        if not isinstance(c, dict):
            raise InputError("Änderungsliste: Eintrag %d ist kein Objekt" % i)
        c = dict(c)
        c.setdefault("id", "#%d" % (i + 1))
        if c.get("type") not in CHANGE_TYPES:
            raise InputError("Änderung %s: type '%s' unbekannt (erlaubt: %s)"
                             % (c["id"], c.get("type"), ", ".join(CHANGE_TYPES)))
        out.append(c)
    return out


def _norm_name(s):
    return re.sub(r"[\s?_]+", " ", str(s)).strip().upper()


def resolve_net(nl, spec):
    """Resolve a net spec to a net name of nl. 'pin:REF.PIN' -> net containing that pin; otherwise a
    name, matched case-insensitively with '?'/' '/'_' equivalent, also against truncated IPC names
    (the spec may be the full name, the IPC name is its last 14 characters)."""
    spec = str(spec)
    if spec.lower().startswith("pin:"):
        p = parse_pin(spec[4:])
        hits = [n for n, pins in nl.nets.items() if p in pins]
    else:
        s = _norm_name(spec)
        hits = [n for n in nl.nets if _norm_name(n) == s or _norm_name(nl.display.get(n, n)) == s]
        if not hits:
            hits = [n for n in nl.nets if len(n) >= IPC_NAME_LEN and s.endswith(_norm_name(n))]
    if len(hits) != 1:
        raise ValueError("Netz '%s' %s" % (spec, "nicht gefunden" if not hits else "mehrdeutig: %s" % hits))
    return hits[0]


def _remove_pin(nl, pin):
    for pins in nl.nets.values():
        pins.discard(pin)


def apply_changes(ref, target, changes):
    """Build the expected netlist from ref + changes. Returns (expected, ignore_pins, status) where
    ignore_pins are pins of added parts (their connectivity is taken from the target) and status is a
    list of (change, ok, message)."""
    exp = ref.copy()
    ref_parts, tgt_parts = ref.all_parts(), target.all_parts()
    added, status = set(), []
    # 1. renames first (pure mapping), then the rest in file order
    order = [c for c in changes if c["type"] == "rename_ref"] + [c for c in changes if c["type"] != "rename_ref"]
    for c in order:
        t, errs = c["type"], []
        try:
            if t == "rename_ref":
                old, new, pmap = c.get("from"), c.get("to"), c.get("pin_map") or {}
                if old not in exp.all_parts():
                    errs.append("Ref %s nicht in Referenz" % old)
                elif new in ref_parts:
                    errs.append("Ziel-Ref %s existiert bereits in Referenz" % new)
                else:
                    pmap = {norm_pin(k): norm_pin(v) for k, v in pmap.items()}
                    for name, pins in exp.nets.items():
                        exp.nets[name] = {(new, pmap.get(p[1], p[1])) if p[0] == old else p for p in pins}
                    exp.parts = {new if r == old else r for r in exp.parts}
                    if new not in tgt_parts:
                        errs.append("nicht umgesetzt: %s fehlt im Ziel" % new)
                    if old in tgt_parts:
                        errs.append("nicht umgesetzt: %s noch im Ziel" % old)
            elif t == "remove_part":
                r = c.get("ref")
                if r not in exp.all_parts():
                    errs.append("Ref %s nicht in Referenz" % r)
                else:
                    for pins in exp.nets.values():
                        pins -= {p for p in pins if p[0] == r}
                    exp.parts.discard(r)
                    if r in tgt_parts:
                        errs.append("nicht umgesetzt: %s noch im Ziel" % r)
            elif t == "add_part":
                r = c.get("ref")
                if r in exp.all_parts():
                    errs.append("Ref %s existiert bereits in Referenz" % r)
                elif r not in tgt_parts:
                    errs.append("nicht umgesetzt: %s fehlt im Ziel" % r)
                else:
                    added.add(r)
                    exp.parts.add(r)
            elif t == "move_pin":
                p = parse_pin(c.get("pin", ""))
                src = [n for n, pins in exp.nets.items() if p in pins]
                if not src:
                    errs.append("Pin %s nicht in Referenz" % fmt_pin(p))
                else:
                    if c.get("from_net") is not None and resolve_net(exp, c["from_net"]) != src[0]:
                        errs.append("Pin %s liegt nicht in Netz '%s' (sondern %s)"
                                    % (fmt_pin(p), c["from_net"], src[0]))
                    dst = resolve_net(exp, c.get("to_net", ""))
                    if dst == src[0]:
                        errs.append("ohne Wirkung: Pin %s liegt bereits in %s" % (fmt_pin(p), dst))
                    else:
                        _remove_pin(exp, p)
                        exp.nets[dst].add(p)
            elif t == "add_net":
                name = c.get("net")
                try:
                    resolve_net(exp, name)
                    errs.append("Netz '%s' existiert bereits" % name)
                except ValueError:
                    pins = [parse_pin(x) for x in c.get("pins", [])]
                    if not pins:
                        errs.append("add_net ohne Pins")
                    for p in pins:
                        if p[0] not in exp.all_parts():
                            errs.append("Pin %s: Bauteil weder in Referenz noch per add_part" % fmt_pin(p))
                        _remove_pin(exp, p)
                    exp.nets[name] = set(pins)
                    exp.kinds[name] = "named"
                    exp.display[name] = name
            elif t == "merge_nets":
                names = [resolve_net(exp, s) for s in c.get("nets", [])]
                if len(set(names)) < 2:
                    errs.append("merge_nets braucht ≥ 2 verschiedene Netze")
                else:
                    keep = names[0]
                    for n in names[1:]:
                        exp.nets[keep] |= exp.nets.pop(n)
        except (ValueError, InputError) as e:
            errs.append(str(e))
        status.append((c, not errs, "; ".join(errs) if errs else "angewendet"))
    ignore = {p for p in target.all_pins() if p[0] in added}
    for pins in exp.nets.values():  # pins of added parts must not be placed in expected nets
        pins -= {p for p in pins if p[0] in added}
    return exp, ignore, status


# ---------------------------------------------------------------------------------------------- diff
def _single_pin_pins(groups):
    return {next(iter(g.pins)) for g in groups if len(g.pins) == 1}


def diff(exp, target, ignore_pins=frozenset(), strict_nc=False, restrict_to_target_parts=False):
    """Compare two netlists topologically. Returns dict of finding lists."""
    eg, tg = components(exp), components(target)
    if ignore_pins:
        tg = [Group(g.pins - ignore_pins, g.names) for g in tg]
        tg = [g for g in tg if g.pins]
    if restrict_to_target_parts:
        tparts = target.all_parts()
        eg = [Group({p for p in g.pins if p[0] in tparts}, g.names) for g in eg]
        eg = [g for g in eg if g.pins]
    e_of = {p: i for i, g in enumerate(eg) for p in g.pins}
    t_of = {p: j for j, g in enumerate(tg) for p in g.pins}
    e_nc, t_nc = _single_pin_pins(eg), _single_pin_pins(tg)
    t_parts = target.all_parts()
    e_parts = {p[0] for p in e_of} | exp.parts
    if restrict_to_target_parts:
        e_parts &= t_parts

    res = {k: [] for k in ("missing_parts", "extra_parts", "missing_pins", "extra_pins", "merged", "split",
                           "moved_pins", "nc_info", "name_hints")}
    missing_parts = sorted(e_parts - t_parts)
    extra_parts = sorted(t_parts - e_parts - {p[0] for p in ignore_pins})
    for r in missing_parts:
        res["missing_parts"].append({"ref": r, "pins": [fmt_pin(p) for p in sorted_pins(x for x in e_of if x[0] == r)]})
    for r in extra_parts:
        res["extra_parts"].append({"ref": r, "pins": [fmt_pin(p) for p in sorted_pins(x for x in t_of if x[0] == r)]})
    for p in sorted_pins(set(e_of) - set(t_of)):
        if p[0] in missing_parts:
            continue
        if p in e_nc and not strict_nc:
            res["nc_info"].append({"pin": fmt_pin(p), "info": "NC in Referenz, im Ziel nicht aufgeführt"})
            continue
        res["missing_pins"].append({"pin": fmt_pin(p), "ref_net": eg[e_of[p]].label(exp)})
    for p in sorted_pins(set(t_of) - set(e_of)):
        if p[0] in extra_parts:
            continue
        if p in t_nc and not strict_nc:
            res["nc_info"].append({"pin": fmt_pin(p), "info": "NC im Ziel, in Referenz nicht aufgeführt"})
            continue
        res["extra_pins"].append({"pin": fmt_pin(p), "target_net": tg[t_of[p]].label(target)})

    # contingency over common pins
    cells = defaultdict(set)
    for p in set(e_of) & set(t_of):
        cells[(e_of[p], t_of[p])].add(p)
    e_cnt, t_cnt = defaultdict(dict), defaultdict(dict)
    for (i, j), ps in cells.items():
        e_cnt[i][j] = len(ps)
        t_cnt[j][i] = len(ps)

    order = {p: n for n, p in enumerate(sorted_pins(set(e_of) & set(t_of)))}

    def best(cnt, cell_key):
        # largest overlap; tie-break: cell containing the smallest pin (deterministic)
        out = {}
        for k, v in cnt.items():
            out[k] = max(v, key=lambda o: (v[o], -min(order[p] for p in cells[cell_key(k, o)])))
        return out

    main_e = best(e_cnt, lambda i, j: (i, j))   # E group -> main T group
    main_t = best(t_cnt, lambda j, i: (i, j))   # T group -> main E group
    merged, split = defaultdict(set), defaultdict(set)
    for (i, j), ps in sorted(cells.items(), key=lambda kv: min(order[p] for p in kv[1])):
        a, b = main_e[i] == j, main_t[j] == i
        if a and b:
            continue
        if a:          # E group i went (as a whole) into T group j, which mainly is another E group
            merged[j].add(i)
        elif b:        # T group j is a split-off part of E group i
            split[i].add(j)
        else:
            for p in sorted_pins(ps):
                res["moved_pins"].append({"pin": fmt_pin(p), "ref_net": eg[i].label(exp),
                                          "target_net": tg[j].label(target)})
    for j, isets in sorted(merged.items(), key=lambda kv: tg[kv[0]].names):
        groups = [main_t[j]] + sorted(isets, key=lambda i: eg[i].names)
        res["merged"].append({"target_net": tg[j].label(target),
                              "ref_nets": [eg[i].label(exp) for i in groups],
                              "pins": {eg[i].label(exp): [fmt_pin(p) for p in sorted_pins(cells[(i, j)])]
                                       for i in groups}})
    for i, jsets in sorted(split.items(), key=lambda kv: eg[kv[0]].names):
        groups = [main_e[i]] + sorted(jsets, key=lambda j: tg[j].names)
        res["split"].append({"ref_net": eg[i].label(exp),
                             "target_nets": [tg[j].label(target) for j in groups],
                             "pins": {tg[j].label(target): [fmt_pin(p) for p in sorted_pins(cells[(i, j)])]
                                      for j in groups}})
    # name hints for consistent named nets
    for i, j in main_e.items():
        if main_t.get(j) != i:
            continue
        enames = [n for n in eg[i].names if exp.kinds.get(n) in ("named", None)]
        if not enames or not tg[j].names:
            continue
        tn = [_norm_name(target.display.get(n, n)) for n in tg[j].names]
        ok = any(t == _norm_name(exp.display.get(e, e)) or
                 (len(e) >= IPC_NAME_LEN and t.endswith(_norm_name(exp.display.get(e, e))))
                 for e in enames for t in tn)
        if not ok:
            res["name_hints"].append({"ref_net": eg[i].label(exp), "target_net": tg[j].label(target)})
    return res


DEVIATION_KEYS = ("missing_parts", "extra_parts", "missing_pins", "extra_pins", "merged", "split", "moved_pins")


def count_deviations(res):
    return sum(len(res[k]) for k in DEVIATION_KEYS)


# -------------------------------------------------------------------------------------------- report
TITLES = {
    "missing_parts": "Fehlende Bauteile (in Referenz, nicht im Ziel)",
    "extra_parts": "Zusätzliche Bauteile (im Ziel, nicht in Referenz)",
    "missing_pins": "Fehlende Pins",
    "extra_pins": "Zusätzliche Pins",
    "merged": "Zusammengelegte Netze",
    "split": "Aufgespaltene Netze",
    "moved_pins": "Pins in anderem Netz",
}


def _md(s):
    return str(s).replace("|", "\\|")


def render_report(ref, target, changes_path, status, res, raw_res, opts):
    out = ["# Netzlisten-Diff (VV-01)", "",
           "| | |", "|---|---|",
           "| Referenz | `%s` |" % _md(ref.source),
           "| Ziel | `%s` |" % _md(target.source),
           "| Änderungsliste | `%s` (%d Einträge) |" % (_md(changes_path or "–"), len(status)),
           "| Optionen | %s |" % _md(", ".join(opts) or "–"),
           "| Referenz | %d Netze, %d Pins, %d Bauteile |" % (len(ref.nets), len(ref.all_pins()), len(ref.all_parts())),
           "| Ziel | %d Netze, %d Pins, %d Bauteile |" % (len(target.nets), len(target.all_pins()),
                                                        len(target.all_parts())), ""]
    n_dev = count_deviations(res)
    bad_chg = [s for s in status if not s[1]]
    verdict = "PASS" if n_dev == 0 and not bad_chg else "FAIL"
    out += ["**Ergebnis: %s** – %d unerklärte Abweichungen, %d fehlerhafte/nicht umgesetzte Änderungseinträge "
            "(Rohabweichungen ohne Änderungsliste: %d)." % (verdict, n_dev, len(bad_chg), count_deviations(raw_res)), ""]
    for w in ref.warnings + target.warnings:
        out.append("- Warnung: %s" % _md(w))
    if status:
        out += ["## Änderungsliste", "", "| ID | Typ | Status | Grund | Meldung |", "|---|---|---|---|---|"]
        for c, ok, msg in status:
            out.append("| %s | %s | %s | %s | %s |" % (_md(c["id"]), c["type"], "OK" if ok else "**FEHLER**",
                                                    _md(c.get("reason", "")), _md(msg)))
        out.append("")
    out += ["## Unerklärte Abweichungen", ""]
    if n_dev == 0:
        out += ["Keine.", ""]
    for k in DEVIATION_KEYS:
        items = res[k]
        if not items:
            continue
        out += ["### %s (%d)" % (TITLES[k], len(items)), ""]
        for it in items:
            if k in ("missing_parts", "extra_parts"):
                out.append("- `%s` (Pins: %s)" % (it["ref"], ", ".join(it["pins"]) or "–"))
            elif k == "missing_pins":
                out.append("- `%s` (Referenznetz %s)" % (it["pin"], it["ref_net"]))
            elif k == "extra_pins":
                out.append("- `%s` (Zielnetz %s)" % (it["pin"], it["target_net"]))
            elif k == "moved_pins":
                out.append("- `%s`: %s → %s" % (it["pin"], it["ref_net"], it["target_net"]))
            elif k == "merged":
                out.append("- Zielnetz %s vereint %d Referenznetze:" % (it["target_net"], len(it["ref_nets"])))
                out += ["  - %s: %s" % (n, ", ".join(ps)) for n, ps in it["pins"].items()]
            elif k == "split":
                out.append("- Referenznetz %s aufgeteilt auf %d Zielnetze:" % (it["ref_net"], len(it["target_nets"])))
                out += ["  - %s: %s" % (n, ", ".join(ps)) for n, ps in it["pins"].items()]
        out.append("")
    if res["name_hints"]:
        out += ["## Namenshinweise (keine Abweichung, nur Info)", "",
                "Topologisch gleiche Netze mit abweichendem Namen (IPC-Namen sind auf 14 Zeichen gekürzt):", ""]
        out += ["- %s ↔ %s" % (h["ref_net"], h["target_net"]) for h in res["name_hints"]]
        out.append("")
    if res["nc_info"]:
        out += ["## Unbeschaltete Pins (NC, keine Abweichung)", ""]
        out += ["- `%s`: %s" % (h["pin"], h["info"]) for h in res["nc_info"]]
        out.append("")
    return "\n".join(out)


def run(ref_path, target_path, changes_path=None, strict_nc=False, restrict=False):
    """Returns (exit_code, report_markdown, details)."""
    ref, target = load_netlist(ref_path), load_netlist(target_path)
    changes = load_changes(changes_path)
    exp, ignore, status = apply_changes(ref, target, changes)
    res = diff(exp, target, ignore, strict_nc, restrict)
    raw = diff(ref, target, frozenset(), strict_nc, restrict)
    opts = (["strict-nc"] if strict_nc else []) + (["nur Bauteile des Ziels"] if restrict else [])
    report = render_report(ref, target, changes_path if changes else None, status, res, raw, opts)
    code = 0 if count_deviations(res) == 0 and all(s[1] for s in status) else 1
    return code, report, {"result": res, "raw": raw, "changes": [(c["id"], ok, m) for c, ok, m in status]}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("target", help="Ziel-Netzliste (JSON)")
    ap.add_argument("--ref", default=DEFAULT_REF, help="Referenz-Netzliste (Default: %(default)s)")
    ap.add_argument("--changes", default=DEFAULT_CHANGES,
                    help="Änderungsliste JSON (oder YAML, falls PyYAML installiert); 'none' = keine")
    ap.add_argument("-o", "--output", help="Markdown-Report in Datei schreiben (sonst stdout)")
    ap.add_argument("--json", help="Befunde zusätzlich als JSON schreiben")
    ap.add_argument("--strict-nc", action="store_true",
                    help="unbeschaltete Einpin-Netze, die auf einer Seite fehlen, als Abweichung zählen")
    ap.add_argument("--restrict-to-target-parts", action="store_true",
                    help="Referenz auf Bauteile des Ziels beschränken (Abnahme einzelner Sheets)")
    a = ap.parse_args(argv)
    chg = None if a.changes.lower() == "none" else a.changes
    try:
        code, report, details = run(a.ref, a.target, chg, a.strict_nc, a.restrict_to_target_parts)
    except InputError as e:
        print("FEHLER: %s" % e, file=sys.stderr)
        return 2
    if a.output:
        with open(a.output, "w", encoding="utf-8") as f:
            f.write(report + "\n")
    else:
        print(report)
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(details, f, indent=1, ensure_ascii=False)
    print("netlist_diff: %s" % ("PASS" if code == 0 else "FAIL"), file=sys.stderr)
    return code


if __name__ == "__main__":
    sys.exit(main())
