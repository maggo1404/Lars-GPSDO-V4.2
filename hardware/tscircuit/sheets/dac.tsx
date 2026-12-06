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
 * Variante v5 (Paket C-RF, AP-22): siehe DacV5 unten – EFC-Hybrid (ARCH 3a), Teiler-Top OCXO_REF5V über JP220 (REFSEL),
 * neue Werte R103 56k / RV2 10k / R104 62k, FB4 → 600 Ω 0805 (K2), LCSC-Nummern, grobe Platzierung in Zone H.
 */
import { Soic8IpcFootprint } from "../lib/footprints/soic8_ipc"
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

/** Variante v42 (1:1-Rekonstruktion, unverändert). */
const DacV42 = () => (
  <>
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
  </>
)

/* =====================================================================================================================
 * Variante v5 (AP-22): EFC-Hybrid „Variante H“ (docs/02_system_architecture.md Rev. B §3a)
 *   V_EFC = V_c·R102/(R102+R_c) + V_DAC·k, k = R_c/(R102+R_c); Hub-Default 1,0 V (R_c ≈ 32 kΩ).
 *   Teiler-Top EFC_DIV_TOP: JP220 REFSEL (Lötbrücke 3-polig, Default 1–2 = OCXO_REF5V = MV89A-Uref;
 *   Alternative 2–3 = V_REF für Rückfall Variante G). Teiler EFC_DIV_TOP–R103 56k–RV2 10k (Schleifer F_ADJUST)–R104 62k–GND
 *   (Beispiel Sweet-Spot 2,5 V; Endabgleich nach O3). Last auf Uref ≈ 39 µA.
 *   Feinhub: DAC8531 (VREF = VDD = V_REF 4,096 V) → DAC_OUT → R102 100k → F_ADJUST → L1/C32 (OCXO-Sheet) → EFC.
 * Platzierung grob in Zone H (Kammer innen x 15–85 / y 33–95). C-7 (MV89A-Pinlage N13, Uref/Uin hinten): Teiler JP220/R103/
 * RV2/R104 und R102 an der hinteren rechten Kammerecke (y 85–90), damit OCXO_REF5V (→ Uref 135/80,3) und F_ADJUST (→ L1 am
 * Uin-Pin, ocxo.tsx) hinten austreten. Teiler bleibt bewusst in der Kammer (Gleichlauf-TK, ARCH 3a/3d). Reihe um 180° gedreht
 * (JP220 rechts, Pin 1 = OCXO_REF5V zum Ausgang; RV2 nur Stellrichtung). Feinlayout Phase D.
 * C-9 (AP-27 F-55): R104.2 (Teiler-Fußpunkt) und die Kammer-GND-Brücke hängen über die eigene Bezugsbahn am GND-Sternpunkt
 * MV89A-GND-Pin (114,7/39,7), nicht am Us-Rückstrompfad. F_ADJUST/OCXO_REF5V verlassen die Kammer rechts bei y ≈ 90 auf der
 * Unterseite (Lane y 91,5–93), CLK10M tritt getrennt rechts bei y ≈ 45 ein (≥ 3 mm + GND-Guard, ocxo.tsx / ARCH 3e).
 * ===================================================================================================================== */
const jlc = (c: string) => ({ jlcpcb: [c] })
const EFC_DIV_TOP = "net.EFC_DIV_TOP"

const DacV5 = () => (
  <>
    <schematicsection name="DAC_REF" displayName="Referenz REF5040 (V_REF 4,096 V)" />
    <schematicsection name="DAC_CONV" displayName="DAC8531" />
    <schematicsection name="DAC_EFC" displayName="Ausgang R102 + EFC-Hybridteiler (REFSEL, RV2)" />
    {/* ---- Referenz U16 REF5040 aus V8 über R93/FB4 ---- */}
    <resistor name="R93" schSectionName="DAC_REF" schX={-6} schY={-6} schRotation={270} resistance="10" footprint="0805"
      supplierPartNumbers={jlc("C17415")} pcbX={58} pcbY={56} pcbRotation={90}
      connections={{ pin1: net.V8, pin2: N.REF_RC }} />
    <chip name="FB4" schSectionName="DAC_REF" schX={-6} schY={-8.5}
      schPinArrangement={{ topSide: { pins: ["pin2"], direction: "left-to-right" }, bottomSide: { pins: ["pin1"], direction: "left-to-right" } }}
      footprint="0805" manufacturerPartNumber="GZ2012D601TF" supplierPartNumbers={jlc("C1017")} pcbX={58} pcbY={52} pcbRotation={90}
      connections={{ pin1: N.REF_RC, pin2: N.REF_VIN }} />
    <capacitor name="C49" schSectionName="DAC_REF" schX={-4.5} schY={-11} schRotation={270} capacitance="100nF" footprint="0805"
      supplierPartNumbers={jlc("C49678")} pcbX={61} pcbY={47} pcbRotation={90}
      connections={{ pin1: N.REF_VIN, pin2: net.GND }} />
    <capacitor name="C50" schSectionName="DAC_REF" schX={-3} schY={-11} schRotation={270} capacitance="10uF" footprint="0805"
      supplierPartNumbers={jlc("C15850")} pcbX={58.5} pcbY={47} pcbRotation={90}
      connections={{ pin1: N.REF_VIN, pin2: net.GND }} />
    <chip name="U16" schSectionName="DAC_REF" schX={0} schY={-10} footprint={<Soic8IpcFootprint />} manufacturerPartNumber="REF5040AIDR"
      supplierPartNumbers={jlc("C46274")} pcbX={65} pcbY={52} pcbRotation={0}
      pinLabels={{ pin1: "DNC1", pin2: "VIN", pin3: "TEMP", pin4: "GND", pin5: "TRIM_NR", pin6: "VOUT", pin7: "NC", pin8: "DNC8" }}
      connections={{ VIN: N.REF_VIN, GND: net.GND, TRIM_NR: N.REF_NR, VOUT: net.V_REF }} />
    <capacitor name="C51" schSectionName="DAC_REF" schX={3} schY={-12} schRotation={270} capacitance="1uF" footprint="0805"
      supplierPartNumbers={jlc("C28323")} pcbX={64} pcbY={46.5} pcbRotation={0}
      connections={{ pin1: N.REF_NR, pin2: net.GND }} />
    <capacitor name="C52" schSectionName="DAC_REF" schX={4.5} schY={-10} schRotation={270} capacitance="10uF" footprint="0805"
      supplierPartNumbers={jlc("C15850")} pcbX={68} pcbY={46.5} pcbRotation={0}
      connections={{ pin1: net.V_REF, pin2: net.GND }} />

    {/* ---- DAC U15 DAC8531 (VDD = VREF = V_REF, Soft-SPI) ---- */}
    <chip name="U15" schSectionName="DAC_CONV" schX={0} schY={0} footprint="vssop8" manufacturerPartNumber="DAC8531E/2K5"
      supplierPartNumbers={jlc("C57186")} pcbX={74} pcbY={52} pcbRotation={0}
      pinLabels={{ pin1: "VDD", pin2: "VREF", pin3: "VFB", pin4: "VOUT", pin5: "SYNC", pin6: "SCLK", pin7: "DIN", pin8: "GND" }}
      connections={{
        VDD: net.V_REF, VREF: net.V_REF, VFB: N.DAC_OUT, VOUT: N.DAC_OUT,
        SYNC: N.DAC_SYNC, SCLK: N.DAC_SCLK, DIN: N.DAC_DIN, GND: net.GND,
      }} />
    <capacitor name="C55" schSectionName="DAC_REF" schX={5.5} schY={-10} schRotation={270} capacitance="100nF" footprint="0805"
      supplierPartNumbers={jlc("C49678")} pcbX={72} pcbY={56.5} pcbRotation={0}
      connections={{ pin1: net.V_REF, pin2: net.GND }} />
    <capacitor name="C57" schSectionName="DAC_REF" schX={6.5} schY={-10} schRotation={270} capacitance="10uF" footprint="0805"
      supplierPartNumbers={jlc("C15850")} pcbX={76} pcbY={56.5} pcbRotation={0}
      connections={{ pin1: net.V_REF, pin2: net.GND }} />
    <resistor name="R95" schSectionName="DAC_CONV" schX={-3.5} schY={-1} schRotation={270} resistance="4.7k" footprint="0805"
      supplierPartNumbers={jlc("C17673")} pcbX={79} pcbY={52} pcbRotation={90}
      connections={{ pin1: net.V_REF, pin2: N.DAC_DIN }} />
    <resistor name="R96" schSectionName="DAC_CONV" schX={-2} schY={-1.5} schRotation={270} resistance="4.7k" footprint="0805"
      supplierPartNumbers={jlc("C17673")} pcbX={81.5} pcbY={52} pcbRotation={90}
      connections={{ pin1: net.V_REF, pin2: N.DAC_SCLK }} />

    {/* ---- Ausgang: R102 + Hybridteiler EFC_DIV_TOP–R103–RV2–R104–GND (Schleifer = F_ADJUST) ---- */}
    <resistor name="R102" schSectionName="DAC_EFC" schX={4} schY={0.5} resistance="100k" footprint="0805"
      supplierPartNumbers={jlc("C149504")} pcbX={69} pcbY={85} pcbRotation={0}
      connections={{ pin1: N.DAC_OUT, pin2: N.F_ADJUST }} />
    {/* JP220 REFSEL: 1 = OCXO_REF5V (MV89A Uref, Default gebrückt), 2 = Teiler-Top, 3 = V_REF (Rückfall) */}
    <solderjumper name="JP220" schSectionName="DAC_EFC" schX={10} schY={5.5} footprint="solderjumper3_bridged12" doNotPlace
      bridgedPins={[["1", "2"]]} pcbX={82.5} pcbY={90} pcbRotation={180}
      connections={{ pin1: net.OCXO_REF5V, pin2: EFC_DIV_TOP, pin3: net.V_REF }} />
    <resistor name="R103" schSectionName="DAC_EFC" schX={7} schY={3} schRotation={270} resistance="56k" footprint="0805"
      supplierPartNumbers={jlc("C17756")} pcbX={74} pcbY={90} pcbRotation={180}
      connections={{ pin1: EFC_DIV_TOP, pin2: N.EFC_DIV_H }} />
    {/* RV2 10k Bourns 3224W-1-103E (C81348): JLC-Footprint RES-ADJ-SMD_3224W = Dac3224wFootprint um 180° gedreht
        (gleiche Padgeometrie, Enden 1/3 vertauscht → nur Stellrichtung). Pinlage wie V4.2 (RV2.1 an R103, RV2.3 an R104). */}
    <potentiometer name="RV2" schSectionName="DAC_EFC" schX={7} schY={0.5} maxResistance="10k" pinVariant="three_pin"
      footprint={<Dac3224wFootprint />} manufacturerPartNumber="3224W-1-103E" supplierPartNumbers={jlc("C81348")}
      pcbX={69} pcbY={90} pcbRotation={180}
      connections={{ pin1: N.EFC_DIV_H, pin2: N.F_ADJUST, pin3: N.EFC_DIV_L }} />
    <resistor name="R104" schSectionName="DAC_EFC" schX={7} schY={-2} schRotation={270} resistance="62k" footprint="0805"
      supplierPartNumbers={jlc("C17783")} pcbX={64} pcbY={90} pcbRotation={180}
      connections={{ pin1: N.EFC_DIV_L, pin2: net.GND }} />
  </>
)

export const DacSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  <group name="DAC" pcbX={0} pcbY={0}>
    {variant === "v42" ? <DacV42 /> : <DacV5 />}
  </group>
)
