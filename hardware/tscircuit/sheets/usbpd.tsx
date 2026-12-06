/**
 * Sheet USBPD – USB-C (nur Power), CH224A-PD-Trigger 12 V, TVS, eFuse, PWR-LED-Logik, V12_OK (nur v5).
 * Paket C-PWR (AP-23 + N12), Phase C. Grundlage: ARCH Rev. C 3b/3c/3e, docs/04_v5_integration.md, N2/N4/N12,
 * production/jlcpcb/parts_selection.csv (LCSC-Nummern).
 *
 * Signalfluss: J260 VBUS → D260 SMBJ15A → U261 TPS259470A (UVLO 10,4 V, OVLO 13,8 V, ILIM 3,33 A typ. (2,93–3,66 A),
 *              Rampe 0 → 12 V typ. 19,8 ms (11,5–54 ms)) → V12 (eFuse-Ausgang direkt; Shunt/Strommessung N9 entfallen,
 *              N12: Netzteil 12 V / 3 A).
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
 * DATENBLÄTTER (Paket C-PWR-3, jetzt im Repo):
 *  [CH224]  docs/datasheets/WCH_CH224_datasheet_V2.0.pdf (WCH CH224Q/CH224A, V2.0)
 *  [TPS]    docs/datasheets/TI_TPS25947_datasheet.pdf (TI SLVSFC9C, Rev. Mai 2026)
 *  [AO]     docs/datasheets/AOS_AO4407C_datasheet.pdf (AOS AO4407C, Rev. 1.0 Nov. 2019; Q280, C-5/AP-27 F-36)
 * Die USB-C-Buchse J260 hat weiterhin kein Datenblatt (TBD-VERIFY in cpwr_footprints.tsx).
 *
 * MV89A-Zuschaltung (C-PWR-4, AP-27 F-28/F-29): Q280 AO4407C schaltet V12 → OCXO_SW (vor R80/FB5/C34/C220) erst nach
 *  dem eFuse-Anlauf zu. Freigabe OCXO_EN = RC an V12 (R282/R283/C282) ∧ AUXOFF (U261 Pin 3, Wired-AND), Rücksetzen bei
 *  V12-Einbruch über D280. Rechnung und Zeitablauf am Block „MV89A-ZUSCHALTUNG“ unten.
 *
 * Referenzen (Block C-PWR 260–299, Vorgabe Hauptagent): J260, D260, U260, U261, Q261, R262–R268, R272–R276, C260–C266
 * (R271 entfällt seit C-PWR-3); C-PWR-4: Q280, Q281, R280–R283, C280–C282, D280, D281.
 */
import type { SheetProps } from "../lib/config"
import { net } from "../lib/config"
import { Essop10Footprint, Qfn10Rpw2x2Footprint, UsbC6pFootprint } from "../lib/footprints/cpwr_footprints"
import { Soic8IpcFootprint } from "../lib/footprints/soic8_ipc"
import { PANEL_POS } from "../lib/mechanics"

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
const LED_PWR_G_A = "net.LED_PWR_G_A"
const LED_PWR_R_A = "net.LED_PWR_R_A"
const LED_PWR_R_K = "net.LED_PWR_R_K" // gemeinsame Kathode der PWR-Bicolor-LED (J204, C-IO)
const OCXO_SW = net.OCXO_SW // geschaltete MV89A-Versorgung (Q280-Drain → R80 im OCXO-Sheet, TP220)
const OCXO_SW_G = "net.OCXO_SW_G" // Gate Q280
const OCXO_GDRV = "net.OCXO_GDRV" // Drain Q281 → R281
const OCXO_EN = "net.OCXO_EN" // Freigabeknoten: RC an V12 ∧ AUXOFF (Open-Drain), Q281-Gate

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
        C-6 (AP-27 F-44): x 170 → 175,45 (mittig zwischen den M2-Bolzen des NEO-Moduls bei x 167,95/182,95, je ≈ 1,2 mm
        Luft Bohrung ↔ Pad); bleibt an der Rückkante unter der Modul-SMA (Panel-Steg USB-C ↔ GPS-Loch, enclosure/params.py).
        Pins (EasyEDA): A5 CC1, B5 CC2, A9/B9 VBUS, A12/B12 GND, 13/14 Schirm → GND.
        C-9 (AP-27 F-58): jedes der vier Schirm-Langlöcher hat einen eigenen Port (SH13A/B, SH14A/B, alle GND) – vorher
        waren die zweiten Laschen-Pads `pin7/pin8_internal_1` ohne Netz. Lage aus lib/panel_io.json (Gehäuse PANEL_IO USB_C). */}
    <connector name="J260" manufacturerPartNumber="TYPE-C 6P WTL10.0 108" footprint={<UsbC6pFootprint />}
      {...PANEL_POS.J260} {...jlc("C30167331")}
      pinLabels={{ pin1: "CC1", pin2: "CC2", pin3: "VBUS_A", pin4: "VBUS_B", pin5: "GND_A", pin6: "GND_B", pin7: "SH13A", pin8: "SH14A",
        pin9: "SH13B", pin10: "SH14B" }}
      schPinArrangement={{
        rightSide: { pins: ["VBUS_A", "VBUS_B", "CC1", "CC2", "GND_A", "GND_B", "SH13A", "SH13B", "SH14A", "SH14B"], direction: "top-to-bottom" },
      }}
      schWidth={1.67}
      {...sch(-10, 0)}
      connections={{ CC1: CC1, CC2: CC2, VBUS_A: VBUS, VBUS_B: VBUS, GND_A: GND, GND_B: GND,
        SH13A: GND, SH13B: GND, SH14A: GND, SH14B: GND }} />

    {/* ── U260 CH224A (C42459160) ESSOP-10, gegen [CH224] geprüft ──
        Gehäuse: ESSOP10 3,9 mm, Raster 1,00 mm, Thermal-Pad = Pin 0/GND ([CH224] Tab. 3-1, §9.1).
        Pins [CH224] Tab. 4-1 (CH224A): 0 GND (EPAD), 1 VHV, 2 CFG2/SCL, 3 CFG3/SDA, 4 DP, 5 DM, 6 CC2, 7 CC1, 8 VBUS,
        9 CFG1, 10 PG – identisch mit der Zuordnung hier (pin11 = EPAD).
        Beschaltung nach Referenzschaltung [CH224] §6.1.1 (Einzelwiderstand):
          VHV (Pin 1): direkt an VBUS, 1 µF gegen GND (C260 CL21B105KBFNNNE 50 V; VHV abs. max. 32 V, Betrieb 3,3–30 V, §8.1.1/8.2.1).
          VBUS (Pin 8): „needs to be shorted to VHV“ (Tab. 4-1) → an VBUS. Hinweis: §7.1 nennt für CH224A-VBUS „3.8V tolerant“,
            Tab. 8.1.1 dagegen 32 V (V_IOHV: PG, VBUS) und §7.2.1 verlangt die 10k-Serie des CH224K durch 0 Ω zu ersetzen –
            §7.1 ist ein Kopierfehler, maßgeblich sind Tab. 4-1, 8.1.1 und die Referenzschaltung.
          CFG1 (Pin 9): R262 24 kΩ → GND = 12 V (Tab. 5-1: 6,8k 9 V / 24k 12 V / 56k 15 V / 120k 20 V / 210k 28 V). Nachbarwerte
            liegen Faktor 2,3–3,5 entfernt, 1 % ist unkritisch. CFG1 abs. max. 3,8 V (nur Widerstand, kein Pull-up).
          CFG2/CFG3: im Einzelwiderstandsmodus „can be left floating“ (§5.2.1, §6.1.1; interne Pull-ups 7–15 kΩ). Dabei ist
            automatisch I²C aktiv (Adresse 0x22/0x23, §5.2.3) – hier ungenutzt.
          DP/DM: nur für BC1.2/QC am USB-Datenpaar; die 6-Pin-Buchse hat keine D+/D− → offen (nur PD).
          CC1/CC2: direkt an die Buchse, keine externen Rd (Referenzschaltung).
          PG (Pin 10): Open-Drain, aktiv low – ungenutzt.
        F-23 (Strom im Request): [CH224] beschreibt keinen Mindeststrom und keine Prüfung des PDO-Stroms. Der verfügbare Strom
          der aktuellen Stufe steht nur im I²C-Register 0x50 (Einheit 50 mA, §5.2.3). Ein 12-V/2-A-PDO wird also ohne Warnung
          angenommen → Hinweis „12-V-PDO ≥ 3 A“ bleibt Pflicht (Doku). Option (nicht umgesetzt): CFG2/SCL, CFG3/SDA an den
          I²C-Bus, Firmware liest 0x50 und warnt bei < 3 A. */}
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

    {/* ── Eingangsschutz ── C-8 (AP-27 F-49): D260 senkrecht rechts neben J260 (182,6/97,6, rot. 270: K oben bei y 99,75
        Richtung VBUS_A, A unten), vorher quer 0,74 mm vor der Padreihe (C-6: 176,3/100,5). Vor J260 bleibt so ein Fanout-
        Streifen y 98,0–102,4 / x 172,4–180,3 (zwischen U260-Oberkante, C262 und der Padreihe y 102,97): alle 6 Pins
        (Raster 1,1 mm) laufen nach −y aus; VBUS_A/VBUS_B als ≥ 1-mm-Bus quer bei y ≈ 100 zu D260-K und C262/C260,
        CC1/CC2 nach unten zu U260, GND_B per Via, GND_A (Pad 178,2/102,97) auf kurzem Weg an das vordere linke Schirm-
        Langloch SH13B (Port pin9, 179,75/103,83, seit C-9/F-58 Netz GND) bzw. per Via in die GND-Fläche.
        Abstände: K-Pad ↔ M2-Bolzen SW 4 (182,95/104,63) 1,3 mm, A-Pad ↔ R262 0,8 mm, Kante 1,25 mm. */}
    <chip name="D260" manufacturerPartNumber="SMBJ15A" footprint="smb" {...at(182.6, 97.6, 270)} {...jlc("C19077569")}
      pinLabels={{ pin1: "K", pin2: "A" }}
      schPinArrangement={{ topSide: { pins: ["K"], direction: "left-to-right" }, bottomSide: { pins: ["A"], direction: "left-to-right" } }}
      schHeight={0.51} {...sch(-7, 3)} connections={{ K: VBUS, A: GND }} />
    {/* VBUS-Kapazität vor der eFuse ≤ 10 µF (USB-C cSnkBulk, AP-27 F-04): C260 1 µ + C262 4,7 µ + C263 0,1 µ = 5,8 µF */}
    <capacitor name="C262" capacitance="4.7uF" footprint="1206" {...at(171.5, 98.5, 90)} {...jlc("C29823")} {...sch(-5.5, 3, 270)}
      connections={{ pin1: VBUS, pin2: GND }} />
    <capacitor name="C263" capacitance="100nF" footprint="0805" {...at(163.5, 107.5, 0)} {...jlc("C49678")} {...sch(-4.3, 3, 270)}
      connections={{ pin1: VBUS, pin2: GND }} />

    {/* ── U261 eFuse TPS259470ARPWR (C3662799, Lager 7 675) QFN-10 2 × 2 mm (RPW), gegen [TPS] geprüft ──
        Variante [TPS] §4 Tab. „Device Comparison“: 470A = einstellbares OVLO, aktive Strombegrenzung, Pin 3 AUXOFF, Pin 4 FLT,
          Auto-Retry (t_RST 110 ms, §6.6). Bewusst gewählt: aktive Strombegrenzung (474 = Circuit-Breaker würde im Überlastfall
          abschalten), Auto-Retry (L = Latch-off bräuchte ein Ab-/Anstecken), OVLO statt fester OVC-Klemme (472: 13,8 V-Klemme
          mit Dauerverlust). Alternativen bei JLC: 470L nicht gelistet, 472A C3662789, 474A C3662807, 474L C2864845.
        Pins [TPS] Tab. 5-1/Abb. 5-1 (Draufsicht): 1 EN/UVLO, 2 OVLO, 3 AUXOFF (470x, Open-Drain), 4 FLT (470x, Open-Drain,
          aktiv low), 5 IN, 6 OUT, 7 DVDT, 8 GND, 9 ILM, 10 ITIMER – kein Exposed Pad.
          AP-27-Frage „Pin 4 FLT/PGTH“: PGTH gibt es nur bei 472/474; beim 470A ist Pin 4 ein Ausgang. Der frühere Pull-down
          R271 100k hatte keine Funktion und entfällt; FLT bleibt offen (zulässig, nur EN/UVLO, OVLO, ILM dürfen nicht offen
          sein). AUXOFF (Pin 3) treibt seit C-PWR-4 den Freigabeknoten OCXO_EN der MV89A-Zuschaltung (s. u.).
        UVLO [TPS] §7.3.2 Gl. 1, §6.5 (V_UVLO(R) 1,183/1,20/1,223 V, V_UVLO(F) 1,076/1,09/1,116 V):
          R263 33k / R264 4k3: V_ein = 1,20 V · 37,3k/4,3k = 10,41 V (10,26–10,61 V; mit 1 % R 10,08–10,80 V),
          V_aus = 1,09 V · 8,674 = 9,46 V (9,17–9,85 V). Bedingungen: 9-V-PDO +5 % = 9,45 V < 10,08 V (schaltet nicht ein),
          12-V-PDO −5 % = 11,4 V > 10,80 V (schaltet sicher ein). EN-Pin bei 12,6 V: 1,45 V (≤ 5 V ROC, abs. max. 6,5 V).
          Teilerstrom 0,32 mA ≫ 20 · 0,1 µA Leckstrom (§8.2.2.2).
        OVLO [TPS] §7.3.3 Gl. 2, §6.5 (V_OV(R)/V_OV(F) wie UVLO): R265 100k + R266 4k7 / R267 10k:
          ein = 1,20 V · 11,47 = 13,76 V (13,57–14,03 V; mit 1 % R 13,32–14,29 V) > 12,6 V; Wiedereinschalten unter
          12,50 V (12,12–13,04 V). OVLO-Pin bei 12 V 1,05 V (ROC 0,5–1,5 V; bei 5 V 0,44 V – dann ist die eFuse ohnehin per
          UVLO aus). SMBJ15A V_BR ≥ 16,7 V > 14,29 V. Nach einem OVLO-Ereignis startet der 470x strombegrenzt ohne dVdt (§7.3.3).
        ILIM [TPS] §7.3.5.3 Gl. 7: R_ILM = 3334 / I_LIM (A·Ω). Toleranz aus Tab. 6.5 (R_ILM 1,65k: 1,80/2,028/2,20 A;
          750 Ω: 3,96/4,452/4,84 A) → −11 %/+9 %. ROC R_ILM 549–6650 Ω, UL 2367 verlangt ≥ 750 Ω.
          FEHLER IM ALTSTAND: Annahme 7500 A·Ω/R → 2,4k sollte 3,13 A geben, echt 3334/2400 = 1,39 A (< MV89A-Kaltstart).
          NEU R268 = 1,0 kΩ (C17513, basic): I_LIM = 3,33 A typ., 2,93 A min (−11 %, −1 % R), 3,66 A max (+9 %, +1 % R).
          Untergrenze 2,93 A ≥ Zuschaltspitze MV89A 2,46 A (Worst Case, s. u. „MV89A-ZUSCHALTUNG“) + 0,47 A (16 %);
          eFuse-Anlauf selbst (ohne MV89A) ≤ 0,93 A; Warm-up 2,01 A über Minuten.
          Schneller Abschaltpfad 2 × I_LIM ≈ 6,7 A (I_SC, §7.3.5.4), fest 22 A (I_FT). Unterhalb V_OUT 1,9 V faltet die
          Begrenzung zurück (Foldback, Wert nicht spezifiziert). Beim Anlauf wirkt ILIM ohne ITIMER-Verzögerung (§7.3.5.3,
          Abb. 7-10, Note 3 unter der Abbildung; AP-27 F-38e): Übersteigt der Anlaufstrom I_LIM, wird er begrenzt (Rampe verlängert sich), nicht abgeschaltet.
          ILM-Pin < 50 pF (§7.3.6) → R268 direkt am Pin, kurze Leitung.
        ITIMER [TPS] §7.3.5.3 Gl. 8, §6.5 (ΔV 1,286/1,51/1,741 V, I 1,2/1,8/2,5 µA): C264 10 nF → t = 1,51 V · 10 nF / 1,8 µA
          = 8,4 ms (5,1–14,5 ms) Überstrom-Blankzeit (bis 2 × I_LIM) im Betrieb. C-Spannungsfestigkeit ≥ 4 V (ROC) – 50 V.
        DVDT [TPS] §7.3.5.1 Gl. 4: C_dVdt [pF] = 2000 / SR [V/ms] (I_dVdt 0,81/2,21/3,82 µA, §6.5; SR ∝ I_dVdt).
          C265 3,3 nF (C1613, 50 V ≥ V_IN + 5 V): SR = 0,606 V/ms typ. → 0 → 12 V in 19,8 ms typ., 11,5 ms (I_dVdt max)
          … 54 ms (I_dVdt min). [TPS] §6.7: bei 12 V und 3300 pF t_R(10–90 %) 15,4 ms, t_ON 17,7 ms – passt.
          Das Datenblatt-Beispiel §8.2.2.3 nutzt dieselben 3300 pF für 20 ms.
        EINSCHALTVORGANG (C-PWR-4, Zeitbereich, Skript wie AP-27 Anhang C / Re-Test 3; I = ΣC·dV/dt + I_Last):
          Der MV89A hängt seit C-PWR-4 hinter Q280 und ist während der eFuse-Rampe abgetrennt (AUXOFF hält OCXO_EN low).
          C an V12 jetzt ≈ 220 µF (C19/C21 je 100 µ, C20/C266 je 10 µ, C15 10 nF (nicht 1 µF, AP-27 F-38a), 100-nF-Abblockung;
          C34/C220 liegen hinter Q280), an 8 V 162 µF, an 4–5 V 155 µF; Last Heizung 0,265 A ohmsch, Logik + Puffer 0,19 A.
            t_Rampe 11,5 ms: I_Spitze 0,93 A, E  48 mJ, P_Spitze 7,2 W, ΔT_j ≈ 73 K
            t_Rampe 19,8 ms: I_Spitze 0,70 A, E  62 mJ, P_Spitze 5,2 W, ΔT_j ≈ 61 K
            t_Rampe 54 ms:   I_Spitze 0,50 A, E 119 mJ, P_Spitze 3,3 W, ΔT_j ≈ 48 K
          Thermik nach [TPS] Abb. 6-36 („Time to Thermal Shut-Down During Inrush“, T_SD 154 °C, §6.5; abgelesen ≈ 0,1 ms @
            90 W, 1 ms @ 20 W, 6 ms @ 10 W, 30 ms @ 8 W, 400 ms @ 6 W, 10 s @ 2,5 W) mit Z_th(t) = 129 K / P(t) und
            Überlagerung über den Leistungsverlauf. Gegenprobe Modell: Abb. 6-42 (12 V, 470 µF, 5 Ω, 3300 pF) → 9,0 W,
            129 mJ, ≈ 120 K; alter Stand mit ohmschem MV89A an V12 114–134 K (F-28). Neu ≤ 73 K → Reserve zu 129 K
            (T_SD − 25 °C) ≥ 56 K, bei T_A 35 °C ≥ 46 K. Alle Ecken liegen unter dem Datenblattfall Abb. 6-42.
            Foldback unter V_OUT 1,9 V (§7.3.5.3 Note 2) unkritisch: bei < 2 V zieht V12 nur C-Ladestrom + Heizung < 0,4 A.
          Altstand (MV89A direkt an V12, Re-Test 3): 2,03–2,54 A, 83–590 mJ, ΔT_j 114–245 K → F-28, durch Q280 erledigt.
          MV89A-ZUSCHALTUNG (Q280) danach, V12 stationär, U261 voll durchgesteuert: I_eFuse ≤ 2,46 A < I_LIM min 2,93 A
            (kein ITIMER-Ablauf, keine Strombegrenzung), U261-Verlust 2,46² · 45 mΩ = 0,27 W für ≤ 7 ms; Netzteil 3 A.
            Rechnung am Block Q280 unten.
          Dauerbetrieb: 2,01 A² · 45 mΩ (R_ON max, §6.5) = 0,18 W → R_θJA 41,7 K/W (4-Lagen-Referenz) ≈ +8 K; auf 2 Lagen
            IN/OUT-Längspads breit an Kupferflächen anbinden mit Vias (Wärme geht über IN/OUT, §8.4.1; Leiter für ≥ 2 × Laststrom). */}
    <chip name="U261" manufacturerPartNumber="TPS259470ARPWR" footprint={<Qfn10Rpw2x2Footprint />} {...at(159, 99, 0)}
      {...jlc("C3662799")}
      pinLabels={{ pin1: "EN_UVLO", pin2: "OVLO", pin3: "AUXOFF", pin4: "FLT", pin5: "IN", pin6: "OUT", pin7: "DVDT",
        pin8: "GND", pin9: "ILM", pin10: "ITIMER" }}
      noConnect={["FLT"]}
      schPinArrangement={{
        leftSide: { pins: ["IN", "EN_UVLO", "OVLO"], direction: "top-to-bottom" },
        rightSide: { pins: ["OUT", "AUXOFF", "FLT"], direction: "top-to-bottom" },
        bottomSide: { pins: ["DVDT", "ILM", "ITIMER", "GND"], direction: "left-to-right" },
      }}
      schWidth={2.725}
      {...sch(4, 3)}
      connections={{ IN: VBUS, OUT: V12, EN_UVLO: EFUSE_UVLO, OVLO: EFUSE_OVLO, AUXOFF: OCXO_EN,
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
    <resistor name="R268" resistance="1k" footprint="0805" {...at(162.5, 96.2, 90)} {...jlc("C17513")} {...sch(4, -0.5, 270)}
      connections={{ pin1: EFUSE_ILM, pin2: GND }} />
    <capacitor name="C264" capacitance="10nF" footprint="0805" {...at(165, 96.2, 90)} {...jlc("C1710")} {...sch(5.5, -0.5, 270)}
      connections={{ pin1: EFUSE_ITIMER, pin2: GND }} />
    <capacitor name="C265" capacitance="3.3nF" footprint="0603" {...at(160, 96.2, 90)} {...jlc("C1613")} {...sch(2.5, -0.5, 270)}
      connections={{ pin1: EFUSE_DVDT, pin2: GND }} />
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

    {/* ── MV89A-ZUSCHALTUNG (C-PWR-4, AP-27 F-28/F-29): Q280 P-FET V12 → OCXO_SW, Miller-Rampe, Freigabe AUXOFF ∧ RC ──
        Schaltung:  V12 ─ Q280 S │ Q280 D ─ OCXO_SW ─ R80 10 mΩ ─ OCXO_FILT ─ FB5∥FB220 ─ VCC_OCXO (C34, C220, C33, MV89A)
          Gate OCXO_SW_G: R280 100k + C280 4,7 µF nach V12 (Source), C281 47 nF nach OCXO_SW (Drain, Miller-C),
          R281 68k nach OCXO_GDRV = Drain Q281 AO3400A (Source GND), D281 1N4148W GND → Gate (Entladung C280 bei V12-Einbruch).
          OCXO_EN (Gate Q281): R282 100k von V12, R283 43k + C282 10 µF nach GND, U261.AUXOFF (Open-Drain, Wired-AND),
          D280 BAT54W OCXO_EN → V12 (Rücksetzen bei V12-Einbruch, F-29).
        Teilewahl Q280 (statt AO3401A aus dem Prüfervorschlag): AO4407C (AOS, C469397, SOIC-8, extended, Active, Lager 46 k).
          Datenblatt [AO] S. 1/2: V_DS −30 V, V_GS ±25 V, I_DM −56 A, P_D 3,1 W (T_A 25 °C, t ≤ 10 s), R_θJA 59/75 K/W (typ./max,
          stationär, 1 in² 2-oz-Cu), R_θJL 24 K/W; R_DS(on) ≤ 11,5 mΩ @ −10 V/−14 A, ≤ 18,5 mΩ @ −4,5 V/−10 A (typ. 9,5/14,7);
          V_GS(th) −1,3/−1,8/−2,3 V (min/typ/max @ −250 µA); I_DSS ≤ 1 µA (5 µA @ 55 °C), I_GSS ≤ ±100 nA; C_iss 2,05 nF.
          AO3401A (SOT-23) verworfen: R_DS(on) ≤ 60 mΩ
          @ −4,5 V (heiß ≈ 75 mΩ) → +0,11 V Abfall bei 1,5 A (Us-Budget ARCH 3a ≤ 0,1 V, Bestand schon 0,15 V); V_GS(th) nur
          −0,5 V min → kaum Abstand zur kapazitiven Kopplung; SOA im SOT-23 bei bis zu 24 W Spitze (MV89A-Konstantstrommodell)
          nicht belegbar. AO4407A C16072 ist NRND. Pinbelegung AO4407C [AO] S. 1 (und jlc_get_pinout): 1–3 S, 4 G, 5–8 D.
          Footprint: IPC-Land-Pattern lib/footprints/soic8_ipc.tsx (AP-27 F-37).
        Gate-Spannung ein: V_GS = −V12 · 100k/168k = −6,8 … −7,5 V (11,4–12,6 V), |V_GS| < 25 V.
        Miller-Rampe (Gate-Strom bei Plateau V_pl ≈ 1,7–3,5 V für 1,6–2,0 A; [AO] Abb. 2: typ. ≈ 2,5 V bei 2 A, mit V_GS(th)-
          Streuung ±0,5 V → 2,0–3,0 V, liegt in der Annahme):
          I_G = (V12 − V_pl)/R281 − V_pl/R280 = 81 µA (11,4 V; 3,5 V) … 115 µA (typ.) … 143 µA (12,6 V; 1,7 V)
          dU/dt = I_G / C281 (47 nF ±10 %) = 1,57 … 2,44 … 3,39 V/ms → 0 → 12 V in 3,7 … 4,9 … 7,2 ms.
          Ladestrom C34 + C220 + C33 (110 µF, Elko +20 % → 130 µF): ≤ 130 µF · 3,39 V/ms = 0,44 A.
          Strom Q280 (MV89A ohmsch / „hyb“ 1,5 A ab 6 V / konstant 1,5 A): ≤ 2,01 A; I_eFuse = + Heizung 0,265 + Logik 0,19
          = ≤ 2,46 A (schnelle Ecke; mit C281-DC-Bias bis ≈ 2,5 A, AP-27 F-38b) / 2,27 A (typ.) / 2,16 A (langsam) < I_LIM min
          2,93 A (Reserve ≥ 15 %) < 3-A-PDO. Netzteil mit hoher Quellimpedanz kann beim Zuschalten unter UVLO (9,17–9,85 V)
          fallen → Hiccup ≈ 0,3–0,5 s statt Betrieb (F-38d, Diagnosehinweis docs/03_verification_plan.md §3).
          Verlust Q280 während der Rampe: E = 21–28 mJ (ohmsch), 30–44 mJ (hyb), 44–71 mJ (konstant), P_Spitze 5–24 W,
          Ø ≤ 10 W über ≤ 7,2 ms.
          SOA-NACHWEIS [AO] (AP-27 F-36), Kurven gelten für 1 in² 2-oz-Cu, T_A 25 °C, Einzelpuls, T_J ≤ 150 °C (Note F):
            Abb. 9 (SOA, V_GS ≤ −4,5 V) bei V_DS 12 V abgelesen: 1 ms ≈ 8,8 A (≈ 105 W), 10 ms ≈ 3,4 A (≈ 41 W),
              100 ms ≈ 1,1 A (≈ 13 W), DC ≈ 0,14 A. Gegenprobe Abb. 10 (Einzelpuls-Leistung): 1 ms 100 W, 10 ms ≈ 40 W,
              100 ms ≈ 13 W – stimmt überein. Abb. 11: Einzelpuls r(5 / 7,2 / 10 ms) ≈ 0,032 / 0,037 / 0,043 → Z_th 2,4 / 2,8 / 3,2 K/W
              (C-6, AP-27 F-42: Prüferablesung; Gegenprobe Abb. 10: 125 K/39 W = 3,2 K/W bei 10 ms).
            Fall: P_Spitze 24 W, E 41–71 mJ, Dauer ≤ 7,2 ms. Ungünstig als Rechteck 24 W × 7,2 ms (173 mJ, > 2 × E):
              ΔT_j ≤ 24 W · 2,8 K/W ≈ 67 K → bei T_A 50 °C (Gehäuse) T_j ≤ 117 °C < 150 °C. SOA bei 50 °C mit
              (150 − 50)/125 = 0,8 abgewertet: 10-ms-Linie ≈ 31–33 W ≥ 24 W (Faktor ≈ 1,3, bezogen auf die echte Energie > 3).
              Realistisch (E ≤ 71 mJ, abfallende Leistung): ΔT_j ≈ 20–35 K. Kleineres Cu als 1 in² ändert Z_th im ms-Bereich kaum (Gehäuse dominiert).
            Ergebnis: SOA belegt, Q280 passend. Kein TBD-VERIFY mehr.
          R_DS(on) bei V_GS −6,8 … −7,5 V [AO] Abb. 5 (I_D −14 A): typ. ≈ 11 mΩ (25 °C), ≈ 15 mΩ (125 °C); Grenzwert hochgerechnet
            11 · 11,5/9,5 ≈ 13,3 mΩ, obere Schranke 18,5 mΩ (Max. @ −4,5 V, |V_GS| ist größer). Warm (T_j ≤ 75 °C, Abb. 4 ≈ 1,2):
            ≤ 16 mΩ (Schranke 22 mΩ) → 1,5 A: 24 mV (≤ 33 mV) / 36 mW; 0,35 A: 6 mV / 2 mW. Bisherige Annahme 26 mΩ war konservativ.
          Us-Abfallbudget (ARCH 3a) damit ≈ 0,15 + 0,024 ≈ 0,17 V bei 1,5 A Warm-up (≤ 0,18 V mit Schranke), stationär ≈ 0,04 V.
        Kopplung während der eFuse-Rampe (Q281 aus): V12 steigt, C281 koppelt das Gate gegen den Drain (≈ 0 V). Kapazitiver
          Teiler C281/(C280 + C281) begrenzt |V_GS| ≤ 12,6 V · 51,7 nF/(4,23 µF + 51,7 nF) = 0,15 V (Toleranzecken), dazu
          R280·C280 = 0,47 s ≫ 54 ms → Q280 bleibt sicher aus (V_GS(th) −1,3 … −2,3 V [AO]).
        Ausschalten / Rücksetzen: Fällt V12 (eFuse aus: UVLO, OVLO, TSD-/Überstrom-Retry), hält C280 die −7 V; das Gate würde
          unter GND laufen. D281 klemmt das Gate auf ≥ −0,45 V → C280 wird mit V12 entladen, Rest-|V_GS| ≤ 0,45 V (+ 0,15 V
          Kopplung ≤ 0,6 V ≪ |V_GS(th)|) beim Wiederanlauf. Ohne D281 bliebe Q280 nach t_RST 110 ms eingeschaltet (τ 0,47 s).
          TEIL-EINBRUCH (AP-27 F-35): D281 wirkt erst, wenn V12 unter |V_GS| − V_F ≈ 6–7 V fällt. Bricht VBUS nur kurz unter
          UVLO (9,17–9,85 V) ein oder erzeugt eine kurze OVLO-Spitze einen Aus-Impuls, gehen AUXOFF/OCXO_EN low und Q281 aus,
          Q280 bleibt aber über C280 (τ = R280·C280 = 0,47 s) eingeschaltet, solange V12 nicht unter ≈ 6 V fällt. Der folgende
          eFuse-Neustart (nach OVLO ohne dVdt) läuft dann einmal MIT angeschlossenem MV89A (Altzustand F-28, bis ≈ 20 W bei
          Start aus 3–6 V). Folge höchstens TSD → Auto-Retry t_RST 110 ms → V12 fällt vollständig (D281/D280 setzen C280/C282
          zurück) → nächster Anlauf in sauberer Sequenz. Selbstheilend, keine Schädigung (TSD schützt). Nachweis in der
          Inbetriebnahme: VBUS-Einbruch 12 → 9 V für 5/20/50 ms (docs/03_verification_plan.md §3, V12, OCXO_SW, FLT/Retry).
          Optional (Phase D, nur bei auffälligem Messergebnis): aktive Gate-Rückführung von Q280 bei OCXO_EN low.
        Freigabe OCXO_EN ([TPS] §7.3.10, Tab. 7-4; Abs. Max. AUXOFF −0,3…6,5 V, ROC ≤ 5 V, §6.1/6.3):
          R283 47k → 43k (C-5, AP-27 F-38c, C17695 preferred): Endwert 12 V · 43k/143k = 3,61 V (3,79 V bei 12,6 V; an der
          OVLO-Obergrenze 14,29 V 4,30 V + heißer BAT54W-Sperrstrom ≈ 10 µA · 30k = 4,6 V – Reserve 0,4 V zu 5 V ROC).
          AUXOFF low: senkt 12,6 V/100k = 126 µA (V_PGD 0 V bei VIN > UVP). AUXOFF-Leckstrom high ≤ 3 µA → −0,09 V
          (11,4 V: 3,34 V). Q281 AO3400A V_GS(th) 0,65–1,45 V @ 250 µA; wirksame Schwelle (≈ 10 µA, 50 °C) ≥ 0,45 V; bei 11,4 V
          Endwert 3,34 V ≫ 1,45 V. τ = (100k ∥ 43k) · 10 µF = 301 ms (C282 X5R ±10 %: 271–331 ms; mit DC-Bias bis ≈ 240 ms).
          Normalanlauf: AUXOFF low während der Rampe („Inrush L“), high nach Rampenende → Q281 leitet 34–189 ms später
            (vorher mit 47k 36–167 ms), danach Q280-Gate-Verzögerung τ_on = (68k ∥ 100k) · 4,75 µF = 192 ms (173–211 ms) bis
            |V_GS(th)| 1,3/1,8/2,3 V [AO]: 33 ms (12,6 V, τ min) / 56 ms (typ.) / 87 ms (11,4 V, τ max), dann Miller-Rampe
            3,7–7,2 ms. MV89A liegt ≈ 0,07–0,28 s nach Ende der eFuse-Rampe an.
          Worst Case ohne AUXOFF (F-29: AUXOFF bleibt bei Überstrom/TSD-Retry high), numerisch (V12-Rampe 0 → 12,6 V,
            C282 7,2 µF (−10 %, DC-Bias), OCXO_EN-Start 0,15 V (BAT54W-Rest), Q281-Schwelle 0,45 V, |V_GS(th)| min 1,3 V):
            Q281 leitet nach 24,6/29,0/46,7 ms (Rampe 11,5/19,8/54 ms), Q280 erreicht 1,3 V aus 0 V 46/42/26 ms nach
            Rampenende, mit Gate-Rest 0,6 V (D281-Klemmung + Kopplung, ungünstig addiert) 32/28/11 ms. Der MV89A liegt also
            auch hier nie in der eFuse-Rampe. R283 43k statt 47k verschiebt diese Zeiten um +0,1 … 0,23 ms (Simulation Prüfer, AP-27 F-45).
          D280 BAT54W statt 1N4148W: V_F bei µA ≈ 0,1–0,15 V statt 0,35–0,45 V – mit 1N4148W läge OCXO_EN nach dem
            Einbruch schon an der Q281-Schwelle. Sperrstrom ≤ 2 µA @ 25 V/25 °C (heiß ≈ 10 µA → +0,3 V an OCXO_EN, unkritisch).
          5-V-Quelle (kein 12-V-PDO): eFuse bleibt per UVLO aus, V12 = 0 → OCXO_EN 0, Q280 aus (MV89A stromlos).
          OVLO: eFuse aus, AUXOFF low, V12 fällt → Rücksetzen; Wiederanlauf strombegrenzt ohne dVdt (§7.3.3, F-33) jetzt
            nur in 0,22 mF + Logik, MV89A folgt wieder verzögert.
        LAYOUT-VORGABE Phase D (C-7: Q280 + R280/C280/C281/D281/R281 vorläufig vorn rechts am Us-Pin des MV89A bei R80;
          OCXO_EN-Glied R282/R283/C282/D280/Q281 bleibt hinten an U261, OCXO_GDRV läuft nach vorn): Q280 nahe R80/TP220 (Us-Pfad),
          Drain-Pads (5–8) und Source-Pads (1–3) auf je ≥ 2 cm²
          Kupfer (Wärme und ≥ 3,7 A, F-24), Leiterbahnen V12 → Q280 → R80 ≥ 1,5 mm; C281 direkt zwischen Pin 4 und
          Pin 5–8; C280/R280 direkt Pin 4 ↔ Pin 1–3; D281 nahe Pin 4. OCXO_EN-Leitung von U261 Pin 3 kurz, fern von RF. */}
    <chip name="Q280" manufacturerPartNumber="AO4407C" footprint={<Soic8IpcFootprint />} {...at(151.5, 15.5, 180)} {...jlc("C469397")}
      pinLabels={{ pin1: "S1", pin2: "S2", pin3: "S3", pin4: "G", pin5: "D1", pin6: "D2", pin7: "D3", pin8: "D4" }}
      schPinArrangement={{
        leftSide: { pins: ["S1", "S2", "S3", "G"], direction: "top-to-bottom" },
        rightSide: { pins: ["D1", "D2", "D3", "D4"], direction: "top-to-bottom" },
      }}
      {...sch(28, 4)}
      connections={{ S1: V12, S2: V12, S3: V12, G: OCXO_SW_G, D1: OCXO_SW, D2: OCXO_SW, D3: OCXO_SW, D4: OCXO_SW }} />
    <resistor name="R280" resistance="100k" footprint="0805" {...at(158, 11.5, 0)} {...jlc("C149504")} {...sch(24, 6.5, 270)}
      connections={{ pin1: V12, pin2: OCXO_SW_G }} />
    <capacitor name="C280" capacitance="4.7uF" footprint="0805" {...at(158, 14, 0)} {...jlc("C1779")} {...sch(25.5, 6.5, 270)}
      connections={{ pin1: V12, pin2: OCXO_SW_G }} />
    <capacitor name="C281" capacitance="47nF" footprint="0805" {...at(158, 16.5, 0)} {...jlc("C53134")} {...sch(31.5, 6.5, 270)}
      connections={{ pin1: OCXO_SW, pin2: OCXO_SW_G }} />
    <chip name="D281" manufacturerPartNumber="1N4148W" footprint="sod123" {...at(158, 19.2, 0)} {...jlc("C81598")}
      pinLabels={{ pin1: "K", pin2: "A" }}
      schPinArrangement={{ topSide: { pins: ["K"], direction: "left-to-right" }, bottomSide: { pins: ["A"], direction: "left-to-right" } }}
      schHeight={0.51} {...sch(23.5, 2)} connections={{ K: OCXO_SW_G, A: GND }} />
    <resistor name="R281" resistance="68k" footprint="0805" {...at(158.5, 21.8, 0)} {...jlc("C17801")} {...sch(26, 1, 270)}
      connections={{ pin1: OCXO_SW_G, pin2: OCXO_GDRV }} />
    <chip name="Q281" manufacturerPartNumber="AO3400A" footprint="sot23" {...at(146.2, 94, 0)} {...jlc("C20917")}
      pinLabels={{ pin1: "G", pin2: "S", pin3: "D" }}
      schPinArrangement={{
        leftSide: { pins: ["G"], direction: "top-to-bottom" },
        topSide: { pins: ["D"], direction: "left-to-right" },
        bottomSide: { pins: ["S"], direction: "left-to-right" },
      }}
      schHeight={0.6}
      {...sch(26, -2.5)} connections={{ G: OCXO_EN, S: GND, D: OCXO_GDRV }} />
    <resistor name="R282" resistance="100k" footprint="0805" {...at(145, 90, 0)} {...jlc("C149504")} {...sch(20.5, -1, 270)}
      connections={{ pin1: V12, pin2: OCXO_EN }} />
    <resistor name="R283" resistance="43k" footprint="0805" {...at(148.7, 90, 0)} {...jlc("C17695")} {...sch(20.5, -4.5, 270)}
      connections={{ pin1: OCXO_EN, pin2: GND }} />
    <capacitor name="C282" capacitance="10uF" footprint="0805" {...at(145, 87.4, 0)} {...jlc("C15850")} {...sch(22, -4.5, 270)}
      connections={{ pin1: OCXO_EN, pin2: GND }} />
    <chip name="D280" manufacturerPartNumber="BAT54W" footprint="sod123" {...at(150.6, 96.8, 0)} {...jlc("C7502705")}
      pinLabels={{ pin1: "K", pin2: "A" }}
      schPinArrangement={{ topSide: { pins: ["K"], direction: "left-to-right" }, bottomSide: { pins: ["A"], direction: "left-to-right" } }}
      schHeight={0.51} {...sch(23.5, -1)} connections={{ K: V12, A: OCXO_EN }} />
  </>
)

export const UsbPdSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="USBPD" pcbX={0} pcbY={0}>
    {variant === "v5" && <UsbPdV5 />}
  </group>
)
