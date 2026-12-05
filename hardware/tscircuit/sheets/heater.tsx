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
 * Variante "v5" (Phase C, Paket C-PWR – ARCH Rev. B 3d/3e, N9, docs/04_v5_integration.md):
 *  - Lage: alles um V5_SHIFT in die Kammerzone H verschoben (innen x 15–85 / y 33–95). Das Heizarray (R22–R75, Q1–Q9)
 *    bleibt auf der Unterseite (botRot), mittig unter der Kammer; alle übrigen Teile oben (C15 kommt nach oben).
 *  - Heizsperre (N9): Q260 AO3400A zieht HTR_GATE auf GND, solange HTR_INH (Nano D4) high ist.
 *    ENTSCHEIDUNG Vorbelegung von HTR_INH: Pull-up R260 100k nach NANO_5V (5-V-Pin des Nano, nur vorhanden, wenn
 *    der Nano steckt und läuft) + Pull-down R261 1M nach GND.
 *      · Nano steckt, D4 hochohmig (Power-On, Reset, Bootloader): HTR_INH = 5 V · 1M/1,1M ≈ 4,5 V → gesperrt (N9:
 *        Heizung startet gesperrt; Firmware gibt erst nach der Strommessung I12_SENSE frei).
 *      · Kein Nano (oder Nano ohne Versorgung): NANO_5V fehlt, R261 zieht das Gate auf 0 V → Heizung frei
 *        (Betrieb ohne Firmware wie V4.2; ARCH 3b „ohne Firmware ist die Heizung freigegeben“).
 *      · Ein Pull-up auf VCC_LOGIC würde ohne Nano dauerhaft sperren und scheidet deshalb aus.
 *    AO3400A: V_GS(th) ≤ 1,45 V → bei 4,5 V sicher leitend; R21 (10k) begrenzt den OPV-Ausgangsstrom auf ≈ 1,2 mA.
 *  - D8 = BZX84C7V5 SOT-23 (LCSC C22379470, Pin 1 = A, 2 = NC, 3 = K wie Nexperia BZX84), D9 entfällt (04_v5_integration).
 *  - C19 als SMD-Elko 100 µF/35 V (C2836437), Montagelöcher H1–H4 in die Board-Ecken (ARCH 3e).
 *
 * Rotationen: Oberseite = .pos-Rotation, Unterseite = botRot(.pos-Rotation); alle Pad-Lagen am Build gegen die
 * IPC-356-Padkoordinaten geprüft (Abweichung ≤ 0,33 mm, nur Padgrößen-Unterschiede Handsolder ↔ tscircuit).
 */
import { Fragment } from "react"
import { botRot, fromKicadPos, net, type SheetProps } from "../lib/config"
import { MountingHoleM3Footprint, TestPointLoopFootprint } from "../lib/footprints/heater_footprints"
import { ElkoSmdD63Footprint } from "../lib/footprints/cpwr_footprints"

// botRot() (Unterseite: .pos-Rotation + 180°) kommt aus lib/config.ts.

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

// --- Schaltplan (nur Lesbarkeit; ändert die Leiterplatte nicht) ------------------------------------
/** Abschnitte des Sheets; Namen mit Präfix HTR_, damit sie boardweit eindeutig bleiben. */
const SECTIONS = {
  HTR_SENSOR: "Heater: LM45-Sensor",
  HTR_SETPOINT: "Heater: Sollwert 0,512 V (51 °C)",
  HTR_CTRL: "Heater: Regler OPA1641",
  HTR_ARRAY: "Heater: 9 Stränge à 6× 68 Ω + AO3400A (Rückseite)",
  HTR_MECH: "Montagelöcher",
} as const
type SectionName = keyof typeof SECTIONS
const sch = (section: SectionName, schX: number, schY: number, schRotation = 0) => ({
  schSectionName: section,
  schX,
  schY,
  schRotation,
})
/** Schaltplanraster des Arrays: Spalte je Strang, R oben (V12-Seite), Qn Mitte, R unten (GND-Seite). */
const ARRAY_SCH_X0 = 30
const ARRAY_SCH_DX = 3
const ARRAY_SCH_Y = [6.6, 5.4, 4.2, 1.4, 0.2, -1.0]
const ARRAY_SCH_QY = 2.8

// --- Variante v5 ------------------------------------------------------------------------------------
/**
 * Verschiebung V4.2 → V5 (mm). Arraymitte V4.2 ≈ (32,5/26,5) → Kammermitte innen (50/64), ARCH 3e
 * („Heizarray unten zentriert“). Gilt für alle Heater-Teile; grobe Platzierung, Feinlayout in Phase D.
 */
const V5_SHIFT = { x: 17.5, y: 37.5 } as const
/** Heizsperre (v5): globales Netz HTR_INH (Nano D4) und 5-V-Pin des Nano (NANO_5V, neu – siehe Kopfkommentar). */
const HTR_INH = net.HTR_INH
const NANO_5V = "net.NANO_5V"
/** Montagelöcher v5 (ARCH 3e, Ecken). H1 bleibt auf GND. */
const MOUNTING_HOLES_V5 = [
  { name: "H1", x: 4, y: 4, conn: net.GND },
  { name: "H2", x: 181, y: 4 },
  { name: "H3", x: 4, y: 106 },
  { name: "H4", x: 181, y: 106 },
] as const

export const HeaterSheet = ({ variant }: SheetProps) => {
  const v5 = variant === "v5"
  /** KiCad-.pos-Koordinate → Boardkoordinate; in v5 zusätzlich um V5_SHIFT in die Kammerzone verschoben. */
  const pos = (x: number, y: number) => {
    const p = fromKicadPos(x, y)
    return v5 ? { pcbX: Math.round((p.pcbX + V5_SHIFT.x) * 1e4) / 1e4, pcbY: Math.round((p.pcbY + V5_SHIFT.y) * 1e4) / 1e4 } : p
  }
  /**
   * v5: LCSC-Nummer aus production/jlcpcb/parts_selection.csv; hand = Handbestückung (Heizarray Unterseite, R4.1/R3.2)
   * → doNotPlace. In v42 leer, damit die Rekonstruktion unverändert bleibt.
   */
  const lcsc = (c: string, hand = false) =>
    v5 ? { supplierPartNumbers: { jlcpcb: [c] }, ...(hand ? { doNotPlace: true } : {}) } : {}
  return (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  <group name="HEATER" pcbX={0} pcbY={0}>
    {Object.entries(SECTIONS).map(([name, displayName]) => (
      <Fragment key={name}>
        <schematicsection name={name} displayName={displayName} />
      </Fragment>
    ))}

    {/* ---------- Temperatursensor LM45 ---------- */}
    <chip name="U4" {...lcsc("C129975")} manufacturerPartNumber="LM45" footprint="sot23" {...pos(87.6, -145.5)} pcbRotation={0}
      pinLabels={{ pin1: "VS", pin2: "VOUT", pin3: "GND" }}
      connections={{ VS: net.VCC_LOGIC, VOUT: PCB_TEMP, GND: net.GND }} {...sch("HTR_SENSOR", 0, 0)} />
    <capacitor name="C11" {...lcsc("C15850")} capacitance="10uF" footprint="0805" {...pos(85.5, -142.7)} pcbRotation={0}
      connections={{ pin1: net.GND, pin2: net.VCC_LOGIC }} {...sch("HTR_SENSOR", -3.5, 0, 90)} />
    <capacitor name="C12" {...lcsc("C49678")} capacitance="100nF" footprint="0805" {...pos(94.1, -142.6)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: net.VCC_LOGIC }} {...sch("HTR_SENSOR", -2.3, 0, 90)} />
    <resistor name="R14" {...lcsc("C4275")} resistance="75" footprint={v5 ? "0603" : "0805"} {...pos(87.503, -148.209)} pcbRotation={180}
      connections={{ pin1: PCB_TEMP_RC, pin2: PCB_TEMP }} {...sch("HTR_SENSOR", 2.5, -1.5, 90)} />
    <capacitor name="C13" {...lcsc("C28323")} capacitance="1uF" footprint="0805" {...pos(91.6, -148.0)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: PCB_TEMP_RC }} {...sch("HTR_SENSOR", 2.5, -3.2, 90)} />
    <testpoint name="TP2" displayName="PCB Temp" footprint={<TestPointLoopFootprint />} {...pos(74.676, -113.792)}
      connections={{ pin1: PCB_TEMP }} {...sch("HTR_SENSOR", 2.5, 1.5)} />
    <resistor name="R15" {...lcsc("C17513")} resistance="1k" footprint="0805" {...pos(89.154, -150.114)} pcbRotation={0}
      connections={{ pin1: PCB_TEMP, pin2: HTR_SENSE }} {...sch("HTR_SENSOR", 4.5, 0)} />

    {/* ---------- Sollwert 0,512 V (51 °C) aus V_REF ---------- */}
    <resistor name="R16" {...lcsc("C149504")} resistance="100k" footprint="0805" {...pos(96.4, -132.5)} pcbRotation={180}
      connections={{ pin1: HTR_SET, pin2: net.V_REF }} {...sch("HTR_SETPOINT", 9, 4, 90)} />
    <resistor name="R17" {...lcsc("C17807")} resistance="7.5k" footprint="0805" {...pos(96.2, -130.6)} pcbRotation={0}
      connections={{ pin1: HTR_SET_M, pin2: HTR_SET }} {...sch("HTR_SETPOINT", 9, 1.6, 270)} />
    <resistor name="R18" {...lcsc("C17772")} resistance="6.8k" footprint="0805" {...pos(96.2, -128.6)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: HTR_SET_M }} {...sch("HTR_SETPOINT", 9, 0, 90)} />
    <capacitor name="C14" {...lcsc("C49678")} capacitance="100nF" footprint="0805" {...pos(99.1, -129.6)} pcbRotation={90}
      connections={{ pin1: HTR_SET, pin2: net.GND }} {...sch("HTR_SETPOINT", 10.5, 1.6, 270)} />

    {/* ---------- Regler OPA1641 ----------
        <chip> statt <opamp>: <opamp> kennt nur 5 Pins (pin1 = +IN …), SOIC-8-Pinbelegung des OPA1641 wäre falsch. */}
    <resistor name="R19" {...lcsc("C149504")} resistance="100k" footprint="0805" {...pos(92.9, -150.114)} pcbRotation={0}
      connections={{ pin1: HTR_SENSE, pin2: HTR_FB }} {...sch("HTR_CTRL", 13.5, -0.5)} />
    <chip name="U5" {...lcsc("C2057597")} manufacturerPartNumber="OPA1641" footprint="soic8" {...pos(98.8, -150.4)} pcbRotation={0}
      pinLabels={{ pin1: "NULL1", pin2: "IN_N", pin3: "IN_P", pin4: "VN", pin5: "NULL5", pin6: "OUT", pin7: "VP", pin8: "NC" }}
      schPinArrangement={{
        leftSide: { pins: ["IN_P", "IN_N"], direction: "top-to-bottom" },
        rightSide: { pins: ["OUT"], direction: "top-to-bottom" },
        topSide: { pins: ["VP", "NC"], direction: "left-to-right" },
        bottomSide: { pins: ["VN", "NULL1", "NULL5"], direction: "left-to-right" },
      }}
      connections={{ IN_N: HTR_FB, IN_P: HTR_SET, VN: net.GND, OUT: HTR_OUT, VP: net.V12 }} {...sch("HTR_CTRL", 17, 0)} />
    <capacitor name="C16" {...lcsc("C1790")} capacitance="100pF" footprint="0805" {...pos(97.7375, -145.161)} pcbRotation={0}
      connections={{ pin1: HTR_FB, pin2: HTR_OUT }} schOrientation="vertical" {...sch("HTR_CTRL", 17, -3.5)} />
    {/* Wert lt. BOM „22uF NPO“ – unverändert übernommen */}
    <capacitor name="C17" {...lcsc("C45783")} capacitance="22uF" footprint="0805" {...pos(99.9, -142.748)} pcbRotation={0}
      connections={{ pin1: HTR_FB, pin2: HTR_INT }} {...sch("HTR_CTRL", 16, -5)} />
    <resistor name="R20" {...lcsc("C26108")} resistance="10M" footprint="0805" {...pos(102.0, -145.2)} pcbRotation={0}
      connections={{ pin1: HTR_INT, pin2: HTR_OUT }} {...sch("HTR_CTRL", 18, -5)} />
    <capacitor name="C18" {...lcsc("C49678")} capacitance="100nF" footprint="0805" {...pos(99.6, -154.1)} pcbRotation={0}
      connections={{ pin1: net.GND, pin2: net.V12 }} {...sch("HTR_CTRL", 13.5, 3, 90)} />
    <capacitor name="C20" {...lcsc("C15850")} capacitance="10uF" footprint="0805" {...pos(106.2, -150.7)} pcbRotation={180}
      connections={{ pin1: net.GND, pin2: net.V12 }} {...sch("HTR_CTRL", 14.7, 3, 90)} />
    {/* Ausgangsklemme: D8 (1206, Pin 1 = K) bzw. D9 (SOT-23: 1 = A, 2 = NC, 3 = K), Bestückungsalternativen.
        <chip> statt <diode>: bei <diode> ist pin1 die Anode, im Original-Footprint die Kathode. */}
    {!v5 && (
      <chip name="D8" manufacturerPartNumber="7V5" footprint="1206" {...pos(99.2124, -160.401)} pcbRotation={180}
        pinLabels={{ pin1: "K", pin2: "A" }} connections={{ K: HTR_OUT, A: HTR_SENSE }} {...sch("HTR_CTRL", 17, -7)} />
    )}
    {!v5 && (
      <chip name="D9" manufacturerPartNumber="BZX84C6V2" footprint="sot23" {...pos(98.6259, -157.4648)} pcbRotation={0}
        pinLabels={{ pin1: "A", pin2: "NC", pin3: "K" }} connections={{ A: HTR_SENSE, K: HTR_OUT }} {...sch("HTR_CTRL", 17, -9)} />
    )}
    {/* v5: nur D8 als BZX84C7V5 SOT-23 auf dem Platz des V4.2-D9; D9 entfällt (04_v5_integration, K5) */}
    {v5 && (
      <chip name="D8" manufacturerPartNumber="BZX84C7V5" footprint="sot23" {...pos(98.6259, -157.4648)} pcbRotation={0}
        supplierPartNumbers={{ jlcpcb: ["C22379470"] }}
        pinLabels={{ pin1: "A", pin2: "NC", pin3: "K" }} noConnect={["NC"]} connections={{ A: HTR_SENSE, K: HTR_OUT }}
        {...sch("HTR_CTRL", 17, -7)} />
    )}
    <resistor name="R21" {...lcsc("C17414")} resistance="10k" footprint="0805" {...pos(104.0, -156.5)} pcbRotation={0}
      connections={{ pin1: HTR_OUT, pin2: HTR_GATE }} {...sch("HTR_CTRL", 21, 0)} />
    <testpoint name="TP3" displayName="Heater Reg" footprint={<TestPointLoopFootprint />} {...pos(107.442, -161.29)}
      connections={{ pin1: HTR_GATE }} {...sch("HTR_CTRL", 22.5, 1.5)} />

    {/* ---------- v5: Heizsperre Q_INH (N9, ARCH 3b/3c) – Entscheidung Pull-up/Pull-down siehe Kopfkommentar ---------- */}
    {v5 && (
      <>
        <chip name="Q260" manufacturerPartNumber="AO3400A" footprint="sot23" pcbX={68.5} pcbY={45} pcbRotation={0}
          supplierPartNumbers={{ jlcpcb: ["C20917"] }} pinLabels={{ pin1: "G", pin2: "S", pin3: "D" }}
          schPinArrangement={{
            leftSide: { pins: ["G"], direction: "top-to-bottom" },
            topSide: { pins: ["D"], direction: "left-to-right" },
            bottomSide: { pins: ["S"], direction: "left-to-right" },
          }}
          schHeight={0.6}
          connections={{ G: HTR_INH, S: net.GND, D: HTR_GATE }} {...sch("HTR_CTRL", 24, -2.5)} />
        <resistor name="R260" resistance="100k" footprint="0805" pcbX={68.5} pcbY={48.5} pcbRotation={0}
          supplierPartNumbers={{ jlcpcb: ["C149504"] }}
          connections={{ pin1: NANO_5V, pin2: HTR_INH }} {...sch("HTR_CTRL", 21.5, -1.5, 270)} />
        <resistor name="R261" resistance="1M" footprint="0805" pcbX={72} pcbY={45} pcbRotation={90}
          supplierPartNumbers={{ jlcpcb: ["C17514"] }}
          connections={{ pin1: HTR_INH, pin2: net.GND }} {...sch("HTR_CTRL", 21.5, -4.5, 270)} />
      </>
    )}

    {/* ---------- Abblockung V12 am Array ---------- */}
    {/* v5: C15 nach oben (ARCH 3e: unten nur das Heizarray) */}
    <capacitor name="C15" {...lcsc("C1710")} capacitance="10nF" footprint="0805" {...(v5 ? { pcbX: 26.5, pcbY: 86.3 } : pos(65.1, -116.1))} pcbRotation={v5 ? 180 : botRot(180)}
      layer={v5 ? "top" : "bottom"} connections={{ pin1: net.V12, pin2: net.GND }} {...sch("HTR_CTRL", 15.9, 3, 270)} />
    {/* CP_Radial_D6.3mm_P2.50mm: KiCad-Ursprung = Pin 1, Rot 90° → Pin 2 bei +2,5 mm in y; Footprint hier mittig → +1,25 mm */}
    {v5 ? (
      <capacitor name="C19" capacitance="100uF" polarized footprint={<ElkoSmdD63Footprint />}
        {...pos(65.0, -113.933 + 1.25)} pcbRotation={90} supplierPartNumbers={{ jlcpcb: ["C2836437"] }}
        connections={{ pin1: net.V12, pin2: net.GND }} {...sch("HTR_CTRL", 17.1, 3, 270)} />
    ) : (
      <capacitor name="C19" capacitance="100uF" polarized footprint="electrolytic_p2.5mm_id0.8mm_od1.6mm"
        {...pos(65.0, -113.933 + 1.25)} pcbRotation={90}
        connections={{ pin1: net.V12, pin2: net.GND }} {...sch("HTR_CTRL", 17.1, 3, 270)} />
    )}

    {/* ---------- Heizarray: 9 Stränge à 6× 68 Ω 2512 + AO3400A, Rückseite ----------
        Qn als <chip>: <mosfet> legt pin1 = Drain fest, AO3400A (SOT-23) hat 1 = G, 2 = S, 3 = D. */}
    {HEATER_STRINGS.map(({ s, resistors, q }) => (
      <Fragment key={`str${s}`}>
        {resistors.map((r, k) => (
          <resistor key={r.name} name={r.name} {...lcsc("C25492", true)} resistance="68" footprint="2512" {...pos(r.x, r.y)}
            pcbRotation={botRot(0)} layer="bottom" connections={{ pin1: r.pin1, pin2: r.pin2 }}
            {...sch("HTR_ARRAY", ARRAY_SCH_X0 + ARRAY_SCH_DX * (s - 1), ARRAY_SCH_Y[k], 270)} />
        ))}
        <chip name={q.name} {...lcsc("C20917", true)} manufacturerPartNumber="AO3400A" footprint="sot23" {...pos(q.x, q.y)}
          pcbRotation={botRot(180)} layer="bottom" pinLabels={{ pin1: "G", pin2: "S", pin3: "D" }}
          schPinArrangement={{
            leftSide: { pins: ["G"], direction: "top-to-bottom" },
            topSide: { pins: ["D"], direction: "left-to-right" },
            bottomSide: { pins: ["S"], direction: "left-to-right" },
          }}
          schHeight={0.6}
          connections={{ G: HTR_GATE, S: q.source, D: q.drain }}
          {...sch("HTR_ARRAY", ARRAY_SCH_X0 + ARRAY_SCH_DX * (s - 1), ARRAY_SCH_QY)} />
      </Fragment>
    ))}

    {/* ---------- Montagelöcher M3 (H1 auf GND, H2–H4 frei) ----------
        <chip> statt <hole>: <hole> ist unplattiert und hat keinen Ref/Pin für den IPC-Diff (README Punkt 12). */}
    {(v5 ? MOUNTING_HOLES_V5 : MOUNTING_HOLES).map((h, i) => (
      <Fragment key={h.name}>
        <chip name={h.name} footprint={<MountingHoleM3Footprint />} {...(v5 ? { pcbX: h.x, pcbY: h.y } : fromKicadPos(h.x, h.y))}
          pinLabels={{ pin1: "MH" }} connections={"conn" in h ? { MH: h.conn } : undefined}
          {...sch("HTR_MECH", -4 + 2.5 * i, -9)} />
      </Fragment>
    ))}
  </group>
  )
}
