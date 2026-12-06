/**
 * Sheet POWER (AP-10) – Power.png: J3 12 V → FB2 → D2 SS54 → V12 (C21, C22);
 * U6 LM317 (TO-220 extern an der Rückwand, über J11) → V5_OCXO (R76/R78/C23/C25/D3/D5), FB3 → J4 (C27);
 * U7 LM317 TO-252 → V8 (R77/R79/C24/C26/D4/D6); U8/U9 AMS1117-5.0 → VCC_LOGIC / VCC_NEO (C28–C31).
 *
 * Variante "v42": 1:1 V4.2 (28 Bauteile; U6 sitzt nicht auf der Platine, nur J11).
 * Quelle: hardware/reference/v4_2_netlist_jlc.json (Netze, maßgeblich), v4_2_parts.json (Wert, Footprint, Lage).
 * Variante "v5" (Phase C, Paket C-PWR: AP-23 + N12; ARCH Rev. C 2/3b/3e, docs/04_v5_integration.md):
 *  - Entfallen (N2, ARCH 2): J3, FB2, D2 (kein Verpolschutz), J11/U6-Pfad, D3, D5, R76, R78, C23, C25, FB3, C27, J4
 *    (komplette 5-V-OCXO-Schiene V5_OCXO). Quelle von V12 ist jetzt direkt der Ausgang der eFuse U261 (Sheet USBPD).
 *  - Keine Strommessung (N12 ersetzt N9, Netzteil 12 V / 3 A): Shunt R269, INA180A2 U262, R270, C270, C271 und die Netze
 *    PWR_I12_RAW/I12_SENSE (Nano A6) aus Rev. B sind entfallen.
 *  - Bleiben, jetzt oben in Zone P (x 101–185 / y 90–110): C21 (100 µF SMD, AP-27 F-02/K7: Einschaltstrom), C22, U7 LM317 → V8 (R77/R79/C24/C26/D4/D6),
 *    U8/U9 AMS1117-5.0 (C28–C31). D4/D6 als 1N4148W SOD-123 (K8).
 *  - LCSC-Nummern aus production/jlcpcb/parts_selection.csv; Lage grob (Feinlayout Phase D).
 *
 * Netze (ARCH 2, Netztabelle): +12V → V12, +8V → V8, NET-(D6-A) → V8_ADJ, VCC LOGIC → VCC_LOGIC, VCC NEO → VCC_NEO.
 * `5V OCXO` hat in V5 keinen Namen (entfällt); für V4.2 sheetübergreifend (R80.1 im OCXO-Sheet) als V5_OCXO.
 * Lokale Netze mit Präfix POWER_ (IPC-Namen in Klammern).
 * Schaltplan: ein <schematicsection name="POWER">, Anordnung wie Power.png (12-V-Eingang links, 5 V OCXO oben,
 * 8 V unten, AMS1117 rechts).
 *
 * Lage: SMD-Teile über .pos-Mittelpunkt + Rotation. THT-Teile (J3, J4, J11, C21) haben in KiCad den Ursprung an
 * Pin 1, der tscircuit-Footprint in der Mitte → Mittelpunkt aus den IPC-Pinkoordinaten, Rotation so, dass Pin 1
 * wie im Original liegt (Pinreihe senkrecht, Pin 1 hinten = −90°).
 * Unterseite: .pos-Rotation bottom wird so umgerechnet, dass die Padlagen den IPC-Koordinaten entsprechen (bot()).
 *
 * Dioden: KiCad-Pad 1 = Kathode, Pad 2 = Anode (IPC). tscircuit <diode>: pin1 = Anode, pin2 = Kathode.
 * Deshalb sind die Dioden als <chip> mit pinLabels K/A angelegt, damit Ref.Pin 1:1 der IPC entspricht.
 * Ferrite FB2/FB3 (Wert „2A“ = Nennstrom, Typ im Original nicht angegeben) als <chip> mit 0805.
 */
import type { SheetProps } from "../lib/config"
import { fromKicadPos } from "../lib/config"
import { PowerSot223TabPin2 } from "../lib/footprints/power_sot223_tabpin2"
import { ElkoSmdD63Footprint } from "../lib/footprints/cpwr_footprints"

// Netze
const V12 = "net.V12"
const GND = "net.GND"
const V8 = "net.V8"
const V8_ADJ = "net.V8_ADJ" // NET-(D6-A): U7.1, R77.1, R79.2, D6.2, C24.1
const VCC_LOGIC = "net.VCC_LOGIC"
const VCC_NEO = "net.VCC_NEO"
const V5_OCXO = "net.V5_OCXO" // 5V?OCXO: J11.2, D3.2, D5.1, R78.1, C25.1, FB3.1, R80.1 (OCXO-Sheet)
const J3_PIN1 = "net.POWER_J3_PIN1" // NET-(J3-PIN_1): J3.1, FB2.1
const D2_A = "net.POWER_D2_A" // NET-(D2-A): FB2.2, D2.2
const U6_ADJ = "net.POWER_U6_ADJ" // NET-(D5-A): J11.1 (U6 ADJ), R78.2, R76.1, D5.2, C23.1
const J4_PIN2 = "net.POWER_J4_PIN2" // NET-(J4-PIN_2): FB3.2, C27.1, J4.2

/** Oberseite: .pos-Koordinaten → Boardkoordinaten. */
const top = (x: number, y: number, rot: number) => ({ ...fromKicadPos(x, y), pcbRotation: rot })
/**
 * Unterseite: x_mm aus v4_2_parts.json (= Platinenkoordinate, .pos-PosX gespiegelt). tscircuit spiegelt die Pads bei
 * layer="bottom" anders als KiCad; empirisch ergibt pcbRotation = .pos-Rotation + 180° für alle 15 Unterseiten-Teile
 * dieses Sheets Padlagen = IPC-Koordinaten (57 von 60 Pads < 0,6 mm; U7: Pads um 0,8/1,3 mm versetzt, da der
 * Footprinter "to252" kleiner ist als KiCad TO-252-2-large_tab – Pinzuordnung/Drehung stimmen; geprüft mit
 * dist/check/ap10/circuit.json).
 */
const bot = (x: number, y: number, rot: number) => ({
  ...fromKicadPos(x, y),
  pcbRotation: (((rot + 180) % 360) + 360) % 360,
  layer: "bottom" as const,
})

/** Schaltplan: Lage im Abschnitt POWER (Schaltplaneinheiten), optional Drehung (270 = Pin 1 oben). */
const sch = (x: number, y: number, rot = 0) => ({
  schSectionName: "POWER",
  schX: x,
  schY: y,
  ...(rot ? { schRotation: rot } : {}),
})

const DIODE = { pin1: "K", pin2: "A" } as const
const FERRITE = { pin1: "pin1", pin2: "pin2" } as const
/** Schaltplan senkrecht (Versorgungspin oben), da <chip> kein schRotation für 2-Pin-Teile nutzt. */
const VERT_K = { topSide: { pins: ["K"], direction: "left-to-right" as const }, bottomSide: { pins: ["A"], direction: "left-to-right" as const } }
const VERT_FB = { topSide: { pins: ["pin1"], direction: "left-to-right" as const }, bottomSide: { pins: ["pin2"], direction: "left-to-right" as const } }

const PowerV42 = () => (
  <>
    <schematicsection name="POWER" displayName="Power Distribution (V4.2)" />
    {/* ── Eingang 12 V ─────────────────────────────────────────────── */}
    {/* J3 Altech AK300-2, RM 5 mm, THT; Mitte zwischen Pin 1 (−127,28) und Pin 2 (−132,28) */}
    <connector name="J3" manufacturerPartNumber="DC-IN" footprint="pinrow2_p5mm" {...top(150.368, -129.7826, -90)}
      pinLabels={{ pin1: "IN12V", pin2: "GND" }} schPinArrangement={{ topSide: ["IN12V"], bottomSide: ["GND"] }}
      {...sch(-15, 4)} connections={{ pin1: J3_PIN1, pin2: GND }} />
    <chip name="FB2" {...sch(-12.13, 4.5)} manufacturerPartNumber="2A" footprint="0805" {...bot(146.05, -127.254, 180)}
      pinLabels={FERRITE} connections={{ pin1: J3_PIN1, pin2: D2_A }} />
    <chip name="D2" {...sch(-8.86, 4.5)} schPinArrangement={VERT_K} schHeight={0.51} manufacturerPartNumber="SS54" footprint="smb" {...bot(141.732, -129.794, 90)}
      pinLabels={DIODE} connections={{ K: V12, A: D2_A }} />
    {/* C21 330 µF Elko radial D8 mm RM 3,8 mm, THT; Pin 1 (+) hinten */}
    <capacitor name="C21" {...sch(-6.5, 3, 270)} capacitance="330uF" polarized footprint="electrolytic_p3.8mm"
      {...top(134.874, -135.4785, -90)} connections={{ pin1: V12, pin2: GND }} />
    <capacitor name="C22" {...sch(-5, 3, 270)} capacitance="100nF" footprint="0805" {...bot(137.16, -133.604, -90)}
      connections={{ pin1: V12, pin2: GND }} />

    {/* ── 5 V OCXO: U6 LM317 TO-220 extern (Rückwand) über J11 ────────── */}
    {/* J11: 1 = ADJ, 2 = VO, 3 = VI; Mitte = Pin 2 */}
    <pinheader name="J11" manufacturerPartNumber="LM317" pinCount={3} pitch="2.54mm" footprint="pinrow3_p2.54mm"
      {...top(155.194, -143.256, -90)} pinLabels={["ADJ", "VO", "VI"]} {...sch(-1, 6)}
      connections={{ ADJ: U6_ADJ, VO: V5_OCXO, VI: V12 }} />
    <chip name="D3" {...sch(1.5, 8.5)} manufacturerPartNumber="1N4148" footprint="0805" {...top(152.273, -144.272, 90)}
      pinLabels={DIODE} connections={{ K: V12, A: V5_OCXO }} />
    <resistor name="R78" {...sch(2.39, 6, 270)} resistance="220" footprint="0805" {...top(152.146, -140.208, 90)}
      connections={{ pin1: V5_OCXO, pin2: U6_ADJ }} />
    <chip name="D5" {...sch(5, 6)} schPinArrangement={VERT_K} schHeight={0.51} manufacturerPartNumber="1N4148" footprint="0805" {...top(150.114, -142.24, 90)}
      pinLabels={DIODE} connections={{ K: V5_OCXO, A: U6_ADJ }} />
    <capacitor name="C25" {...sch(7.61, 6, 270)} capacitance="22uF" footprint="0805" {...top(147.2184, -142.2908, 180)}
      connections={{ pin1: V5_OCXO, pin2: GND }} />
    <resistor name="R76" {...sch(3, 3, 270)} resistance="680" footprint="0805" {...top(149.098, -139.192, 180)}
      connections={{ pin1: U6_ADJ, pin2: GND }} />
    <capacitor name="C23" {...sch(5, 3, 270)} capacitance="10uF" footprint="0805" {...top(149.0765, -136.906, 180)}
      connections={{ pin1: U6_ADJ, pin2: GND }} />
    <chip name="FB3" {...sch(9, 9.5)} schPinArrangement={VERT_FB} manufacturerPartNumber="2A" footprint="0805" {...bot(133.096, -144.272, 180)}
      pinLabels={FERRITE} connections={{ pin1: V5_OCXO, pin2: J4_PIN2 }} />
    <capacitor name="C27" {...sch(11, 8.5, 270)} capacitance="22uF" footprint="0805" {...bot(132.08, -141.478, 90)}
      connections={{ pin1: J4_PIN2, pin2: GND }} />
    {/* J4 „5V Counter“ (oder rote PWR-LED am Frontpanel mit 10k): Stiftleiste 1×2 RM 2,54, Mitte zwischen den Pins */}
    <pinheader name="J4" manufacturerPartNumber="5V Counter" pinCount={2} pitch="2.54mm" footprint="pinrow2_p2.54mm"
      {...top(129.286, -141.224, -90)} pinLabels={["GND", "OUT5V"]} {...sch(13, 9)}
      connections={{ GND: GND, OUT5V: J4_PIN2 }} />

    {/* ── 8 V: U7 LM317 TO-252 ─────────────────────────────────────── */}
    <chip name="U7" {...sch(0, -3)} manufacturerPartNumber="LM317 TO-252" footprint="to252" {...bot(147.827, -144.502, -90)}
      pinLabels={{ pin1: "ADJ", pin2: "VO", pin3: "VI" }} connections={{ ADJ: V8_ADJ, VO: V8, VI: V12 }} />
    <chip name="D4" {...sch(0, -0.5)} manufacturerPartNumber="1N4148" footprint="0805" {...bot(147.066, -137.302, 180)}
      pinLabels={DIODE} connections={{ K: V12, A: V8 }} />
    <resistor name="R79" {...sch(3, -3.5, 270)} resistance="220" footprint="0805" {...bot(140.866, -150.202, 0)}
      connections={{ pin1: V8, pin2: V8_ADJ }} />
    <chip name="D6" {...sch(5, -3.5, 90)} manufacturerPartNumber="1N4148" footprint="0805" {...bot(140.966, -140.302, 0)}
      pinLabels={DIODE} connections={{ K: V8, A: V8_ADJ }} />
    <capacitor name="C26" {...sch(7, -3.5, 270)} capacitance="22uF" footprint="0805" {...bot(136.1345, -140.278, 180)}
      connections={{ pin1: V8, pin2: GND }} />
    <resistor name="R77" {...sch(3, -6.5, 270)} resistance="1.2k" footprint="0805" {...bot(140.966, -146.702, 180)}
      connections={{ pin1: V8_ADJ, pin2: GND }} />
    <capacitor name="C24" {...sch(5, -6.5, 270)} capacitance="10uF" footprint="0805" {...bot(140.966, -143.302, 180)}
      connections={{ pin1: V8_ADJ, pin2: GND }} />

    {/* ── 5 V Logik / NEO: AMS1117-5.0 SOT-223 (Lasche = Pin 2) ──────── */}
    <chip name="U8" {...sch(14, -2)} manufacturerPartNumber="AMS1117-5.0" footprint={<PowerSot223TabPin2 />}
      {...top(114.9, -151.9, 90)}
      pinLabels={{ pin1: "GND", pin2: "VO", pin3: "VI" }} connections={{ GND: GND, VO: VCC_LOGIC, VI: V8 }} />
    <capacitor name="C28" {...sch(11.5, -3, 270)} capacitance="10uF" footprint="0805" {...top(117.2, -158.3, -90)}
      connections={{ pin1: V8, pin2: GND }} />
    <capacitor name="C30" {...sch(16.5, -3, 270)} capacitance="22uF" footprint="0805" {...top(114.8, -158.3, -90)}
      connections={{ pin1: VCC_LOGIC, pin2: GND }} />
    <chip name="U9" {...sch(14, -7.5)} manufacturerPartNumber="AMS1117-5.0" footprint={<PowerSot223TabPin2 />}
      {...bot(136.804, -156.196, 180)}
      pinLabels={{ pin1: "GND", pin2: "VO", pin3: "VI" }} connections={{ GND: GND, VO: VCC_NEO, VI: V8 }} />
    <capacitor name="C29" {...sch(11.5, -8.5, 270)} capacitance="10uF" footprint="0805" {...bot(143.404, -159.596, -90)}
      connections={{ pin1: V8, pin2: GND }} />
    <capacitor name="C31" {...sch(16.5, -8.5, 270)} capacitance="22uF" footprint="0805" {...bot(142.504, -155.146, 90)}
      connections={{ pin1: VCC_NEO, pin2: GND }} />
  </>
)

// ═══════════════════════════════ Variante v5 ═══════════════════════════════════════════════════════════
/** v5: LCSC-Teilenummer (parts_selection.csv). */
const jlc = (c: string) => ({ supplierPartNumbers: { jlcpcb: [c] } })
/** v5: Oberseite, Boardkoordinaten (mm, Ursprung vorne links). */
const at = (pcbX: number, pcbY: number, pcbRotation = 0) => ({ pcbX, pcbY, pcbRotation })
const schV5 = (x: number, y: number, rot = 0) => ({
  schSectionName: "POWER",
  schX: x,
  schY: y,
  ...(rot ? { schRotation: rot } : {}),
})

const PowerV5 = () => (
  <>
    <schematicsection name="POWER" displayName="Power V5: V12-Puffer, V8, VCC_LOGIC, VCC_NEO" />
    {/* ── V12-Puffer am eFuse-Ausgang: C21 100 µF statt 330 µF (AP-27 F-02, Option K7) – senkt den Ladestrom
        beim Soft-Start; Einschaltstrom-Rechnung siehe U261/C265 in usbpd.tsx.
        C-PWR-4 (AP-27 F-28): C34/C220 (VCC_OCXO) und der MV89A liegen jetzt hinter Q280 (usbpd.tsx). An V12 hängen beim
        eFuse-Anlauf nur noch ≈ 221 µF (C19, C21 je 100 µF, C20, C266 je 10 µF, C15 1 µF, 100-nF-Abblockung) + Logik/Heizung:
        Spitze 0,50–0,93 A, ΔT_j(U261) 48–73 K statt 114–245 K. ─────────────────────────────────────── */}
    <capacitor name="C21" {...schV5(-5, 3, 270)} capacitance="100uF" polarized footprint={<ElkoSmdD63Footprint />}
      {...at(137, 104, 0)} {...jlc("C2836437")} connections={{ pin1: V12, pin2: GND }} />
    <capacitor name="C22" {...schV5(-3.5, 3, 270)} capacitance="100nF" footprint="0805" {...at(137, 98.5, 0)} {...jlc("C49678")}
      connections={{ pin1: V12, pin2: GND }} />

    {/* ── 8 V: U7 LM317 TO-252 (Pinbelegung wie V4.2: 1 = ADJ, 2 = VO/Lasche, 3 = VI) ──
        LAYOUT-VORGABE Phase D (AP-27 F-05): Kupferfläche am Tab (VO/V8) ≥ 1 in² (≈ 6,5 cm²), beidseitig mit Vias,
        damit θJA ≤ 50 K/W (P ≤ 0,97 W worst case → T_J ≈ 99 °C bei 50 °C Board). */}
    <chip name="U7" {...sch(0, -3)} manufacturerPartNumber="LM317 TO-252" footprint="to252" {...at(125, 103, 90)} {...jlc("C75510")}
      pinLabels={{ pin1: "ADJ", pin2: "VO", pin3: "VI" }} connections={{ ADJ: V8_ADJ, VO: V8, VI: V12 }} />
    <chip name="D4" {...sch(0, -0.5)} manufacturerPartNumber="1N4148W" footprint="sod123" {...at(130.5, 96, 0)} {...jlc("C81598")}
      pinLabels={DIODE} connections={{ K: V12, A: V8 }} />
    <resistor name="R79" {...sch(3, -3.5, 270)} resistance="220" footprint="0805" {...at(125, 94.5, 0)} {...jlc("C17557")}
      connections={{ pin1: V8, pin2: V8_ADJ }} />
    <chip name="D6" {...sch(5, -3.5, 90)} manufacturerPartNumber="1N4148W" footprint="sod123" {...at(125, 91.8, 0)} {...jlc("C81598")}
      pinLabels={DIODE} connections={{ K: V8, A: V8_ADJ }} />
    <capacitor name="C26" {...sch(7, -3.5, 270)} capacitance="22uF" footprint="0805" {...at(130.5, 92.5, 0)} {...jlc("C45783")}
      connections={{ pin1: V8, pin2: GND }} />
    <resistor name="R77" {...sch(3, -6.5, 270)} resistance="1.2k" footprint="0805" {...at(120.5, 94.5, 90)} {...jlc("C17379")}
      connections={{ pin1: V8_ADJ, pin2: GND }} />
    <capacitor name="C24" {...sch(5, -6.5, 270)} capacitance="10uF" footprint="0805" {...at(118, 94.5, 90)} {...jlc("C15850")}
      connections={{ pin1: V8_ADJ, pin2: GND }} />

    {/* ── 5 V Logik / NEO: AMS1117-5.0 SOT-223 (Lasche = Pin 2) ──────── */}
    <chip name="U8" {...sch(14, -2)} manufacturerPartNumber="AMS1117-5.0" footprint={<PowerSot223TabPin2 />}
      {...at(113, 104, 0)} {...jlc("C6187")}
      pinLabels={{ pin1: "GND", pin2: "VO", pin3: "VI" }} connections={{ GND: GND, VO: VCC_LOGIC, VI: V8 }} />
    <capacitor name="C28" {...sch(11.5, -3, 270)} capacitance="10uF" footprint="0805" {...at(111, 97.5, 90)} {...jlc("C15850")}
      connections={{ pin1: V8, pin2: GND }} />
    <capacitor name="C30" {...sch(16.5, -3, 270)} capacitance="22uF" footprint="0805" {...at(114, 97.5, 90)} {...jlc("C45783")}
      connections={{ pin1: VCC_LOGIC, pin2: GND }} />
    <chip name="U9" {...sch(14, -7.5)} manufacturerPartNumber="AMS1117-5.0" footprint={<PowerSot223TabPin2 />}
      {...at(104.5, 104, 0)} {...jlc("C6187")}
      pinLabels={{ pin1: "GND", pin2: "VO", pin3: "VI" }} connections={{ GND: GND, VO: VCC_NEO, VI: V8 }} />
    <capacitor name="C29" {...sch(11.5, -8.5, 270)} capacitance="10uF" footprint="0805" {...at(103, 97.5, 90)} {...jlc("C15850")}
      connections={{ pin1: V8, pin2: GND }} />
    <capacitor name="C31" {...sch(16.5, -8.5, 270)} capacitance="22uF" footprint="0805" {...at(106, 97.5, 90)} {...jlc("C45783")}
      connections={{ pin1: VCC_NEO, pin2: GND }} />
  </>
)

export const PowerSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="POWER" pcbX={0} pcbY={0}>
    {variant === "v42" && <PowerV42 />}
    {variant === "v5" && <PowerV5 />}
  </group>
)
