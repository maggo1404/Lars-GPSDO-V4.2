/**
 * Sheet DAC – DAC8531, REF5040, EFC-Teiler (AP-12)
 *
 * Quelle: hardware/reference/v4_2_netlist_jlc.json (massgeblich, JLC-Lage von RV2), v4_2_parts.json (Wert, Footprint,
 * Position, Rotation, Seite), Schaltplan DAC.png. Netznamen nach docs/02_system_architecture.md §2 (Netztabelle).
 *
 * Bauteile (16, alle Oberseite): U15 DAC8531 (VSSOP-8), U16 REF5040AD (SOIC-8), R93 10R, FB4 BLM21AH102SN1D,
 * C49 100nF, C50 10uF, C51 1uF, C52 10uF, C55 100nF, C57 10uF, R95/R96 4K7, R102 100K, R103 5K1, RV2 2K (3224W), R104 13K.
 *
 * Netze (IPC-Name → hier):
 *   global:  GND → GND, +8V → V8, V-REF → V_REF, MISO/CLK/SS → DAC_DIN/DAC_SCLK/DAC_SYNC (zu A1, Controller),
 *            F-ADJUST → F_ADJUST (zu L1, OCXO)
 *   lokal:   NET-(FB4-PAD1) → REF_RC, NET-(U16-VIN) → REF_VIN, TRIM/NR → REF_NR, NET-(U15-VFB) → DAC_OUT,
 *            ET-(R103-PAD2) → EFC_DIV_H (R103.2–RV2.1), ET-(R104-PAD1) → EFC_DIV_L (R104.1–RV2.3)
 *   unbeschaltet: U16.1 (DNC), U16.3 (TEMP), U16.7 (NC), U16.8 (DNC)
 *
 * Variante v5: vorerst identisch zu v42 (Änderungen – Teilerwerte, REFSEL – folgen in Phase C).
 */
import { fromKicadPos, net, type SheetProps } from "../lib/config"
import { Dac3224wFootprint } from "../lib/footprints/dac_3224w"

/** Lokale Netze dieses Sheets (Arch. §2). */
const N = {
  DAC_DIN: "net.DAC_DIN",
  DAC_SCLK: "net.DAC_SCLK",
  DAC_SYNC: "net.DAC_SYNC",
  DAC_OUT: "net.DAC_OUT",
  F_ADJUST: "net.F_ADJUST",
  EFC_DIV_H: "net.EFC_DIV_H",
  EFC_DIV_L: "net.EFC_DIV_L",
  REF_RC: "net.REF_RC",
  REF_VIN: "net.REF_VIN",
  REF_NR: "net.REF_NR",
} as const

export const DacSheet = ({ variant: _variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  <group name="DAC" pcbX={0} pcbY={0}>
    {/* Schaltplan-Abschnitte (nur Darstellung, PCB unverändert) */}
    <schematicsection name="DAC_REF" displayName="Referenz REF5040 (V_REF 4,096 V)" />
    <schematicsection name="DAC_CONV" displayName="DAC8531" />
    <schematicsection name="DAC_EFC" displayName="Ausgang R102 + EFC-Teiler RV2" />
    {/* ---- Referenz U16 REF5040 aus +8 V über R93/FB4 ---- */}
    <resistor name="R93" schSectionName="DAC_REF" schX={-6} schY={-6} schRotation={270} resistance="10" footprint="0805" {...fromKicadPos(75.6158, -156.1356)} pcbRotation={90}
      connections={{ pin1: net.V8, pin2: N.REF_RC }} />
    <chip name="FB4" schSectionName="DAC_REF" schX={-6} schY={-8.5}
      schPinArrangement={{ topSide: { pins: ["pin2"], direction: "left-to-right" }, bottomSide: { pins: ["pin1"], direction: "left-to-right" } }} footprint="0805" manufacturerPartNumber="BLM21AH102SN1D" {...fromKicadPos(75.6158, -151.6746)}
      pcbRotation={90} connections={{ pin1: N.REF_RC, pin2: N.REF_VIN }} />
    <capacitor name="C49" schSectionName="DAC_REF" schX={-4.5} schY={-11} schRotation={270} capacitance="100nF" footprint="0805" {...fromKicadPos(78.8924, -150.557)} pcbRotation={0}
      connections={{ pin1: N.REF_VIN, pin2: net.GND }} />
    <capacitor name="C50" schSectionName="DAC_REF" schX={-3} schY={-11} schRotation={270} capacitance="10uF" footprint="0805" {...fromKicadPos(78.8924, -152.8684)} pcbRotation={0}
      connections={{ pin1: N.REF_VIN, pin2: net.GND }} />
    <chip name="U16" schSectionName="DAC_REF" schX={0} schY={-10} footprint="soic8" manufacturerPartNumber="REF5040AD" {...fromKicadPos(76.1238, -144.4498)}
      pcbRotation={90}
      pinLabels={{ pin1: "DNC1", pin2: "VIN", pin3: "TEMP", pin4: "GND", pin5: "TRIM_NR", pin6: "VOUT", pin7: "NC", pin8: "DNC8" }}
      connections={{ VIN: N.REF_VIN, GND: net.GND, TRIM_NR: N.REF_NR, VOUT: net.V_REF }} />
    <capacitor name="C51" schSectionName="DAC_REF" schX={3} schY={-12} schRotation={270} capacitance="1uF" footprint="0805" {...fromKicadPos(78.1304, -138.2087)} pcbRotation={90}
      connections={{ pin1: N.REF_NR, pin2: net.GND }} />
    <capacitor name="C52" schSectionName="DAC_REF" schX={4.5} schY={-10} schRotation={270} capacitance="10uF" footprint="0805" {...fromKicadPos(75.184, -138.1872)} pcbRotation={90}
      connections={{ pin1: net.V_REF, pin2: net.GND }} />

    {/* ---- DAC U15 DAC8531 (VDD = VREF = V_REF, Soft-SPI) ---- */}
    <chip name="U15" schSectionName="DAC_CONV" schX={0} schY={0} footprint="vssop8" manufacturerPartNumber="DAC8531" {...fromKicadPos(77.937, -127.0664)}
      pcbRotation={0}
      pinLabels={{ pin1: "VDD", pin2: "VREF", pin3: "VFB", pin4: "VOUT", pin5: "SYNC", pin6: "SCLK", pin7: "DIN", pin8: "GND" }}
      connections={{
        VDD: net.V_REF, VREF: net.V_REF, VFB: N.DAC_OUT, VOUT: N.DAC_OUT,
        SYNC: N.DAC_SYNC, SCLK: N.DAC_SCLK, DIN: N.DAC_DIN, GND: net.GND,
      }} />
    <capacitor name="C55" schSectionName="DAC_REF" schX={5.5} schY={-10} schRotation={270} capacitance="100nF" footprint="0805" {...fromKicadPos(72.3744, -126.3298)} pcbRotation={180}
      connections={{ pin1: net.V_REF, pin2: net.GND }} />
    <capacitor name="C57" schSectionName="DAC_REF" schX={6.5} schY={-10} schRotation={270} capacitance="10uF" footprint="0805" {...fromKicadPos(72.3744, -123.8406)} pcbRotation={180}
      connections={{ pin1: net.V_REF, pin2: net.GND }} />
    <resistor name="R95" schSectionName="DAC_CONV" schX={-3.5} schY={-1} schRotation={270} resistance="4.7k" footprint="0805" {...fromKicadPos(82.763, -125.7202)} pcbRotation={-90}
      connections={{ pin1: net.V_REF, pin2: N.DAC_DIN }} />
    <resistor name="R96" schSectionName="DAC_CONV" schX={-2} schY={-1.5} schRotation={270} resistance="4.7k" footprint="0805" {...fromKicadPos(85.8872, -125.771)} pcbRotation={-90}
      connections={{ pin1: net.V_REF, pin2: N.DAC_SCLK }} />

    {/* ---- Ausgang: R102 + Mittenteiler V_REF–R103–RV2–R104–GND (Schleifer = F_ADJUST) ---- */}
    <resistor name="R102" schSectionName="DAC_EFC" schX={4} schY={0.5} resistance="100k" footprint="0805" {...fromKicadPos(75.7522, -133.1214)} pcbRotation={0}
      connections={{ pin1: N.DAC_OUT, pin2: N.F_ADJUST }} />
    <resistor name="R103" schSectionName="DAC_EFC" schX={7} schY={3} schRotation={270} resistance="5.1k" footprint="0805" {...fromKicadPos(89.2048, -134.2898)} pcbRotation={180}
      connections={{ pin1: net.V_REF, pin2: N.EFC_DIV_H }} />
    {/* RV2: JLC-Pinlage (RV2.1 an R103, RV2.3 an R104), Footprint lib/footprints/dac_3224w.tsx; BOM-Zusatz 3224W-1-202E */}
    <potentiometer name="RV2" schSectionName="DAC_EFC" schX={7} schY={0.5} maxResistance="2k" pinVariant="three_pin" footprint={<Dac3224wFootprint />}
      manufacturerPartNumber="3224W-1-202E" {...fromKicadPos(83.3374, -133.1214)} pcbRotation={-90}
      connections={{ pin1: N.EFC_DIV_H, pin2: N.F_ADJUST, pin3: N.EFC_DIV_L }} />
    <resistor name="R104" schSectionName="DAC_EFC" schX={7} schY={-2} schRotation={270} resistance="13k" footprint="0805" {...fromKicadPos(84.3186, -129.3876)} pcbRotation={180}
      connections={{ pin1: N.EFC_DIV_L, pin2: net.GND }} />
  </group>
)
