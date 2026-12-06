"""
GPSDO V5 – parametrisches 3D-Druck-Gehäuse (AP-50), CadQuery.

Baut alle Teile im Board-Koordinatensystem (siehe params.py):
    unterteil            Bodenwanne mit Seitenwänden, Deckelsäulen, Lüftung Zone O
    deckel               Deckel mit Trennrippe Zone O | H/D und Abluftschlitzen
    frontplatte          LEDs, SMA 1PPS, SMA 10 MHz (Einschub in Nuten)
    rueckplatte          USB-C PD, Nano-USB-Panelbuchse, GPS-Schott-SMA, LM35
    kammer_oben_aussen   Doppelwandkammer Zone H: Außenschale oben (mit Schraubrohren)
    kammer_oben_innen    Innenschale oben (Folienfelder, Zentrierrippen)
    kammer_unten_aussen  Außenschale unten (Mutternester)
    kammer_unten_innen   Innenschale unten (Heizarray)

Alle Maße kommen aus params.py; hier stehen nur abgeleitete Größen und Geometrie.
"""
from __future__ import annotations

import math
from types import SimpleNamespace

import cadquery as cq

import params as P

# ---------------------------------------------------------------------------
# Hilfsfunktionen (Shape-Ebene, explizite Koordinaten)
# ---------------------------------------------------------------------------


def box(x0, y0, z0, x1, y1, z1) -> cq.Shape:
    """Quader zwischen zwei Ecken."""
    xa, xb = sorted((x0, x1))
    ya, yb = sorted((y0, y1))
    za, zb = sorted((z0, z1))
    return cq.Solid.makeBox(xb - xa, yb - ya, zb - za, cq.Vector(xa, ya, za))


def cyl_z(x, y, z0, z1, d) -> cq.Shape:
    za, zb = sorted((z0, z1))
    return cq.Solid.makeCylinder(d / 2, zb - za, cq.Vector(x, y, za), cq.Vector(0, 0, 1))


def cyl_y(x, z, y0, y1, d) -> cq.Shape:
    ya, yb = sorted((y0, y1))
    return cq.Solid.makeCylinder(d / 2, yb - ya, cq.Vector(x, ya, z), cq.Vector(0, 1, 0))


def rrect_y(x, z, y0, y1, w, h, r) -> cq.Shape:
    """Abgerundetes Rechteck (b in x, h in z) als Prisma entlang y."""
    ya, yb = sorted((y0, y1))
    pl = cq.Plane(origin=(x, ya, z), xDir=(1, 0, 0), normal=(0, 1, 0))
    wp = cq.Workplane(pl).rect(w, h).extrude(yb - ya)
    if r > 0:
        wp = wp.edges("|Y").fillet(min(r, w / 2 - 0.01, h / 2 - 0.01))
    return wp.val()


def hex_z(x, y, z0, z1, af) -> cq.Shape:
    za, zb = sorted((z0, z1))
    pl = cq.Plane(origin=(x, y, za), xDir=(1, 0, 0), normal=(0, 0, 1))
    return cq.Workplane(pl).polygon(6, af / math.cos(math.radians(30))).extrude(zb - za).val()


def fuse(*shapes) -> cq.Shape:
    shapes = [s for s in shapes if s is not None]
    base = shapes[0]
    if len(shapes) > 1:
        base = base.fuse(*shapes[1:])
    return base.clean()


def cut(base: cq.Shape, *tools) -> cq.Shape:
    tools = [t for t in tools if t is not None]
    if not tools:
        return base
    return base.cut(*tools).clean()


def text_cut(txt, origin, xdir, normal, size, depth, halign="center"):
    """Gravur-Werkzeug: Text auf einer Außenfläche, normal zeigt nach außen."""
    pl = cq.Plane(origin=origin, xDir=xdir, normal=normal)
    try:
        wp = cq.Workplane(pl).text(txt, size, -depth, font=P.LABEL_FONT,
                                   halign=halign, valign="center", combine=False)
        return wp.val()
    except Exception as exc:  # pragma: no cover - Font fehlt
        print(f"  Hinweis: Beschriftung '{txt}' übersprungen ({exc})")
        return None


# ---------------------------------------------------------------------------
# Abgeleitete Maße
# ---------------------------------------------------------------------------


def dims() -> SimpleNamespace:
    d = SimpleNamespace()
    # x
    d.x_in0 = -P.SIDE_MARGIN_X
    d.x_in1 = P.BOARD_W + P.SIDE_MARGIN_X
    d.x_out0 = d.x_in0 - P.WALL
    d.x_out1 = d.x_in1 + P.WALL
    # y (Panels stecken in Nuten)
    d.y_pf_in = -P.GAP_FRONT
    d.y_pf_out = d.y_pf_in - P.PANEL_T
    d.y_out0 = d.y_pf_out - P.PANEL_LIP
    d.y_pb_in = P.BOARD_D + P.GAP_BACK
    d.y_pb_out = d.y_pb_in + P.PANEL_T
    d.y_out1 = d.y_pb_out + P.PANEL_LIP
    # z
    d.z_floor_top = -P.STANDOFF_H
    d.z_bot = d.z_floor_top - P.FLOOR
    d.z_lid_in = P.BOARD_TOP + P.MV89A_SIZE[2] + P.MV89A_LID_CLEAR
    d.z_top = d.z_lid_in + P.LID
    # Nuten / Panels
    g, c = P.GROOVE_DEPTH, P.GROOVE_CLEAR
    d.gx0 = d.x_in0 - g - c
    d.gx1 = d.x_in1 + g + c
    d.panel_x0 = d.x_in0 - g
    d.panel_x1 = d.x_in1 + g
    d.panel_z0 = d.z_floor_top - g + c
    d.panel_z1 = d.z_lid_in + g - c
    d.groove_front = (d.y_pf_out - c, d.y_pf_in + c)
    d.groove_back = (d.y_pb_in - c, d.y_pb_out + c)
    # Deckelsäulen
    d.pillar_x = [(d.x_in0, d.x_in0 + P.LID_PILLAR_W), (d.x_in1 - P.LID_PILLAR_W, d.x_in1)]
    d.pillar_hole_x = [d.x_in0 + 3.0, d.x_in1 - 3.0]
    # Kammer
    d.ch_t = P.CH_WALL_IN + P.CH_GAP + P.CH_WALL_OUT          # 9 mm Doppelwand
    d.ch_in = (P.CH_X0 + d.ch_t, P.CH_Y0 + d.ch_t, P.CH_X1 - d.ch_t, P.CH_Y1 - d.ch_t)
    d.ch_H_top = P.CH_H_TOP_IN + d.ch_t                       # 31
    d.ch_H_bot = P.CH_H_BOT_IN + d.ch_t                       # 21
    d.outer = (d.x_out1 - d.x_out0, d.y_out1 - d.y_out0, d.z_top - d.z_bot)
    return d


D = dims()

# ---------------------------------------------------------------------------
# Panel-I/O: Lochbild, Prüfkörper, Hüllkörper innen
# ---------------------------------------------------------------------------


def io_list():
    """Liste der Panel-Anschlüsse mit aufgelöster z-Lage und Typ-Spezifikation."""
    out = []
    for name, (panel, x, z, kind) in P.PANEL_IO.items():
        spec = SimpleNamespace(name=name, panel=panel, x=x, z=z, kind=kind)
        if kind == "pps":
            if P.PPS_CONNECTOR.upper() == "BNC":
                spec.kind, spec.hole_d, spec.core_d = "bnc", P.BNC_HOLE_D, 9.5
                spec.nut_af, spec.z = P.BNC_NUT_AF, (z if z is not None else P.BNC_BOARD_AXIS_Z)
            else:
                spec.kind, spec.hole_d, spec.core_d = "sma", P.SMA_HOLE_D, 6.35
                spec.nut_af, spec.z = P.SMA_NUT_AF, (z if z is not None else P.SMA_BOARD_AXIS_Z)
        elif kind == "sma":
            spec.hole_d, spec.core_d, spec.nut_af = P.SMA_HOLE_D, 6.35, P.SMA_NUT_AF
        elif kind == "led":
            spec.hole_d = P.LED_HOLE_D_OPTIONS[P.LED_TYPE]
            spec.core_d, spec.nut_af = spec.hole_d - 0.2, None
        elif kind == "usbc":
            spec.w, spec.h, spec.r = P.USBC_CUT
            spec.core_w, spec.core_h, spec.nut_af = spec.w - 1.0, spec.h - 1.0, None
        elif kind == "nano_usb":
            spec.w, spec.h, spec.r = P.NANO_USB_CUT
            spec.core_w, spec.core_h, spec.nut_af = spec.w - 0.5, spec.h - 0.5, None
        elif kind == "gps":
            if P.GPS_MODE == "direct":
                spec.hole_d, spec.core_d = P.GPS_DIRECT_HOLE_D, 6.35 + 1.0
            else:
                spec.hole_d, spec.core_d = 6.6, P.GPS_BULKHEAD_FLAT - 0.2
            spec.nut_af = P.SMA_NUT_AF
        elif kind == "cable":
            spec.hole_d, spec.core_d, spec.nut_af = P.LM35_HOLE_D, P.LM35_HOLE_D - 0.4, None
        out.append(spec)
    return out


def _panel_y(panel):
    if panel == "front":
        return D.y_pf_in, D.y_pf_out, -1.0     # innen, außen, Richtung nach außen
    return D.y_pb_in, D.y_pb_out, +1.0


def io_cutter(s) -> cq.Shape:
    """Ausschnitt-Werkzeug durch das Panel (± 1 mm)."""
    y_in, y_out, _ = _panel_y(s.panel)
    ya, yb = min(y_in, y_out) - 1, max(y_in, y_out) + 1
    if s.kind in ("usbc", "nano_usb"):
        tool = rrect_y(s.x, s.z, ya, yb, s.w, s.h, s.r)
        if s.kind == "nano_usb":
            for dx in (-P.NANO_USB_SCREW_PITCH / 2, P.NANO_USB_SCREW_PITCH / 2):
                tool = tool.fuse(cyl_y(s.x + dx, s.z, ya, yb, P.NANO_USB_SCREW_D))
        return tool
    tool = cyl_y(s.x, s.z, ya, yb, s.hole_d)
    if s.kind == "sma" and s.panel == "front" and P.SMA_RECESS_DEPTH > 0:
        # C-9 (F-53): Senkung außen für Scheibe + Mutter der Winkel-SMA (Gewinde sonst zu kurz)
        tool = tool.fuse(cyl_y(s.x, s.z, y_out - sgn_out(s.panel) * P.SMA_RECESS_DEPTH, y_out + sgn_out(s.panel), P.SMA_RECESS_D))
    if s.kind == "gps" and P.GPS_MODE != "direct":
        # D-Abflachung (Verdrehsicherung Schott-SMA): oben abgeflacht
        tool = tool.cut(box(s.x - 5, ya - 1, s.z + P.GPS_BULKHEAD_FLAT / 2, s.x + 5, yb + 1, s.z + 5))
    return tool


def io_probe_core(s) -> cq.Shape:
    """Steckerkern bzw. Gewinde + 0,5 mm radial: muss frei durch das Panel gehen."""
    y_in, y_out, _ = _panel_y(s.panel)
    ya, yb = min(y_in, y_out) - 0.5, max(y_in, y_out) + 0.5
    if s.kind in ("usbc", "nano_usb"):
        shrink = (s.w - s.core_w) / 2
        return rrect_y(s.x, s.z, ya, yb, s.core_w, s.core_h, max(s.r - shrink, 0.0))
    extra = 1.0 if s.kind in ("sma", "bnc") else 0.0     # 0,5 mm radial bei Platinenbuchsen
    return cyl_y(s.x, s.z, ya, yb, s.core_d + extra - 0.02)


def sgn_out(panel):
    return _panel_y(panel)[2]


def recess_depth(s):
    """Tiefe der Außensenkung (nur Winkel-SMA Front, C-9)."""
    return P.SMA_RECESS_DEPTH if (s.kind == "sma" and s.panel == "front") else 0.0


def io_probe_outside(s):
    """Freiraum für Überwurfmutter/Stecker außen (Schlüsselweite + 1 mm), bei Senkung ab Senkungsgrund."""
    _, y_out, sgn = _panel_y(s.panel)
    if s.nut_af is None:
        return None
    d = s.nut_af / math.cos(math.radians(30)) + 2.0
    y0 = y_out - sgn * recess_depth(s)
    return cyl_y(s.x, s.z, y0 + sgn * 0.05, y_out + sgn * 15.0, d)


def sma_thread_check(name):
    """Gewinde der Winkel-SMA an der Front (C-9, F-53): Überstand über den Senkungsgrund ≥ Scheibe + Mutter + Reserve,
    Lücke Körperfront ↔ Panel-Innenseite (Kontermutter innen), Körper nicht im Panel."""
    ref = P.SMA_FRONT_REFS[name]
    y_in, y_out, sgn = _panel_y("front")
    face = P.sma_ra_face_y(ref)
    end = face - P.SMA_RA["thread_len"]
    floor = y_out - sgn * P.SMA_RECESS_DEPTH          # Senkungsgrund (Anlage der Scheibe)
    protr = floor - end                                # sgn = −1: nach außen = −y
    need = P.SMA_RA["washer_t"] + P.SMA_RA["nut_t"] + P.SMA_THREAD_MARGIN
    gap_in = face - y_in
    return SimpleNamespace(ref=ref, face=face, end=end, floor=floor, protr=protr, need=need, gap_in=gap_in,
                           rest_wall=P.PANEL_T - P.SMA_RECESS_DEPTH)


def io_inside_envelope(s):
    """Hüllkörper des panelmontierten Teils innen (für G-5), ohne Panel-Bereich."""
    y_in, _, sgn = _panel_y(s.panel)
    inward = -sgn
    a = y_in + inward * 0.05
    if s.kind == "led":
        return cyl_y(s.x, s.z, a, y_in + inward * 12.0, 9.0)          # Fassung + LED + Litzen
    if s.kind == "nano_usb":
        return box(s.x - 6, a, s.z - 5, s.x + 6, y_in + inward * 20.0, s.z + 5)
    if s.kind == "gps":
        return cyl_y(s.x, s.z, a, y_in + inward * 12.0, 10.0)         # Schott-SMA + Mutter
    if s.kind == "cable":
        return cyl_y(s.x, s.z, a, y_in + inward * 8.0, 8.0)           # Tülle
    if s.kind == "sma" and s.panel == "front":
        # C-9: Kontermutter innen (SW 8, 2 mm) an der Panel-Innenseite; Körper steht in P.ENVELOPES (sma_*_body)
        d = P.SMA_RA["nut_af"] / math.cos(math.radians(30))
        return cyl_y(s.x, s.z, a, y_in + inward * P.SMA_RA["nut_t"], d)
    return None   # übrige Platinenbuchsen: Körper stehen in P.ENVELOPES


# ---------------------------------------------------------------------------
# Außengehäuse
# ---------------------------------------------------------------------------


def build_unterteil() -> cq.Shape:
    floor = box(D.x_out0, D.y_out0, D.z_bot, D.x_out1, D.y_out1, D.z_floor_top)
    wall_l = box(D.x_out0, D.y_out0, D.z_floor_top, D.x_in0, D.y_out1, D.z_lid_in)
    wall_r = box(D.x_in1, D.y_out0, D.z_floor_top, D.x_out1, D.y_out1, D.z_lid_in)
    pillars = []
    for (xa, xb) in D.pillar_x:
        for yc in P.LID_PILLAR_Y:
            pillars.append(box(xa, yc - P.LID_PILLAR_D / 2, D.z_floor_top,
                               xb, yc + P.LID_PILLAR_D / 2, D.z_lid_in))
    body = fuse(floor, wall_l, wall_r, *pillars)

    tools = []
    # Panel-Nuten (Boden 1 mm, Seitenwände 1 mm)
    for (ya, yb) in (D.groove_front, D.groove_back):
        tools.append(box(D.gx0, ya, D.z_floor_top - P.GROOVE_DEPTH, D.gx1, yb, D.z_lid_in + 1))
    # Gewindeeinsätze Deckel
    for xc in D.pillar_hole_x:
        for yc in P.LID_PILLAR_Y:
            tools.append(cyl_z(xc, yc, D.z_lid_in - P.LID_INSERT_DEPTH, D.z_lid_in + 1, P.LID_INSERT_D))
    # Bohrungen Metall-Abstandshalter (Schraube von unten)
    for (hx, hy) in P.HOLES_CORNER + P.HOLES_MV89A:
        tools.append(cyl_z(hx, hy, D.z_bot - 1, D.z_floor_top + 1, 3.4))
    # Zuluft Zone O: senkrechte Schlitze rechte Seitenwand, knapp über der Platine
    for yc in vent_in_positions():
        tools.append(box(D.x_in1 - 0.5, yc - P.VENT_IN_SLOT_W / 2, P.VENT_IN_SLOT_Z[0],
                         D.x_out1 + 0.5, yc + P.VENT_IN_SLOT_W / 2, P.VENT_IN_SLOT_Z[1]))
    # Zuluft Boden zwischen Platinenkante und rechter Wand
    for (ya, yb) in vent_floor_segments():
        tools.append(box(P.VENT_FLOOR_X[0], ya, D.z_bot - 1, P.VENT_FLOOR_X[1], yb, D.z_floor_top + 1))
    # Fußmarkierungen (Ring, 0,4 mm)
    for (fx, fy) in foot_positions():
        ring = cyl_z(fx, fy, D.z_bot - 1, D.z_bot + P.FOOT_RING_DEPTH, P.FOOT_D).cut(
            cyl_z(fx, fy, D.z_bot - 2, D.z_bot + 2, P.FOOT_D - 2 * P.FOOT_RING_W))
        tools.append(ring)
    return cut(body, *tools)


def vent_in_positions():
    y0, y1 = P.VENT_IN_Y
    n = int((y1 - y0 - P.VENT_IN_SLOT_W) // P.VENT_IN_PITCH) + 1
    return [y0 + P.VENT_IN_SLOT_W / 2 + i * P.VENT_IN_PITCH for i in range(n)]


def vent_floor_segments():
    y0, y1 = P.VENT_FLOOR_Y
    n, rib = P.VENT_FLOOR_SEG, 4.0
    seg = (y1 - y0 - (n - 1) * rib) / n
    return [(y0 + i * (seg + rib), y0 + i * (seg + rib) + seg) for i in range(n)]


def vent_out_positions():
    x0, x1 = P.VENT_OUT_X
    n = int((x1 - x0 - P.VENT_OUT_SLOT_W) // P.VENT_OUT_PITCH) + 1
    return [x0 + P.VENT_OUT_SLOT_W / 2 + i * P.VENT_OUT_PITCH for i in range(n)]


def vent_areas():
    a_in = len(vent_in_positions()) * P.VENT_IN_SLOT_W * (P.VENT_IN_SLOT_Z[1] - P.VENT_IN_SLOT_Z[0])
    a_floor = sum((b - a) for a, b in vent_floor_segments()) * (P.VENT_FLOOR_X[1] - P.VENT_FLOOR_X[0])
    a_out = len(vent_out_positions()) * P.VENT_OUT_SLOT_W * (P.VENT_OUT_Y[1] - P.VENT_OUT_Y[0])
    return a_in, a_floor, a_out


def foot_positions():
    i = P.FOOT_INSET
    return [(D.x_out0 + i, D.y_out0 + i), (D.x_out1 - i, D.y_out0 + i),
            (D.x_out0 + i, D.y_out1 - i), (D.x_out1 - i, D.y_out1 - i)]


def build_deckel() -> cq.Shape:
    plate = box(D.x_out0, D.y_out0, D.z_lid_in, D.x_out1, D.y_out1, D.z_top)
    rib = box(P.SEP_RIB_X, D.y_pf_in + 0.5, P.BOARD_TOP + P.SEP_RIB_BOARD_CLEAR,
              P.SEP_RIB_X + P.SEP_RIB_T, D.y_pb_in - 0.5, D.z_lid_in + 0.01)
    body = fuse(plate, rib, *neo_shield_rails())
    tools = []
    for (ya, yb) in (D.groove_front, D.groove_back):
        tools.append(box(D.gx0, ya, D.z_lid_in - 1, D.gx1, yb, D.z_lid_in + P.GROOVE_DEPTH))
    for xc in D.pillar_hole_x:
        for yc in P.LID_PILLAR_Y:
            tools.append(cyl_z(xc, yc, D.z_lid_in - 1, D.z_top + 1, P.LID_SCREW_D))
    for xc in vent_out_positions():
        tools.append(box(xc - P.VENT_OUT_SLOT_W / 2, P.VENT_OUT_Y[0], D.z_lid_in - 1,
                         xc + P.VENT_OUT_SLOT_W / 2, P.VENT_OUT_Y[1], D.z_top + 1))
    return cut(body, *tools)


def neo_shield_rails():
    """Zwei Rippen an der Deckelunterseite, Schlitz für das Alu-Schirmblech MV89A ↔ NEO (AP-27 F-39, Option)."""
    if not P.NEO_SHIELD:
        return []
    half = P.NEO_SHIELD_T / 2 + P.NEO_SHIELD_CLEAR
    y0, y1 = P.NEO_SHIELD_Y
    xs = P.NEO_SHIELD_X
    return [box(xs - half - P.NEO_SHIELD_RIB_T, y0, P.NEO_SHIELD_RIB_Z0, xs - half, y1, D.z_lid_in + 0.01),
            box(xs + half, y0, P.NEO_SHIELD_RIB_Z0, xs + half + P.NEO_SHIELD_RIB_T, y1, D.z_lid_in + 0.01)]


def neo_shield_sheet():
    """Alu-Schirmblech (Metall, Hüllkörper für G-5)."""
    t = P.NEO_SHIELD_T / 2
    return box(P.NEO_SHIELD_X - t, P.NEO_SHIELD_Y[0], P.NEO_SHIELD_Z0,
               P.NEO_SHIELD_X + t, P.NEO_SHIELD_Y[1], D.z_lid_in - 0.5)


def back_label_tool():
    """Netzteil-Aufdruck auf der Rückplatte neben der USB-C-Buchse (AP-27 F-47, C-8).

    Lage aus PANEL_IO[LABEL_BACK_ANCHOR] und USBC_CUT: Achshöhe der Buchse, Textanfang LABEL_BACK_GAP neben der
    Ausschnittkante auf der −x-Seite. Leserichtung von außen (Blick in −y) ist −x, Text läuft also von der Buchse weg.
    """
    _, x, z, _ = P.PANEL_IO[P.LABEL_BACK_ANCHOR]
    _, y_out, _ = _panel_y("back")
    x0 = x - P.USBC_CUT[0] / 2 - P.LABEL_BACK_GAP
    return text_cut(P.LABEL_BACK_TEXT, (x0, y_out, z), (-1, 0, 0), (0, 1, 0),
                    P.LABEL_SIZE, P.LABEL_DEPTH, halign="left")


def build_panel(panel: str, labels: bool = P.LABELS) -> cq.Shape:
    y_in, y_out, sgn = _panel_y(panel)
    body = box(D.panel_x0, min(y_in, y_out), D.panel_z0, D.panel_x1, max(y_in, y_out), D.panel_z1)
    tools = [io_cutter(s) for s in io_list() if s.panel == panel]
    if labels:
        if panel == "front":
            tools.append(text_cut(P.LABEL_FRONT_TEXT, (42.0, y_out, 40.0), (1, 0, 0), (0, -1, 0),
                                  P.LABEL_SIZE, P.LABEL_DEPTH))
            for s in io_list():
                if s.panel == "front":
                    tools.append(text_cut(s.name.replace("LED_", "").replace("SMA_", ""),
                                          (s.x, y_out, s.z + 7.5 if s.kind == "led" else s.z + 9.0),
                                          (1, 0, 0), (0, -1, 0), 2.8, P.LABEL_DEPTH))
        else:
            tools.append(back_label_tool())
            for s in io_list():
                if s.panel == "back" and s.kind != "usbc":
                    tools.append(text_cut(s.name.replace("_", " "), (s.x, y_out, s.z + 9.0),
                                          (-1, 0, 0), (0, 1, 0), 2.8, P.LABEL_DEPTH))
    return cut(body, *tools)


# ---------------------------------------------------------------------------
# Doppelwandkammer Zone H (Haube oben + Bodenschale unten, je Innen-/Außenschale)
# Lokale Koordinate z' = 0 an der Platinenfläche, + weg von der Platine.
# ---------------------------------------------------------------------------


def _web_relief_tools(xa, ya, xb, yb, wall):
    """Kerben im Haubenrand über den Platinenstegen (Mitte jeder Seite)."""
    w, h = P.CH_WEB_RELIEF_W, P.CH_WEB_RELIEF_H
    xm, ym = (xa + xb) / 2, (ya + yb) / 2
    return [
        box(xm - w / 2, ya - 1, -1, xm + w / 2, ya + wall + 0.5, h),
        box(xm - w / 2, yb - wall - 0.5, -1, xm + w / 2, yb + 1, h),
        box(xa - 1, ym - w / 2, -1, xa + wall + 0.5, ym + w / 2, h),
        box(xb - wall - 0.5, ym - w / 2, -1, xb + 1, ym + w / 2, h),
    ]


def nub_positions():
    x0, y0, x1, y1 = D.ch_in
    return [(x0 + 10, y0 + 12), (x1 - 10, y0 + 12), (x0 + 10, y1 - 12), (x1 - 10, y1 - 12)]


def _hood_outer_local(h_in: float, top: bool) -> cq.Shape:
    t_in, gap, t_out = P.CH_WALL_IN, P.CH_GAP, P.CH_WALL_OUT
    H = h_in + t_in + gap + t_out
    x0, y0, x1, y1 = P.CH_X0, P.CH_Y0, P.CH_X1, P.CH_Y1
    shell = box(x0, y0, 0, x1, y1, H).cut(box(x0 + t_out, y0 + t_out, -1, x1 - t_out, y1 - t_out, H - t_out))
    adds = []
    z_head = h_in + t_in + P.CH_HEAD_CLEAR
    for (hx, hy) in P.HOLES_CHAMBER:
        adds.append(cyl_z(hx, hy, z_head, H, P.CH_HEAD_D))
    for (nx, ny) in nub_positions():
        adds.append(cyl_z(nx, ny, h_in + t_in, H - t_out + 0.01, P.CH_NUB_D))
    body = fuse(shell, *adds)
    tools = []
    for (hx, hy) in P.HOLES_CHAMBER:
        tools.append(cyl_z(hx, hy, -1, H + 1, P.CH_SCREW_HOLE_D))
        if top:   # Senkung Zylinderkopf
            tools.append(cyl_z(hx, hy, H - P.CH_SCREW_HEAD_DEPTH, H + 1, P.CH_SCREW_HEAD_D))
        else:     # Mutternest
            tools.append(hex_z(hx, hy, H - P.NUT_H - P.NUT_POCKET_CLEAR, H + 1, P.NUT_AF + P.NUT_POCKET_CLEAR))
    tools += _web_relief_tools(x0, y0, x1, y1, t_out)
    # Freischnitt um nahe Board-Ecklöcher (Abstandshalter/Schraubenkopf)
    for (bx, by) in P.HOLES_CORNER:
        cxn = min(max(bx, x0), x1)
        cyn = min(max(by, y0), y1)
        if math.hypot(bx - cxn, by - cyn) < 6.0:
            tools.append(cyl_z(bx, by, -1, H + 1, 2 * P.CH_CORNER_RELIEF_R))
    # Kabelkerbe (Vorderseite, versetzt zur Innenschale)
    cx = P.CH_CABLE_X_OUT
    tools.append(box(cx - P.CH_CABLE_W / 2, y0 - 1, -1, cx + P.CH_CABLE_W / 2, y0 + t_out + 0.5, P.CH_CABLE_H))
    return cut(body, *tools)


def _hood_inner_local(h_in: float) -> cq.Shape:
    t_in = P.CH_WALL_IN
    Hi = h_in + t_in
    ix0, iy0, ix1, iy1 = D.ch_in
    x0, y0, x1, y1 = ix0 - t_in, iy0 - t_in, ix1 + t_in, iy1 + t_in
    c = P.CH_INNER_CORNER_CHAMFER
    outer = (cq.Workplane("XY").box(x1 - x0, y1 - y0, Hi, centered=False)
             .translate((x0, y0, 0)).edges("|Z").chamfer(c).val())
    shell = outer.cut(box(ix0, iy0, -1, ix1, iy1, h_in))
    # Folienfelder (0,3 mm) auf den vier Seitenflächen
    m, r = P.CH_TAPE_MARGIN, P.CH_TAPE_RECESS
    za, zb = -1.0, Hi + 1.0          # durchgehendes Band (keine dünnen Absätze)
    tools = [
        box(x0 + c + m, y0 - 1, za, x1 - c - m, y0 + r, zb),
        box(x0 + c + m, y1 - r, za, x1 - c - m, y1 + 1, zb),
        box(x0 - 1, y0 + c + m, za, x0 + r, y1 - c - m, zb),
        box(x1 - r, y0 + c + m, za, x1 + 1, y1 - c - m, zb),
    ]
    shell = cut(shell, *tools)
    # Zentrierrippen (Spiel CH_CLEAR zur Außenschale), nur am Platinenrand
    L = P.CH_GAP - P.CH_CLEAR
    w = P.CH_RIB_W
    ribs = []
    for fx in (x0 + (x1 - x0) * 0.25, x0 + (x1 - x0) * 0.75):
        ribs.append(box(fx - w / 2, y0 - L, 0, fx + w / 2, y0 + 1, P.CH_RIB_H))
        ribs.append(box(fx - w / 2, y1 - 1, 0, fx + w / 2, y1 + L, P.CH_RIB_H))
    for fy in (y0 + (y1 - y0) * 0.25, y0 + (y1 - y0) * 0.75):
        ribs.append(box(x0 - L, fy - w / 2, 0, x0 + 1, fy + w / 2, P.CH_RIB_H))
        ribs.append(box(x1 - 1, fy - w / 2, 0, x1 + L, fy + w / 2, P.CH_RIB_H))
    body = fuse(shell, *ribs)
    tools = _web_relief_tools(x0, y0, x1, y1, t_in)
    cx = P.CH_CABLE_X_IN
    tools.append(box(cx - P.CH_CABLE_W / 2, y0 - 1, -1, cx + P.CH_CABLE_W / 2, y0 + t_in + 0.5, P.CH_CABLE_H))
    return cut(body, *tools)


def _to_top(s: cq.Shape) -> cq.Shape:
    return s.translate(cq.Vector(0, 0, P.BOARD_TOP))


def _to_bottom(s: cq.Shape) -> cq.Shape:
    return s.mirror("XY", (0, 0, 0))


def build_kammer_oben_aussen():
    return _to_top(_hood_outer_local(P.CH_H_TOP_IN, top=True))


def build_kammer_oben_innen():
    return _to_top(_hood_inner_local(P.CH_H_TOP_IN))


def build_kammer_unten_aussen():
    return _to_bottom(_hood_outer_local(P.CH_H_BOT_IN, top=False))


def build_kammer_unten_innen():
    return _to_bottom(_hood_inner_local(P.CH_H_BOT_IN))


# ---------------------------------------------------------------------------
# Teileliste, Druckorientierung, Hüllkörper
# ---------------------------------------------------------------------------

BUILDERS = {
    "unterteil": build_unterteil,
    "deckel": build_deckel,
    "frontplatte": lambda labels=P.LABELS: build_panel("front", labels),
    "rueckplatte": lambda labels=P.LABELS: build_panel("back", labels),
    "kammer_oben_aussen": build_kammer_oben_aussen,
    "kammer_oben_innen": build_kammer_oben_innen,
    "kammer_unten_aussen": build_kammer_unten_aussen,
    "kammer_unten_innen": build_kammer_unten_innen,
}

# Drehung (Achse, Winkel) in die Druckorientierung; danach auf z = 0 gesetzt.
PRINT_ROT = {
    "unterteil": None,                          # Boden auf dem Bett
    "deckel": ((1, 0, 0), 180),                 # Oberseite auf dem Bett
    "frontplatte": ((1, 0, 0), -90),            # Innenseite auf dem Bett, Gravur oben
    "rueckplatte": ((1, 0, 0), 90),             # Innenseite auf dem Bett, Gravur oben
    "kammer_oben_aussen": ((1, 0, 0), 180),     # Deckfläche auf dem Bett
    "kammer_oben_innen": ((1, 0, 0), 180),
    "kammer_unten_aussen": None,                # Bodenfläche auf dem Bett
    "kammer_unten_innen": None,
}


def build_all(labels: bool = P.LABELS) -> dict:
    parts = {}
    for name, fn in BUILDERS.items():
        parts[name] = fn(labels) if name in ("frontplatte", "rueckplatte") else fn()
    return parts


def to_print(name: str, shape: cq.Shape) -> cq.Shape:
    rot = PRINT_ROT[name]
    s = shape
    if rot is not None:
        s = s.rotate(cq.Vector(0, 0, 0), cq.Vector(*rot[0]), rot[1])
    bb = s.BoundingBox()
    return s.translate(cq.Vector(-bb.xmin, -bb.ymin, -bb.zmin))


def envelopes() -> dict:
    """Bauteil-Hüllkörper (Metall/Elektronik) in Board-Koordinaten."""
    env = {k: box(*v) for k, v in P.ENVELOPES.items()}
    for i, (hx, hy) in enumerate(P.HOLES_CORNER + P.HOLES_MV89A):
        env[f"standoff_{i}"] = hex_z(hx, hy, D.z_floor_top, 0.0, P.STANDOFF_AF)
    for i, (hx, hy) in enumerate(P.HOLES_CORNER):
        env[f"screwhead_{i}"] = cyl_z(hx, hy, P.BOARD_TOP, P.BOARD_TOP + P.SCREW_HEAD_H, P.SCREW_HEAD_D)
    for i, (hx, hy) in enumerate(P.NEO_HOLES):      # M2-Bolzen NEO-Modul (F-44)
        env[f"neo_standoff_{i}"] = cyl_z(hx, hy, P.BOARD_TOP, P.BOARD_TOP + P.NEO_STANDOFF_H, P.NEO_STANDOFF_D)
    if P.NEO_SHIELD:
        env["neo_shield"] = neo_shield_sheet()
    for s in io_list():
        e = io_inside_envelope(s)
        if e is not None:
            env[f"io_{s.name}"] = e
    return env


def chamber_screw_check():
    """Rechnung Kammerschraube: Kopfauflage oben → Mutter unten."""
    z_head = P.BOARD_TOP + D.ch_H_top - P.CH_SCREW_HEAD_DEPTH
    z_end = z_head - P.CH_SCREW_LEN
    z_bot_face = -D.ch_H_bot
    z_pocket_top = z_bot_face + P.NUT_H + P.NUT_POCKET_CLEAR
    nut_lo = z_pocket_top - P.NUT_H            # Mutter an der Nestdecke
    engage = max(0.0, min(z_pocket_top, z_head) - max(z_end, nut_lo))
    return SimpleNamespace(z_head=z_head, z_end=z_end, z_bot_face=z_bot_face,
                           engage=engage, protrudes=z_end < z_bot_face - 1e-6,
                           floor_clear=z_end - D.z_floor_top)


if __name__ == "__main__":
    parts = build_all()
    for n, s in parts.items():
        bb = s.BoundingBox()
        print(f"{n:22s} {bb.xlen:7.1f} × {bb.ylen:7.1f} × {bb.zlen:6.1f}  V = {s.Volume()/1000:7.1f} cm³  valid={s.isValid()}")
    print("Außen:", D.outer)
