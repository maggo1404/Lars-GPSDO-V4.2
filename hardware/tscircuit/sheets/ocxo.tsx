/**
 * Sheet OCXO (AP-13) – Variante v42: 1:1-Rekonstruktion V4.2 (OCXO.png, IPC JLC-Variante maßgeblich).
 * v5: vorerst identisch zu v42; MV89A-Umbau folgt in AP-20/AP-21 (lib/mv89a_params.ts).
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
import { fromKicadPos, net, type SheetProps } from "../lib/config"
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
    {/* v5 vorerst = v42 (AP-20/AP-21 ersetzen U10/U11 durch MV89A) */}
    {(variant === "v42" || variant === "v5") && <V42Parts />}
  </group>
)
