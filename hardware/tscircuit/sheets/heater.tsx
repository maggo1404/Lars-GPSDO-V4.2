/**
 * Sheet HEATER (AP-14) – PCB-Heizung nach Bud Bennett / Paul Versteeg (Heater.png).
 *
 *  - U4 LM45 (10 mV/°C) → R15/R14-C13 → Regler U5 OPA1641 (PI: C17+R20 ‖ C16, R19 Eingang)
 *  - Sollwert aus V_REF: R16 100k / (R17 7k5 + R18 6k8) = 0,512 V ≙ 51 °C, C14 Glättung
 *  - Ausgang → R21 10k → Gates Q1–Q9 (AO3400A, HTR_GATE, TP3)
 *  - 9 Heizstränge auf der Rückseite: je 3× 68 Ω (V12-Seite) – Qn – 3× 68 Ω (GND-Seite), R22–R75 (2512)
 *  - D8 (7V5, 1206) / D9 (BZX84C6V2, SOT-23) klemmen den OPV-Ausgang, H1–H4 Montagelöcher (H1 auf GND)
 *
 * Variante "v42": exakte Rekonstruktion; Bauteile, Refs, Werte, Footprints, Position/Rotation/Seite aus
 * hardware/reference/v4_2_parts.json bzw. IPC-356 (JLC), Netze lt. docs/02_system_architecture.md Abschnitt 2.
 * Variante "v5": vorerst identisch (Änderungen wie Q_INH folgen in Phase C).
 *
 * Rotationen: .pos-Rotationen 1:1 übernommen; Pad-Lagen gegen die IPC-356-Padkoordinaten geprüft (AP-14-Bericht).
 */
import { Fragment } from "react"
import { fromKicadPos, net, type SheetProps } from "../lib/config"
import { MountingHoleM3Footprint, TestPointLoopFootprint } from "../lib/footprints/heater_footprints"

// --- Lokale Netze (V5-Namen lt. Architektur-Netztabelle) -----------------------------------------------
/** PCB_TEMP geht zusätzlich an A1.20 (Controller-Sheet) → global gleichnamig. */
const PCB_TEMP = "net.PCB_TEMP"
const PCB_TEMP_RC = "net.PCB_TEMP_RC" // NET-(C13-PAD2): R14.1–C13.2
const HTR_SET = "net.HTR_SET" // NET-(U5-+): R16.1, R17.2, C14.1, U5.3
const HTR_SET_M = "net.HTR_SET_M" // NET-(R17-PAD1): R17.1–R18.2
const HTR_SENSE = "net.HTR_SENSE" // NET-(D8-A): R15.2, R19.1, D8.2, D9.1
const HTR_FB = "net.HTR_FB" // NET-(U5--): R19.2, U5.2, C16.1, C17.1
const HTR_INT = "net.HTR_INT" // NET-(C17-PAD2): C17.2–R20.1
const HTR_OUT = "net.HTR_OUT" // NET-(D8-K): U5.6, R20.2, C16.2, D8.1, D9.3, R21.1
const HTR_GATE = "net.HTR_GATE" // NET-(Q1-G): Q1–Q9.1, R21.2, TP3.1

// --- Heizarray (Rückseite) -------------------------------------------------------------------------
/** KiCad-Y (.pos/IPC) je Strang 1…9 (Strang n: R(22+6(n−1)) … R(27+6(n−1)), Qn). */
const STRING_Y = [-119.1, -124.0, -128.75, -133.5, -138.25, -143.25, -148.0, -152.75, -157.75]
/** KiCad-X der 6 Widerstände eines Strangs (3× V12-Seite, 3× GND-Seite). */
const STRING_X = [69.25, 77.5, 85.75, 98.2, 106.5, 114.75]
/** Einzelne Abweichungen der Original-Lage vom Raster [V4.2 .pos]. */
const POS_OVERRIDE: Record<string, { x?: number; y?: number }> = {
  R31: { x: 98.25 },
  R37: { x: 98.25 },
  R50: { x: 106.45 },
  R67: { x: 98.25 },
  Q1: { y: -118.95 },
}
const Q_X = 92.0
const HEATER_STRINGS = STRING_Y.map((y, i) => {
  const s = i + 1
  // Netzkette: V12 – A – B – C(=Qn.D) | Qn.S(=D) – E – F – GND
  const n = (k: string) => `net.HTR_S${s}_${k}`
  const chain = [net.V12, n("A"), n("B"), n("C"), n("D"), n("E"), n("F"), net.GND]
  const resistors = STRING_X.map((x, k) => {
    const name = `R${22 + 6 * i + k}`
    const o = POS_OVERRIDE[name] ?? {}
    // k = 0…2 hängen zwischen chain[0…3], k = 3…5 zwischen chain[4…7] (Qn liegt zwischen C und D)
    const a = k < 3 ? k : k + 1
    return { name, x: o.x ?? x, y: o.y ?? y, pin1: chain[a], pin2: chain[a + 1] }
  })
  const qName = `Q${s}`
  const q = { name: qName, x: POS_OVERRIDE[qName]?.x ?? Q_X, y: POS_OVERRIDE[qName]?.y ?? y, drain: n("C"), source: n("D") }
  return { s, resistors, q }
})

/** Montagelöcher: nicht in den .pos-Dateien → Lage aus IPC-356 (Pad 1) [V4.2 JLC-IPC]. */
const MOUNTING_HOLES = [
  { name: "H1", x: 125.476, y: -94.107, conn: net.GND },
  { name: "H2", x: 155.956, y: -161.163 },
  { name: "H3", x: 62.3011, y: -159.4002 },
  { name: "H4", x: 62.4992, y: -89.9008 },
] as const

export const HeaterSheet = ({ variant: _variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  <group name="HEATER" pcbX={0} pcbY={0}>
    {/* ---------- Temperatursensor LM45 ---------- */}
    <chip name="U4" manufacturerPartNumber="LM45" footprint="sot23" {...fromKicadPos(87.6, -145.5)} pcbRotation={0}
      pinLabels={{ pin1: "VS", pin2: "VOUT", pin3: "GND" }}
      connections={{ VS: net.VCC_LOGIC, VOUT: PCB_TEMP, GND: net.GND }} />
    <capacitor name="C11" capacitance="10uF" footprint="0805" {...fromKicadPos(85.5, -142.7)} pcbRotation={0}
      connections={{ pin1: net.GND, pin2: net.VCC_LOGIC }} />
    <capacitor name="C12" capacitance="100nF" footprint="0805" {...fromKicadPos(94.1, -142.6)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: net.VCC_LOGIC }} />
    <resistor name="R14" resistance="75" footprint="0805" {...fromKicadPos(87.503, -148.209)} pcbRotation={180}
      connections={{ pin1: PCB_TEMP_RC, pin2: PCB_TEMP }} />
    <capacitor name="C13" capacitance="1uF" footprint="0805" {...fromKicadPos(91.6, -148.0)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: PCB_TEMP_RC }} />
    <testpoint name="TP2" displayName="PCB Temp" footprint={<TestPointLoopFootprint />} {...fromKicadPos(74.676, -113.792)}
      connections={{ pin1: PCB_TEMP }} {...sch("HTR_SENSOR", 0.5, 2.5)} />

    {/* ---------- Sollwert 0,512 V (51 °C) aus V_REF ---------- */}
    <resistor name="R16" resistance="100k" footprint="0805" {...fromKicadPos(96.4, -132.5)} pcbRotation={180}
      connections={{ pin1: HTR_SET, pin2: net.V_REF }} />
    <resistor name="R17" resistance="7.5k" footprint="0805" {...fromKicadPos(96.2, -130.6)} pcbRotation={0}
      connections={{ pin1: HTR_SET_M, pin2: HTR_SET }} />
    <resistor name="R18" resistance="6.8k" footprint="0805" {...fromKicadPos(96.2, -128.6)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: HTR_SET_M }} />
    <capacitor name="C14" capacitance="100nF" footprint="0805" {...fromKicadPos(99.1, -129.6)} pcbRotation={90}
      connections={{ pin1: HTR_SET, pin2: net.GND }} />

    {/* ---------- Regler OPA1641 ---------- */}
    <resistor name="R15" resistance="1k" footprint="0805" {...fromKicadPos(89.154, -150.114)} pcbRotation={0}
      connections={{ pin1: PCB_TEMP, pin2: HTR_SENSE }} />
    <resistor name="R19" resistance="100k" footprint="0805" {...fromKicadPos(92.9, -150.114)} pcbRotation={0}
      connections={{ pin1: HTR_SENSE, pin2: HTR_FB }} />
    <chip name="U5" manufacturerPartNumber="OPA1641" footprint="soic8" {...fromKicadPos(98.8, -150.4)} pcbRotation={0}
      pinLabels={{ pin1: "NULL1", pin2: "IN_N", pin3: "IN_P", pin4: "VN", pin5: "NULL5", pin6: "OUT", pin7: "VP", pin8: "NC" }}
      connections={{ IN_N: HTR_FB, IN_P: HTR_SET, VN: net.GND, OUT: HTR_OUT, VP: net.V12 }} />
    <capacitor name="C16" capacitance="100pF" footprint="0805" {...fromKicadPos(97.7375, -145.161)} pcbRotation={0}
      connections={{ pin1: HTR_FB, pin2: HTR_OUT }} />
    {/* Wert lt. BOM „22uF NPO“ (Schaltplan: 22uF NPO) – unverändert übernommen */}
    <capacitor name="C17" capacitance="22uF" footprint="0805" {...fromKicadPos(99.9, -142.748)} pcbRotation={0}
      connections={{ pin1: HTR_FB, pin2: HTR_INT }} />
    <resistor name="R20" resistance="10M" footprint="0805" {...fromKicadPos(102.0, -145.2)} pcbRotation={0}
      connections={{ pin1: HTR_INT, pin2: HTR_OUT }} />
    <capacitor name="C18" capacitance="100nF" footprint="0805" {...fromKicadPos(99.6, -154.1)} pcbRotation={0}
      connections={{ pin1: net.GND, pin2: net.V12 }} />
    <capacitor name="C20" capacitance="10uF" footprint="0805" {...fromKicadPos(106.2, -150.7)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: net.V12 }} />
    {/* Ausgangsklemme: D8 (1206, Pin1 = K) bzw. D9 (SOT-23: 1 = A, 2 = NC, 3 = K), Bestückungsalternativen */}
    <chip name="D8" manufacturerPartNumber="7V5" footprint="1206" {...fromKicadPos(99.2124, -160.401)} pcbRotation={180}
      pinLabels={{ pin1: "K", pin2: "A" }} connections={{ K: HTR_OUT, A: HTR_SENSE }} />
    <chip name="D9" manufacturerPartNumber="BZX84C6V2" footprint="sot23" {...fromKicadPos(98.6259, -157.4648)} pcbRotation={0}
      pinLabels={{ pin1: "A", pin2: "NC", pin3: "K" }} connections={{ A: HTR_SENSE, K: HTR_OUT }} />
    <resistor name="R21" resistance="10k" footprint="0805" {...fromKicadPos(104.0, -156.5)} pcbRotation={0}
      connections={{ pin1: HTR_OUT, pin2: HTR_GATE }} />
    <testpoint name="TP3" displayName="Heater Reg" footprint={<TestPointLoopFootprint />} {...fromKicadPos(107.442, -161.29)}
      connections={{ pin1: HTR_GATE }} {...sch("HTR_CTRL", 18, 1.5)} />

    {/* ---------- Abblockung V12 am Array ---------- */}
    <capacitor name="C15" capacitance="10nF" footprint="0805" {...fromKicadPos(65.1, -116.1)} pcbRotation={180}
      layer="bottom" connections={{ pin1: net.V12, pin2: net.GND }} />
    {/* CP_Radial_D6.3mm_P2.50mm: KiCad-Ursprung = Pin 1, Rot 90° → Pin 2 bei +2,5 mm in y; Footprint hier mittig → +1,25 mm */}
    <capacitor name="C19" capacitance="100uF" polarized footprint="electrolytic_p2.5mm_id0.8mm_od1.6mm"
      {...fromKicadPos(65.0, -113.933 + 1.25)} pcbRotation={90}
      connections={{ pin1: net.V12, pin2: net.GND }} />

    {/* ---------- Heizarray: 9 Stränge à 6× 68 Ω 2512 + AO3400A, Rückseite ---------- */}
    {HEATER_STRINGS.map(({ s, resistors, q }) => (
      <Fragment key={`str${s}`}>
        {resistors.map((r) => (
          <resistor key={r.name} name={r.name} resistance="68" footprint="2512" {...fromKicadPos(r.x, r.y)}
            pcbRotation={0} layer="bottom" connections={{ pin1: r.pin1, pin2: r.pin2 }} />
        ))}
        <chip name={q.name} manufacturerPartNumber="AO3400A" footprint="sot23" {...fromKicadPos(q.x, q.y)}
          pcbRotation={180} layer="bottom" pinLabels={{ pin1: "G", pin2: "S", pin3: "D" }}
          connections={{ G: HTR_GATE, S: q.source, D: q.drain }} />
      </Fragment>
    ))}

    {/* ---------- Montagelöcher M3 (H1 auf GND, H2–H4 frei) ---------- */}
    {MOUNTING_HOLES.map((h) => (
      <chip key={h.name} name={h.name} footprint={<MountingHoleM3Footprint />} {...fromKicadPos(h.x, h.y)}
        pinLabels={{ pin1: "MH" }} connections={"conn" in h ? { MH: h.conn } : undefined} />
    ))}
  </group>
)
