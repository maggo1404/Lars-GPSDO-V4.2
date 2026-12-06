/**
 * Mechanische Bohrungen/Schlitze der Platine v5, die das Gehäuse (enclosure/params.py) vorgibt (C-8).
 * Spiegel von params.py – enclosure/check_enclosure.py (G-5 „Bohrbild Platine“) vergleicht circuit.json gegen params.py
 * (± 0,3 mm, Durchmesser ± 0,05 mm). Ändert sich hier etwas, params.py mitziehen (und umgekehrt).
 * Koordinaten: Boardkoordinaten (mm, Ursprung vorne links, +y hinten).
 */
import PANEL_IO_DATA from "./panel_io.json"

/**
 * Kammerklemmung (AP-27 F-46): 4 × ISO 4762 M3 × 50 durch Außenschale oben, Platine und Außenschale unten (Mutter DIN 934).
 * params.py HOLES_CHAMBER / CH_SCREW_HOLE_D. NPTH Ø 3,4. Keepout beidseitig r 3,7 mm: oben Kopfsenkung Ø 5,8, unten
 * Mutter SW 5,5 (Ecke 6,35) + 1 mm → Ø 7,35. Das Loch liegt im Luftspalt der Doppelwand (Außenschale x 6–8, Spalt 8–13).
 */
export const CHAMBER_CLAMP_HOLES = [
  { x: 10.5, y: 28.5 },
  { x: 89.5, y: 28.5 },
  { x: 10.5, y: 99.5 },
  { x: 89.5, y: 99.5 },
] as const
export const CHAMBER_CLAMP_HOLE_D = 3.4
export const CHAMBER_CLAMP_KEEPOUT_R = 3.7

/**
 * Montageloch H4 (AP-27 F-50, C-8): (181/87) → (181,3/86,2), Freiraum für M3-Scheibe Ø 7 + 0,5 mm (r 4,0) zu allen Pads;
 * R253 dafür nach (166,5/85) (controller.tsx). params.py HOLES_CORNER[3].
 */
export const H4_POS = { x: 181.3, y: 86.2 } as const
/** Freiraum-Radius Scheibe (geprüft am Build; ein <keepout> hier meldet tscircuit als Platzierungsfehler mit H4/C252-Courtyard) */
export const MOUNT_WASHER_KEEPOUT_R = 4.0

/**
 * Option Alu-Strahlungsschirm MV89A ↔ NEO (AP-27 F-48, C-8): Das Blech wird unten in zwei Platinenschlitzen geführt
 * (Laschen 5 × 2,1 mm, 0,5 mm Luft unter der Blechkante + 1,6 mm Platine), oben im Deckelschlitz. Schlitz 1,4 × 5,4 mm
 * (Blech ≤ 1,0 mm + 2 × 0,2 mm), JLC-Fräser Ø ≤ 1,0 → Laschenecken mit R ≥ 0,7 freistellen. Kupfer-Keepout 0,5 mm um den
 * Schlitz (beide Lagen; Blech potentialfrei, nicht auf Modul-GND). params.py NEO_SHIELD_X / NEO_SHIELD_SLOTS_Y /
 * NEO_SHIELD_SLOT (w, l).
 */
export const NEO_SHIELD_X = 163.2
export const NEO_SHIELD_SLOTS_Y = [70.0, 84.5] as const
export const NEO_SHIELD_SLOT = { w: 1.4, l: 5.4 } as const
export const NEO_SHIELD_SLOT_KEEPOUT = 0.5

/**
 * Panel-Steckverbinder (C-9, AP-27 F-53): gemeinsame Quelle `lib/panel_io.json`, gelesen auch von enclosure/params.py
 * (PANEL_IO-x-Lagen, Hüllkörper der Winkel-SMA). Lage hier ändern → Platine und Gehäuse ziehen beide mit;
 * check_enclosure.py (G-5 „Panel-Steckverbinder“) vergleicht das gebaute circuit.json mit der JSON-Datei.
 */
type PanelConnector = { x: number; y: number; rotation: number }
const C = PANEL_IO_DATA.connectors
const pos = (c: PanelConnector) => ({ pcbX: c.x, pcbY: c.y, pcbRotation: c.rotation })
/** Platzierung J202 (SMA 10 MHz), J203 (SMA 1PPS), J260 (USB-C) als {pcbX, pcbY, pcbRotation} */
export const PANEL_POS = {
  J202: pos(C.J202),
  J203: pos(C.J203),
  J260: pos(C.J260),
} as const
/** Winkel-SMA BWSMA-KWE-Z001 (C496551): Pads [EasyEDA], Körper/Gewinde [A] – s. panel_io.json */
export const SMA_RA = PANEL_IO_DATA.sma_ra
