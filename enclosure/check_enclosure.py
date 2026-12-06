"""
GPSDO V5 Gehäuse – automatische Prüfung (Vorstufe zu VV-07, G-1..G-6).

    python enclosure/check_enclosure.py          # Exit 0 = alles PASS

Prüfungen
    G-1  Bauraum: Teil-BBox in Druckorientierung ≤ 245 mm, mit Brim ≤ 250 × 250 mm;
         STL aus out/ wasserdicht (jede Kante genau 2 Dreiecke)
    G-2  Mindestwandstärke per Strahlverfolgung (Wand ≥ 1,6 mm, Boden/Deckel ≥ 1,2 mm)
    G-3  Luftspalt Kammer: ≥ 2000 Punkte auf der Innenschale → Abstand zur Außenschale
         ≥ 5,0 mm (≤ 6,0) auf ≥ 90 % der Mantelfläche, Kontaktfläche (Stege) ≤ 10 %
    G-4  Panel-Ausschnitte: alle Pflicht-Anschlüsse vorhanden, Steckerkern frei durch das
         Panel (+0,5 mm radial bei Platinenbuchsen), Überwurf/Schlüssel außen ≥ 1 mm frei
    G-5  Kollision: Platine, MV89A, Nano, NEO, Buchsen, Abstandshalter, Panel-Einbauteile
         ∩ Gehäuse = 0, Abstand ≥ 1 mm (MV89A ≥ 10 mm); Bohrbilder = Board-Löcher ± 0,3 mm;
         C-8 (AP-27 F-46): Bohrbild Platine – alle Löcher/Schlitze aus dem gebauten circuit.json
         (hardware/tscircuit/dist) ↔ params.py, Lage ± 0,3 mm, Ø ± 0,05 mm, in beide Richtungen;
         C-9 (AP-27 F-53/F-57): Panel-Steckverbinder J202/J203/J260/J6 (+ Kabelstecker) aus circuit.json ↔
         hardware/tscircuit/lib/panel_io.json ↔ PANEL_IO; circuit.json = fester Pfad, muss jünger als alle Quellen sein
    G-6  Druckbarkeit: nach unten weisende Flächen > 45° nur ≤ 1 cm² oder Brücke ≤ 10 mm
    Zusatz: Lüftungsquerschnitte, Kammerschraube, Kammermaße, Schirmführung (F-48), Netzteil-Aufdruck (F-47),
         Gewinde Winkel-SMA Front (C-9: Überstand für Scheibe + Mutter, Lücke für Kontermutter)
"""
from __future__ import annotations

import os
import sys
import json
import math
import struct

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import numpy as np  # noqa: E402
import cadquery as cq  # noqa: E402
from OCP.Bnd import Bnd_Box  # noqa: E402
from OCP.BRepBndLib import BRepBndLib  # noqa: E402
from OCP.BRepExtrema import BRepExtrema_DistShapeShape  # noqa: E402
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakeVertex  # noqa: E402
from OCP.gp import gp_Pnt  # noqa: E402
from OCP.BRepAdaptor import BRepAdaptor_Surface  # noqa: E402

import params as P  # noqa: E402
import enclosure as E  # noqa: E402

RESULTS = []
EPS = 1e-3


def report(gid, name, ok, detail=""):
    RESULTS.append((gid, name, ok, detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {gid:4s} {name}: {detail}")


def tight_bbox(shape):
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape.wrapped, b, False, False)
    x0, y0, z0, x1, y1, z1 = b.Get()
    return x1 - x0, y1 - y0, z1 - z0


def inter_volume(a, b):
    try:
        r = a.intersect(b)
        return r.Volume() if r is not None else 0.0
    except Exception:
        return float("nan")


# ---------------------------------------------------------------------------
# G-1 Bauraum + STL wasserdicht
# ---------------------------------------------------------------------------

def read_stl(path):
    with open(path, "rb") as f:
        data = f.read()
    if data[:5] == b"solid" and b"facet" in data[:400]:
        pts = [tuple(map(float, ln.split()[1:4])) for ln in data.decode().splitlines()
               if ln.strip().startswith("vertex")]
        return np.array(pts).reshape(-1, 3, 3)
    n = struct.unpack("<I", data[80:84])[0]
    arr = np.frombuffer(data[84:84 + n * 50], dtype=np.dtype([("n", "<3f4"), ("v", "<9f4"), ("a", "<u2")]))
    return arr["v"].reshape(-1, 3, 3).astype(float)


def stl_watertight(path):
    tri = read_stl(path)
    q = np.round(tri.reshape(-1, 3) / 1e-4).astype(np.int64)
    _, idx = np.unique(q, axis=0, return_inverse=True)
    idx = idx.reshape(-1, 3)
    edges = np.concatenate([idx[:, [0, 1]], idx[:, [1, 2]], idx[:, [2, 0]]])
    edges.sort(axis=1)
    _, counts = np.unique(edges, axis=0, return_counts=True)
    return len(tri), int((counts != 2).sum())


def check_g1(parts):
    for name, shape in parts.items():
        ps = E.to_print(name, shape)
        bx, by, bz = tight_bbox(ps)
        fits = (max(bx, by, bz) <= P.BBOX_MAX and bx + 2 * P.BRIM <= P.PRINTER_BED[0]
                and by + 2 * P.BRIM <= P.PRINTER_BED[1] and bz <= P.PRINTER_BED[2])
        report("G-1", f"Bauraum {name}", fits,
               f"{bx:.1f} × {by:.1f} × {bz:.1f} mm (+Brim {bx + 2*P.BRIM:.0f} × {by + 2*P.BRIM:.0f})")
        stl = os.path.join(HERE, "out", f"{name}.stl")
        if os.path.exists(stl):
            ntri, bad = stl_watertight(stl)
            report("G-1", f"STL wasserdicht {name}", bad == 0, f"{ntri} Dreiecke, offene Kanten {bad}")
        else:
            report("G-1", f"STL wasserdicht {name}", False, "out/*.stl fehlt – zuerst build.py")


# ---------------------------------------------------------------------------
# G-2 Wandstärke (Strahlverfolgung auf dem Tessellat)
# ---------------------------------------------------------------------------

def mesh(shape, tol=0.05):
    v, t = shape.tessellate(tol, 0.2)
    V = np.array([(p.x, p.y, p.z) for p in v])
    return V[np.array(t)]


def ray_hits(orig, dirs, tri, eps=1e-6):
    """Kleinster positiver Abstand je Strahl (Möller-Trumbore, vektorisiert)."""
    v0, e1, e2 = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    out = np.full(len(orig), np.inf)
    for i0 in range(0, len(orig), 64):
        o = orig[i0:i0 + 64, None, :]
        d = dirs[i0:i0 + 64, None, :]
        p = np.cross(d, e2[None])
        det = np.einsum("rtk,tk->rt", p, e1)
        ok = np.abs(det) > eps
        inv = np.where(ok, 1.0 / np.where(ok, det, 1), 0)
        s = o - v0[None]
        u = np.einsum("rtk,rtk->rt", s, p) * inv
        q = np.cross(s, e1[None])
        w = np.einsum("rtk,rtk->rt", np.broadcast_to(d, q.shape), q) * inv
        t = np.einsum("tk,rtk->rt", e2, q) * inv
        hit = ok & (u >= -1e-9) & (w >= -1e-9) & (u + w <= 1 + 1e-9) & (t > 1e-4)
        t = np.where(hit, t, np.inf)
        out[i0:i0 + 64] = t.min(axis=1)
    return out


def check_g2(parts_nolabel, n_samples=2500, seed=1):
    rng = np.random.default_rng(seed)
    for name, shape in parts_nolabel.items():
        ps = E.to_print(name, shape)
        tri = mesh(ps)
        n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        area = np.linalg.norm(n, axis=1) / 2
        nrm = n / (2 * area[:, None] + 1e-12)
        # Orientierung prüfen (Volumen > 0 ⇒ Normalen nach außen)
        vol = np.einsum("ij,ij->i", tri[:, 0], np.cross(tri[:, 1], tri[:, 2])).sum() / 6
        if vol < 0:
            nrm = -nrm
        sel = area > 1e-4
        prob = area[sel] / area[sel].sum()
        idx = np.flatnonzero(sel)[rng.choice(sel.sum(), size=n_samples, p=prob)]
        r1, r2 = rng.random(n_samples), rng.random(n_samples)
        flip = r1 + r2 > 1
        r1[flip], r2[flip] = 1 - r1[flip], 1 - r2[flip]
        pts = tri[idx, 0] + r1[:, None] * (tri[idx, 1] - tri[idx, 0]) + r2[:, None] * (tri[idx, 2] - tri[idx, 0])
        dirs = -nrm[idx]
        th = ray_hits(pts + dirs * 1e-3, dirs, tri)
        horiz = np.abs(nrm[idx, 2]) > 0.9           # Boden/Deckel in Druckorientierung
        lim = np.where(horiz, P.MIN_FLOOR, P.MIN_WALL) - 0.01
        fin = np.isfinite(th)
        bad = fin & (th < lim)
        detail = (f"min Wand {th[fin & ~horiz].min():.2f} mm, min Boden/Deckel {th[fin & horiz].min():.2f} mm, "
                  f"{n_samples} Strahlen, Unterschreitungen {bad.sum()}")
        if bad.any():
            j = np.flatnonzero(bad)[:3]
            detail += " bei " + ", ".join(f"({p[0]:.1f},{p[1]:.1f},{p[2]:.1f})→{t:.2f}" for p, t in zip(pts[j], th[j]))
        report("G-2", f"Wandstärke {name}", not bad.any(), detail)


# ---------------------------------------------------------------------------
# G-3 Luftspalt Doppelwandkammer
# ---------------------------------------------------------------------------

def _dist_point(shape_dist, p):
    v = BRepBuilderAPI_MakeVertex(gp_Pnt(*p)).Vertex()
    shape_dist.LoadS1(v)
    shape_dist.Perform()
    return shape_dist.Value()


def check_g3(parts):
    d = E.D
    for which, h_in, sign, z0 in (("oben", P.CH_H_TOP_IN, 1, P.BOARD_TOP), ("unten", P.CH_H_BOT_IN, -1, 0.0)):
        outer = parts[f"kammer_{which}_aussen"]
        inner = parts[f"kammer_{which}_innen"]
        ix0, iy0, ix1, iy1 = d.ch_in
        x0, y0, x1, y1 = ix0 - P.CH_WALL_IN, iy0 - P.CH_WALL_IN, ix1 + P.CH_WALL_IN, iy1 + P.CH_WALL_IN
        Hi = h_in + P.CH_WALL_IN
        pts, areas = [], []
        step = 1.6
        # Deckfläche
        xs = np.arange(x0 + step / 2, x1, step)
        ys = np.arange(y0 + step / 2, y1, step)
        for x in xs:
            for y in ys:
                pts.append((x, y, z0 + sign * Hi)); areas.append(step * step)
        # Seitenflächen (ab 0,5 mm über der Platine)
        zs = np.arange(0.5 + step / 2, Hi, step)
        for z in zs:
            zz = z0 + sign * z
            for x in xs:
                pts += [(x, y0, zz), (x, y1, zz)]; areas += [step * step] * 2
            for y in ys:
                pts += [(x0, y, zz), (x1, y, zz)]; areas += [step * step] * 2
        pts, areas = np.array(pts), np.array(areas)
        # nur Punkte, die wirklich auf/an der Innenschale liegen (Fasen-Ecken auslassen)
        c = P.CH_INNER_CORNER_CHAMFER
        dx = np.minimum(pts[:, 0] - x0, x1 - pts[:, 0])
        dy = np.minimum(pts[:, 1] - y0, y1 - pts[:, 1])
        keep = dx + dy >= c - 1e-6
        pts, areas = pts[keep], areas[keep]
        ds = BRepExtrema_DistShapeShape()
        ds.LoadS2(outer.wrapped)
        dist = np.array([_dist_point(ds, p) for p in pts])
        contact = dist < 0.05
        ok_gap = (dist >= P.CH_GAP - 1e-3) & (dist <= 6.0)
        narrow = ~contact & ~ok_gap
        A = areas.sum()
        f_gap, f_contact, f_narrow = areas[ok_gap].sum() / A, areas[contact].sum() / A, areas[narrow].sum() / A
        report("G-3", f"Luftspalt Kammer {which}",
               f_gap >= 0.90 and f_contact <= 0.10,
               f"{len(pts)} Punkte, Spalt 5,0–6,0 mm auf {f_gap*100:.1f} %, Stege (Kontakt) {f_contact*100:.2f} %, "
               f"Engstellen (Schraubenköpfe) {f_narrow*100:.1f} %, Median {np.median(dist):.2f} mm")
        # Wärmebrücken: Kontaktfläche Innen-/Außenschale
        v = inter_volume(inner, outer)
        n_nub = len(E.nub_positions())
        a_nub = n_nub * math.pi * (P.CH_NUB_D / 2) ** 2
        report("G-3", f"Wärmebrücken Kammer {which}", v < 1e-3,
               f"Schalen überlappen nicht (V∩ = {v:.4f} mm³); Kontakt nur über {n_nub} Noppen Ø {P.CH_NUB_D} "
               f"= {a_nub:.0f} mm² und die Platinenstege")


# ---------------------------------------------------------------------------
# G-4 Panel-Ausschnitte
# ---------------------------------------------------------------------------

def check_g4(parts):
    ios = {s.name: s for s in E.io_list()}
    missing = [n for n in P.REQUIRED_IO if n not in ios]
    report("G-4", "Pflicht-Anschlüsse definiert", not missing,
           f"{len(P.REQUIRED_IO)} Pflicht ({', '.join(P.REQUIRED_IO)}), fehlend: {missing or '–'}")
    blank = {p: E.box(E.D.panel_x0, min(E._panel_y(p)[:2]), E.D.panel_z0,
                      E.D.panel_x1, max(E._panel_y(p)[:2]), E.D.panel_z1) for p in ("front", "back")}
    outside = {}
    for s in ios.values():
        panel_part = parts["frontplatte" if s.panel == "front" else "rueckplatte"]
        core = E.io_probe_core(s)
        in_panel = inter_volume(core, blank[s.panel]) > 1.0
        hole_vol = inter_volume(E.io_cutter(s), blank[s.panel])
        rest = inter_volume(core, panel_part)
        blocked = {n: inter_volume(core, p) for n, p in parts.items() if n not in ("frontplatte", "rueckplatte")}
        blocked = {n: v for n, v in blocked.items() if v > 1e-3}
        ok = in_panel and rest < 1e-3 and not blocked
        report("G-4", f"Ausschnitt {s.name}", ok,
               f"{s.panel} x={s.x:.1f} z={s.z:.1f}, Typ {s.kind}, Lochvolumen {hole_vol:.0f} mm³, "
               f"Kern ∩ Panel {rest:.3f} mm³{', blockiert: ' + str(blocked) if blocked else ''}")
        o = E.io_probe_outside(s)
        if o is not None:
            outside[s.name] = o
            hit = {n: inter_volume(o, p) for n, p in parts.items()}
            hit = {n: round(v, 2) for n, v in hit.items() if v > 1e-3}
            report("G-4", f"Überwurf frei {s.name}", not hit, f"Ø {s.nut_af / math.cos(math.radians(30)) + 2:.1f} mm außen"
                   f"{', Kollision ' + str(hit) if hit else ''}")
    names = list(outside)
    clash = [(a, b) for i, a in enumerate(names) for b in names[i + 1:] if inter_volume(outside[a], outside[b]) > 1e-3]
    report("G-4", "Stecker gegenseitig frei", not clash, str(clash) if clash else "keine Überschneidung der Überwurf-Freiräume")


# ---------------------------------------------------------------------------
# G-5 Kollision Hüllkörper / Bohrbilder
# ---------------------------------------------------------------------------

def check_g5(parts):
    env = E.envelopes()
    allowed_contact = {("board", n) for n in parts if n.startswith("kammer_")}
    allowed_contact |= {(e, "unterteil") for e in env if e.startswith("standoff_")}
    allowed_contact |= {("neo_shield", "deckel")}       # Schirmblech steckt im Deckelschlitz (0,2 mm Spiel)
    worst = []
    fails = []
    for en, es in env.items():
        for pn, ps in parts.items():
            if en.startswith("io_"):
                own = "frontplatte" if P.PANEL_IO[en[3:]][0] == "front" else "rueckplatte"
                if pn == own:
                    continue
            v = inter_volume(es, ps)
            dmin = es.distance(ps)
            need = P.MV89A_MIN_WALL_DIST if en == "mv89a" else P.ENV_MIN_CLEAR
            if (en, pn) in allowed_contact:
                ok = v < 1e-3
            else:
                ok = v < 1e-3 and dmin >= need - 1e-3
            worst.append((dmin, en, pn))
            if not ok:
                fails.append(f"{en}↔{pn}: V∩={v:.2f} mm³, d={dmin:.2f} mm (soll ≥ {need})")
    report("G-5", "Kollision Hüllkörper ↔ Gehäuse", not fails,
           f"{len(env)} Hüllkörper × {len(parts)} Teile; " + ("; ".join(fails[:6]) if fails else "alle frei"))
    dm = min((d, e, p) for d, e, p in worst if e == "mv89a")
    report("G-5", "MV89A-Wandabstand", dm[0] >= P.MV89A_MIN_WALL_DIST,
           f"min {dm[0]:.1f} mm zu {dm[2]} (soll ≥ {P.MV89A_MIN_WALL_DIST:.0f} mm)")
    tight = sorted(x for x in worst if (x[1], x[2]) not in allowed_contact)[:3]
    report("G-5", "knappste Abstände (Info)", True, "; ".join(f"{e}↔{p} {d:.2f} mm" for d, e, p in tight))

    # Bohrbilder
    def hole_centers(shape, r):
        out = []
        for f in shape.Faces():
            if f.geomType() == "CYLINDER":
                cy = BRepAdaptor_Surface(f.wrapped).Cylinder()
                if abs(cy.Radius() - r) < 0.01 and abs(abs(cy.Axis().Direction().Z()) - 1) < 1e-6:
                    loc = cy.Location()
                    out.append((loc.X(), loc.Y()))
        return out

    def match(holes, centers):
        errs = []
        for hx, hy in holes:
            dmin = min((math.hypot(hx - cx, hy - cy) for cx, cy in centers), default=99)
            errs.append(dmin)
        return max(errs)

    e1 = match(P.HOLES_CORNER + P.HOLES_MV89A, hole_centers(parts["unterteil"], 1.7))
    report("G-5", "Bohrbild Abstandshalter (Boden)", e1 <= 0.3, f"max Abweichung {e1:.3f} mm (6 Löcher, ±0,3)")
    for n in ("kammer_oben_aussen", "kammer_unten_aussen"):
        e2 = match(P.HOLES_CHAMBER, hole_centers(parts[n], P.CH_SCREW_HOLE_D / 2))
        report("G-5", f"Bohrbild Kammerklemmung {n}", e2 <= 0.3, f"max Abweichung {e2:.3f} mm (4 Löcher, ±0,3)")


# ---------------------------------------------------------------------------
# G-5 Bohrbild Platine: circuit.json ↔ params.py (AP-27 F-46, C-8)
# ---------------------------------------------------------------------------

def _newest_source():
    """Jüngste Quelldatei (mtime) unter P.BOARD_SOURCES (*.ts, *.tsx, *.json)."""
    best = (0.0, None)
    for src in P.BOARD_SOURCES:
        src = os.path.normpath(os.path.join(HERE, src))
        if os.path.isfile(src):
            files = [src]
        else:
            files = [os.path.join(r, f) for r, _, fs in os.walk(src) for f in fs
                     if f.endswith((".ts", ".tsx", ".json"))]
        for f in files:
            best = max(best, (os.path.getmtime(f), f))
    return best


_CJ_CACHE = {}


def find_circuit_json():
    """v5-circuit.json (Board 185 × 110) vom festen Pfad P.BOARD_CIRCUIT_JSON bzw. $GPSDO_CIRCUIT_JSON (C-9, F-57a).

    Rückgabe (path, cj, fehler): fehler = None oder Text (fehlt / keine v5-Platine / älter als die Quellen → neu bauen).
    """
    if "r" in _CJ_CACHE:
        return _CJ_CACHE["r"]
    env = os.environ.get("GPSDO_CIRCUIT_JSON")
    path = env or os.path.normpath(os.path.join(HERE, P.BOARD_CIRCUIT_JSON))
    rel = os.path.relpath(path, os.path.dirname(HERE))
    hint = "`cd hardware/tscircuit && npm run build` (neu bauen) oder GPSDO_CIRCUIT_JSON setzen"
    if not os.path.exists(path):
        r = (path, None, f"{rel} fehlt – {hint}")
    else:
        with open(path) as f:
            cj = json.load(f)
        board = next((e for e in cj if e.get("type") == "pcb_board"), None)
        t_src, f_src = _newest_source()
        t_cj = os.path.getmtime(path)
        if not (board and abs(board.get("width", 0) - P.BOARD_W) < 0.01 and abs(board.get("height", 0) - P.BOARD_D) < 0.01):
            r = (path, None, f"{rel} ist kein v5-Board ({P.BOARD_W:g} × {P.BOARD_D:g}) – {hint}")
        elif t_cj + 1e-6 < t_src:
            r = (path, None, f"{rel} ist älter als die Quelle {os.path.relpath(f_src, os.path.dirname(HERE))} "
                             f"({t_src - t_cj:.0f} s) – veralteter Build, {hint}")
        else:
            r = (path, cj, None)
    _CJ_CACHE["r"] = r
    return r


def board_drill_features(cj):
    """Löcher und Schlitze der Platine: NPTH (pcb_hole), Montagelöcher H1–H4 (plattiert), Schlitze (pcb_cutout)."""
    names = {e["source_component_id"]: e.get("name") for e in cj if e["type"] == "source_component"}
    comp = {e["pcb_component_id"]: names.get(e["source_component_id"]) for e in cj if e["type"] == "pcb_component"}
    feats = []
    for e in cj:
        if e["type"] == "pcb_hole":
            feats.append(("npth", e["x"], e["y"], e.get("hole_diameter"), None))
        elif e["type"] == "pcb_plated_hole" and (comp.get(e.get("pcb_component_id")) or "").startswith("H") \
                and (comp.get(e.get("pcb_component_id")) or "")[1:].isdigit():
            feats.append(("mount", e["x"], e["y"], e.get("hole_diameter"), comp[e["pcb_component_id"]]))
        elif e["type"] == "pcb_cutout" and e.get("shape") == "rect":
            feats.append(("slot", e["center"]["x"], e["center"]["y"], (e["width"], e["height"]), None))
    return feats


def check_board_holes():
    path, cj, err = find_circuit_json()
    if cj is None:
        report("G-5", "Bohrbild Platine (circuit.json)", False, err)
        return
    want = ([("mount", x, y, P.HOLE_D_BOARD, f"HOLES_CORNER{(x, y)}") for x, y in P.HOLES_CORNER]
            + [("npth", x, y, P.HOLE_D_BOARD, f"HOLES_MV89A{(x, y)}") for x, y in P.HOLES_MV89A]
            + [("npth", x, y, P.CH_SCREW_HOLE_D, f"HOLES_CHAMBER{(x, y)}") for x, y in P.HOLES_CHAMBER]
            + [("npth", x, y, P.NEO_HOLE_D_BOARD, f"NEO_HOLES{(x, y)}") for x, y in P.NEO_HOLES])
    if P.NEO_SHIELD:
        want += [("slot", P.NEO_SHIELD_X, y, P.NEO_SHIELD_SLOT, f"NEO_SHIELD_SLOTS_Y {y}") for y in P.NEO_SHIELD_SLOTS_Y]
    have = board_drill_features(cj)
    used, errs, worst = set(), [], 0.0
    for kind, x, y, d, label in want:
        best = None
        for i, (k, hx, hy, hd, _) in enumerate(have):
            if k != kind or i in used:
                continue
            dist = math.hypot(hx - x, hy - y)
            if best is None or dist < best[0]:
                best = (dist, i, hd)
        if best is None or best[0] > P.BOARD_HOLE_TOL:
            errs.append(f"{label} fehlt auf der Platine" + (f" (nächstes {best[0]:.2f} mm)" if best else ""))
            continue
        dist, i, hd = best
        used.add(i)
        worst = max(worst, dist)
        dd = (max(abs(a - b) for a, b in zip(hd, d)) if isinstance(d, tuple) else abs(hd - d))
        if dd > P.BOARD_HOLE_D_TOL:
            errs.append(f"{label}: Maß Platine {hd} ≠ {d}")
    extra = [h for i, h in enumerate(have) if i not in used]
    for k, hx, hy, hd, ref in extra:
        errs.append(f"Platine {k} {ref or ''} ({hx:.2f}/{hy:.2f}, {hd}) nicht in params.py")
    rel = os.path.relpath(path, os.path.dirname(HERE))
    report("G-5", "Bohrbild Platine (circuit.json) ↔ params.py", not errs,
           f"{len(want)} Soll, {len(have)} auf der Platine ({rel}), max Lageabweichung {worst:.3f} mm"
           + ("; " + "; ".join(errs[:6]) if errs else ""))


def _components(cj):
    """name → (pcb_component, source_component, [Pads/Löcher])"""
    src = {e["source_component_id"]: e for e in cj if e["type"] == "source_component"}
    out = {}
    for e in cj:
        if e["type"] == "pcb_component":
            sc = src.get(e["source_component_id"])
            if sc:
                out[sc["name"]] = (e, sc, [])
    byid = {v[0]["pcb_component_id"]: v for v in out.values()}
    for e in cj:
        if e["type"] in ("pcb_plated_hole", "pcb_smtpad") and e.get("pcb_component_id") in byid:
            byid[e["pcb_component_id"]][2].append(e)
    return out


def check_panel_connectors():
    """G-5 (C-9, AP-27 F-53): Panel-Steckverbinder im circuit.json ↔ panel_io.json ↔ PANEL_IO (± BOARD_CONN_TOL)."""
    path, cj, err = find_circuit_json()
    if cj is None:
        report("G-5", "Panel-Steckverbinder (circuit.json)", False, err)
        return
    comps = _components(cj)
    errs, info, worst = [], [], 0.0
    for ref, c in P.PIO_CONN.items():
        if ref not in comps:
            errs.append(f"{ref} fehlt im circuit.json")
            continue
        pc, sc, pads = comps[ref]
        if not c.get("check"):
            info.append(f"{ref} (Kabel {c['io']})")
            continue
        o = pc.get("footprint_origin") or pc["center"]
        d = math.hypot(o["x"] - c["x"], o["y"] - c["y"])
        worst = max(worst, d)
        if d > P.BOARD_CONN_TOL:
            errs.append(f"{ref} Platine ({o['x']:.2f}/{o['y']:.2f}) ≠ panel_io.json ({c['x']}/{c['y']}), Δ {d:.2f} mm")
        if "rotation" in c and abs(((pc.get("rotation") or 0) - c["rotation"] + 180) % 360 - 180) > 0.5:
            errs.append(f"{ref} Rotation {pc.get('rotation')} ≠ {c['rotation']}")
        panel, px, _, _ = P.PANEL_IO[c["io"]]
        if panel != c["panel"] or abs(px - (o["x"] + c.get("io_dx", 0.0))) > P.BOARD_CONN_TOL:
            errs.append(f"PANEL_IO[{c['io']}] {panel} x {px} ≠ {ref} {c['panel']} x {o['x'] + c.get('io_dx', 0.0):.2f}")
        if c["kind"] == "sma_ra":
            ra = P.SMA_RA
            lcsc = ((sc.get("supplier_part_numbers") or {}).get("jlcpcb") or [None])[0]
            if lcsc != ra["lcsc"]:
                errs.append(f"{ref} LCSC {lcsc} ≠ Winkel-SMA {ra['lcsc']}")
            holes = [p for p in pads if p["type"] == "pcb_plated_hole"]
            want = [(0.0, 0.0, ra["sig_hole"])] + [(sx * ra["pin_half"], sy * ra["pin_half"], ra["gnd_hole"])
                                                   for sx in (-1, 1) for sy in (-1, 1)]
            for wx, wy, wd in want:
                hit = [h for h in holes if math.hypot(h["x"] - c["x"] - wx, h["y"] - c["y"] - wy) < 0.05
                       and abs(h.get("hole_diameter", 0) - wd) < 0.05]
                if not hit:
                    errs.append(f"{ref} Stift ({wx:+.2f}/{wy:+.2f}) Ø {wd} fehlt (Footprint ≠ Winkel-SMA)")
            edge = min((h["y"] - h.get("outer_diameter", 0) / 2 for h in holes), default=99)
            face = P.sma_ra_face_y(ref)
            if edge < 0.3 or face <= -P.GAP_FRONT:
                errs.append(f"{ref} Pad-Kante y {edge:.2f} (≥ 0,3) / Körperfront y {face:.2f} (Panel innen {-P.GAP_FRONT})")
            info.append(f"{ref} Pads ab y {edge:.2f}, Körperfront y {face:.2f}")
    rel = os.path.relpath(path, os.path.dirname(HERE))
    n = sum(1 for c in P.PIO_CONN.values() if c.get("check"))
    report("G-5", "Panel-Steckverbinder circuit.json ↔ panel_io.json ↔ PANEL_IO", not errs,
           f"{n} Lageprüfungen ({', '.join(r for r, c in P.PIO_CONN.items() if c.get('check'))}) ± {P.BOARD_CONN_TOL} mm, "
           f"max Δ {worst:.3f} mm ({rel}); " + ("; ".join(errs[:6]) if errs else "; ".join(info)))


# ---------------------------------------------------------------------------
# G-6 Überhänge in Druckorientierung
# ---------------------------------------------------------------------------

def check_g6(parts):
    cos_lim = math.cos(math.radians(P.OVERHANG_MAX_DEG))
    for name, shape in parts.items():
        ps = E.to_print(name, shape)
        zmin = ps.BoundingBox().zmin
        bad, n_ok, total_ok = [], 0, 0.0
        for f in ps.Faces():
            if f.geomType() == "PLANE":
                nz = f.normalAt().z
                if nz > -cos_lim:
                    continue
                bb = f.BoundingBox()
                if bb.zmax < zmin + 0.05:     # liegt auf dem Bett
                    continue
                a = f.Area()
                span = min(bb.xlen, bb.ylen)
                if a <= P.OVERHANG_FACE_MAX_AREA or span <= P.BRIDGE_MAX:
                    n_ok += 1; total_ok += a
                else:
                    bad.append(f"Fläche {a:.0f} mm² Spann {span:.1f} mm bei z={bb.zmin:.1f}")
            else:
                # gekrümmte Flächen: Tessellat-Dreiecke mit Normalen nach unten
                tri = mesh(f, 0.1)
                if len(tri) == 0:
                    continue
                n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
                ar = np.linalg.norm(n, axis=1) / 2
                nz = n[:, 2] / (2 * ar + 1e-12)
                if f.wrapped.Orientation().name == "TopAbs_REVERSED":
                    pass  # tessellate liefert bereits außen orientierte Dreiecke
                down = nz < -cos_lim
                a = ar[down].sum()
                if a < 1e-6:
                    continue
                bb = f.BoundingBox()
                span = min(bb.xlen, bb.ylen)
                if a <= P.OVERHANG_FACE_MAX_AREA or span <= P.BRIDGE_MAX:
                    n_ok += 1; total_ok += a
                else:
                    bad.append(f"gekrümmt {a:.0f} mm² Spann {span:.1f} mm")
        report("G-6", f"Überhänge {name}", not bad,
               f"{n_ok} kleine Überhänge/Brücken ({total_ok:.0f} mm² gesamt), stützfrei"
               if not bad else "; ".join(bad[:4]))


# ---------------------------------------------------------------------------
# Zusatz
# ---------------------------------------------------------------------------

def check_extra():
    a_in, a_floor, a_out = E.vent_areas()
    report("ZUS", "Lüftung Zone O", a_in + a_floor >= P.VENT_MIN_AREA and a_out >= P.VENT_MIN_AREA,
           f"Zuluft Seitenwand {a_in:.0f} + Boden {a_floor:.0f} mm², Abluft Deckel {a_out:.0f} mm² (je ≥ {P.VENT_MIN_AREA:.0f})")
    sc = E.chamber_screw_check()
    ok = sc.engage >= 0.8 * P.NUT_H and not sc.protrudes and sc.floor_clear > 0.5
    report("ZUS", "Kammerschraube", ok,
           f"M3×{P.CH_SCREW_LEN:.0f}: Kopf z={sc.z_head:.1f}, Ende z={sc.z_end:.1f}, Mutter-Eingriff {sc.engage:.1f} mm, "
           f"Luft zum Boden {sc.floor_clear:.1f} mm")
    d = E.D
    ix0, iy0, ix1, iy1 = d.ch_in
    report("ZUS", "Kammermaße", abs(ix1 - ix0 - 70) < 0.01 and abs(iy1 - iy0 - 62) < 0.01 and P.CH_GAP >= 5.0,
           f"innen {ix1-ix0:.0f} × {iy1-iy0:.0f} × ({P.CH_H_TOP_IN:.0f}+{P.BOARD_T}+{P.CH_H_BOT_IN:.0f}) mm, "
           f"Wand {P.CH_WALL_IN}+{P.CH_GAP}+{P.CH_WALL_OUT} mm, Hauben {d.ch_H_top:.0f}/{d.ch_H_bot:.0f} mm")
    report("ZUS", "Außenmaße (Info)", True, f"{d.outer[0]:.1f} × {d.outer[1]:.1f} × {d.outer[2]:.1f} mm ohne Füße")

    # Schirmführung (AP-27 F-48, C-8): Blech oben im Deckelschlitz, unten mit Laschen in Platinenschlitzen
    if P.NEO_SHIELD:
        slot_w, slot_l = P.NEO_SHIELD_SLOT
        top_gap = P.NEO_SHIELD_T + 2 * P.NEO_SHIELD_CLEAR            # Schlitzbreite Deckel
        swing = max((top_gap - P.NEO_SHIELD_T_MIN) / 2, (slot_w - P.NEO_SHIELD_T_MIN) / 2)
        air_mv = P.NEO_SHIELD_X - P.NEO_SHIELD_T / 2 - (P.MV89A_X0 + P.MV89A_SIZE[0])
        air_neo = P.ENVELOPES["neo"][0] - (P.NEO_SHIELD_X + P.NEO_SHIELD_T / 2)
        y0, y1 = P.NEO_SHIELD_Y
        tabs_in = all(y0 + P.NEO_SHIELD_TAB_W / 2 <= y <= y1 - P.NEO_SHIELD_TAB_W / 2 for y in P.NEO_SHIELD_SLOTS_Y)
        ok = (len(P.NEO_SHIELD_SLOTS_Y) >= 2 and swing <= P.NEO_SHIELD_MAX_SWING and tabs_in
              and slot_w >= P.NEO_SHIELD_T + 0.2 and slot_l >= P.NEO_SHIELD_TAB_W + 0.2
              and P.NEO_SHIELD_Z0 - P.BOARD_TOP <= 1.0
              and min(air_mv, air_neo) - swing >= P.ENV_MIN_CLEAR)
        report("ZUS", "Schirmführung NEO (F-48)", ok,
               f"oben Deckelschlitz {top_gap:.1f} mm, unten {len(P.NEO_SHIELD_SLOTS_Y)} Platinenschlitze "
               f"{slot_w} × {slot_l} mm bei y {', '.join(f'{v:g}' for v in P.NEO_SHIELD_SLOTS_Y)}; Pendeln ≤ ±{swing:.2f} mm "
               f"(Blech {P.NEO_SHIELD_T_MIN}–{P.NEO_SHIELD_T} mm, soll ≤ ±{P.NEO_SHIELD_MAX_SWING}); Luft MV89A/NEO "
               f"{air_mv:.2f}/{air_neo:.2f} mm − Pendeln ≥ {P.ENV_MIN_CLEAR}")

    # Gewinde Winkel-SMA an der Frontplatte (C-9, AP-27 F-53)
    for name in P.SMA_FRONT_REFS:
        t = E.sma_thread_check(name)
        ok = t.protr >= t.need - 1e-6 and t.gap_in >= P.SMA_RA["nut_t"] + 0.5 and t.rest_wall >= P.MIN_WALL - 1e-6
        report("ZUS", f"Gewinde SMA Front {name} ({t.ref})", ok,
               f"Körperfront y {t.face:.2f}, Gewindeende y {t.end:.2f}, Senkungsgrund y {t.floor:.2f} → Überstand "
               f"{t.protr:.2f} mm (≥ Scheibe {P.SMA_RA['washer_t']} + Mutter {P.SMA_RA['nut_t']} + {P.SMA_THREAD_MARGIN} = "
               f"{t.need:.1f}); Lücke Körper ↔ Panel innen {t.gap_in:.2f} mm (Kontermutter {P.SMA_RA['nut_t']} + 0,5); "
               f"Restwand {t.rest_wall:.1f} mm (≥ {P.MIN_WALL}); Gewindelänge {P.SMA_RA['thread_len']} mm [A]")

    # Netzteil-Aufdruck an der USB-C-Buchse (AP-27 F-47, C-8)
    if P.LABELS:
        tool = E.back_label_tool()
        if tool is None:
            report("ZUS", "Aufdruck Netzteil (F-47)", False, "Schrift nicht erzeugt (Font fehlt?)")
        else:
            bb = tool.BoundingBox()
            m = 1.0
            inside = (bb.xmin >= d.panel_x0 + m and bb.xmax <= d.panel_x1 - m
                      and bb.zmin >= max(d.panel_z0, d.z_floor_top) + m and bb.zmax <= d.panel_z1 - m)
            cl = min((tool.distance(E.io_cutter(sio)) for sio in E.io_list() if sio.panel == "back"), default=99)
            ux = P.PANEL_IO[P.LABEL_BACK_ANCHOR][1]
            near = min(abs(bb.xmin - ux), abs(bb.xmax - ux)) <= P.USBC_CUT[0] / 2 + P.LABEL_BACK_GAP + 0.5
            report("ZUS", "Aufdruck Netzteil (F-47)", inside and cl >= m and near,
                   f"„{P.LABEL_BACK_TEXT}“ x {bb.xmin:.1f}–{bb.xmax:.1f}, z {bb.zmin:.1f}–{bb.zmax:.1f} neben "
                   f"{P.LABEL_BACK_ANCHOR} (x {ux}); Abstand zu Ausschnitten {cl:.1f} mm (≥ {m}), im Panel {inside}")


def main():
    print("Baue Teile …")
    parts = E.build_all(labels=P.LABELS)
    parts_nl = E.build_all(labels=False)
    for n, s in parts.items():
        report("G-0", f"gültiger Festkörper {n}", s.isValid() and len(s.Solids()) == 1,
               f"{len(s.Solids())} Solid(s), V = {s.Volume()/1000:.1f} cm³")
    check_g1(parts)
    check_g2(parts_nl)
    check_g3(parts)
    check_g4(parts)
    check_g5(parts_nl)
    check_board_holes()
    check_panel_connectors()
    check_g6(parts)
    check_extra()
    n_fail = sum(1 for r in RESULTS if not r[2])
    print(f"\n{len(RESULTS)} Prüfungen, {n_fail} FAIL → {'GRÜN' if n_fail == 0 else 'ROT'}")
    return 1 if n_fail else 0


if __name__ == "__main__":
    sys.exit(main())
