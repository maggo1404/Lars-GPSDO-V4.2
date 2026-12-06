"""
GPSDO V5 – Gehäuse (AP-50): zentrale Parameterdatei.

Alle Maße in mm. Alle Teile werden im **Board-Koordinatensystem** modelliert
(Architektur Rev. B, Abschnitt 3e):
    Ursprung = vordere linke Platinenecke, x nach rechts, y nach hinten,
    z nach oben, z = 0 ist die **Unterseite** der Platine.
    Front = −y (Frontplatte), Rückseite = +y (Rückplatte).
Damit ist die Board→Gehäuse-Transformation die Identität (VV-07 G-4).

Quellenkürzel in den Kommentaren:
    [ARCH 3x]  docs/02_system_architecture.md Rev. B, Abschnitt 3x
    [REQ Rx]   docs/00_requirements.md
    [VV-07]    docs/03_verification_plan.md, VV-07 G-1..G-7
    [A]        Annahme (nicht belegt) – nach AP-40 / Bauteilwahl prüfen
    [V]        **vorläufig** – Position aus der Zonenplanung abgeleitet,
               nach dem Layout (AP-40) aus circuit.json übernehmen
    [PIO]      hardware/tscircuit/lib/panel_io.json – gemeinsame Quelle Platine ↔ Gehäuse für die
               Panel-Steckverbinder (C-9, AP-27 F-53); tscircuit liest dieselbe Datei (lib/mechanics.ts)
"""
import json as _json
import os as _os

_HERE = _os.path.dirname(_os.path.abspath(__file__))
PANEL_IO_JSON = _os.path.normpath(_os.path.join(_HERE, "..", "hardware", "tscircuit", "lib", "panel_io.json"))
with open(PANEL_IO_JSON, encoding="utf-8") as _f:
    PIO = _json.load(_f)
PIO_CONN = PIO["connectors"]
SMA_RA = PIO["sma_ra"]

# ---------------------------------------------------------------------------
# Drucker / Werkstoff  [REQ R6.1], [VV-07 G-1]
# ---------------------------------------------------------------------------
PRINTER_BED = (250.0, 250.0, 250.0)   # Anycubic S1, Bauraum x/y/z
BRIM = 5.0                            # Rand (Brim) je Seite, muss mit aufs Bett
BBOX_MAX = 245.0                      # G-1: jede Teil-BBox ≤ 245 mm
MIN_WALL = 1.6                        # G-2: 4 Perimeter à 0,4 mm
MIN_FLOOR = 1.2                       # G-2: Boden/Deckel
OVERHANG_MAX_DEG = 45.0               # G-6
OVERHANG_FACE_MAX_AREA = 100.0        # G-6: ≤ 1 cm² je Fläche ...
BRIDGE_MAX = 10.0                     # ... oder Brücke ≤ 10 mm

# ---------------------------------------------------------------------------
# Platine  [ARCH 3e]
# ---------------------------------------------------------------------------
BOARD_W = 185.0          # x
BOARD_D = 110.0          # y
BOARD_T = 1.6            # z
BOARD_TOP = BOARD_T      # z der Bestückseite

# Montagelöcher M3, Ø 3,2 mm  [ARCH 3e]
# C-6 (AP-27 F-44): H4 (181/106) → (181/87) – Ecke hinten rechts belegen M2-Bolzen NEO und J260 (sheets/heater.tsx)
# C-8 (AP-27 F-50): H4 (181/87) → (181,3/86,2), R253 → (166,5/85): M3-Scheibe Ø 7 + 0,5 mm frei (lib/mechanics.ts H4_POS)
HOLES_CORNER = [(4.0, 4.0), (181.0, 4.0), (4.0, 106.0), (181.3, 86.2)]
# C-6 (AP-27 F-39): MV89A + Halter 5 mm nach −x (vorher 108/60, 172/60), lib/mv89a_params.ts MV89A_PLACEMENT_V5
HOLES_MV89A = [(103.0, 60.0), (167.0, 60.0)]      # Haltebügel MV89A
# C-8 (AP-27 F-46): jetzt auch als NPTH Ø CH_SCREW_HOLE_D auf der Platine (sheets/heater.tsx, lib/mechanics.ts)
HOLES_CHAMBER = [(10.5, 28.5), (89.5, 28.5), (10.5, 99.5), (89.5, 99.5)]
HOLE_D_BOARD = 3.2
# Abgleich Platine ↔ Gehäuse (G-5 „Bohrbild Platine“ C-8, „Panel-Steckverbinder“ C-9): gebautes v5-circuit.json.
# C-9 (AP-27 F-57a): EIN definierter Pfad (Ausgabe von `npm run build`), kein „jüngstes JSON“ mehr; Umgebungsvariable
# GPSDO_CIRCUIT_JSON überschreibt (z. B. check/ap27-Build oder Negativtest). Das JSON muss jünger sein als jede Quelle
# unter BOARD_SOURCES (mtime), sonst ROT „neu bauen“. Fehlt es oder ist es kein v5-Board → ROT mit Hinweis.
BOARD_CIRCUIT_JSON = "../hardware/tscircuit/dist/index/circuit.json"
BOARD_SOURCES = ["../hardware/tscircuit/index.tsx", "../hardware/tscircuit/check/ap27.tsx",
                 "../hardware/tscircuit/sheets", "../hardware/tscircuit/lib"]
BOARD_CONN_TOL = 0.3       # Lage Panel-Steckverbinder ± mm (G-5)
BOARD_HOLE_TOL = 0.3       # Lage ± mm
BOARD_HOLE_D_TOL = 0.05    # Durchmesser ± mm
NEO_HOLE_D_BOARD = 3.0     # NPTH für die M2-Bolzen (lib/footprints/neo_elt0068.tsx ELT0068_MOUNT_HOLE_D)

# ---------------------------------------------------------------------------
# Außengehäuse  [ARCH 3e "Außengehäuse"], Abweichungen begründet
# ---------------------------------------------------------------------------
WALL = 3.0               # PETG 3 mm, einwandig [ARCH 3e]
FLOOR = 3.0
LID = 3.0
SIDE_MARGIN_X = 8.0      # Board ↔ Seitenwand innen [ARCH 3e: Board + 8 mm seitlich]
# Abweichung von ARCH (8 mm auch in y): Board-SMA und USB-C sitzen an der
# Platinenkante und müssen durch die Panels reichen, deshalb nur 2 mm Luft
# zwischen Platinenkante und Panel-Innenseite [A, mit AP-40 abstimmen].
GAP_FRONT = 2.0          # Platinenvorderkante → Innenseite Frontplatte
GAP_BACK = 2.0           # Platinenhinterkante → Innenseite Rückplatte
PANEL_T = 3.0            # Panel-Dicke (SMA-Gewindelänge beachten!)
PANEL_LIP = 2.0          # Boden/Deckel/Seitenwand stehen 2 mm vor dem Panel vor
                         # (Rest vor der Nut 1,8 mm ≥ MIN_WALL)
GROOVE_DEPTH = 1.0       # Nuttiefe für Panels in Boden, Deckel und Seitenwand
GROOVE_CLEAR = 0.2       # Spiel je Seite in der Nut

STANDOFF_H = 25.0        # Metall-Abstandshalter M3 F-F 25 mm [ARCH 3e: unten 25 mm]
STANDOFF_AF = 5.0        # Sechskant SW 5 (M3-Messing-Abstandsbolzen) [A]; SW 5,5
                         # kollidiert an Loch (4/106) mit der Kammerecke, s. CH_CORNER_RELIEF_R
MV89A_LID_CLEAR = 15.0   # MV89A-Oberseite → Deckel innen. Nutzer: ≥ 10 mm,
                         # ARCH 3d: ≥ 15 mm zu PETG-Wänden → 15 mm gewählt.
                         # (ARCH 3e nennt oben 50 mm = 12 mm Luft; hier +3 mm.)

# Deckelbefestigung: Säulen an den Seitenwänden (außerhalb der Platine),
# Gewindeeinsatz M3 (Heat-Set, Ø 4,0 × 5,7 mm)  [A]
LID_PILLAR_W = 7.0        # in x (Seitenrand 8 mm − 1 mm Luft zur Platine)
LID_PILLAR_D = 10.0       # in y
LID_PILLAR_Y = [10.0, 100.0]
LID_INSERT_D = 4.0
LID_INSERT_DEPTH = 7.0
LID_SCREW_D = 3.4

# Füße: selbstklebende Gummifüße Ø 12 mm; Position als 0,4 mm tiefer
# Markierungsring (keine flächige Senkung → keine Brücke auf dem Druckbett)
FOOT_D = 12.5
FOOT_RING_W = 0.6
FOOT_RING_DEPTH = 0.4
FOOT_INSET = 14.0        # Abstand Fußmitte ↔ Gehäuseaußenkante

# ---------------------------------------------------------------------------
# Zone H – gedämmte Doppelwandkammer  [ARCH 3d, 3e], [REQ N10]
# ---------------------------------------------------------------------------
CH_X0, CH_X1 = 6.0, 94.0     # Außen-Footprint x  [ARCH 3e]
CH_Y0, CH_Y1 = 24.0, 104.0   # Außen-Footprint y  [ARCH 3e]
CH_WALL_IN = 2.0             # Innenschale  [ARCH 3d: 2 + 5 + 2]
CH_GAP = 5.0                 # stehender Luftspalt ≥ 5 mm  [REQ R6.2, N10]
CH_WALL_OUT = 2.0            # Außenschale
CH_H_TOP_IN = 22.0           # Innenhöhe über Platine  [ARCH 3d]
CH_H_BOT_IN = 12.0           # Innenhöhe unter Platine (Heizarray) [ARCH 3d]
# → Innen 70 × 62 mm, Haube oben 31 mm, unten 21 mm (abgeleitet, s. enclosure.py)
CH_CLEAR = 0.3               # Spiel Innen-/Außenschale an Zentrierrippen
CH_NUB_D = 3.0               # Abstandsnoppen im Spalt (Deckfläche), je Haube 4 Stk.
CH_RIB_W = 1.6               # Zentrierrippen auf der Innenschale (seitlich)
CH_RIB_H = 6.0               # Länge der Rippen in z (nur am Platinenrand)
# Klemmschrauben laufen frei durch den Spalt (kein PETG-Rohr → keine Spalt-
# Engstelle); Kraftfluss über die Außenschalenwände auf die Platine.
CH_SCREW_HOLE_D = 3.4
CH_INNER_CORNER_CHAMFER = 1.5  # Fase an den Ecken der Innenschale
# Freischnitt der Kammer-Außenschale um Board-Ecklöcher, die näher als 6 mm an
# einer Kammerecke liegen (Loch 4/106 ↔ Ecke 6/104): Radius um die Lochmitte
CH_CORNER_RELIEF_R = 4.0
CH_HEAD_D = 10.0             # Verdickung für Schraubenkopf bzw. Mutter, liegt nur
                             # über dem Spalt, 1 mm Luft zur Innenschale
CH_HEAD_CLEAR = 1.0
CH_SCREW_LEN = 50.0          # ISO 4762 M3 × 50 (Kammerklemmung, 4 Stk.)
CH_SCREW_HEAD_D = 5.8        # Senkung für Zylinderkopf Ø 5,5
CH_SCREW_HEAD_DEPTH = 3.2
NUT_AF = 5.5                 # M3-Mutter DIN 934
NUT_H = 2.4
NUT_POCKET_CLEAR = 0.3
CH_TAPE_RECESS = 0.3         # Feld für Alu-Tape auf der Innenschale (außen)
CH_TAPE_MARGIN = 3.0         # Randabstand des Tape-Feldes
# Entlastung im Haubenrand über den 4 Platinenstegen (Leiterbahnen über die
# Kammergrenze) [ARCH 3d]; Mitte jeder Seite [V]
CH_WEB_RELIEF_W = 8.0
CH_WEB_RELIEF_H = 0.5
# Kabeldurchführung (z. B. Thermoelement VV-06), Innen- und Außenschale
# versetzt (Labyrinth)  [A]
CH_CABLE_W = 3.0
CH_CABLE_H = 2.0
CH_CABLE_X_IN = 22.0         # x der Kerbe in der Innenschale (Vorderseite, neben den Rippen)
CH_CABLE_X_OUT = 40.0        # x der Kerbe in der Außenschale (Vorderseite)

# ---------------------------------------------------------------------------
# Zone O – MV89A belüftet  [ARCH 3a, 3d, 3e], [REQ N8, N10]
# ---------------------------------------------------------------------------
MV89A_X0, MV89A_Y0 = 109.5, 34.5   # [ARCH 3e], C-6/F-39: Mitte 135/60 (vorher 114,5 → Mitte 140/60)
MV89A_SIZE = (51.0, 51.0, 38.0)    # [DS via ARCH 3a]
MV89A_MIN_WALL_DIST = 10.0         # Nutzer-Vorgabe ≥ 10 mm zu jeder PETG-Fläche
# Trennrippe Zone O ↔ H/D vom Deckel bis knapp über die Platine [ARCH 3d]
SEP_RIB_X = 97.0                   # Trennzone x 95–101 frei [ARCH 3e]
SEP_RIB_T = 2.0
SEP_RIB_BOARD_CLEAR = 2.0          # Unterkante über Bestückseite
# Lüftung (Kamin): je ≥ 2 × 40 × 8 = 640 mm² [ARCH 3d]
VENT_MIN_AREA = 640.0
VENT_IN_SLOT_W = 3.5               # senkrechte Schlitze in der rechten Seitenwand
VENT_IN_SLOT_Z = (4.0, 20.0)       # knapp über der Platine ("unten rein")
VENT_IN_Y = (25.0, 95.0)
VENT_IN_PITCH = 6.0
VENT_FLOOR_X = (187.0, 191.0)      # Bodenschlitze zwischen Platinenkante und Wand
VENT_FLOOR_Y = (25.0, 95.0)
VENT_FLOOR_SEG = 3                 # in 3 Segmente geteilt (Steifigkeit)
VENT_OUT_SLOT_W = 4.0              # Deckelschlitze über dem MV89A ("oben raus")
VENT_OUT_X = (113.0, 157.0)        # C-6: mit dem MV89A −5 mm (vorher 118–162)
VENT_OUT_Y = (36.0, 84.0)
VENT_OUT_PITCH = 6.0

# ---------------------------------------------------------------------------
# Panel-I/O  [ARCH 3c, 3e], [REQ R5]  –  ALLE POSITIONEN VORLÄUFIG [V]
# Koordinaten: x = Board-x, z = Board-z (Achsmitte). Nach AP-40 übernehmen.
# ---------------------------------------------------------------------------
# Lochbilder je Bauform (Ø Bohrung bzw. Rechteck b × h, ggf. Abflachung)
SMA_HOLE_D = 7.4         # 1/4"-36 UNS (6,35) + 0,5 mm radial  [VV-07 G-4]
SMA_NUT_AF = 8.0         # Überwurf/Mutter, ≥ 1 mm frei  [VV-07 G-4]
SMA_BOARD_AXIS_Z = BOARD_TOP + SMA_RA["axis_above_top"]   # Winkel-SMA BWSMA-KWE-Z001 Achshöhe [A, PIO]
# C-9 (AP-27 F-53): Winkel-SMA an der Frontkante. Körperfront y = Stiftmitte − 3,175 ≈ 1,0, Gewinde 8 mm [A] → Ende y ≈ −7,0.
# Frontplatte y −2 … −5: Mit voller Wandstärke blieben außen nur 2,0 mm Gewinde (Scheibe 0,5 + Mutter 2,0 = 2,5 nötig).
# Deshalb außen eine Senkung Ø SMA_RECESS_D, Tiefe SMA_RECESS_DEPTH (Restwand 1,6 = MIN_WALL): Gewinde ragt 3,4 mm über
# den Senkungsgrund → Scheibe + Mutter + 0,9 mm Reserve (ZUS „Gewinde SMA Front“). Innen optional Kontermutter
# (2 mm in der 3,0-mm-Lücke Körperfront ↔ Panel-Innenseite), damit die Außenmutter die Lötstellen nicht zieht.
SMA_RECESS_D = 13.0        # Senkung außen: Mutter SW 8 (Eckmaß 9,24) + Steckschlüssel-Wand
SMA_RECESS_DEPTH = 1.4
SMA_THREAD_MARGIN = 0.5    # Gewindeüberstand über Scheibe + Mutter (min.)
BNC_HOLE_D = 10.6        # Platinen-BNC 3/8"-32 (9,5) + 0,5 mm radial  [A]
BNC_NUT_AF = 14.0
BNC_BOARD_AXIS_Z = BOARD_TOP + 7.0   # [A]
PPS_CONNECTOR = "SMA"    # "SMA" oder "BNC"  [ARCH 3c: SMA]
USBC_CUT = (13.0, 7.5, 3.0)          # b × h × Eckradius, für Stecker-Overmold [A]
USBC_AXIS_Z = BOARD_TOP + 1.6        # Mid-/Top-Mount-Buchse [A]
# Nano-USB: Mini-USB-Panelkabel (Buchse mit 2 Schraubenlaschen) [A]
NANO_USB_CUT = (11.0, 8.5, 1.0)      # b × h × r
NANO_USB_SCREW_PITCH = 28.0
NANO_USB_SCREW_D = 3.2
# GPS: Schott-SMA (Pigtail vom NEO-Modul) [ARCH 3c] oder direkte Durchführung
# C-5: ELT0068 liegend, Modul-SMA geht direkt durch die Rückwand (Gewinde ragt ≈ 3,3 mm heraus [M]) [ARCH 3c Rev. C.3]
GPS_MODE = "direct"      # "bulkhead" (D-Abflachung) oder "direct"
GPS_BULKHEAD_FLAT = 5.9  # Schlüsselfläche der Schott-SMA [A]
GPS_DIRECT_HOLE_D = 9.5  # direkte Durchführung inkl. Mutterfreiraum [A]
# LEDs: 3- oder 5-mm-Lichtleiter oder LED-Fassung
LED_HOLE_D_OPTIONS = {
    "lightpipe3": 3.2,   # 3-mm-Lichtleiter
    "lightpipe5": 5.2,   # 5-mm-Lichtleiter
    "holder5": 6.2,      # 5-mm-LED-Clipfassung Kunststoff [ARCH 3c: 5-mm-LED-Halter]
    "chrome5": 8.0,      # 5-mm-Chromfassung
}
LED_TYPE = "holder5"
LED_NAMES = ["PWR", "PPS", "LOCK"]   # [REQ R5.4]

# name: (panel, x, z, typ)  –  alle [V]
#  Front: IO-Zone x 101–185 [ARCH 3e]; LEDs über Kabel (J_LED) frei
#         platzierbar → links über der Nano-Zone, z über den Modulen.
#  Rück:  USB-C und NEO in Zone P x 101–185 [ARCH 3e]; Nano-USB-Panelbuchse
#         über der Kammerhaube (z > 35,6), GPS-Schott-SMA neben dem NEO.
PANEL_IO = {
    "LED_PWR":   ("front", 30.0, 30.0, "led"),
    "LED_PPS":   ("front", 42.0, 30.0, "led"),
    "LED_LOCK":  ("front", 54.0, 30.0, "led"),
    # C-9 (F-53): x der Platinen-Steckverbinder aus [PIO] (J203/J202 Winkel-SMA, J260, J6 + Modul-SMA-Versatz),
    # vorher von Hand: PPS 125 (J203 lag bei 151), SMA_10MHZ 160 (J202 bei 165)
    "PPS":       ("front", None, None, "pps"),      # x [PIO] J203, z aus Bauform
    "SMA_10MHZ": ("front", None, SMA_BOARD_AXIS_Z, "sma"),     # x [PIO] J202
    "USB_C":     ("back", None, USBC_AXIS_Z, "usbc"),          # x [PIO] J260 (C-6/F-43/F-44: 175,45)
    "GPS_SMA":   ("back", None, BOARD_TOP + 15.8, "gps"),      # x [PIO] J6 + io_dx (174,7), Achse Modul-SMA [ELT, M]
    "NANO_USB":  ("back", 50.0, 42.0, "nano_usb"),
    "LM35":      ("back", 80.0, 42.0, "cable"),     # J5, optional [ARCH 3c]
}
for _ref, _c in PIO_CONN.items():          # x aus der gemeinsamen Quelle eintragen
    if _c.get("check") and _c["io"] in PANEL_IO:
        _p, _x, _z, _k = PANEL_IO[_c["io"]]
        PANEL_IO[_c["io"]] = (_p, round(_c["x"] + _c.get("io_dx", 0.0), 3), _z, _k)
assert all(v[1] is not None for v in PANEL_IO.values()), "PANEL_IO: x fehlt in panel_io.json"
LM35_HOLE_D = 6.0
REQUIRED_IO = ["USB_C", "NANO_USB", "SMA_10MHZ", "PPS", "LED_PWR",
               "LED_PPS", "LED_LOCK", "GPS_SMA"]   # [VV-07 G-4, REQ R5]

# Beschriftung (optional)
LABELS = True
LABEL_DEPTH = 0.6
LABEL_FONT = "DejaVu Sans"
LABEL_SIZE = 4.0
# N12 (ersetzt N9): Netzteil USB-C PD 12 V / 3 A, keine Heizsperre (ARCH Rev. C 3b, O1 geschlossen)
LABEL_BACK_TEXT = "USB-C PD 12 V / 3 A"
# C-8 (AP-27 F-47): Aufdruck neben der USB-C-Buchse, Lage aus PANEL_IO["USB_C"] und USBC_CUT abgeleitet: auf Achshöhe,
# beginnt LABEL_BACK_GAP neben der Ausschnittkante und läuft von der Buchse weg (von hinten gesehen rechts der Buchse).
LABEL_BACK_ANCHOR = "USB_C"
LABEL_BACK_GAP = 2.0
LABEL_FRONT_TEXT = "GPSDO V5"

# ---------------------------------------------------------------------------
# Bauteil-Hüllkörper für die Kollisionsprüfung [VV-07 G-5] – alle [A]/[V]
# (x0, y0, z0, x1, y1, z1) in Board-Koordinaten
# ---------------------------------------------------------------------------
ENV_MIN_CLEAR = 1.0
ENVELOPES = {
    "board": (0.0, 0.0, 0.0, BOARD_W, BOARD_D, BOARD_T),
    "mv89a": (MV89A_X0, MV89A_Y0, BOARD_TOP,
              MV89A_X0 + MV89A_SIZE[0], MV89A_Y0 + MV89A_SIZE[1],
              BOARD_TOP + MV89A_SIZE[2]),
    # Nano liegend auf Buchsenleisten (8,5 mm) + Bauteile ≈ 4 mm
    "nano": (20.0, 2.5, BOARD_TOP, 65.0, 20.5, BOARD_TOP + 15.0),
    # Mini-USB-Stecker + Knickschutz zur linken Kante (Winkelstecker empf.)
    "nano_usb_plug": (4.0, 7.0, BOARD_TOP + 8.0, 20.0, 16.0, BOARD_TOP + 17.0),
    # NEO-Modul gnss.store ELT0068, 36 × 19 × 1,6 mm, LIEGEND auf J6 (2×6-Buchse 8,5 mm + Stiftleisten-Kunststoff 2,5 mm
    # → Modulunterseite BOARD_TOP + 11,0), J6-Mitte (175,9/73,9), Modul x 165,95–184,95 / y 70,63–106,63 [ELT, C-5].
    # z: Batteriehalter CR621 unter dem Modul ab ≈ BOARD_TOP + 7 [A], NEO-M8N 2,4 mm über dem Modul → BOARD_TOP + 15,0 (+0,2).
    "neo": (165.95, 70.63, BOARD_TOP + 7.0, 184.95, 106.63, BOARD_TOP + 15.2),
    # Winkel-SMA auf dem Modul: Achse x 174,7 / z BOARD_TOP + 15,8 [M], Körper/Sechskant SW 8 bis 4,3 mm hinter der
    # Modulkante (y 110,93, 1,07 mm vor der Rückwand); Gewinde durch die Rückwand = io_GPS_SMA (direct).
    "neo_sma": (170.1, 103.0, BOARD_TOP + 11.2, 179.3, 110.93, BOARD_TOP + 20.4),
    # Regelkern in der Kammer (Höhe ≤ 20 mm) und Heizarray unten
    "chamber_parts": (16.0, 34.0, BOARD_TOP, 84.0, 94.0, BOARD_TOP + 20.0),
    "heater_array": (27.5, 44.0, -5.0, 72.5, 84.0, 0.0),
    # Zone P/IO allgemein (Elkos, TO-252, ACT244 …). C-6 (F-43): zone_p endet vor dem NEO-Modul (x ≤ 165,0); unter dem
    # Modul nur flache SMD (SOT-23, 0805/1206, SMB D260 2,3 mm, ESSOP-10 U260, Schraubenkopf H4) → zone_p_neo ≤ 3,5 mm.
    "zone_p": (101.0, 90.0, BOARD_TOP, 165.0, 99.0, BOARD_TOP + 12.0),
    "zone_p_neo": (166.0, 77.0, BOARD_TOP, 185.0, 102.0, BOARD_TOP + 3.5),
    # C-7 (N13, Us-Pin vorn rechts): Us-Versorgung mit Elko C34 (6,3 × 7,7 mm, Mitte 143,5/30,5) und Q280 jetzt vor dem
    # MV89A → zone_io bis y 34,4 (MV89A ab 34,5) verlängert; RF/EFC-Pins hinten berühren keine Durchführung.
    "zone_io": (101.0, 6.0, BOARD_TOP, 185.0, 34.4, BOARD_TOP + 10.0),
    # C-8: SMA-Puffer U206 + Beschaltung am RF-Pin, Streifen links neben dem MV89A (SOT-23-6/0805, ≤ 1,5 mm)
    "rf_buf": (101.3, 64.0, BOARD_TOP, 109.4, 81.4, BOARD_TOP + 1.5),
    # Steckverbinder auf der Platine (Körper, ohne Gewinde): Winkel-SMA aus [PIO] (unten: sma_ra_body), C-9/F-53
    # J260 (USB-C-Receptacle, Körper 8,94 mm breit): unten aus [PIO] eingetragen
}



def sma_ra_body(ref):
    """Hüllkörper Winkel-SMA-Körper (6,35-mm-Würfel) + Stifte aus [PIO], Steckgesicht nach −y (rotation 0)."""
    c, b = PIO_CONN[ref], SMA_RA["body"]
    y_face = c["y"] - SMA_RA["body_face_from_pin"]
    return (c["x"] - b / 2, y_face, BOARD_TOP, c["x"] + b / 2, y_face + b, BOARD_TOP + b)


def sma_ra_face_y(ref):
    return PIO_CONN[ref]["y"] - SMA_RA["body_face_from_pin"]


ENVELOPES["sma_pps_body"] = sma_ra_body("J203")
ENVELOPES["sma_10m_body"] = sma_ra_body("J202")
# J260 (USB-C) aus [PIO]: Körper 8,94 mm breit, y wie bisher
ENVELOPES["usbc_body"] = (PIO_CONN["J260"]["x"] - 4.47, 102.5, BOARD_TOP, PIO_CONN["J260"]["x"] + 4.47, 110.5, BOARD_TOP + 3.3)
SMA_FRONT_REFS = {"SMA_10MHZ": "J202", "PPS": "J203"}

# NEO-Modul ELT0068: 2 × M2-Abstandsbolzen 11 mm (rund Ø 4 bzw. SW 4, Schlüsselfläche zur Seitenwand) an den Modullöchern
# am SMA-Ende (AP-27 F-44, C-6), Platine NPTH Ø 3,0 – Lage aus lib/footprints/neo_elt0068.tsx ELT0068_MOUNT_HOLES [ELT-Foto, M]
NEO_HOLES = [(167.95, 104.63), (182.95, 104.63)]
NEO_STANDOFF_D = 4.0
NEO_STANDOFF_H = 11.0      # = Modulunterseite über Bestückseite (J6 H8,5 + Stiftleisten-Kunststoff 2,5)

# Option Strahlungsschirm MV89A ↔ NEO (AP-27 F-39): Alublech 0,5–1 mm, senkrecht im Spalt MV89A (x ≤ 160,5) ↔ Modul
# (x ≥ 165,95), hängt in einem Schlitz aus zwei Rippen an der Deckelunterseite (kein PETG am MV89A: Rippen erst ab
# z ≥ MV89A-Oberkante + 10 mm). Blech nicht auf Modul-GND klemmen, Unterkante 4 mm über der Bestückseite (Teile ≤ 1,6 mm).
# NEO_SHIELD = False: Schlitz entfällt (Modul nur im Zuluftstrom). Prüfung: Hüllkörper "neo_shield" in G-5.
# C-8 (AP-27 F-48): Der Deckelschlitz allein (4,6 mm tief) ließ die Blechunterkante ±4,2 mm (1-mm-Blech) bzw. ±9,5 mm
# (0,5 mm) pendeln. Tiefere Rippen gehen nicht (Rippe x 160,9 liegt 0,4 mm neben dem MV89A, PETG ≥ 10 mm). Deshalb wird
# das Blech unten geführt: 2 Laschen 5 × 2,1 mm in zwei Platinenschlitzen 1,4 × 5,4 mm (NEO_SHIELD_SLOTS_Y), Blechkante
# 0,5 mm über der Bestückseite. Pendeln dann ≤ (Schlitzbreite − Blech)/2 = 0,45 mm (Prüfung ZUS „Schirmführung“).
NEO_SHIELD = True
NEO_SHIELD_X = 163.2       # Blechmitte (Mitte des 5,45-mm-Spalts)
NEO_SHIELD_T = 1.0         # maximale Blechdicke (0,5 mm passt mit Alu-Klebeband als Beilage)
NEO_SHIELD_CLEAR = 0.2     # Spiel je Seite im Schlitz
NEO_SHIELD_Y = (66.0, 88.5)          # deckt die Modulflanke y 70,6–85,5 (MV89A-Seite) + Rand; vor zone_p (y 90)
NEO_SHIELD_Z0 = BOARD_TOP + 0.5      # Blechunterkante (C-8, vorher + 4,0), Laschen reichen durch die Platine bis z 0
NEO_SHIELD_T_MIN = 0.5               # dünnstes zulässiges Blech
NEO_SHIELD_SLOTS_Y = (70.0, 84.5)    # Platinenschlitze (Mitte y), x = NEO_SHIELD_X – lib/mechanics.ts
NEO_SHIELD_SLOT = (1.4, 5.4)         # Schlitz Breite (x) × Länge (y) in der Platine
NEO_SHIELD_TAB_W = 5.0               # Laschenbreite (y), Ecken R ≥ 0,7 frei (Fräser)
NEO_SHIELD_MAX_SWING = 1.0           # zulässige seitliche Auslenkung (F-48: ≤ ±1 mm bei 2,2 mm Luft)
NEO_SHIELD_RIB_T = 1.6               # Rippenstärke (= MIN_WALL)
NEO_SHIELD_RIB_Z0 = BOARD_TOP + MV89A_SIZE[2] + 10.4   # Rippen-Unterkante ≥ 10 mm über MV89A-Oberkante (Nutzer ≥ 10 mm)
# Schraubenköpfe DIN 912 M3 (Ø 5,5 × 3) auf den Board-Ecklöchern, ohne Scheibe
SCREW_HEAD_D = 5.5
SCREW_HEAD_H = 3.0
