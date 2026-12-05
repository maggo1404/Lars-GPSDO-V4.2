/**
 * Sheet CONTROLLER – Nano, 74HC390, 74HC4046, NEO, TIC, Temperatur (AP-11)
 *
 * Quelle: Controller.png (Sheet /Controller/), Topologie maßgeblich aus
 * hardware/reference/v4_2_netlist_jlc.json, Werte/Footprints/Lage aus hardware/reference/v4_2_parts.json.
 * 41 Bauteile: A1, U12, U13, U14, D7, FB6, FB7, J2, J5–J10, R1, R2, R83–R90, R92, R94, C1–C3, C36–C47.
 *
 * Konventionen (docs/02_system_architecture.md, Abschnitt 4):
 *  - Ref-Designatoren V4.2 unverändert.
 *  - Netznamen = V5-Namen aus der Netztabelle (Arch. §2); sheetübergreifend: GND, V8, VCC_LOGIC, VCC_NEO,
 *    CLK10M (OCXO-Sheet), DAC_DIN/DAC_SCLK/DAC_SYNC (DAC-Sheet), PCB_TEMP (Heater-Sheet).
 *  - Unbeschaltete Pins (IPC-Einpin-Netze, z. B. A1 +5V/AREF/3V3/D2…, U12B-Ausgänge, U13 PC1/PC2/VCO…) bleiben offen.
 *
 * Platzierung: fromKicadPos() auf die V4.2-Koordinate. tscircuit-Footprints sind auf die Padmitte zentriert,
 * KiCad-Footprints von Stiftleisten, Nano und Radial-Elko haben den Ursprung an Pin 1. Für diese Teile (und die
 * asymmetrischen SOT-23) ist deshalb die Padmitte aus der IPC als Position eingetragen und die Rotation so gewählt,
 * dass jedes Pad auf der IPC-Padposition liegt (geprüft, Abweichung ≤ 0,33 mm = nur Padgeometrie SOIC/SOT).
 * Unterseite: tscircuit spiegelt in x; 0805 „KiCad 180°, bottom“ entspricht daher pcbRotation 0.
 *
 * Variante v5 (AP-24, Paket C-IO; docs/04_v5_integration.md, Arch. Rev. B §2/§3c/§3e):
 *  - Nano-Pins neu: D2 → V12_OK, D4 → HTR_INH, A6 → I12_SENSE (Quellen in usbpd/heater/power, andere Pakete),
 *    A4/A5 → I2C_SDA/I2C_SCL (J205 J_I2C im Sheet PANEL_IO). D3, D6, D11, A7 bleiben frei.
 *  - J9 (Lock-LED) entfällt, wird Teil von J204 J_LED (PANEL_IO); LED_LOCK_A geht dorthin. R83 10k → 1k5, Oberseite.
 *  - Footprints laut parts_selection: R1/R2/R88/R89 75R → 0603 (C4275), FB6/FB7 → 0805 600 Ω (C1017, K2).
 *    C42 bleibt vorerst Radial-THT (SMD-Elko-Footprint 6,3 × 7,7 fehlt, TBD).
 *  - J2 bleibt als DNP-Footprint (Arch. §3a, CLK10M/PPS/GND).
 *  - Grobe Platzierung nach Zonenplan (Arch. §3e), alles oben: Zone D (Nano liegend, USB zur linken Kante, J8, J10,
 *    R83/R84/R85 + Analog-RC unter dem Modul), Zone H (74HC390/4046, TIC), Zone O (U14 unter dem MV89A),
 *    Zone IO (J5 LM35 + Versorgung), Zone P (J6 NEO aufrecht an der Rückkante, J7). Feinlayout Phase D.
 */
import { Fragment } from "react"
import { fromKicadPos, type SheetProps } from "../lib/config"
import { NanoSocketFootprint } from "../lib/footprints/controller_nano"

type Side = { bottom?: boolean }
/** KiCad/IPC-Koordinate (x, y wie .pos/IPC: y negativ) → Board-Props */
const atK = (x: number, y: number, rot: number, s: Side = {}) => ({
  ...fromKicadPos(x, y),
  pcbRotation: rot,
  ...(s.bottom ? { layer: "bottom" as const } : {}),
})

/**
 * Netze → Pins (REF.pinN). Kommentar = IPC-Rohname V4.2.
 * Alle Verbindungen laufen über benannte Netze; lokale Netze tragen Präfixe aus der Netztabelle (TIC_, CLK…, OCXO_TEMP…).
 */
const NETS: Record<string, string[]> = {
  // --- global (sheetübergreifend) ---
  GND: [
    "A1.pin4", "A1.pin29", "U12.pin2", "U12.pin8", "U12.pin12", "U12.pin14", "U12.pin15", "U13.pin8", "U14.pin3",
    "J2.pin3", "J5.pin3", "J6.pin2", "J8.pin3", "J9.pin2", "R2.pin1", "R89.pin1",
    "C2.pin2", "C3.pin2", "C36.pin2", "C37.pin2", "C38.pin2", "C39.pin2", "C40.pin2", "C41.pin2", "C42.pin2",
    "C43.pin2", "C44.pin2", "C46.pin2", "C47.pin2",
  ],
  V8: ["A1.pin30", "C42.pin1"], // +8V (U7-Ausgang, Power-Sheet)
  VCC_LOGIC: ["FB6.pin1", "FB7.pin1", "J7.pin1", "R90.pin1", "R94.pin1"], // VCC?LOGIC
  VCC_NEO: ["J6.pin1"], // VCC?NEO
  CLK10M: ["U12.pin1", "J2.pin2"], // 10MHZ (Quelle OCXO-Sheet: C35/R81/R82)
  DAC_SCLK: ["A1.pin10"], // CLK  (D7 → R96 → U15.6, DAC-Sheet)
  DAC_DIN: ["A1.pin12"], // MISO (D9 → R95 → U15.7, DAC-Sheet)
  DAC_SYNC: ["A1.pin15"], // SS   (D12 → U15.5, DAC-Sheet)
  PCB_TEMP: ["A1.pin20"], // PCB?TEMP (U4/R14/R15/TP2, Heater-Sheet)
  // --- Teiler / PLL ---
  VCC_390: ["FB7.pin2", "U12.pin16", "C39.pin1", "C40.pin1", "C41.pin1"], // NET-(U12C-VCC)
  VCC_4046: ["FB6.pin2", "U13.pin5", "U13.pin16", "C36.pin1", "C37.pin1", "C38.pin1"], // 4046?VCC
  CLK5M: ["U12.pin3", "R92.pin2", "R84.pin2"], // CONTROLLER/5MHZ
  U390_CP1: ["U12.pin4", "R92.pin1"], // -(U12A-~{CP1})
  CLK1M: ["U12.pin7", "U13.pin3"], // CONTROLLER/1MHZ
  CLK5M_T1: ["A1.pin8", "R84.pin1"], // NET-(A1-D5)
  PPS: ["J6.pin5", "R85.pin2", "U13.pin14", "J2.pin1"], // 1PPS
  PPS_ICP: ["A1.pin11", "R85.pin1"], // NET-(A1-D8)
  // --- TIC ---
  TIC_PC3: ["U13.pin15", "D7.pin1"], // CONTROLLER/TIC
  TIC_D7: ["D7.pin3", "R86.pin1"], // NET-(D7-PAD3)
  TIC_ADC: ["A1.pin19", "C43.pin1", "R86.pin2", "R87.pin2"], // NET-(A1-A0)
  TIC_DISCH: ["A1.pin13", "R87.pin1"], // NET-(A1-D10)
  // --- Nano-Peripherie ---
  LOCK_DRV: ["A1.pin16", "R83.pin2"], // NET-(A1-D13)
  LED_LOCK_A: ["R83.pin1", "J9.pin1"], // NET-(J9-PIN_1)
  NANO_TX: ["A1.pin1", "J8.pin1"], // NANO?TX
  NANO_RX: ["A1.pin2", "J8.pin2"], // NANO?RX
  NEO_TX: ["J6.pin3", "J7.pin2"], // NEO?TX
  NEO_RX: ["J6.pin4", "J7.pin3"], // NEO?RX
  NANO_RESET: ["A1.pin3", "J10.pin1"], // RESET
  RESET_C: ["J10.pin2", "C44.pin1"], // ET-(J10-PIN_2)
  // --- OCXO-Temperatur (U14 LM45 unter dem OCXO) ---
  VS_U14: ["R90.pin2", "U14.pin1", "C46.pin1", "C47.pin1"], // NET-(U14-+VS)
  OCXO_TEMP: ["U14.pin2", "R88.pin1", "C45.pin1"], // NET-(U14-VOUT)
  OCXO_TEMP_RC: ["C45.pin2", "R89.pin2"], // NET-(C45-PAD2)
  OCXO_TEMP_ADC: ["R88.pin2", "A1.pin21"], // NET-(A1-A2)
  // --- Raumtemperatur (LM35DT extern an J5) ---
  ROOM_TEMP: ["A1.pin22", "R1.pin1"], // ROOM?TEMP
  ROOM_TEMP_VS: ["R94.pin2", "J5.pin1", "C2.pin1", "C3.pin1"], // NET-(J5-PIN_1)
  ROOM_TEMP_OUT: ["J5.pin2", "R1.pin2", "C1.pin1"], // NET-(J5-PIN_2)
  ROOM_TEMP_RC: ["C1.pin2", "R2.pin2"], // NET-(C1-PAD2)
}

/** V5: J9 entfällt (→ J204 im PANEL_IO-Sheet), neue Nano-Pins (04_v5_integration „Nano-Pinbelegung V5“). */
const NETS_V5: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(NETS).map(([n, pins]) => [n, pins.filter((p) => !p.startsWith("J9."))])),
  V12_OK: ["A1.pin5"], // D2 ← Teiler 100k/68k (usbpd.tsx)
  HTR_INH: ["A1.pin7"], // D4 → Q_INH (heater.tsx)
  I12_SENSE: ["A1.pin25"], // A6 ← INA180 + RC (power/usbpd, N9)
  I2C_SDA: ["A1.pin23"], // A4 → J205
  I2C_SCL: ["A1.pin24"], // A5 → J205
  // +5V des Nano (A1.27). V4.2: unbeschaltet, IPC-Einpin-Netz '+5C' (v4_2_netlist_jlc.json). V5: speist den
  // HTR_INH-Pull-up R260 (heater.tsx) → Heizung gesperrt nur, wenn ein Nano steckt und läuft (N9, C-PWR).
  NANO_5V: ["A1.pin27"],
}

/** V5-Grobplatzierung [x, y, Rotation] in Boardkoordinaten (Ursprung vorne links), alles Oberseite. */
const V5_PLACE: Record<string, [number, number, number]> = {
  // Zone D – Nano liegend, Mitte (24/12,5), 270° → USB-Ende (Pins 15/16, D12/D13) zeigt zur linken Kante (x ≈ 1 mm)
  A1: [24, 12.5, 270],
  R2: [11, 12.5, 90], C1: [14, 12.5, 90], R84: [17, 12.5, 90], R85: [20, 12.5, 90], R83: [23, 12.5, 90],
  R1: [26, 12.5, 90], R88: [29, 12.5, 90], C45: [32, 12.5, 90], R89: [35, 12.5, 90],
  C42: [49, 7, 0], C44: [49, 13, 0], J10: [49, 18, 0], J8: [62, 6, 0], J2: [62, 18, 0],
  // Zone H – Regelkern (vorderer rechter Kammerbereich, nahe CLK10M-Eintritt von Zone O)
  U13: [72, 42, 0], C36: [68, 50, 90], C37: [71, 50, 90], C38: [74, 50, 90], FB6: [69, 35, 0],
  U12: [82, 42, 0], C39: [78, 50, 90], C40: [81, 50, 90], C41: [84, 50, 90], FB7: [83, 35, 0], R92: [78, 35, 0],
  D7: [60, 42, 0], C43: [60, 37, 0], R86: [60, 47, 90], R87: [57, 47, 90],
  // Zone O – U14 unter dem MV89A (Mitte 140/60), Versorgung daneben
  U14: [140, 60, 0], R90: [135, 56, 90], C46: [145, 56, 90], C47: [145, 64, 90],
  // Zone IO – J5 (LM35 extern) mit Versorgung
  J5: [178, 22, 0], R94: [171, 22, 90], C2: [171, 17, 90], C3: [174, 17, 90],
  // Zone P – NEO aufrecht an der Rückkante, J7 daneben
  J6: [128, 104, 0], J7: [140, 104, 0],
}

/** LCSC laut production/jlcpcb/parts_selection.csv (nur v5). */
const V5_LCSC: Record<string, string> = {
  A1: "C2932676", J6: "C541852", J2: "C2337", J5: "C2337", J7: "C2337", J8: "C2337", J10: "C2337",
  U12: "C5440882", U13: "C6542", U14: "C129975", D7: "C37704", FB6: "C1017", FB7: "C1017",
  R1: "C4275", R2: "C4275", R88: "C4275", R89: "C4275", R83: "C4310", R84: "C17408", R85: "C17408", R92: "C17408",
  R86: "C17614", R87: "C17513", R90: "C17415", R94: "C17415",
  C1: "C28323", C45: "C28323", C2: "C49678", C37: "C49678", C40: "C49678", C46: "C49678",
  C3: "C15850", C36: "C15850", C39: "C15850", C44: "C15850", C47: "C15850",
  C38: "C46653", C41: "C46653", C43: "C46653",
}

/** V5-Footprintwechsel (parts_selection: 75R nur in 0603 basic; K2 Ferrite 0805). */
const V5_FOOTPRINT: Record<string, string> = { R1: "0603", R2: "0603", R88: "0603", R89: "0603", FB6: "0805", FB7: "0805" }

const NANO_PINS = {
  pin1: "D1_TX", pin2: "D0_RX", pin3: "RESET", pin4: "GND", pin5: "D2", pin6: "D3", pin7: "D4", pin8: "D5",
  pin9: "D6", pin10: "D7", pin11: "D8", pin12: "D9", pin13: "D10", pin14: "D11", pin15: "D12", pin16: "D13",
  pin17: "V3V3", pin18: "AREF", pin19: "A0", pin20: "A1", pin21: "A2", pin22: "A3", pin23: "A4", pin24: "A5",
  pin25: "A6", pin26: "A7", pin27: "V5", pin28: "RESET2", pin29: "GND2", pin30: "VIN",
} as const
const HC390_PINS = {
  pin1: "CP0_1", pin2: "MR_1", pin3: "Q0_1", pin4: "CP1_1", pin5: "Q1_1", pin6: "Q2_1", pin7: "Q3_1", pin8: "GND",
  pin9: "Q3_2", pin10: "Q2_2", pin11: "Q1_2", pin12: "CP1_2", pin13: "Q0_2", pin14: "MR_2", pin15: "CP0_2", pin16: "VCC",
} as const
const HC4046_PINS = {
  pin1: "PCP_OUT", pin2: "PC1_OUT", pin3: "COMP_IN", pin4: "VCO_OUT", pin5: "INH", pin6: "C1A", pin7: "C1B", pin8: "GND",
  pin9: "VCO_IN", pin10: "SF_OUT", pin11: "R1", pin12: "R2", pin13: "PC2_OUT", pin14: "SIG_IN", pin15: "PC3_OUT", pin16: "VCC",
} as const

export const ControllerSheet = ({ variant }: SheetProps) => {
  const v5 = variant === "v5"
  /** Platzierung: v42 = V4.2-Lage (unverändert), v5 = Zonenplan + LCSC */
  const at = (ref: string, v42: ReturnType<typeof atK>) => {
    if (!v5) return v42
    const [x, y, r] = V5_PLACE[ref]
    const c = V5_LCSC[ref]
    return { pcbX: x, pcbY: y, pcbRotation: r, ...(c ? { supplierPartNumbers: { jlcpcb: [c] } } : {}) }
  }
  const fp = (ref: string, v42: string) => (v5 && V5_FOOTPRINT[ref]) || v42
  const nets = v5 ? NETS_V5 : NETS
  return (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  <group name="CONTROLLER" pcbX={0} pcbY={0}>
    <schematicsection name="CTRL_MCU" displayName="Controller: Arduino Nano" />
    <schematicsection name="CTRL_DIV" displayName="Controller: 74HC390 Teiler" />
    <schematicsection name="CTRL_PLL" displayName="Controller: 74HC4046 / TIC" />
    <schematicsection name="CTRL_IO" displayName="Controller: NEO / Stiftleisten" />
    <schematicsection name="CTRL_TEMP" displayName="Controller: Temperatursensoren" />

    {/* ---------------- Nano ---------------- */}
    {/* Arduino Nano v3.x, gesteckt (2 × 15-pol. Buchsenleiste, Reihenabstand 15,24 mm, lib/footprints/controller_nano.tsx), Pinnummern wie KiCad Arduino_Nano */}
    <chip name="A1" manufacturerPartNumber="Arduino_Nano_v3.x" footprint={<NanoSocketFootprint />} pinLabels={NANO_PINS}
      {...at("A1", atK(86.106, -97.81, 270))} schSectionName="CTRL_MCU" schX={0} schY={0} />
    <capacitor name="C42" capacitance="100uF" polarized footprint="electrolytic_p2.5mm_d6.3mm"
      {...at("C42", atK(103.886, -110.47, 270))} schSectionName="CTRL_MCU" schX={-3} schY={4} schRotation={270} />
    <resistor name="R84" resistance="100" footprint="0805" {...at("R84", atK(91.1, -94.4, 270))}
      schSectionName="CTRL_MCU" schX={-4} schY={1} />
    <resistor name="R85" resistance="100" footprint="0805" {...at("R85", atK(91.2, -97.9, 0))}
      schSectionName="CTRL_MCU" schX={-4} schY={0} />
    <resistor name="R83" resistance={v5 ? "1.5k" : "10k"} footprint="0805" {...at("R83", atK(69.3166, -108.6866, 0, { bottom: true }))}
      schSectionName="CTRL_MCU" schX={-4} schY={-2} />
    <resistor name="R86" resistance="3.9k" footprint="0805" {...at("R86", atK(83.693, -119.126, 180))}
      schSectionName="CTRL_MCU" schX={4} schY={2} schRotation={270} />
    <resistor name="R87" resistance="1k" footprint="0805" {...at("R87", atK(79.248, -114.8, 270))}
      schSectionName="CTRL_MCU" schX={5} schY={0} schRotation={90} />
    <capacitor name="C43" capacitance="1nF" footprint="0805" {...at("C43", atK(79.375, -119.126, 180))}
      schSectionName="CTRL_MCU" schX={4} schY={-1} schRotation={270} />
    <pinheader name="J10" pinCount={2} pitch="2.54mm" footprint="pinrow2" {...at("J10", atK(113.03, -90.429, 90))}
      schSectionName="CTRL_MCU" schX={3} schY={-4} />
    <capacitor name="C44" capacitance="10uF" footprint="0805" {...at("C44", atK(102.3, -86.614, 180))}
      schSectionName="CTRL_MCU" schX={5} schY={-5} schRotation={270} />

    {/* ---------------- 74HC390 ---------------- */}
    <chip name="U12" manufacturerPartNumber="74HC390" footprint="soic16" pinLabels={HC390_PINS}
      {...at("U12", atK(111.8, -133.9, 90))} schSectionName="CTRL_DIV" schX={-11.5} schY={6} />
    <resistor name="R92" resistance="100" footprint="0805" {...at("R92", atK(110.49, -138.811, 180))}
      schSectionName="CTRL_DIV" schX={-12} schY={3} />
    <chip name="FB7" manufacturerPartNumber={v5 ? "GZ2012D601TF 600R@100MHz 0805" : "Ferrite 1k@100MHz 0603"} footprint={fp("FB7", "0603")}
      pinLabels={{ pin1: "pin1", pin2: "pin2" }} {...at("FB7", atK(110.617, -129.286, 180))}
      schSectionName="CTRL_DIV" schX={-15} schY={9} />
    <capacitor name="C39" capacitance="10uF" footprint="0805" {...at("C39", atK(104.6, -129.3, 180))}
      schSectionName="CTRL_DIV" schX={-16.5} schY={7} schRotation={270} />
    <capacitor name="C40" capacitance="100nF" footprint="0805" {...at("C40", atK(104.4, -131.8, 180))}
      schSectionName="CTRL_DIV" schX={-15.5} schY={7} schRotation={270} />
    <capacitor name="C41" capacitance="1nF" footprint="0805" {...at("C41", atK(104.6, -127.2, 180))}
      schSectionName="CTRL_DIV" schX={-14.5} schY={7} schRotation={270} />

    {/* ---------------- 74HC4046 + TIC-Diode ---------------- */}
    <chip name="U13" manufacturerPartNumber="74HC4046" footprint="soic16" pinLabels={HC4046_PINS}
      {...at("U13", atK(111.7, -123.1, 90))} schSectionName="CTRL_PLL" schX={-4} schY={9} />
    <chip name="FB6" manufacturerPartNumber={v5 ? "GZ2012D601TF 600R@100MHz 0805" : "Ferrite 1k@100MHz 0603"} footprint={fp("FB6", "0603")}
      pinLabels={{ pin1: "pin1", pin2: "pin2" }} {...at("FB6", atK(113.2, -127.7, 180))}
      schSectionName="CTRL_PLL" schX={-7} schY={13} />
    <capacitor name="C36" capacitance="10uF" footprint="0805" {...at("C36", atK(106.2, -118.3, 180))}
      schSectionName="CTRL_PLL" schX={-8} schY={11} schRotation={270} />
    <capacitor name="C37" capacitance="100nF" footprint="0805" {...at("C37", atK(104.6, -120.6, 180))}
      schSectionName="CTRL_PLL" schX={-7} schY={11} schRotation={270} />
    <capacitor name="C38" capacitance="1nF" footprint="0805" {...at("C38", atK(104.6, -122.7, 180))}
      schSectionName="CTRL_PLL" schX={-6} schY={11} schRotation={270} />
    {/* BAT54C (gemeinsame Kathode an Pin 3); nur Pin 1 benutzt */}
    <chip name="D7" manufacturerPartNumber="BAT54C" footprint="sot23" pinLabels={{ pin1: "A1", pin2: "A2", pin3: "K" }}
      {...at("D7", atK(87.771, -119.101, 180))} schSectionName="CTRL_PLL" schX={0} schY={9} />

    {/* ---------------- NEO / Stiftleisten ---------------- */}
    <pinheader name="J6" pinCount={5} pitch="2.54mm" gender="female" footprint="pinrow5_female"
      manufacturerPartNumber="NEO 6M/8M/8T" {...at("J6", atK(124.399, -151.095, 90))}
      schSectionName="CTRL_IO" schX={-14} schY={-4} />
    <pinheader name="J7" pinCount={3} pitch="2.54mm" footprint="pinrow3" manufacturerPartNumber="NEO Serial"
      {...at("J7", atK(130.048, -151.13, 90))} schSectionName="CTRL_IO" schX={-14} schY={-8} />
    <pinheader name="J8" pinCount={3} pitch="2.54mm" footprint="pinrow3" manufacturerPartNumber="NANO Serial"
      {...at("J8", atK(113.03, -97.536, 180))} schSectionName="CTRL_IO" schX={-10} schY={-8} />
    <pinheader name="J2" pinCount={3} {...(v5 ? { doNotPlace: true } : {})} pitch="2.54mm" footprint="pinrow3" manufacturerPartNumber="RF conn"
      {...at("J2", atK(119.634, -109.616, 270))} schSectionName="CTRL_IO" schX={-10} schY={-4} />
    {/* J9 nur v42; in v5 Teil von J204 (J_LED, PANEL_IO) */}
    {!v5 && <pinheader name="J9" pinCount={2} pitch="2.54mm" footprint="pinrow2" manufacturerPartNumber="Lock-LED"
      {...at("J9", atK(70.4596, -113.3602, 270))} schSectionName="CTRL_IO" schX={-6} schY={-6} />}

    {/* ---------------- Temperatursensoren ---------------- */}
    <chip name="U14" manufacturerPartNumber="LM45" footprint="sot23" pinLabels={{ pin1: "VS", pin2: "VOUT", pin3: "GND" }}
      {...at("U14", atK(143.831, -105.156, 0))} schSectionName="CTRL_TEMP" schX={14} schY={4} />
    <resistor name="R90" resistance="10" footprint="0805" {...at("R90", atK(115.951, -107.188, 90))}
      schSectionName="CTRL_TEMP" schX={14} schY={7} schRotation={270} />
    <capacitor name="C46" capacitance="100nF" footprint="0805" {...at("C46", atK(142.0075, -101.346, 0, { bottom: true }))}
      schSectionName="CTRL_TEMP" schX={16} schY={5} schRotation={270} />
    <capacitor name="C47" capacitance="10uF" footprint="0805" {...at("C47", atK(142.0075, -99.06, 0, { bottom: true }))}
      schSectionName="CTRL_TEMP" schX={17} schY={5} schRotation={270} />
    <resistor name="R88" resistance="75" footprint={fp("R88", "0805")} {...at("R88", atK(85.5, -109.8, 180))}
      schSectionName="CTRL_TEMP" schX={10} schY={4} />
    <capacitor name="C45" capacitance="1uF" footprint="0805" {...at("C45", atK(89.5, -109.8, 0))}
      schSectionName="CTRL_TEMP" schX={11} schY={2} schRotation={270} />
    <resistor name="R89" resistance="75" footprint={fp("R89", "0805")} {...at("R89", atK(93.5, -109.8, 180))}
      schSectionName="CTRL_TEMP" schX={11} schY={0} schRotation={90} />
    <pinheader name="J5" pinCount={3} pitch="2.54mm" footprint="pinrow3" manufacturerPartNumber="LM35DT"
      {...at("J5", atK(133.015, -129.0, 0))} schSectionName="CTRL_TEMP" schX={10} schY={-5} />
    <resistor name="R94" resistance="10" footprint="0805" {...at("R94", atK(121.6, -117.7, 0))}
      schSectionName="CTRL_TEMP" schX={12} schY={-2} schRotation={270} />
    <capacitor name="C2" capacitance="100nF" footprint="0805" {...at("C2", atK(125.8, -131.9, 180))}
      schSectionName="CTRL_TEMP" schX={14} schY={-3} schRotation={270} />
    <capacitor name="C3" capacitance="10uF" footprint="0805" {...at("C3", atK(125.8, -129.0, 180))}
      schSectionName="CTRL_TEMP" schX={15} schY={-3} schRotation={270} />
    <resistor name="R1" resistance="75" footprint={fp("R1", "0805")} {...at("R1", atK(91.2, -100.0, 0))}
      schSectionName="CTRL_TEMP" schX={14} schY={-6} />
    <capacitor name="C1" capacitance="1uF" footprint="0805" {...at("C1", atK(125.7, -121.7, 180))}
      schSectionName="CTRL_TEMP" schX={12} schY={-7} schRotation={270} />
    <resistor name="R2" resistance="75" footprint={fp("R2", "0805")} {...at("R2", atK(125.8, -124.2, 180))}
      schSectionName="CTRL_TEMP" schX={13} schY={-9} schRotation={90} />

    {/* ---------------- Verbindungen ---------------- */}
    {Object.entries(nets).flatMap(([netName, pins]) =>
      pins.map((p) => (
        <Fragment key={p}>
          <trace from={p} to={`net.${netName}`} />
        </Fragment>
      )),
    )}
  </group>
  )
}
