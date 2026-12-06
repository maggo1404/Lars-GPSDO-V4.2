/**
 * Sheet OCXO (AP-13) – Variante v42: 1:1-Rekonstruktion V4.2 (OCXO.png, IPC JLC-Variante maßgeblich).
 * v5 (AP-20/AP-22, Paket C-RF): siehe Block „Variante v5“ unten (V5Parts).
 *
 * Bauteile (13): U10 CTI OC5SC25, U11 Bliley NV47M1008 (alternativer Footprint, gleiche Netze),
 *   L1, C32–C35, R80–R82, R91, FB5, TP1. Werte/Seite/Position/Rotation aus hardware/reference/v4_2_parts.json.
 *
 * Netze (V4.2-IPC → Name hier, s. docs/02_system_architecture.md §2):
 *   global (sheetübergreifend): GND; `5V OCXO` → V5_OCXO (R80.1, Rest im Sheet POWER; Netz hat keinen V5-Namen,
 *   entfällt in v5); `F-ADJUST` → F_ADJUST (L1.1, Rest DAC); `10MHZ` → CLK10M (C35.1/R81.2/R82.1, Rest CONTROLLER).
 *   lokal: NET-(FB5-PAD1) → OCXO_FILT, `VCC OCXO` → VCC_OCXO, VC → EFC, NET-(U10-RF) → OCXO_RF.
 *   U10.1 (Uref) und U11.2 (Vref) bleiben unbeschaltet.
 *
 * Footprints: Footprinter-Strings, wo vorhanden; Bohrung/Pad der THT-Teile aus der IPC (L1/C34 D0315 X0630 →
 * 0,8/1,6 mm, TP1 D0394 X0787 → 1,0/2,0 mm). U10/U11/FB5 eigene Footprints (lib/footprints/ocxo_v42.tsx).
 * Nullpunkte: L1 (Vishay IM-1 vertikal) und C34 (CP_Radial) haben in KiCad den Ursprung auf Pin 1,
 * die Footprinter-Varianten sind mittig → Position = Mitte der beiden IPC-Pinkoordinaten.
 */
import { Fragment } from "react"
import { fromKicadPos, net, type SheetProps } from "../lib/config"
import { MV89A_DESIGNATOR, MV89A_PLACEMENT_V5 } from "../lib/mv89a_params"
import { MV89A_PIN_LABELS, Mv89aFootprint } from "../lib/footprints/mv89a"
import {
  L1806HandFootprint,
  Nv47m1008Footprint,
  Oc5sc25Footprint,
} from "../lib/footprints/ocxo_v42"

/**
 * Unterseite: tscircuit spiegelt die Pads so, dass bei gleicher Rotationszahl Pin 1/2 gegenüber KiCad vertauscht
 * liegen (am Build gegen die IPC-Padkoordinaten geprüft). Daher Rotation = KiCad-.pos-Rotation + 180°.
 */
const botRot = (kicadRot: number) => (((kicadRot + 180) % 360) + 360) % 360

/** Sheetübergreifende Netze ohne Eintrag in GLOBAL_NETS (lib/config.ts). */
const V5_OCXO = "net.V5_OCXO"
const F_ADJUST = "net.F_ADJUST"
const CLK10M = "net.CLK10M"
/** Sheetlokale Netze (V5-Namen laut Architektur-Netztabelle). */
const OCXO_FILT = "net.OCXO_FILT"
const VCC_OCXO = "net.VCC_OCXO"
const EFC = "net.EFC"
const OCXO_RF = "net.OCXO_RF"

const V42Parts = () => (
  <>
    <schematicsection name="OCXO_PWR" displayName="OCXO Versorgung (5V OCXO → VCC OCXO)" />
    <schematicsection name="OCXO_OSC" displayName="OCXO U10 / Alternative U11, EFC" />
    <schematicsection name="OCXO_OUT" displayName="RF-Ausgang 10MHZ" />

    {/* Versorgung: 5V OCXO → R80 0,5 Ω → FB5 → VCC OCXO */}
    <resistor name="R80" resistance="0.5" footprint="2512" {...fromKicadPos(155.448, -131.064)}
      pcbRotation={botRot(90)} layer="bottom" connections={{ pin1: V5_OCXO, pin2: OCXO_FILT }}
      schSectionName="OCXO_PWR" schX={0} schY={6} schRotation={270} />
    <chip name="FB5" manufacturerPartNumber="BLM41PF800SN1L" footprint={<L1806HandFootprint />}
      {...fromKicadPos(155.448, -123.19)} pcbRotation={botRot(90)} layer="bottom"
      schPinArrangement={{ topSide: { pins: ["pin1"], direction: "left-to-right" }, bottomSide: { pins: ["pin2"], direction: "left-to-right" } }}
      connections={{ pin1: OCXO_FILT, pin2: VCC_OCXO }}
      schSectionName="OCXO_PWR" schX={0} schY={3.8} />
    <capacitor name="C33" capacitance="10nF" footprint="0805" {...fromKicadPos(148.844, -91.567)}
      pcbRotation={botRot(180)} layer="bottom" connections={{ pin1: VCC_OCXO, pin2: net.GND }}
      schSectionName="OCXO_PWR" schX={2.5} schY={1} schRotation={270} />
    <capacitor name="C34" capacitance="100uF" polarized footprint="electrolytic_d6.3mm_p2.5mm_id0.8_od1.6"
      {...fromKicadPos(119.0587, -91.186)} pcbRotation={180} connections={{ pin1: VCC_OCXO, pin2: net.GND }}
      schSectionName="OCXO_PWR" schX={4} schY={1} schRotation={270} />

    {/* OCXO U10 (bestückt) */}
    <chip name="U10" manufacturerPartNumber="CTI OC5SC25" footprint={<Oc5sc25Footprint />}
      {...fromKicadPos(152.502, -110.592)} pcbRotation={180}
      pinLabels={{ pin1: "UREF", pin2: "US", pin3: "RF", pin4: "GND", pin5: "UIN" }}
      schPinArrangement={{ leftSide: { pins: ["UREF", "UIN"], direction: "top-to-bottom" },
        topSide: { pins: ["US"], direction: "left-to-right" }, rightSide: { pins: ["RF"], direction: "top-to-bottom" },
        bottomSide: { pins: ["GND"], direction: "left-to-right" } }}
      connections={{ US: VCC_OCXO, RF: OCXO_RF, GND: net.GND, UIN: EFC }}
      schSectionName="OCXO_OSC" schX={0} schY={0} />
    {/* Alternativer Footprint U11 (gleiche Netze) */}
    <chip name="U11" manufacturerPartNumber="Bliley NV47M1008" footprint={<Nv47m1008Footprint />}
      {...fromKicadPos(129.189, -123.519)} pcbRotation={90}
      pinLabels={{ pin1: "VC", pin2: "VREF", pin3: "VCC", pin4: "RF", pin5: "GND" }}
      schPinArrangement={{ leftSide: { pins: ["VC"], direction: "top-to-bottom" },
        topSide: { pins: ["VCC"], direction: "left-to-right" }, rightSide: { pins: ["VREF", "RF"], direction: "top-to-bottom" },
        bottomSide: { pins: ["GND"], direction: "left-to-right" } }}
      connections={{ VC: EFC, VCC: VCC_OCXO, RF: OCXO_RF, GND: net.GND }}
      schSectionName="OCXO_OSC" schX={0} schY={-6} />

    {/* EFC: F-ADJUST → L1 → VC, C32 4,7 µF (unten), TP1 */}
    <inductor name="L1" inductance="100uH" footprint="axial_p2.54mm_id0.8_od1.6" {...fromKicadPos(125.3719, -110.49)}
      connections={{ pin1: F_ADJUST, pin2: EFC }}
      schSectionName="OCXO_OSC" schX={-5.5} schY={-0.5} />
    <capacitor name="C32" capacitance="4.7uF" footprint="0805" {...fromKicadPos(126.492, -114.046)}
      pcbRotation={botRot(-90)} layer="bottom" connections={{ pin1: EFC, pin2: net.GND }}
      schSectionName="OCXO_OSC" schX={-3.2} schY={-2} schRotation={270} />
    <testpoint name="TP1" footprintVariant="through_hole" holeDiameter="1mm" padDiameter="2mm"
      {...fromKicadPos(124.842, -106.19)} connections={{ pin1: EFC }}
      schSectionName="OCXO_OSC" schX={-3.2} schY={1.5} />

    {/* RF: R91 51 Ω (optional), C35 → 10MHZ, Bias R81 (VCC OCXO) / R82 (GND) */}
    <resistor name="R91" resistance="51" footprint="0805" {...fromKicadPos(151.003, -100.711)}
      pcbRotation={botRot(-90)} layer="bottom" connections={{ pin1: OCXO_RF, pin2: net.GND }}
      schSectionName="OCXO_OUT" schX={6} schY={-3} schRotation={270} />
    <capacitor name="C35" capacitance="10nF" footprint="0805" {...fromKicadPos(155.321, -99.695)}
      pcbRotation={botRot(180)} layer="bottom" connections={{ pin1: CLK10M, pin2: OCXO_RF }}
      schSectionName="OCXO_OUT" schX={7.5} schY={0} schOrientation="vertical" />
    <resistor name="R81" resistance="10k" footprint="0805" {...fromKicadPos(155.305, -96.917)}
      pcbRotation={botRot(0)} layer="bottom" connections={{ pin1: VCC_OCXO, pin2: CLK10M }}
      schSectionName="OCXO_OUT" schX={9.5} schY={1.8} schRotation={270} />
    <resistor name="R82" resistance="10k" footprint="0805" {...fromKicadPos(155.337, -102.505)}
      pcbRotation={botRot(180)} layer="bottom" connections={{ pin1: CLK10M, pin2: net.GND }}
      schSectionName="OCXO_OUT" schX={9.5} schY={-1.8} schRotation={270} />
  </>
)

export const OcxoSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="OCXO" pcbX={0} pcbY={0}>
    {variant === "v42" && <V42Parts />}
    {variant === "v5" && <V5Parts />}
  </group>
)

/* =====================================================================================================================
 * Variante v5 (Paket C-RF, AP-20/AP-22) – docs/02_system_architecture.md Rev. B §2/§3a/§3e, docs/04_v5_integration.md,
 * production/jlcpcb/parts_selection.{md,csv}. Alle SMD oben (JLC Economic), grobe Platzierung nach Zonenplan 3e
 * (Feinlayout Phase D). Entfallen gegenüber V4.2: U10, U11, C35, R81, R82 und der 5-V-OCXO-Pfad (V5_OCXO).
 *
 * Versorgung MV89A (Us 12 V ±5 % [DS]): V12 → Q280 AO4407C (usbpd.tsx, C-PWR-4: Zuschaltung nach eFuse-Anlauf, AP-27
 *   F-28) → OCXO_SW → R80 10 mΩ 2512 (Messshunt, TP220 an OCXO_SW / TP221) → OCXO_FILT →
 *   FB5 ‖ FB220 (2× 120 Ω/2 A 0603, K3) → VCC_OCXO (C33 10 nF, C34 100 µF Elko SMD, C220 10 µF/50 V 1206).
 * EFC: F_ADJUST (Hybrid-Teiler + R102 im DAC-Sheet) → L1 10 µH (K4) → EFC = MV89A Uin; C32 4,7 µF X7R 1206 (C29823, C-8), TP1.
 *   MV89A Uref → OCXO_REF5V (Teiler-Top über JP220/REFSEL im DAC-Sheet).
 * RF: MV89A RF → OCXO_RF, R91 49,9 Ω Abschluss + zwei hochohmige Abgriffe:
 *   (a) Squarer: R221 100 Ω → C221 100 nF → RF_SQ_IN → U203A (LVC2GU04, Rf R222 1 MΩ, Arbeitspunkt VCC/2 = 2,5 V)
 *       → SQ_MID → U203B → CLK10M (zum 74HC390 U12, Controller-Sheet). R81/R82-Bias entfällt (12-V-Gefahr, ARCH §2).
 *   (b) SMA-Puffer: C223 100 nF → RF_TAP_BUF (R223 4k7 an BUF_BIAS 4 V = V8/2) → U206 OPA690, G = 1 + R224/R225 = 2
 *       (R225 über C224 an GND: DC-Verstärkung 1) → R226 49,9 Ω (Rückwärtsterminierung) → C225 100 nF → RF_SMA.
 *       Versorgung V8 (K11 / 04_v5_integration: OPA690 max. 12 V) statt V12_RF. SMA-Buchse setzt Paket C-IO,
 *       hier nur Netz RF_SMA mit Testpunkt TP222. C-8: ganze Pufferstufe am RF-Pin, RF_SMA als CPWG zum SMA.
 * Pinbelegungen: U203 SN74LVC2GU04DCKR (C116660) und U206 OPA690IDBVR (C524799) aus mcp jlc_get_pinout
 *   (EasyEDA-Symbol, Pad = Pin), Footprinter sot363 / sot23_6 haben dieselbe Pad-Nummerierung (tsci inspect footprint).
 * Neue Refs (≥ 200, ARCH 4): U200 (MV89A), U203, U206 (wie parts_selection), sonst Bereich 220–229 (Paket C-RF).
 * ===================================================================================================================== */

/** Netze v5 (Namen ARCH §2; RF_SMA/RF_TAP_BUF/OCXO_REF5V/EFC sheetübergreifend). */
const V5N = {
  V12: net.V12,
  OCXO_SW: net.OCXO_SW, // C-PWR-4: V12 über Q280 (usbpd.tsx) geschaltet, MV89A erst nach eFuse-Anlauf (AP-27 F-28)
  V8: net.V8,
  VCC_LOGIC: net.VCC_LOGIC,
  GND: net.GND,
  OCXO_FILT: "net.OCXO_FILT",
  VCC_OCXO: "net.VCC_OCXO",
  F_ADJUST: net.F_ADJUST,
  EFC: net.EFC,
  OCXO_REF5V: net.OCXO_REF5V,
  OCXO_RF: "net.OCXO_RF",
  RF_SQ_R: "net.RF_SQ_R",
  RF_SQ_IN: "net.RF_SQ_IN",
  SQ_MID: "net.SQ_MID",
  CLK10M: net.CLK10M,
  RF_TAP_BUF: net.RF_TAP_BUF,
  BUF_BIAS: "net.BUF_BIAS",
  BUF_FB: "net.BUF_FB",
  BUF_RG: "net.BUF_RG",
  BUF_OUT: "net.BUF_OUT",
  BUF_SER: "net.BUF_SER",
  RF_SMA: "net.RF_SMA",
} as const

/** LCSC-Nummern (production/jlcpcb/parts_selection.csv). */
const jlc = (c: string) => ({ jlcpcb: [c] })

/**
 * SMD-Elko 6,3 × 7,7 mm (KNSCHA RVE, C2836437), Pads aus mcp jlc_get_pinout (EasyEDA CAP-SMD_BD6.3-L6.6-W6.6-LS7.6-FD):
 * 2 × 3,5 × 1,7 mm bei x = ±2,67 mm. TBD-VERIFY: Polarität (Annahme Pad 1 = Plus, EasyEDA-Konvention „FD“).
 * Wunsch: nach lib/footprints/ verschieben (auch C-PWR braucht ihn für C19/C42/C21).
 */
const ElkoSmd6x7Footprint = () => (
  <footprint>
    <smtpad portHints={["pin1"]} shape="rect" pcbX={-2.67} pcbY={0} width={3.5} height={1.7} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={2.67} pcbY={0} width={3.5} height={1.7} />
    <silkscreenrect pcbX={0} pcbY={0} width={6.8} height={6.8} />
    <silkscreentext text="+" pcbX={-4.9} pcbY={1.6} fontSize={1} />
    <courtyardrect pcbX={0} pcbY={0} width={9.3} height={7.3} />
  </footprint>
)

/**
 * MV89A-Mitte (ARCH 3e, C-6/F-39: 135/60) → Pinorte nach N13 (C-7, Freigabebild docs/review/mv89a_pinlage_freigabe.png):
 * Rückkante RF (114,7/80,3), Uref (135/80,3), Uin (155,3/80,3); Front GND (114,7/39,7), Us (155,3/39,7).
 * C-7 vorläufige Platzierung (Feinlayout Phase D), Luftlinien ab Pin:
 *  - RF-Kette hinten links: R91 (114,7/87) 6,8 mm, R221 8,1 mm, U203 12,5 mm (Pin–Pad).
 *  - C-8: SMA-Puffer am Quellpin (ARCH 3e „Puffer am Quellpin, 50-Ω-Leitung zum SMA“): C223 + U206 mit Bias, Entkopplung und
 *    Rückkopplung im Streifen links neben dem Gehäuse (x 101,3–109,3 / y 64–81,3, zwischen Trennzone x ≤ 101 und Gehäuse
 *    x ≥ 109,5). RF-Pin → C223 6,2 mm, RF_TAP_BUF (R223 – C223 – U206 +IN) ≈ 5,7 mm (vorher ≈ 81 mm). Ausgang R226 49,9 Ω →
 *    C225 → RF_SMA als CPWG 50 Ω (C-9/F-56: 1,2/0,3 mm) zum Winkel-SMA J202 (Signalstift 165/4,2, C-9/F-53), Korridor s.
 *    Puffer-Block unten (≈ 120 mm, Layout Phase D).
 *  - EFC hinten rechts: L1 (152,5/88,2), C32 (156/88,2), TP1 (159,5/88,2), Uin → L1/C32 ≈ 8 mm. F_ADJUST kommt aus der Kammer
 *    (RV2/R102 an deren hinterer rechter Ecke, dac.tsx), OCXO_REF5V von Uref zu JP220 (dac.tsx).
 *  - C-9 (AP-27 F-55), Layout-Vorgaben Phase D (ARCH 3e „Masseführung MV89A“), keine Bauteilverschiebung nötig:
 *    · GND-Sternpunkt = MV89A-GND-Pin (114,7/39,7). Von dort eine eigene Bezugsbahn (Netz GND, ≥ 0,5 mm, nur an ihren Enden
 *      mit der Fläche verbunden, Pour-Abstand ≥ 0,3 mm) zu C32.2 (EFC-Filtermasse) und zur Kammer-GND-Brücke (Bezug von
 *      R104/Teiler, REF5040, DAC). Kein Laststrom auf dieser Bahn.
 *    · Us-Rückstrom getrennt: GND-Pin → Oberseite y ≈ 36–38 → GND von C33/C220/C34 (vorn rechts) → gemeinsam mit der
 *      V12-Zuleitung (Q280 ← U261) zurück zur Quelle (Hin- und Rückleiter übereinander, kleine Schleife), nie über die
 *      Bezugsbahn oder die Kammerbrücke.
 *    · Korridor hinten (y 84–93): CLK10M (5-V-Rechteck U203 → U12 (82/42)) Oberseite ab U203 nach −x auf y ≈ 84,5, in der
 *      Trennzone x ≈ 99,5 nach vorn, Eintritt in die Kammer rechts bei y ≈ 45. F_ADJUST (L1.1 → Via → Unterseite) und
 *      OCXO_REF5V (Uref-THT-Pin, Unterseite) auf der Unterseite y ≈ 91,5–93 nach −x, Eintritt rechts bei y ≈ 90. Abstand
 *      CLK10M ↔ F_ADJUST/OCXO_REF5V/EFC ≥ 3 mm Kante–Kante mit GND-Fläche/Guard (≥ 0,5 mm, Vias ≤ 5 mm) dazwischen, keine
 *      Parallelführung auf der Gegenlage, Kreuzungen nur rechtwinklig; Lanes hier ≈ 7 mm getrennt.
 *    · M3-Messpunkt: DC-Versatz GND-Pin ↔ R104.2 über den Warm-up (Soll < 50 µV ≈ 5·10⁻¹²).
 *  - Us-Versorgung vorn rechts: C33 (155,3/32,8) 7,0 mm, C220, FB5/FB220, R80, C34, TP220/TP221; Q280 + Gate-Netz in usbpd.tsx.
 * U14/R90/C46/C47 (Controller-Sheet) bleiben unter dem Gehäuse (Bodenauflage [M] offen). Halterlöcher aus MV89A_PLACEMENT_V5.
 */
const MC = MV89A_PLACEMENT_V5.center

const V5Parts = () => (
  <>
    <schematicsection name="V5_OCXO_PWR" displayName="MV89A Versorgung" />
    <schematicsection name="V5_OCXO_OSC" displayName="MV89A U200, EFC-Filter" />
    <schematicsection name="V5_OCXO_SQ" displayName="Abschluss + Squarer" />
    <schematicsection name="V5_OCXO_BUF" displayName="SMA-Puffer G = 2" />

    {/* ---------------- Versorgung (C-7: vorn rechts am Us-Pin 155,3/39,7, vor dem Gehäuse) ---------------- */}
    <resistor name="R80" resistance="0.01" footprint="2512" supplierPartNumbers={jlc("C5375464")}
      pcbX={151.5} pcbY={23.5} pcbRotation={0} connections={{ pin1: V5N.OCXO_SW, pin2: V5N.OCXO_FILT }}
      schSectionName="V5_OCXO_PWR" schX={38} schY={10} schRotation={270} />
    <testpoint name="TP220" doNotPlace footprintVariant="pad" padShape="circle" padDiameter="1.5mm" pcbX={145.8} pcbY={23.5}
      connections={{ pin1: V5N.OCXO_SW }} schSectionName="V5_OCXO_PWR" schX={36} schY={12} />
    <testpoint name="TP221" doNotPlace footprintVariant="pad" padShape="circle" padDiameter="1.5mm" pcbX={157.5} pcbY={25.5}
      connections={{ pin1: V5N.OCXO_FILT }} schSectionName="V5_OCXO_PWR" schX={40} schY={9.5} />
    <chip name="FB5" footprint="0603" manufacturerPartNumber="BLM18PG121SN1D"
      supplierPartNumbers={jlc("C14709")} pcbX={151} pcbY={28.8}
      schPinArrangement={{ topSide: { pins: ["pin2"], direction: "left-to-right" }, bottomSide: { pins: ["pin1"], direction: "left-to-right" } }}
      connections={{ pin1: V5N.OCXO_FILT, pin2: V5N.VCC_OCXO }}
      schSectionName="V5_OCXO_PWR" schX={42} schY={10.5} />
    <chip name="FB220" footprint="0603" manufacturerPartNumber="BLM18PG121SN1D"
      supplierPartNumbers={jlc("C14709")} pcbX={151} pcbY={26.8}
      schPinArrangement={{ topSide: { pins: ["pin2"], direction: "left-to-right" }, bottomSide: { pins: ["pin1"], direction: "left-to-right" } }}
      connections={{ pin1: V5N.OCXO_FILT, pin2: V5N.VCC_OCXO }}
      schSectionName="V5_OCXO_PWR" schX={42} schY={9} />
    <capacitor name="C34" capacitance="100uF" maxVoltageRating="35V" polarized footprint={<ElkoSmd6x7Footprint />}
      supplierPartNumbers={jlc("C2836437")} pcbX={143.5} pcbY={30.5} connections={{ pin1: V5N.VCC_OCXO, pin2: V5N.GND }}
      schSectionName="V5_OCXO_PWR" schX={44.5} schY={8.5} schRotation={270} />
    <capacitor name="C220" capacitance="10uF" maxVoltageRating="50V" footprint="1206" supplierPartNumbers={jlc("C13585")}
      pcbX={150.5} pcbY={32.6} pcbRotation={0} connections={{ pin1: V5N.VCC_OCXO, pin2: V5N.GND }}
      schSectionName="V5_OCXO_PWR" schX={46} schY={8.5} schRotation={270} />
    <capacitor name="C33" capacitance="10nF" footprint="0805" supplierPartNumbers={jlc("C1710")}
      pcbX={155.3} pcbY={32.8} connections={{ pin1: V5N.VCC_OCXO, pin2: V5N.GND }}
      schSectionName="V5_OCXO_PWR" schX={47.5} schY={8.5} schRotation={270} />

    {/* ---------------- MV89A (Zone O, Mitte 135/60 seit C-6), Handbestückung ---------------- */}
    <chip name={MV89A_DESIGNATOR} manufacturerPartNumber="MORION MV89A" footprint={<Mv89aFootprint />}
      pcbX={MC.x} pcbY={MC.y} pcbRotation={0} doNotPlace
      pinLabels={MV89A_PIN_LABELS}
      schPinArrangement={{ leftSide: { pins: ["UIN", "UREF"], direction: "top-to-bottom" },
        topSide: { pins: ["US"], direction: "left-to-right" }, rightSide: { pins: ["RF"], direction: "top-to-bottom" },
        bottomSide: { pins: ["GND"], direction: "left-to-right" } }}
      connections={{ US: V5N.VCC_OCXO, GND: V5N.GND, RF: V5N.OCXO_RF, UIN: V5N.EFC, UREF: V5N.OCXO_REF5V }}
      schSectionName="V5_OCXO_OSC" schX={30} schY={0} />

    {/* MV89A-Halterlöcher M3 (Haltebügel/Kabelbinder + Abstandsbolzen zum Gehäuseboden, enclosure/params.py HOLES_MV89A):
        unplattiert, ohne Ref (README Punkt 12 – nicht in der Netzliste). C-6: 103/60 und 167/60. */}
    {MV89A_PLACEMENT_V5.holderHoles.map((h) => (
      <Fragment key={`mvh${h.x}`}>
        <hole pcbX={h.x} pcbY={h.y} diameter="3.2mm" />
      </Fragment>
    ))}

    {/* EFC-Filter (C-7): hinter dem Gehäuse am Uin-Pin 155,3/80,3, EFC ≈ 8 mm (≤ 30 mm, Guard Phase D); F_ADJUST aus der Kammer mit Guard.
        C-9 (F-55): C32.2 über die eigene Bezugsbahn zum GND-Sternpunkt am MV89A-GND-Pin (nicht nur an die Fläche). */}
    <inductor name="L1" inductance="10uH" footprint="0805" supplierPartNumbers={jlc("C1046")}
      pcbX={152.5} pcbY={88.2} pcbRotation={0} connections={{ pin1: V5N.F_ADJUST, pin2: V5N.EFC }}
      schSectionName="V5_OCXO_OSC" schX={24} schY={0.5} />
    {/* C32 (O8, C-8): X5R 0805 25 V (C1779) → X7R 1206 50 V (C29823, Typ schon in der BOM für C262): engerer TK
        (±15 % statt X5R), kein DC-Bias-Verlust bei 0–5 V, gleiches τ ≈ 24 kΩ · 4,7 µF ≈ 0,11 s. C0G ≥ 1 µF und SMD-Folie gibt
        es bei JLC nicht (max. 330 nF C0G 1206 C3837965 / 220 nF C464977, ext.) → C0G-Option nur mit größerem Serien-R und
        bekanntem Uin-Eingangswiderstand (O3/F-07), dokumentiert in parts_selection.md. */}
    <capacitor name="C32" capacitance="4.7uF" footprint="1206" supplierPartNumbers={jlc("C29823")}
      pcbX={156} pcbY={88.2} pcbRotation={90} connections={{ pin1: V5N.EFC, pin2: V5N.GND }}
      schSectionName="V5_OCXO_OSC" schX={26} schY={-1.5} schRotation={270} />
    <testpoint name="TP1" doNotPlace footprintVariant="through_hole" holeDiameter="1mm" padDiameter="2mm"
      pcbX={159.5} pcbY={88.2} connections={{ pin1: V5N.EFC }}
      schSectionName="V5_OCXO_OSC" schX={27} schY={2} />

    {/* ---------------- Abschluss + Squarer + Puffer-Abgriff C223 (C-7: hinter dem RF-Pin 114,7/80,3, ≤ 10 mm) ---------------- */}
    <resistor name="R91" resistance="49.9" footprint="0805" supplierPartNumbers={jlc("C17720")}
      pcbX={114.7} pcbY={87} pcbRotation={0} connections={{ pin1: V5N.OCXO_RF, pin2: V5N.GND }}
      schSectionName="V5_OCXO_SQ" schX={40} schY={-2.5} schRotation={270} />
    <resistor name="R221" resistance="100" footprint="0805" supplierPartNumbers={jlc("C17408")}
      pcbX={118.3} pcbY={87} connections={{ pin1: V5N.RF_SQ_R, pin2: V5N.OCXO_RF }}
      schSectionName="V5_OCXO_SQ" schX={38.5} schY={1} schRotation={180} />
    <capacitor name="C221" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={122} pcbY={87} connections={{ pin1: V5N.RF_SQ_IN, pin2: V5N.RF_SQ_R }}
      schSectionName="V5_OCXO_SQ" schX={41} schY={1} schRotation={180} />
    <chip name="U203" manufacturerPartNumber="SN74LVC2GU04DCKR" footprint="sot363" supplierPartNumbers={jlc("C116660")}
      pcbX={125.6} pcbY={87} pcbRotation={0}
      pinLabels={{ pin1: "A1", pin2: "GND", pin3: "A2", pin4: "Y2", pin5: "VCC", pin6: "Y1" }}
      schPinArrangement={{ leftSide: { pins: ["A1", "A2"], direction: "top-to-bottom" },
        rightSide: { pins: ["Y1", "Y2"], direction: "top-to-bottom" },
        topSide: { pins: ["VCC"], direction: "left-to-right" }, bottomSide: { pins: ["GND"], direction: "left-to-right" } }}
      connections={{ A1: V5N.RF_SQ_IN, Y1: V5N.SQ_MID, A2: V5N.SQ_MID, Y2: V5N.CLK10M, VCC: V5N.VCC_LOGIC, GND: V5N.GND }}
      schSectionName="V5_OCXO_SQ" schX={45} schY={0} />
    <resistor name="R222" resistance="1M" footprint="0805" supplierPartNumbers={jlc("C17514")}
      pcbX={125.6} pcbY={89.4} connections={{ pin1: V5N.RF_SQ_IN, pin2: V5N.SQ_MID }}
      schSectionName="V5_OCXO_SQ" schX={45} schY={3} />
    <capacitor name="C222" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={129.2} pcbY={87} pcbRotation={0} connections={{ pin1: V5N.VCC_LOGIC, pin2: V5N.GND }}
      schSectionName="V5_OCXO_SQ" schX={45} schY={-3} schRotation={270} />

    {/* ---------------- SMA-Puffer am RF-Pin (C-8): Streifen links neben dem MV89A, Spalte A x 103 (Bias, Entkopplung, R225/C224),
        Spalte B x 107,6 (C223, U206, R224, R226, C225), Raster 2,15 mm. U206 rot. 180: rechts OUT/VEE/+IN (y 75,95/76,9/77,85),
        links −IN/DIS/VCC. Wege: RF-Pin (114,7/80,3) → C223 6,2 mm; RF_TAP_BUF R223 → C223 → +IN ≈ 5,7 mm; OUT → R224 2,0 mm, → R226 4,1 mm;
        −IN → R225 1,8 mm, → R224 unter dem U206-Körper ≈ 4,8 mm; V8 an VCC/DIS über C227 100 nF (2,9 mm) + C228 10 µF (V8 kommt
        von U7 LM317 hinten links, C24 bei 118/94,5, ≈ 25 mm). Gehäuse-Courtyard x 109,5 bleibt frei.
        RF_SMA (Layout-Vorgabe Phase D): CPWG mit GND auf der Gegenlage, JLC 2 Lagen 1,6 mm (Dielektrikum h ≈ 1,51 mm,
        εr ≈ 4,5, Cu 35 µm). C-9 (AP-27 F-56): **Leiter 1,2 mm, Spalt 0,3 mm** (vorher 1,2/0,2 = 50,4 Ω nur für t → 0, mit
        35 µm 42–47 Ω). Rechnung (konforme Abbildung Wadell/Gupta, Dickenkorrektur Δ = 1,25 t/π·(1 + ln(4πw/t)) = 0,098 mm,
        w + Δ, s − Δ): t → 0 55,3 Ω; t = 35 µm 49,1…52,3 Ω (Δ…Δ/2), nominal 50,8 Ω; Spalt ±0,05 mm 48,0/53,1 Ω; εr 4,3/4,7
        51,7/49,9 Ω; alle Ecken 45,3–55,6 Ω = 50 Ω ± 10 %. Vor der Bestellung mit dem JLC-Impedanzrechner (JLC04161H-7628
        bzw. 2-Lagen-Stack) gegenprüfen. Via-Zaun ≤ 5 mm beidseitig. Korridor: C225 (108,5/69,7) oben nach vorn bis y 36
        (Gegenlage frei), Via, Unterseite y 36 unter der Gehäusevorderkante (oben GND-Fläche unter dem MV89A) bis x 165,
        dann nach vorn zum THT-Signalstift des Winkel-SMA J202 (165/4,2, lib/panel_io.json); ≈ 120 mm, 1 Via. Bei 10 MHz
        elektrisch kurz (λ/10 in FR4 ≈ 1,4 m), die Rückwärtsterminierung R226 macht die Länge unkritisch; CPWG schirmt. */}
    <capacitor name="C223" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={107.6} pcbY={80.3} pcbRotation={180} connections={{ pin1: V5N.OCXO_RF, pin2: V5N.RF_TAP_BUF }}
      schSectionName="V5_OCXO_BUF" schX={38.5} schY={-12} />
    <resistor name="R223" resistance="4.7k" footprint="0805" supplierPartNumbers={jlc("C17673")}
      pcbX={103} pcbY={80.3} pcbRotation={180} connections={{ pin1: V5N.RF_TAP_BUF, pin2: V5N.BUF_BIAS }}
      schSectionName="V5_OCXO_BUF" schX={41} schY={-14.5} schRotation={270} />
    <resistor name="R227" resistance="10k" footprint="0805" supplierPartNumbers={jlc("C17414")}
      pcbX={103} pcbY={69.55} pcbRotation={180} connections={{ pin1: V5N.V8, pin2: V5N.BUF_BIAS }}
      schSectionName="V5_OCXO_BUF" schX={38} schY={-16} schRotation={270} />
    <resistor name="R228" resistance="10k" footprint="0805" supplierPartNumbers={jlc("C17414")}
      pcbX={103} pcbY={67.4} pcbRotation={0} connections={{ pin1: V5N.BUF_BIAS, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={38} schY={-19} schRotation={270} />
    <capacitor name="C226" capacitance="10uF" footprint="0805" supplierPartNumbers={jlc("C15850")}
      pcbX={103} pcbY={65.25} pcbRotation={0} connections={{ pin1: V5N.BUF_BIAS, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={40} schY={-19} schRotation={270} />
    <chip name="U206" manufacturerPartNumber="OPA690IDBVR" footprint="sot23_6" supplierPartNumbers={jlc("C524799")}
      pcbX={107} pcbY={76.9} pcbRotation={180}
      pinLabels={{ pin1: "OUT", pin2: "VEE", pin3: "IN_P", pin4: "IN_N", pin5: "DIS_N", pin6: "VCC" }}
      schPinArrangement={{ leftSide: { pins: ["IN_P", "IN_N"], direction: "top-to-bottom" },
        rightSide: { pins: ["OUT"], direction: "top-to-bottom" },
        topSide: { pins: ["VCC", "DIS_N"], direction: "left-to-right" }, bottomSide: { pins: ["VEE"], direction: "left-to-right" } }}
      // DIS_N an V+ = dauerhaft aktiv (OPA690: Disable aktiv low)
      connections={{ OUT: V5N.BUF_OUT, VEE: V5N.GND, IN_P: V5N.RF_TAP_BUF, IN_N: V5N.BUF_FB, DIS_N: V5N.V8, VCC: V5N.V8 }}
      schSectionName="V5_OCXO_BUF" schX={45} schY={-13} />
    <capacitor name="C227" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={103} pcbY={73.85} pcbRotation={180} connections={{ pin1: V5N.V8, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={49} schY={-9.5} schRotation={270} />
    <capacitor name="C228" capacitance="10uF" footprint="0805" supplierPartNumbers={jlc("C15850")}
      pcbX={103} pcbY={71.7} pcbRotation={180} connections={{ pin1: V5N.V8, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={50.5} schY={-9.5} schRotation={270} />
    <resistor name="R224" resistance="390" footprint="0805" supplierPartNumbers={jlc("C17655")}
      pcbX={107.6} pcbY={74.0} pcbRotation={0} connections={{ pin1: V5N.BUF_FB, pin2: V5N.BUF_OUT }}
      schSectionName="V5_OCXO_BUF" schX={45} schY={-16.5} />
    <resistor name="R225" resistance="390" footprint="0805" supplierPartNumbers={jlc("C17655")}
      pcbX={103} pcbY={78.15} pcbRotation={180} connections={{ pin1: V5N.BUF_FB, pin2: V5N.BUF_RG }}
      schSectionName="V5_OCXO_BUF" schX={42} schY={-18} schRotation={270} />
    <capacitor name="C224" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={103} pcbY={76.0} pcbRotation={0} connections={{ pin1: V5N.BUF_RG, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={42} schY={-20.5} schRotation={270} />
    <resistor name="R226" resistance="49.9" footprint="0805" supplierPartNumbers={jlc("C17720")}
      pcbX={107.6} pcbY={71.85} pcbRotation={180} connections={{ pin1: V5N.BUF_OUT, pin2: V5N.BUF_SER }}
      schSectionName="V5_OCXO_BUF" schX={49} schY={-13} />
    <capacitor name="C225" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={107.6} pcbY={69.7} pcbRotation={0} connections={{ pin1: V5N.BUF_SER, pin2: V5N.RF_SMA }}
      schSectionName="V5_OCXO_BUF" schX={51.5} schY={-13} />
    <testpoint name="TP222" doNotPlace footprintVariant="pad" padShape="circle" padDiameter="1.5mm" pcbX={108.5} pcbY={67.6} pcbRotation={0}
      connections={{ pin1: V5N.RF_SMA }} schSectionName="V5_OCXO_BUF" schX={54} schY={-13} />
  </>
)
