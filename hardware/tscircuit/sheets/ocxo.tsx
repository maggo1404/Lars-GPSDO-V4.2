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
 * EFC: F_ADJUST (Hybrid-Teiler + R102 im DAC-Sheet) → L1 10 µH (K4) → EFC = MV89A Uin; C32 4,7 µF (C1779), TP1.
 *   MV89A Uref → OCXO_REF5V (Teiler-Top über JP220/REFSEL im DAC-Sheet).
 * RF: MV89A RF → OCXO_RF, R91 49,9 Ω Abschluss + zwei hochohmige Abgriffe:
 *   (a) Squarer: R221 100 Ω → C221 100 nF → RF_SQ_IN → U203A (LVC2GU04, Rf R222 1 MΩ, Arbeitspunkt VCC/2 = 2,5 V)
 *       → SQ_MID → U203B → CLK10M (zum 74HC390 U12, Controller-Sheet). R81/R82-Bias entfällt (12-V-Gefahr, ARCH §2).
 *   (b) SMA-Puffer: C223 100 nF → RF_TAP_BUF (R223 4k7 an BUF_BIAS 4 V = V8/2) → U206 OPA690, G = 1 + R224/R225 = 2
 *       (R225 über C224 an GND: DC-Verstärkung 1) → R226 49,9 Ω (Rückwärtsterminierung) → C225 100 nF → RF_SMA.
 *       Versorgung V8 (K11 / 04_v5_integration: OPA690 max. 12 V) statt V12_RF. SMA-Buchse setzt Paket C-IO,
 *       hier nur Netz RF_SMA mit Testpunkt TP222.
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
 * MV89A-Mitte (ARCH 3e, C-6/F-39: 135/60, vorher 140/60) → Pinorte as_drawn: Uin (114,7/39,7), Uref (135/39,7),
 * RF (155,3/39,7), GND (155,3/80,3), Us (114,7/80,3). Mit dem MV89A um −5 mm in x verschoben: TP1, Abschluss/Squarer-Reihe
 * (R91, R221, C221, U203, R222, C222) und der Puffer-Abgriff C223; U14/R90/C46/C47 im Controller-Sheet. Nicht verschoben:
 * Us-Versorgung (R80/FB5/FB220/C33/C34/C220/TP220/TP221, Zone P hinter dem Gehäuse, Us-Pin jetzt näher: C33 ≈ 7,6 mm) und
 * der SMA-Puffer (U206 …, bleibt am SMA 10 MHz). Halterlöcher (M3-NPTH) aus MV89A_PLACEMENT_V5.holderHoles.
 */
const MC = MV89A_PLACEMENT_V5.center

const V5Parts = () => (
  <>
    <schematicsection name="V5_OCXO_PWR" displayName="MV89A Versorgung" />
    <schematicsection name="V5_OCXO_OSC" displayName="MV89A U200, EFC-Filter" />
    <schematicsection name="V5_OCXO_SQ" displayName="Abschluss + Squarer" />
    <schematicsection name="V5_OCXO_BUF" displayName="SMA-Puffer G = 2" />

    {/* ---------------- Versorgung (Zone P, hinter dem Gehäuse am Us-Pin) ---------------- */}
    <resistor name="R80" resistance="0.01" footprint="2512" supplierPartNumbers={jlc("C5375464")}
      pcbX={112} pcbY={92} pcbRotation={0} connections={{ pin1: V5N.OCXO_SW, pin2: V5N.OCXO_FILT }}
      schSectionName="V5_OCXO_PWR" schX={38} schY={10} schRotation={270} />
    <testpoint name="TP220" doNotPlace footprintVariant="pad" padShape="circle" padDiameter="1.5mm" pcbX={108} pcbY={95}
      connections={{ pin1: V5N.OCXO_SW }} schSectionName="V5_OCXO_PWR" schX={36} schY={12} />
    <testpoint name="TP221" doNotPlace footprintVariant="pad" padShape="circle" padDiameter="1.5mm" pcbX={116} pcbY={95}
      connections={{ pin1: V5N.OCXO_FILT }} schSectionName="V5_OCXO_PWR" schX={40} schY={9.5} />
    <chip name="FB5" footprint="0603" manufacturerPartNumber="BLM18PG121SN1D"
      supplierPartNumbers={jlc("C14709")} pcbX={119} pcbY={93}
      schPinArrangement={{ topSide: { pins: ["pin2"], direction: "left-to-right" }, bottomSide: { pins: ["pin1"], direction: "left-to-right" } }}
      connections={{ pin1: V5N.OCXO_FILT, pin2: V5N.VCC_OCXO }}
      schSectionName="V5_OCXO_PWR" schX={42} schY={10.5} />
    <chip name="FB220" footprint="0603" manufacturerPartNumber="BLM18PG121SN1D"
      supplierPartNumbers={jlc("C14709")} pcbX={119} pcbY={90.5}
      schPinArrangement={{ topSide: { pins: ["pin2"], direction: "left-to-right" }, bottomSide: { pins: ["pin1"], direction: "left-to-right" } }}
      connections={{ pin1: V5N.OCXO_FILT, pin2: V5N.VCC_OCXO }}
      schSectionName="V5_OCXO_PWR" schX={42} schY={9} />
    <capacitor name="C34" capacitance="100uF" maxVoltageRating="35V" polarized footprint={<ElkoSmd6x7Footprint />}
      supplierPartNumbers={jlc("C2836437")} pcbX={126} pcbY={92} connections={{ pin1: V5N.VCC_OCXO, pin2: V5N.GND }}
      schSectionName="V5_OCXO_PWR" schX={44.5} schY={8.5} schRotation={270} />
    <capacitor name="C220" capacitance="10uF" maxVoltageRating="50V" footprint="1206" supplierPartNumbers={jlc("C13585")}
      pcbX={132} pcbY={92} pcbRotation={90} connections={{ pin1: V5N.VCC_OCXO, pin2: V5N.GND }}
      schSectionName="V5_OCXO_PWR" schX={46} schY={8.5} schRotation={270} />
    <capacitor name="C33" capacitance="10nF" footprint="0805" supplierPartNumbers={jlc("C1710")}
      pcbX={117} pcbY={87.5} connections={{ pin1: V5N.VCC_OCXO, pin2: V5N.GND }}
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

    {/* EFC-Filter: an der Kammerwand innen (Zone H rechts, x ≈ 83), EFC ≤ 30 mm zu Uin mit Guard (Phase D) */}
    <inductor name="L1" inductance="10uH" footprint="0805" supplierPartNumbers={jlc("C1046")}
      pcbX={82} pcbY={42} pcbRotation={0} connections={{ pin1: V5N.F_ADJUST, pin2: V5N.EFC }}
      schSectionName="V5_OCXO_OSC" schX={24} schY={0.5} />
    <capacitor name="C32" capacitance="4.7uF" footprint="0805" supplierPartNumbers={jlc("C1779")}
      pcbX={83.5} pcbY={45} pcbRotation={90} connections={{ pin1: V5N.EFC, pin2: V5N.GND }}
      schSectionName="V5_OCXO_OSC" schX={26} schY={-1.5} schRotation={270} />
    <testpoint name="TP1" doNotPlace footprintVariant="through_hole" holeDiameter="1mm" padDiameter="2mm"
      pcbX={105} pcbY={40} connections={{ pin1: V5N.EFC }}
      schSectionName="V5_OCXO_OSC" schX={27} schY={2} />

    {/* ---------------- Abschluss + Squarer (vor dem RF-Pin 155,3/39,7, ≤ 10 mm; C-6: −5 mm in x) ---------------- */}
    <resistor name="R91" resistance="49.9" footprint="0805" supplierPartNumbers={jlc("C17720")}
      pcbX={155.3} pcbY={32.5} pcbRotation={90} connections={{ pin1: V5N.OCXO_RF, pin2: V5N.GND }}
      schSectionName="V5_OCXO_SQ" schX={40} schY={-2.5} schRotation={270} />
    <resistor name="R221" resistance="100" footprint="0805" supplierPartNumbers={jlc("C17408")}
      pcbX={151} pcbY={31} connections={{ pin1: V5N.RF_SQ_R, pin2: V5N.OCXO_RF }}
      schSectionName="V5_OCXO_SQ" schX={38.5} schY={1} schRotation={180} />
    <capacitor name="C221" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={147} pcbY={31} connections={{ pin1: V5N.RF_SQ_IN, pin2: V5N.RF_SQ_R }}
      schSectionName="V5_OCXO_SQ" schX={41} schY={1} schRotation={180} />
    <chip name="U203" manufacturerPartNumber="SN74LVC2GU04DCKR" footprint="sot363" supplierPartNumbers={jlc("C116660")}
      pcbX={143} pcbY={30} pcbRotation={0}
      pinLabels={{ pin1: "A1", pin2: "GND", pin3: "A2", pin4: "Y2", pin5: "VCC", pin6: "Y1" }}
      schPinArrangement={{ leftSide: { pins: ["A1", "A2"], direction: "top-to-bottom" },
        rightSide: { pins: ["Y1", "Y2"], direction: "top-to-bottom" },
        topSide: { pins: ["VCC"], direction: "left-to-right" }, bottomSide: { pins: ["GND"], direction: "left-to-right" } }}
      connections={{ A1: V5N.RF_SQ_IN, Y1: V5N.SQ_MID, A2: V5N.SQ_MID, Y2: V5N.CLK10M, VCC: V5N.VCC_LOGIC, GND: V5N.GND }}
      schSectionName="V5_OCXO_SQ" schX={45} schY={0} />
    <resistor name="R222" resistance="1M" footprint="0805" supplierPartNumbers={jlc("C17514")}
      pcbX={143} pcbY={33.5} connections={{ pin1: V5N.RF_SQ_IN, pin2: V5N.SQ_MID }}
      schSectionName="V5_OCXO_SQ" schX={45} schY={3} />
    <capacitor name="C222" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={139} pcbY={30} pcbRotation={90} connections={{ pin1: V5N.VCC_LOGIC, pin2: V5N.GND }}
      schSectionName="V5_OCXO_SQ" schX={45} schY={-3} schRotation={270} />

    {/* ---------------- SMA-Puffer (rechts vor dem RF-Pin, Richtung Front/IO-Zone) ---------------- */}
    <capacitor name="C223" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={159.5} pcbY={31} connections={{ pin1: V5N.OCXO_RF, pin2: V5N.RF_TAP_BUF }}
      schSectionName="V5_OCXO_BUF" schX={38.5} schY={-12} />
    <resistor name="R223" resistance="4.7k" footprint="0805" supplierPartNumbers={jlc("C17673")}
      pcbX={168} pcbY={33} pcbRotation={90} connections={{ pin1: V5N.RF_TAP_BUF, pin2: V5N.BUF_BIAS }}
      schSectionName="V5_OCXO_BUF" schX={41} schY={-14.5} schRotation={270} />
    <resistor name="R227" resistance="10k" footprint="0805" supplierPartNumbers={jlc("C17414")}
      pcbX={175} pcbY={33} pcbRotation={90} connections={{ pin1: V5N.V8, pin2: V5N.BUF_BIAS }}
      schSectionName="V5_OCXO_BUF" schX={38} schY={-16} schRotation={270} />
    <resistor name="R228" resistance="10k" footprint="0805" supplierPartNumbers={jlc("C17414")}
      pcbX={177.5} pcbY={33} pcbRotation={90} connections={{ pin1: V5N.BUF_BIAS, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={38} schY={-19} schRotation={270} />
    <capacitor name="C226" capacitance="10uF" footprint="0805" supplierPartNumbers={jlc("C15850")}
      pcbX={180} pcbY={33} pcbRotation={90} connections={{ pin1: V5N.BUF_BIAS, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={40} schY={-19} schRotation={270} />
    <chip name="U206" manufacturerPartNumber="OPA690IDBVR" footprint="sot23_6" supplierPartNumbers={jlc("C524799")}
      pcbX={168} pcbY={28} pcbRotation={0}
      pinLabels={{ pin1: "OUT", pin2: "VEE", pin3: "IN_P", pin4: "IN_N", pin5: "DIS_N", pin6: "VCC" }}
      schPinArrangement={{ leftSide: { pins: ["IN_P", "IN_N"], direction: "top-to-bottom" },
        rightSide: { pins: ["OUT"], direction: "top-to-bottom" },
        topSide: { pins: ["VCC", "DIS_N"], direction: "left-to-right" }, bottomSide: { pins: ["VEE"], direction: "left-to-right" } }}
      // DIS_N an V+ = dauerhaft aktiv (OPA690: Disable aktiv low)
      connections={{ OUT: V5N.BUF_OUT, VEE: V5N.GND, IN_P: V5N.RF_TAP_BUF, IN_N: V5N.BUF_FB, DIS_N: V5N.V8, VCC: V5N.V8 }}
      schSectionName="V5_OCXO_BUF" schX={45} schY={-13} />
    <capacitor name="C227" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={164} pcbY={27} pcbRotation={90} connections={{ pin1: V5N.V8, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={49} schY={-9.5} schRotation={270} />
    <capacitor name="C228" capacitance="10uF" footprint="0805" supplierPartNumbers={jlc("C15850")}
      pcbX={161.5} pcbY={27} pcbRotation={90} connections={{ pin1: V5N.V8, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={50.5} schY={-9.5} schRotation={270} />
    <resistor name="R224" resistance="390" footprint="0805" supplierPartNumbers={jlc("C17655")}
      pcbX={172} pcbY={29} connections={{ pin1: V5N.BUF_FB, pin2: V5N.BUF_OUT }}
      schSectionName="V5_OCXO_BUF" schX={45} schY={-16.5} />
    <resistor name="R225" resistance="390" footprint="0805" supplierPartNumbers={jlc("C17655")}
      pcbX={172} pcbY={26} connections={{ pin1: V5N.BUF_FB, pin2: V5N.BUF_RG }}
      schSectionName="V5_OCXO_BUF" schX={42} schY={-18} schRotation={270} />
    <capacitor name="C224" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={175.5} pcbY={26} connections={{ pin1: V5N.BUF_RG, pin2: V5N.GND }}
      schSectionName="V5_OCXO_BUF" schX={42} schY={-20.5} schRotation={270} />
    <resistor name="R226" resistance="49.9" footprint="0805" supplierPartNumbers={jlc("C17720")}
      pcbX={168} pcbY={24} connections={{ pin1: V5N.BUF_OUT, pin2: V5N.BUF_SER }}
      schSectionName="V5_OCXO_BUF" schX={49} schY={-13} />
    <capacitor name="C225" capacitance="100nF" footprint="0805" supplierPartNumbers={jlc("C49678")}
      pcbX={168} pcbY={21} connections={{ pin1: V5N.BUF_SER, pin2: V5N.RF_SMA }}
      schSectionName="V5_OCXO_BUF" schX={51.5} schY={-13} />
    <testpoint name="TP222" doNotPlace footprintVariant="pad" padShape="circle" padDiameter="1.5mm" pcbX={168} pcbY={17.5}
      connections={{ pin1: V5N.RF_SMA }} schSectionName="V5_OCXO_BUF" schX={54} schY={-13} />
  </>
)
