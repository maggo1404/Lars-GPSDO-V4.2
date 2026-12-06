/**
 * Sheet USBPD – USB-C (nur Power), CH224A-PD-Trigger 12 V, TVS, eFuse, PWR-LED-Logik, V12_OK (nur v5).
 * Paket C-PWR (AP-23 + N12), Phase C. Grundlage: ARCH Rev. C 3b/3c/3e, docs/04_v5_integration.md, N2/N4/N12,
 * production/jlcpcb/parts_selection.csv (LCSC-Nummern).
 *
 * Signalfluss: J260 VBUS → D260 SMBJ15A → U261 TPS259470A (UVLO ≈ 10,4 V, OVLO ≈ 13,8 V, ILIM ≈ 3,1 A, Rampe ≈ 10–20 ms)
 *              → V12 (eFuse-Ausgang direkt; Shunt/Strommessung N9 entfallen, N12: Netzteil 12 V / 3 A).
 *              CC1/CC2 direkt an U260 CH224A, CFG1 = 24 kΩ → 12-V-Anforderung (N4: nur 12 V, kein Fallback).
 * Kein Verpolschutz (N2). Liefert die Quelle kein 12-V-PDO, bleibt VBUS bei 5 V → UVLO hält die eFuse aus,
 * PWR-LED rot (N4).
 *
 * PWR-LED (ARCH 3b, LEDs sitzen am Frontpanel, J204 im Paket C-IO):
 *  - grün: V12 → R272 4k7 → LED_PWR_G_A (Kathode am Panel auf GND).
 *  - rot:  VBUS → R273 1k8 → LED_PWR_R_A ((5 V − 1,9 V)/1k8 ≈ 1,7 mA bei 5 V; bei 12 V über Q261 6,7 mA, 80 mW, AP-27 F-10). Bicolor-LED mit gemeinsamer Kathode (C52034714) an J204 (Paket C-IO):
 *          gemeinsame Kathode = LED_PWR_R_K, hier über R276 0 Ω auf GND gelegt (Brücke statt Netzverschmelzung, damit
 *          LED_PWR_R_K als eigenes Netz in der Netzliste bleibt und bei getrennten Kathoden umbestückt werden kann).
 *          Q261 AO3400A schließt die rote LED kurz (Drain LED_PWR_R_A, Source GND), sobald V12 anliegt.
 *          Gate an V12_OK (Teiler 100k/68k ≈ 4,9 V) statt direkt an V12: AO3400A V_GS max ±12 V < 12,6 V (PD +5 %).
 *  - V12_OK: V12 → R274 100k → V12_OK → R275 68k → GND (12 V → 4,86 V) → Nano D2.
 *
 * DATENBLÄTTER: CH224A-, TPS25947- und Buchsen-Datenblatt waren über den Proxy NICHT abrufbar (pcbparts.dev-Datenblatt-
 * Link, ti.com: 403/nicht erreichbar). Pinbelegungen stammen aus pcbparts.dev jlc_get_pinout (EasyEDA-Symbol = Pad-
 * Nummern). Schwellen-/Formelwerte sind mit TBD-VERIFY markiert und vor der Bestellung gegen die Datenblätter zu prüfen.
 *
 * Referenzen (Block C-PWR 260–299, Vorgabe Hauptagent): J260, D260, U260, U261, Q261, R262–R268, R271–R276, C260–C266.
 */
import type { SheetProps } from "../lib/config"
import { net } from "../lib/config"
import { Essop10Footprint, Qfn10Rpw2x2Footprint, UsbC6pFootprint } from "../lib/footprints/cpwr_footprints"

// --- Netze ------------------------------------------------------------------------------------------
const GND = net.GND
const VBUS = net.VBUS
const V12 = net.V12
const V12_OK = net.V12_OK
const CC1 = "net.CC1"
const CC2 = "net.CC2"
const PD_CFG1 = "net.PD_CFG1"
const EFUSE_UVLO = "net.EFUSE_UVLO"
const EFUSE_OVLO = "net.EFUSE_OVLO"
const EFUSE_OVLO_M = "net.EFUSE_OVLO_M"
const EFUSE_ILM = "net.EFUSE_ILM"
const EFUSE_ITIMER = "net.EFUSE_ITIMER"
const EFUSE_DVDT = "net.EFUSE_DVDT"
const EFUSE_PGTH = "net.EFUSE_PGTH"
const LED_PWR_G_A = "net.LED_PWR_G_A"
const LED_PWR_R_A = "net.LED_PWR_R_A"
const LED_PWR_R_K = "net.LED_PWR_R_K" // gemeinsame Kathode der PWR-Bicolor-LED (J204, C-IO)

/** LCSC-Teilenummer (parts_selection.csv bzw. pcbparts.dev-Suche, Basic bevorzugt). */
const jlc = (c: string) => ({ supplierPartNumbers: { jlcpcb: [c] } })
/** Oberseite, Boardkoordinaten (mm, Ursprung vorne links, +y hinten), Zone P x 101–185 / y 90–110 (ARCH 3e). */
const at = (pcbX: number, pcbY: number, pcbRotation = 0) => ({ pcbX, pcbY, pcbRotation })
const sch = (x: number, y: number, rot = 0) => ({
  schSectionName: "USBPD",
  schX: x,
  schY: y,
  ...(rot ? { schRotation: rot } : {}),
})

const UsbPdV5 = () => (
  <>
    <schematicsection name="USBPD" displayName="USB-C PD 12 V, eFuse, PWR-LED, V12_OK" />

    {/* ── J260 USB-C 6P nur Power (C30167331), Rückkante, Öffnung nach +y (pcbRotation 180) ──
        Pins (EasyEDA): A5 CC1, B5 CC2, A9/B9 VBUS, A12/B12 GND, 13/14 Schirm → GND. */}
    <connector name="J260" manufacturerPartNumber="TYPE-C 6P WTL10.0 108" footprint={<UsbC6pFootprint />}
      {...at(170, 105.5, 180)} {...jlc("C30167331")}
      pinLabels={{ pin1: "CC1", pin2: "CC2", pin3: "VBUS_A", pin4: "VBUS_B", pin5: "GND_A", pin6: "GND_B", pin7: "SH13", pin8: "SH14" }}
      schPinArrangement={{
        rightSide: { pins: ["VBUS_A", "VBUS_B", "CC1", "CC2", "GND_A", "GND_B", "SH13", "SH14"], direction: "top-to-bottom" },
      }}
      schWidth={1.67}
      {...sch(-10, 0)}
      connections={{ CC1: CC1, CC2: CC2, VBUS_A: VBUS, VBUS_B: VBUS, GND_A: GND, GND_B: GND, SH13: GND, SH14: GND }} />

    {/* ── U260 CH224A (C42459160) ESSOP-10 ──
        Pins lt. pcbparts.dev jlc_get_pinout(C42459160): 1 VHV, 2 CFG2/SCL, 3 CFG3/SDA, 4 DP, 5 DM, 6 CC2, 7 CC1,
        8 VBUS, 9 CFG1, 10 PG, 11 GND (EP).
        TBD-VERIFY (Datenblatt CH224A): VHV direkt an VBUS (Versorgung 4–30 V lt. LCSC); CFG1 = 24 kΩ → 12 V
        (Wert vom CH224K übernommen); CFG2/CFG3 im Widerstandsmodus offen; DP/DM ohne Datenleitungen offen;
        PG (Open-Drain) ungenutzt. */}
    <chip name="U260" manufacturerPartNumber="CH224A" footprint={<Essop10Footprint />} {...at(177, 94.5, 0)} {...jlc("C42459160")}
      pinLabels={{ pin1: "VHV", pin2: "CFG2", pin3: "CFG3", pin4: "DP", pin5: "DM", pin6: "CC2", pin7: "CC1", pin8: "VBUS",
        pin9: "CFG1", pin10: "PG", pin11: "EP_GND" }}
      noConnect={["CFG2", "CFG3", "DP", "DM", "PG"]}
      schPinArrangement={{
        leftSide: { pins: ["CC1", "CC2", "DP", "DM"], direction: "top-to-bottom" },
        rightSide: { pins: ["CFG1", "CFG2", "CFG3", "PG"], direction: "top-to-bottom" },
        topSide: { pins: ["VHV", "VBUS"], direction: "left-to-right" },
        bottomSide: { pins: ["EP_GND"], direction: "left-to-right" },
      }}
      {...sch(-4, -4)}
      connections={{ VHV: VBUS, VBUS: VBUS, CC1: CC1, CC2: CC2, CFG1: PD_CFG1, EP_GND: GND }} />
    <resistor name="R262" resistance="24k" footprint="0805" {...at(182.5, 92, 90)} {...jlc("C17575")} {...sch(0, -5.5, 270)}
      connections={{ pin1: PD_CFG1, pin2: GND }} />
    <capacitor name="C260" capacitance="1uF" footprint="0805" {...at(172, 91.5, 0)} {...jlc("C28323")} {...sch(-3.1, 3, 270)}
      connections={{ pin1: VBUS, pin2: GND }} />

    {/* ── Eingangsschutz ── */}
    <chip name="D260" manufacturerPartNumber="SMBJ15A" footprint="smb" {...at(176.5, 102, 90)} {...jlc("C19077569")}
      pinLabels={{ pin1: "K", pin2: "A" }}
      schPinArrangement={{ topSide: { pins: ["K"], direction: "left-to-right" }, bottomSide: { pins: ["A"], direction: "left-to-right" } }}
      schHeight={0.51} {...sch(-7, 3)} connections={{ K: VBUS, A: GND }} />
    {/* VBUS-Kapazität vor der eFuse ≤ 10 µF (USB-C cSnkBulk, AP-27 F-04): C260 1 µ + C262 4,7 µ + C263 0,1 µ = 5,8 µF */}
    <capacitor name="C262" capacitance="4.7uF" footprint="1206" {...at(171.5, 98.5, 90)} {...jlc("C29823")} {...sch(-5.5, 3, 270)}
      connections={{ pin1: VBUS, pin2: GND }} />
    <capacitor name="C263" capacitance="100nF" footprint="0805" {...at(163.5, 107.5, 0)} {...jlc("C49678")} {...sch(-4.3, 3, 270)}
      connections={{ pin1: VBUS, pin2: GND }} />

    {/* ── U261 eFuse TPS259470ARPWR (C3662799) QFN-10 2×2 ──
        Pins lt. pcbparts.dev jlc_get_pinout(C3662799): 1 EN/UVLO, 2 OVLO, 3 PG, 4 FLT#/PGTH, 5 IN, 6 OUT, 7 DVDT,
        8 GND, 9 ILM, 10 ITIMER.
        Dimensionierung (TBD-VERIFY gegen TI-Datenblatt TPS25947, Schwellen hier mit 1,20 V angenommen):
          UVLO: 1,20 V · (1 + 33k/4k3)          = 10,41 V  (AP-27 F-01: bisher 33k/4k7 = 9,63 V – Rechenfehler, korrigiert;
                4,12k für 10,81 V gibt es nur als Extended → 4k3 Preferred C17667. Bedingung: UVLO fallend > 9,45 V
                (9-V-PDO +5 %) und steigend < 11,4 V – Hysterese laut Datenblatt prüfen, TBD-VERIFY)
          OVLO: 1,20 V · (1 + (100k+4k7)/10k)   = 1,20 · 11,47 = 13,76 V  (nachgerechnet, ARCH 3b: ≈ 13,8 V)
          ILIM: R_ILM = 2,4 kΩ (C17526, Basic; 2,49k nur Extended) → 7500 A·Ω / 2400 Ω = 3,13 A (Annahme
                I_LIM = 7500 A·Ω / R_ILM, Toleranz laut Datenblatt, TBD-VERIFY). N12: Netzteil USB-C PD 12 V / 3 A; das ILIM liegt
                4 % über dem PDO – im Kurzschlussfall begrenzt die eFuse, die Quelle schaltet ggf. per eigener OCP ab.
          DVDT (AP-27 F-21, Startenergie; ersetzt Rev.-B-Ziel ≥ 30 ms): Annahme TI-eFuse-Logik t_ramp = V_OUT · C_dVdt / I_dVdt
                mit I_dVdt ≈ 2…4 µA (TBD-VERIFY, TPS25947-Datenblatt: I_dVdt bzw. Verstärkung G_dVdt nachschlagen; bei
                G_dVdt > 1 C265 entsprechend skalieren, Ziel 10–20 ms).
                → C265 = 3,3 nF (C1613, 0603 X7R 50 V, Basic; 0805 3,3 nF gibt es nur als Extended):
                  t_ramp = 12 V · 3,3 nF / 4 µA = 9,9 ms … / 2 µA = 19,8 ms.
                Ladung hinter der eFuse: ≈ 0,33 mF an V12 (C21/C19/C34 je 100 µ, C220/C266/C20 je 10 µ) + ≈ 0,25 mF hinter
                U7/U8/U9 (≈ 8 V) → Q ≈ 0,33 mF·12 V + 0,25 mF·8 V = 5,96 mC (≈ 0,58 mF gesamt).
                Ladestrom I_C = Q / t_ramp = 0,60 A (9,9 ms) … 0,30 A (19,8 ms).
                Spitzenstrom (Heizung NICHT gesperrt, N12; lt. Zeitbereichsrechnung AP-27 F-22 liegt die Spitze in Rampenmitte bei ≈ 2,66 A / 2,26 A): MV89A-Kaltstart 1,5 A [DS] + Heizung 0,265 A
                + Logik/V8 0,16 A = 1,93 A + I_C → 2,53 A (9,9 ms) … 2,23 A (19,8 ms)  ≤ 2,7 A (Vorgabe).
                Abstand zu ILIM 3,13 A: 0,60 A (19 %) … 0,90 A; zum 3-A-PDO: 0,47 A … 0,77 A.
                Energie in U261 während der Rampe (V_OUT linear 0 → 12 V, Abfall 12 V − V_OUT):
                  Ladeanteil ≈ 6 V · Q ≈ 36 mJ (unabhängig von t_ramp);
                  ohmsche Last (alles ∝ V_OUT): P̄ = 12 V · 1,93 A / 6 = 3,85 W → E ≈ 0,074 J (9,9 ms) … 0,112 J (19,8 ms);
                  Konstantstromlast (MV89A 1,5 A + Logik 0,16 A konstant, Heizung ohmsch): P̄ = 6 V · 1,66 A + 2 V · 0,265 A
                  = 10,5 W → E ≈ 0,140 J (9,9 ms) … 0,244 J (19,8 ms).
                  Vergleich Rev. B (10 nF, 30–60 ms, ohne Heizung): 0,09–0,54 J → Worst Case etwa halbiert.
                  Spitzenleistung zu Rampenbeginn (Konstantstrom): 12 V · (1,66 A + I_C) ≈ 27 W (9,9 ms) bzw. 24 W
                  (19,8 ms) – gegen Start-up-SOA / Thermal-Shutdown der TPS25947 prüfen (TBD-VERIFY, Messung M1/M2).
                KOMPROMISS: 2,2 nF (6,6–13,2 ms) gäbe I_C bis 0,90 A → Spitze 2,83 A > 2,7 A (verworfen); 4,7 nF (14–28 ms)
                hielte die Spitze bei 2,14–2,35 A, aber E bis 0,33 J. 3,3 nF erfüllt beide Vorgaben (10–20 ms, ≤ 2,7 A).
          ITIMER 10 nF (Überstrom-Blankzeit, TBD-VERIFY).
        PG (Pin 3) offen; Pin 4 (FLT#-Ausgang bzw. PGTH-Eingang je nach Variante) über 100k auf GND – unkritisch für
        beide Lesarten (TBD-VERIFY). */}
    <chip name="U261" manufacturerPartNumber="TPS259470ARPWR" footprint={<Qfn10Rpw2x2Footprint />} {...at(159, 99, 0)}
      {...jlc("C3662799")}
      pinLabels={{ pin1: "EN_UVLO", pin2: "OVLO", pin3: "PG", pin4: "FLT_PGTH", pin5: "IN", pin6: "OUT", pin7: "DVDT",
        pin8: "GND", pin9: "ILM", pin10: "ITIMER" }}
      noConnect={["PG"]}
      schPinArrangement={{
        leftSide: { pins: ["IN", "EN_UVLO", "OVLO"], direction: "top-to-bottom" },
        rightSide: { pins: ["OUT", "PG", "FLT_PGTH"], direction: "top-to-bottom" },
        bottomSide: { pins: ["DVDT", "ILM", "ITIMER", "GND"], direction: "left-to-right" },
      }}
      schWidth={2.725}
      {...sch(4, 3)}
      connections={{ IN: VBUS, OUT: V12, EN_UVLO: EFUSE_UVLO, OVLO: EFUSE_OVLO, FLT_PGTH: EFUSE_PGTH,
        DVDT: EFUSE_DVDT, ILM: EFUSE_ILM, ITIMER: EFUSE_ITIMER, GND: GND }} />
    <resistor name="R263" resistance="33k" footprint="0805" {...at(155, 105, 0)} {...jlc("C17633")} {...sch(0.5, 5.5, 270)}
      connections={{ pin1: VBUS, pin2: EFUSE_UVLO }} />
    <resistor name="R264" resistance="4.3k" footprint="0805" {...at(155, 103, 0)} {...jlc("C17667")} {...sch(0.5, 2.5, 270)}
      connections={{ pin1: EFUSE_UVLO, pin2: GND }} />
    <resistor name="R265" resistance="100k" footprint="0805" {...at(159, 105, 0)} {...jlc("C149504")} {...sch(-1.5, 6.5, 270)}
      connections={{ pin1: VBUS, pin2: EFUSE_OVLO_M }} />
    <resistor name="R266" resistance="4.7k" footprint="0805" {...at(159, 107, 0)} {...jlc("C17673")} {...sch(-1.5, 4, 270)}
      connections={{ pin1: EFUSE_OVLO_M, pin2: EFUSE_OVLO }} />
    <resistor name="R267" resistance="10k" footprint="0805" {...at(155, 107, 0)} {...jlc("C17414")} {...sch(-1.5, 1.5, 270)}
      connections={{ pin1: EFUSE_OVLO, pin2: GND }} />
    <resistor name="R268" resistance="2.4k" footprint="0805" {...at(162.5, 96.2, 90)} {...jlc("C17526")} {...sch(4, -0.5, 270)}
      connections={{ pin1: EFUSE_ILM, pin2: GND }} />
    <capacitor name="C264" capacitance="10nF" footprint="0805" {...at(165, 96.2, 90)} {...jlc("C1710")} {...sch(5.5, -0.5, 270)}
      connections={{ pin1: EFUSE_ITIMER, pin2: GND }} />
    <capacitor name="C265" capacitance="3.3nF" footprint="0603" {...at(160, 96.2, 90)} {...jlc("C1613")} {...sch(2.5, -0.5, 270)}
      connections={{ pin1: EFUSE_DVDT, pin2: GND }} />
    <resistor name="R271" resistance="100k" footprint="0805" {...at(163, 101, 90)} {...jlc("C149504")} {...sch(8.5, 2, 270)}
      connections={{ pin1: EFUSE_PGTH, pin2: GND }} />
    <capacitor name="C266" capacitance="10uF" footprint="1206" {...at(156, 97.5, 90)} {...jlc("C13585")} {...sch(7, 4.5, 270)}
      connections={{ pin1: V12, pin2: GND }} />

    {/* ── PWR-LED-Logik und V12_OK (ARCH 3b) ── */}
    <resistor name="R272" resistance="4.7k" footprint="0805" {...at(150, 93.5, 90)} {...jlc("C17673")} {...sch(11, 3, 270)}
      connections={{ pin1: V12, pin2: LED_PWR_G_A }} />
    <resistor name="R273" resistance="1.8k" footprint="0805" {...at(152.5, 93.5, 90)} {...jlc("C17398")} {...sch(13, 3, 270)}
      connections={{ pin1: VBUS, pin2: LED_PWR_R_A }} />
    <chip name="Q261" manufacturerPartNumber="AO3400A" footprint="sot23" {...at(156, 92.5, 0)} {...jlc("C20917")}
      pinLabels={{ pin1: "G", pin2: "S", pin3: "D" }}
      schPinArrangement={{
        leftSide: { pins: ["G"], direction: "top-to-bottom" },
        topSide: { pins: ["D"], direction: "left-to-right" },
        bottomSide: { pins: ["S"], direction: "left-to-right" },
      }}
      schHeight={0.6}
      {...sch(13, -0.5)} connections={{ G: V12_OK, S: GND, D: LED_PWR_R_A }} />
    <resistor name="R276" resistance="0" footprint="0805" {...at(165, 92, 90)} {...jlc("C17477")} {...sch(15.5, -0.5, 270)}
      connections={{ pin1: LED_PWR_R_K, pin2: GND }} />
    <resistor name="R274" resistance="100k" footprint="0805" {...at(159.5, 92, 90)} {...jlc("C149504")} {...sch(10, -1, 270)}
      connections={{ pin1: V12, pin2: V12_OK }} />
    <resistor name="R275" resistance="68k" footprint="0805" {...at(162, 92, 90)} {...jlc("C17801")} {...sch(10, -3.5, 270)}
      connections={{ pin1: V12_OK, pin2: GND }} />
  </>
)

export const UsbPdSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="USBPD" pcbX={0} pcbY={0}>
    {variant === "v5" && <UsbPdV5 />}
  </group>
)
