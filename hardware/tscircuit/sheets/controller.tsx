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
 *  - Nano-Pins neu: D2 → V12_OK (Quelle usbpd), A4/A5 → I2C_SDA/I2C_SCL (J205 J_I2C im Sheet PANEL_IO).
 *    D3, D4, D6, D11, A6, A7 und +5V (A1.27) bleiben wie in V4.2 frei (N12: Heizsperre/Strommessung entfallen).
 *  - J9 (Lock-LED) entfällt, wird Teil von J204 J_LED (PANEL_IO); LED_LOCK_A geht dorthin. R83 10k → 1k5, Oberseite.
 *  - Footprints laut parts_selection: R1/R2/R88/R89 75R → 0603 (C4275), FB6/FB7 → 0805 600 Ω (C1017, K2).
 *    C42 bleibt vorerst Radial-THT (SMD-Elko-Footprint 6,3 × 7,7 fehlt, TBD).
 *  - J2 bleibt als DNP-Footprint (Arch. §3a, CLK10M/PPS/GND).
 *  - Grobe Platzierung nach Zonenplan (Arch. §3e), alles oben: Zone D (Nano liegend, USB zur linken Kante, J8, J10,
 *    R83/R84/R85 + Analog-RC unter dem Modul), Zone H (74HC390/4046, TIC), Zone O (U14 unter dem MV89A),
 *    Zone IO (J5 LM35 + Versorgung), Zone P (J7). Feinlayout Phase D.
 *  - C-5 (AP-27 F-11, O13): J6 → 2×6-Buchse für gnss.store ELT0068 (Belegung [ELT] docs/datasheets/Eltehs_ELT0068_NEO-M8N.pdf),
 *    Modul liegend rechts neben dem MV89A, SMA zur Rückwand; I²C-Pegelwandler Q250/Q251 BSS138 (Block 250–259).
 *    Pegel (O13): TIMEPULSE 3,3 V → PPS: 74ACT244 V_IH 2,0 V ✔, Q240 ✔, Nano D8 (V_IH 3,0 V) und 74HC4046 SIG_IN knapp
 *    wie V4.2; TX → NEO_TX nur J7 (nicht an den Nano, Nano-UART D0/D1 = J8/USB); RX nur von J7 (3,3-V-Pegel).
 */
import { Fragment } from "react"
import { fromKicadPos, type SheetProps } from "../lib/config"
import { NanoSocketFootprint } from "../lib/footprints/controller_nano"
import { ELT0068_MOUNT_HOLE_D, ELT0068_MOUNT_HOLES, Elt0068SocketFootprint } from "../lib/footprints/neo_elt0068"
import { NEO_SHIELD_SLOT, NEO_SHIELD_SLOT_KEEPOUT, NEO_SHIELD_SLOTS_Y, NEO_SHIELD_X } from "../lib/mechanics"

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

/**
 * V5: J9 entfällt (→ J204 im PANEL_IO-Sheet), neue Nano-Pins (04_v5_integration „Nano-Pinbelegung V5“).
 * J6 ist in v5 die 2×6-Buchsenleiste für das ELT0068 (lib/footprints/neo_elt0068.tsx, Pinnummern und Skizze dort):
 *   J6.1 RX ← NEO_RX (nur J7, extern, 3,3-V-UART: NEO-M8N nicht 5-V-tolerant), J6.2 +5V = VCC_NEO, J6.3 TX → NEO_TX
 *   (J7, wie V4.2 nicht an den Nano), J6.4 SCL / J6.6 SDA → NEO_SCL/NEO_SDA (3,3-V-Seite des Pegelwandlers),
 *   J6.10 TIMEPULSE → PPS, J6.12 GND; J6.5 EXTINT1, J6.7/8 USB D+/D−, J6.9 EXTINT0, J6.11 TIMEPULSE2 offen.
 * I²C-Pegelwandler (AP-27 F-11, C-5): 2 × BSS138 (Q250 SDA, Q251 SCL), Standard-Bidirektionalschaltung (Gate an 3,3 V,
 *   Source = 3,3-V-Seite NEO, Drain = 5-V-Seite Nano A4/A5 + J205). 3,3-V-Referenz (C-6, AP-27 F-40): eigenes Netz NEO_3V3
 *   aus VCC_NEO über U250 XC6206P332MR-G (LCSC C5446, basic, SOT-23, Vin ≤ 6 V, 200 mA, Iq ≈ 1 µA; Pinout pcbparts
 *   jlc_get_pinout C5446 / EasyEDA: 1 = GND, 2 = VOUT, 3 = VIN, Pads 1/2 auf einer Seite wie Footprinter `sot23`),
 *   C251 1 µF am Eingang, C252 1 µF am Ausgang (Torex-Datenblatt: C_IN/C_L 1 µF Keramik) + C250 100 nF an den Gates.
 *   Modul und Referenz schalten gemeinsam (VCC_NEO aus U9): Läuft nur der Nano per USB, ist NEO_3V3 = 0 → keine
 *   Rückspeisung über R250/R251, BSS138 sperrt (Body-Diode Source→Drain in Sperrrichtung). Klon-unabhängig (CH340-3V3 frei).
 *   Nano-3V3 (A1.17) bleibt wie V4.2 unbeschaltet. Last ≤ 0,66 mA (beide Leitungen low) + 1 µA.
 *   SEL-Lötbrücke des ELT0068 (UART/I²C ↔ SPI, AP-27 F-41) muss auf UART/I²C stehen (Prüfung M2b, docs/03 §3).
 *   5-V-Seite: R252/R253 4k7 nach VCC_LOGIC (gelten auch für externe Teilnehmer an J205).
 */
const J6_NC = ["J6.pin5", "J6.pin7", "J6.pin8", "J6.pin9", "J6.pin11"]
const NETS_V5: Record<string, string[]> = {
  ...Object.fromEntries(
    Object.entries(NETS).map(([n, pins]) => [n, pins.filter((p) => !p.startsWith("J9.") && !p.startsWith("J6."))]),
  ),
  VCC_NEO: ["J6.pin2", "U250.pin3", "C251.pin1"], // C-6: Eingang LDO U250 (NEO_3V3)
  NEO_RX: ["J6.pin1", "J7.pin3"],
  NEO_TX: ["J6.pin3", "J7.pin2"],
  PPS: [...NETS.PPS.filter((p) => !p.startsWith("J6.")), "J6.pin10"],
  GND: [...NETS.GND.filter((p) => !p.startsWith("J6.") && !p.startsWith("J9.")), "J6.pin12", "C250.pin2",
    "U250.pin1", "C251.pin2", "C252.pin2"],
  V12_OK: ["A1.pin5"], // D2 ← Teiler 100k/68k (usbpd.tsx)
  I2C_SDA: ["A1.pin23", "Q250.pin3", "R252.pin2"], // A4 → J205, 5-V-Seite Pegelwandler
  I2C_SCL: ["A1.pin24", "Q251.pin3", "R253.pin2"], // A5 → J205, 5-V-Seite Pegelwandler
  VCC_LOGIC: [...NETS.VCC_LOGIC, "R252.pin1", "R253.pin1"],
  // C-6 (AP-27 F-40): 3,3-V-Referenz aus VCC_NEO über U250 XC6206P332MR (statt Nano-3V3; A1.17 wieder frei wie V4.2)
  NEO_3V3: ["U250.pin2", "C252.pin1", "Q250.pin1", "Q251.pin1", "R250.pin1", "R251.pin1", "C250.pin1"],
  NEO_SDA: ["J6.pin6", "Q250.pin2", "R250.pin2"],
  NEO_SCL: ["J6.pin4", "Q251.pin2", "R251.pin2"],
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
  // Zone O – U14 unter dem MV89A (Mitte 135/60 seit C-6/F-39, vorher 140/60 → alle −5 mm in x), Versorgung daneben
  U14: [135, 60, 0], R90: [130, 56, 90], C46: [140, 56, 90], C47: [140, 64, 90],
  // Zone IO – J5 (LM35 extern) mit Versorgung
  J5: [178, 22, 0], R94: [171, 22, 90], C2: [171, 17, 90], C3: [174, 17, 90],
  // NEO ELT0068 liegend rechts neben dem MV89A (C-5): J6-Mitte (175,9/73,9), Modul x 165,95–184,95 / y 70,6–106,6,
  // SMA-Achse x ≈ 174,7 durch die Rückwand; Pegelwandler unter dem Modul. J7 bleibt in Zone P.
  J6: [175.9, 73.9, 0], J7: [140, 104, 0],
  Q250: [170, 80.5, 0], Q251: [170, 85, 0], R250: [174, 80.5, 90], R251: [174, 85, 90],
  // C-8 (AP-27 F-50): R253 (177/85) → (166,5/85) links neben Q251 (I2C_SCL läuft ohnehin nach links zu A1/J205),
  // damit H4 (181,3/86,2) eine M3-Scheibe Ø 7 + 0,5 mm bekommt; Abstand zum Schirmschlitz x 163,2 ≥ 1,6 mm
  R252: [177, 80.5, 90], R253: [166.5, 85, 90], C250: [180.5, 80.5, 90],
  // C-6 (AP-27 F-40): eigene 3,3-V-Referenz NEO_3V3 aus VCC_NEO, unter dem Modul hinter den Pegelwandlern
  U250: [170, 88.5, 0], C251: [174, 88.6, 90], C252: [176.5, 88.6, 90],
}

/** LCSC laut production/jlcpcb/parts_selection.csv (nur v5). */
const V5_LCSC: Record<string, string> = {
  A1: "C2932676", J6: "C541855",
  U250: "C5446", C251: "C28323", C252: "C28323",
  Q250: "C7420339", Q251: "C7420339", R250: "C17414", R251: "C17414", R252: "C17673", R253: "C17673", C250: "C49678", J2: "C2337", J5: "C2337", J7: "C2337", J8: "C2337", J10: "C2337",
  U12: "C5440882", U13: "C6542", U14: "C129975", D7: "C37704", FB6: "C1017", FB7: "C1017",
  R1: "C4275", R2: "C4275", R88: "C4275", R89: "C4275", R83: "C4310", R84: "C17408", R85: "C17408", R92: "C17408",
  R86: "C17614", R87: "C17513", R90: "C17415", R94: "C17415",
  C1: "C28323", C45: "C28323", C2: "C49678", C37: "C49678", C40: "C49678", C46: "C49678",
  C3: "C15850", C36: "C15850", C39: "C15850", C44: "C15850", C47: "C15850",
  C38: "C46653", C41: "C46653", C43: "C46653",
}

/** V5-Footprintwechsel (parts_selection: 75R nur in 0603 basic; K2 Ferrite 0805). */
const V5_FOOTPRINT: Record<string, string> = { R1: "0603", R2: "0603", R88: "0603", R89: "0603", FB6: "0805", FB7: "0805" }

/** J6 v5 (ELT0068), Pinnummern siehe lib/footprints/neo_elt0068.tsx */
const J6_V5_PINS = {
  pin1: "RX", pin2: "V5", pin3: "TX", pin4: "SCL", pin5: "EXTINT1", pin6: "SDA",
  pin7: "USB_DP", pin8: "USB_DM", pin9: "EXTINT0", pin10: "TIMEPULSE", pin11: "TIMEPULSE2", pin12: "GND",
} as const
/** XC6206P332MR-G SOT-23 (LCSC C5446, pcbparts jlc_get_pinout/EasyEDA): 1 = GND, 2 = VOUT, 3 = VIN */
const XC6206_PINS = { pin1: "GND", pin2: "VOUT", pin3: "VIN" } as const
/** BSS138 SOT-23 (LCSC C7420339, EasyEDA-Symbol): 1 = G, 2 = S, 3 = D */
const BSS138_PINS = { pin1: "G", pin2: "S", pin3: "D" } as const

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
    {/* v42: 1×5-Buchse (VCC_NEO, GND, TX, RX, PPS). v5: 2×6-Buchse für ELT0068, Belegung/Skizze lib/footprints/neo_elt0068.tsx */}
    {!v5 && <pinheader name="J6" pinCount={5} pitch="2.54mm" gender="female" footprint="pinrow5_female"
      manufacturerPartNumber="NEO 6M/8M/8T" {...at("J6", atK(124.399, -151.095, 90))}
      schSectionName="CTRL_IO" schX={-14} schY={-4} />}
    {v5 && <chip name="J6" manufacturerPartNumber="PM254V-12-12-H85 (2x6 Buchse, ELT0068 NEO-M8N)"
      footprint={<Elt0068SocketFootprint />} pinLabels={J6_V5_PINS} noConnect={J6_NC.map((p) => J6_V5_PINS[p.slice(3) as keyof typeof J6_V5_PINS])}
      schPinArrangement={{
        leftSide: { pins: ["RX", "TX", "EXTINT1", "USB_DP", "EXTINT0", "TIMEPULSE2"], direction: "top-to-bottom" },
        rightSide: { pins: ["V5", "SCL", "SDA", "USB_DM", "TIMEPULSE", "GND"], direction: "top-to-bottom" },
      }}
      {...at("J6", atK(124.399, -151.095, 90))} schSectionName="CTRL_IO" schX={-14} schY={-4} />}
    {/* I²C-Pegelwandler NEO (3,3 V) ↔ Nano A4/A5 (5 V), AP-27 F-11 – nur v5 */}
    {v5 && <>
      <chip name="Q250" manufacturerPartNumber="BSS138" footprint="sot23" pinLabels={BSS138_PINS}
        {...at("Q250", atK(0, 0, 0))} schSectionName="CTRL_IO" schX={-8} schY={-12} />
      <chip name="Q251" manufacturerPartNumber="BSS138" footprint="sot23" pinLabels={BSS138_PINS}
        {...at("Q251", atK(0, 0, 0))} schSectionName="CTRL_IO" schX={-8} schY={-15} />
      <resistor name="R250" resistance="10k" footprint="0805" {...at("R250", atK(0, 0, 0))}
        schSectionName="CTRL_IO" schX={-11} schY={-12} schRotation={90} />
      <resistor name="R251" resistance="10k" footprint="0805" {...at("R251", atK(0, 0, 0))}
        schSectionName="CTRL_IO" schX={-11} schY={-15} schRotation={90} />
      <resistor name="R252" resistance="4.7k" footprint="0805" {...at("R252", atK(0, 0, 0))}
        schSectionName="CTRL_IO" schX={-5} schY={-12} schRotation={90} />
      <resistor name="R253" resistance="4.7k" footprint="0805" {...at("R253", atK(0, 0, 0))}
        schSectionName="CTRL_IO" schX={-5} schY={-15} schRotation={90} />
      <capacitor name="C250" capacitance="100nF" footprint="0805" {...at("C250", atK(0, 0, 0))}
        schSectionName="CTRL_IO" schX={-13} schY={-13.5} schRotation={270} />
      {/* C-6 (F-40): 3,3-V-LDO für die Pegelwandler-Referenz NEO_3V3 (Pinout C5446: 1 GND, 2 VOUT, 3 VIN) */}
      <chip name="U250" manufacturerPartNumber="XC6206P332MR-G" footprint="sot23" pinLabels={XC6206_PINS}
        {...at("U250", atK(0, 0, 0))} schSectionName="CTRL_IO" schX={-16} schY={-12} />
      <capacitor name="C251" capacitance="1uF" footprint="0805" {...at("C251", atK(0, 0, 0))}
        schSectionName="CTRL_IO" schX={-18.5} schY={-13.5} schRotation={270} />
      <capacitor name="C252" capacitance="1uF" footprint="0805" {...at("C252", atK(0, 0, 0))}
        schSectionName="CTRL_IO" schX={-14.5} schY={-15} schRotation={270} />
      {/* F-44: Modul ELT0068 am SMA-Ende mit 2 × M2-Abstandsbolzen (11 mm, Innen/Innen) an seinen Eckbohrungen festgelegt.
          Lage [ELT-Foto, M]: je 2,0 mm von Rück- und Seitenkante des Moduls → (167,95/104,63) und (182,95/104,63).
          Zeichnung nicht maßhaltig (±0,5 mm) → NPTH Ø 3,0 mm statt 2,2 mm (M2 mit ±0,4 mm Spiel). TBD-VERIFY am realen
          Modul (Lochabstand, Kantenabstand) vor Layout-Freeze. Kein Kupfer im Umkreis (NPTH, ohne Ref, README Punkt 12). */}
      {ELT0068_MOUNT_HOLES.map((h) => (
        <Fragment key={`neoh${h.x}`}>
          <hole pcbX={V5_PLACE.J6[0] + h.x} pcbY={V5_PLACE.J6[1] + h.y} diameter={`${ELT0068_MOUNT_HOLE_D}mm`} />
        </Fragment>
      ))}
      {/* C-8 (AP-27 F-48): Option Alu-Schirm MV89A ↔ NEO unten in zwei Platinenschlitzen geführt (Laschen), oben im
          Deckelschlitz → Pendeln ≤ ±0,45 mm statt ±4,2 mm. Lage = enclosure/params.py NEO_SHIELD_X/NEO_SHIELD_SLOTS_Y
          (lib/mechanics.ts, Abgleich in check_enclosure.py G-5). Kupfer-Keepout beidseitig, Blech potentialfrei. */}
      {NEO_SHIELD_SLOTS_Y.map((y) => (
        <Fragment key={`shs${y}`}>
          <cutout shape="rect" pcbX={NEO_SHIELD_X} pcbY={y} width={NEO_SHIELD_SLOT.w} height={NEO_SHIELD_SLOT.l} />
          <keepout shape="rect" pcbX={NEO_SHIELD_X} pcbY={y} width={NEO_SHIELD_SLOT.w + 2 * NEO_SHIELD_SLOT_KEEPOUT}
            height={NEO_SHIELD_SLOT.l + 2 * NEO_SHIELD_SLOT_KEEPOUT} layers={["top", "bottom"]} />
        </Fragment>
      ))}
    </>}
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
