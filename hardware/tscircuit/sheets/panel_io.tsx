/**
 * Sheet PANEL_IO – Frontanschlüsse V5 (AP-24, Paket C-IO). Nur Variante v5 (index.tsx bindet das Sheet nur dort ein).
 *
 * Quellen: docs/02_system_architecture.md Rev. B §2 (Netztabelle), §3c (Panel), §3e (Zonenplan), §4 (Refs);
 *          docs/04_v5_integration.md; production/jlcpcb/parts_selection.md/.csv (LCSC).
 *
 * Inhalt:
 *  - J202 SMA 10 MHz (Sinus) am Netz RF_SMA (Quelle: Puffer U206 + 49,9 Ω im OCXO-Sheet, Paket C-RF).
 *  - C-9 (AP-27 F-53): J202/J203 sind Winkel-SMA (BWSMA-KWE-Z001, C496551) an der Frontkante, Steckgesicht in −y durch
 *    die Frontplatte. Lage aus lib/panel_io.json (gemeinsam mit enclosure/params.py): J202 (165/4,2) = Endpunkt der
 *    RF_SMA-CPWG, J203 (149/4,2) 6 mm rechts der PPS-Widerstände R241–R244 (Panel-Abstand 16 mm, Senkungen Ø 13).
 *  - 1PPS-Ausgang: PPS → R240 100 Ω (Serie im Abzweig) → PPS_BUF → U205 74ACT244 1A1–1A4 parallel (TTL-Schwelle,
 *    ±24 mA) → je 200 Ω (R241–R244) → PPS_OUT → J203 SMA. 4 × 200 Ω parallel = 50 Ω Quellimpedanz → 2,5 V an 50 Ω.
 *    Zweite Hälfte unbenutzt: 2A1–2A4 und 2OE auf GND, 2Y offen. R245 100k hält PPS_BUF ohne NEO definiert low.
 *  - J204 (2×4) für Kabel zu den Frontplatten-LEDs (5-mm-Halter, Arch. §3c – keine LEDs auf der Platine):
 *      PWR grün/rot (Netze LED_PWR_G_A, LED_PWR_R_A/K aus usbpd.tsx, Paket C-PWR),
 *      PPS: VCC_LOGIC → R248 1k5 → LED_PPS_A …LED… LED_PPS_K → Q240 AO3400A (low-side), Gate aus PPS über R246 1k,
 *           R247 100k Gate-Pulldown (hardwaregetrieben, keine Firmware),
 *      LOCK: LED_LOCK_A aus R83 1k5 (controller.tsx, Nano D13), Kathode GND.
 *    Belegung (pinrow8_rows2 zählt gegen den Uhrzeigersinn, je LED eine Spalte, Anode oben / Kathode unten):
 *      Spalte 1: 1 = PWR_G_A, 2 = GND | Spalte 2: 8 = PWR_R_A, 3 = PWR_R_K | Spalte 3: 7 = PPS_A, 4 = PPS_K |
 *      Spalte 4: 6 = LOCK_A, 5 = GND
 *  - J205 (1×4) I²C, 5-V-Seite (Nano A4/A5): 1 = GND, 2 = I2C_SDA, 3 = I2C_SCL, 4 = VCC_LOGIC. Entscheidung C-5 (AP-27
 *    F-11): Das NEO (qErr) hängt jetzt direkt über J6 und den Pegelwandler Q250/Q251 (controller.tsx, 3,3 V ↔ 5 V) am Bus.
 *    J205 bleibt als Erweiterungsstecker für externe 5-V-I²C-Teilnehmer; die Pull-ups R252/R253 4k7 nach VCC_LOGIC sitzen
 *    auf der Platine (externe Module ohne eigene Pull-ups oder mit ≥ 4k7, 5-V-Pegel). Ein 3,3-V-Modul gehört nicht an J205.
 *
 * Neue Refs: U205, J202–J205 laut Arch. §4; Passive/FET dieses Pakets im Block 240–249 (kollisionsfrei zu C-PWR/C-RF).
 * Platzierung v5 (grob, Feinlayout Phase D): Zone IO x 101–185 / y 0–28 (Front = y 0); J205 in Zone D (Arch. §3e).
 * Alle SMD oben. SMA (Winkel, THT)/Stiftleisten THT, Handbestückung (parts_selection §5).
 */
import { net, type SheetProps } from "../lib/config"
import { SmaRightAngleFootprint } from "../lib/footprints/panel_io_sma"
import { PANEL_POS, SMA_RA } from "../lib/mechanics"

/** 74ACT244, TSSOP-20. Pinbelegung: onsemi 74ACT244MTCX laut EasyEDA-Symbol LCSC C5496 (pcbparts.dev jlc_get_pinout):
 *  1 OE1#, 2 I0, 3 O4, 4 I1, 5 O5, 6 I2, 7 O6, 8 I3, 9 O7, 10 GND, 11 I7, 12 O3, 13 I6, 14 O2, 15 I5, 16 O1, 17 I4,
 *  18 O0, 19 OE2#, 20 VCC (= Standard-'244: 1A1..1A4 = I0..I3 → 1Y1..1Y4 = O0..O3). */
const ACT244_PINS = {
  pin1: "OE1_N", pin2: "A1_1", pin3: "Y2_4", pin4: "A1_2", pin5: "Y2_3", pin6: "A1_3", pin7: "Y2_2", pin8: "A1_4",
  pin9: "Y2_1", pin10: "GND", pin11: "A2_1", pin12: "Y1_4", pin13: "A2_2", pin14: "Y1_3", pin15: "A2_3", pin16: "Y1_2",
  pin17: "A2_4", pin18: "Y1_1", pin19: "OE2_N", pin20: "VCC",
} as const
/** TSSOP-20 4,4 mm: Padmitte ±2,875 mm (footprinter: x = w/2 + pl/2), EasyEDA C5496: ±2,871 mm, 0,364 × 1,742 mm */
const TSSOP20 = "tssop20_w4mm_p0.65mm_pl1.75mm_pw0.4mm"

/** AO3400A SOT-23: 1 = G, 2 = S, 3 = D (EasyEDA C20917, wie heater.tsx) */
const AO3400_PINS = { pin1: "G", pin2: "S", pin3: "D" } as const

const LCSC = {
  R100: "C17408", // 100R 1 % 0805 (R06)
  R200: "C17540", // 200R 1 % 0805 (R18)
  R1K: "C17513", // 1k 1 % 0805 (R03)
  R1K5: "C4310", // 1k5 1 % 0805 (R04)
  R100K: "C149504", // 100k 1 % 0805 (R02)
  C100N: "C49678", // 100 nF X7R 0805 (C02)
  C10U: "C15850", // 10 µF 25 V X5R 0805 (C01)
  AO3400: "C20917", // AO3400A (Q02)
  ACT244: "C5496", // 74ACT244MTCX (U205)
  SMA: SMA_RA.lcsc, // C496551 BWSMA-KWE-Z001 Winkel-SMA (J202/J203, C-9; vorher C496549 senkrecht)
  HDR: "C2337", // Stiftleiste 1×40, abtrennen (J03)
} as const
const lcsc = (c: string) => ({ supplierPartNumbers: { jlcpcb: [c] } })

/** Lokale Netze dieses Sheets bzw. sheetübergreifende Netze außerhalb GLOBAL_NETS (Wunsch: dort aufnehmen). */
const N = {
  RF_SMA: "net.RF_SMA", // aus ocxo.tsx (C-RF)
  PPS_BUF: "net.PPS_BUF",
  PPS_OUT: "net.PPS_OUT",
  PPS_DRV1: "net.PPS_DRV1",
  PPS_DRV2: "net.PPS_DRV2",
  PPS_DRV3: "net.PPS_DRV3",
  PPS_DRV4: "net.PPS_DRV4",
  LED_PPS_G: "net.LED_PPS_G",
  LED_PPS_A: "net.LED_PPS_A",
  LED_PPS_K: "net.LED_PPS_K",
  LED_PWR_G_A: "net.LED_PWR_G_A", // aus usbpd.tsx (C-PWR)
  LED_PWR_R_A: "net.LED_PWR_R_A", // aus usbpd.tsx (C-PWR)
  LED_PWR_R_K: "net.LED_PWR_R_K", // aus usbpd.tsx (C-PWR)
  LED_LOCK_A: "net.LED_LOCK_A", // aus controller.tsx (R83)
  I2C_SDA: "net.I2C_SDA", // Nano A4 (controller.tsx)
  I2C_SCL: "net.I2C_SCL", // Nano A5 (controller.tsx)
} as const

const PanelIoV5 = () => (
  <>
    <schematicsection name="IO_RF" displayName="Panel: SMA 10 MHz" />
    <schematicsection name="IO_PPS" displayName="Panel: 1PPS-Treiber 50 Ω" />
    <schematicsection name="IO_LED" displayName="Panel: LED-Stecker J_LED" />
    <schematicsection name="IO_I2C" displayName="Panel: J_I2C (5 V)" />

    {/* ---------------- SMA 10 MHz (Frontkante, Winkel-SMA, Lage lib/panel_io.json) ---------------- */}
    <chip name="J202" manufacturerPartNumber={SMA_RA.mpn} footprint={<SmaRightAngleFootprint />}
      pinLabels={{ pin1: "GND1", pin2: "GND2", pin3: "GND3", pin4: "GND4", pin5: "SIG" }}
      connections={{ SIG: N.RF_SMA, GND1: net.GND, GND2: net.GND, GND3: net.GND, GND4: net.GND }}
      {...PANEL_POS.J202} {...lcsc(LCSC.SMA)}
      schSectionName="IO_RF" schX={22} schY={6} />

    {/* ---------------- 1PPS-Treiber ---------------- */}
    <resistor name="R240" resistance="100" footprint="0805" connections={{ pin1: net.PPS, pin2: N.PPS_BUF }}
      pcbX={127} pcbY={11} pcbRotation={90} {...lcsc(LCSC.R100)}
      schSectionName="IO_PPS" schX={14} schY={2} />
    <resistor name="R245" resistance="100k" footprint="0805" connections={{ pin1: N.PPS_BUF, pin2: net.GND }}
      pcbX={127} pcbY={17} pcbRotation={90} {...lcsc(LCSC.R100K)}
      schSectionName="IO_PPS" schX={15.5} schY={0} schRotation={270} />
    <chip name="U205" manufacturerPartNumber="74ACT244MTCX" footprint={TSSOP20} pinLabels={ACT244_PINS}
      connections={{
        OE1_N: net.GND, OE2_N: net.GND, GND: net.GND, VCC: net.VCC_LOGIC,
        A1_1: N.PPS_BUF, A1_2: N.PPS_BUF, A1_3: N.PPS_BUF, A1_4: N.PPS_BUF,
        Y1_1: N.PPS_DRV1, Y1_2: N.PPS_DRV2, Y1_3: N.PPS_DRV3, Y1_4: N.PPS_DRV4,
        A2_1: net.GND, A2_2: net.GND, A2_3: net.GND, A2_4: net.GND,
      }}
      noConnect={["Y2_1", "Y2_2", "Y2_3", "Y2_4"]}
      schPinArrangement={{
        leftSide: { pins: ["A1_1", "A1_2", "A1_3", "A1_4", "OE1_N", "A2_1", "A2_2", "A2_3", "A2_4", "OE2_N"], direction: "top-to-bottom" },
        rightSide: { pins: ["Y1_1", "Y1_2", "Y1_3", "Y1_4", "Y2_1", "Y2_2", "Y2_3", "Y2_4"], direction: "top-to-bottom" },
        topSide: { pins: ["VCC"], direction: "left-to-right" },
        bottomSide: { pins: ["GND"], direction: "left-to-right" },
      }}
      pcbX={135} pcbY={14} pcbRotation={0} {...lcsc(LCSC.ACT244)}
      schSectionName="IO_PPS" schX={19} schY={0} />
    <capacitor name="C240" capacitance="100nF" footprint="0805" connections={{ pin1: net.VCC_LOGIC, pin2: net.GND }}
      pcbX={135} pcbY={20.5} pcbRotation={0} {...lcsc(LCSC.C100N)}
      schSectionName="IO_PPS" schX={17} schY={4} schRotation={270} />
    <capacitor name="C241" capacitance="10uF" footprint="0805" connections={{ pin1: net.VCC_LOGIC, pin2: net.GND }}
      pcbX={135} pcbY={7.5} pcbRotation={0} {...lcsc(LCSC.C10U)}
      schSectionName="IO_PPS" schX={18} schY={4} schRotation={270} />
    {[N.PPS_DRV1, N.PPS_DRV2, N.PPS_DRV3, N.PPS_DRV4].map((drv, i) => (
      <resistor key={drv} name={`R${241 + i}`} resistance="200" footprint="0805"
        connections={{ pin1: drv, pin2: N.PPS_OUT }}
        pcbX={142} pcbY={10 + 2.5 * i} pcbRotation={0} {...lcsc(LCSC.R200)}
        schSectionName="IO_PPS" schX={23} schY={1.5 - i} />
    ))}
    <chip name="J203" manufacturerPartNumber={SMA_RA.mpn} footprint={<SmaRightAngleFootprint />}
      pinLabels={{ pin1: "GND1", pin2: "GND2", pin3: "GND3", pin4: "GND4", pin5: "SIG" }}
      connections={{ SIG: N.PPS_OUT, GND1: net.GND, GND2: net.GND, GND3: net.GND, GND4: net.GND }}
      {...PANEL_POS.J203} {...lcsc(LCSC.SMA)}
      schSectionName="IO_PPS" schX={26} schY={0} />

    {/* ---------------- PPS-LED (hardwaregetrieben) + LED-Stecker ---------------- */}
    <resistor name="R246" resistance="1k" footprint="0805" connections={{ pin1: net.PPS, pin2: N.LED_PPS_G }}
      pcbX={121} pcbY={18} pcbRotation={180} {...lcsc(LCSC.R1K)}
      schSectionName="IO_LED" schX={14} schY={-6} />
    <resistor name="R247" resistance="100k" footprint="0805" connections={{ pin1: N.LED_PPS_G, pin2: net.GND }}
      pcbX={121} pcbY={22} pcbRotation={0} {...lcsc(LCSC.R100K)}
      schSectionName="IO_LED" schX={15.5} schY={-8} schRotation={270} />
    <chip name="Q240" manufacturerPartNumber="AO3400A" footprint="sot23" pinLabels={AO3400_PINS}
      connections={{ G: N.LED_PPS_G, S: net.GND, D: N.LED_PPS_K }}
      schPinArrangement={{
        leftSide: { pins: ["G"], direction: "top-to-bottom" },
        topSide: { pins: ["D"], direction: "left-to-right" },
        bottomSide: { pins: ["S"], direction: "left-to-right" },
      }}
      schHeight={0.6}
      pcbX={121} pcbY={13} pcbRotation={0} {...lcsc(LCSC.AO3400)}
      schSectionName="IO_LED" schX={17} schY={-6} />
    <resistor name="R248" resistance="1.5k" footprint="0805" connections={{ pin1: net.VCC_LOGIC, pin2: N.LED_PPS_A }}
      pcbX={121} pcbY={9} pcbRotation={180} {...lcsc(LCSC.R1K5)}
      schSectionName="IO_LED" schX={19} schY={-3} schRotation={270} />
    <pinheader name="J204" pinCount={8} pitch="2.54mm" footprint="pinrow8_rows2" doubleRow
      manufacturerPartNumber="J_LED 2x4 (Kabel zu Frontplatten-LEDs)"
      pinLabels={["PWRG_A", "PWRG_K", "PWRR_K", "PPS_K", "LOCK_K", "LOCK_A", "PPS_A", "PWRR_A"]}
      connections={{
        PWRG_A: N.LED_PWR_G_A, PWRG_K: net.GND,
        PWRR_A: N.LED_PWR_R_A, PWRR_K: N.LED_PWR_R_K,
        PPS_A: N.LED_PPS_A, PPS_K: N.LED_PPS_K,
        LOCK_A: N.LED_LOCK_A, LOCK_K: net.GND,
      }}
      pcbX={111} pcbY={6} pcbRotation={0} {...lcsc(LCSC.HDR)}
      schSectionName="IO_LED" schX={23} schY={-6} />

    {/* ---------------- J_I2C (5-V-I²C-Erweiterung, NEO-qErr läuft über J6 + Pegelwandler), Zone D neben dem Nano ---------------- */}
    <pinheader name="J205" pinCount={4} pitch="2.54mm" footprint="pinrow4"
      manufacturerPartNumber="J_I2C 5V"
      pinLabels={["GND", "SDA", "SCL", "VCC"]}
      connections={{ GND: net.GND, SDA: N.I2C_SDA, SCL: N.I2C_SCL, VCC: net.VCC_LOGIC }}
      pcbX={62} pcbY={12} pcbRotation={0} {...lcsc(LCSC.HDR)}
      schSectionName="IO_I2C" schX={14} schY={-12} />
  </>
)

export const PanelIoSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="PANEL_IO" pcbX={0} pcbY={0}>
    {variant === "v5" && <PanelIoV5 />}
  </group>
)
