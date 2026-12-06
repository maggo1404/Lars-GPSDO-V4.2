# V5-Integration – verbindliche Festlegungen für Phase C (Hauptagent, 2026-12-05)

Grundlage: 00_requirements (N1–N13), 02_system_architecture Rev. C.5, AP-15-Bericht, production/jlcpcb/parts_selection.md.
Bei Widerspruch gilt dieses Dokument für Phase C; Architektur wird nachgezogen.

## Nano-Pinbelegung V5
| Pin | Funktion | Netz | Quelle |
|---|---|---|---|
| D2 | 12-V-PD vorhanden (Teiler 100k/68k) | `V12_OK` | Arch. |
| D13 | Lock-LED (wie V4.2, R83 → 1k5) | `LOCK_DRV` | = |
| A4/A5 | I²C qErr: über Pegelwandler Q250/Q251 (BSS138) an J6 (NEO 3,3 V) und direkt an J_I2C (5 V) | `I2C_SDA/SCL` (5 V), `NEO_SDA/SCL` (3,3 V) | Arch. O13, C-5 |
| 3V3 | frei wie V4.2 (C-6, AP-27 F-40: Pegelwandler-Referenz jetzt `NEO_3V3` aus U250 XC6206P332MR an `VCC_NEO`; vorher `NANO_3V3`) | – | C-6 |
| D3, D4, D6, D11, A6, A7, +5V | frei (Reserve; D4/A6/+5V nach N12 wieder wie V4.2 unbeschaltet) | – | N12 |
PPS-LED wird hardwareseitig vom PPS-Signal getrieben (Arch.).

## Strommessung und Heizsperre (N9) – entfallen (N12, 2026-12-06)
- Netzteil **USB-C PD 12 V / 3 A** (N12). Seit C-PWR-4 (AP-27 F-28) zwei getrennte Spitzen (Arch. Rev. C.2 3b):
  eFuse-Anlauf ohne MV89A ≤ 0,93 A (Rampe 11,5–54 ms), danach Zuschaltung des MV89A über Q280 ≤ 2,46 A
  (MV89A-Kaltstart 1,5 A + Ladestrom C34/C220 ≤ 0,44 A + Heizung/Logik 0,46 A) < I_LIM min 2,93 A < 3 A.
  (Vorher: MV89A an V12 während der Rampe, 2,03–2,54 A; der alte Wert „≤ 2,53 A“ ist überholt, F-34.)
- Entfallen: Shunt R269, INA180A2 U262, R270/C270/C271, Q260 (Q_INH), R260/R261, Netze `I12_SENSE`, `HTR_INH`, `NANO_5V`,
  Firmware-Logik (I_REL/I_LOCK, Befehle v/y/z, EEPROM 980–985). eFuse-Ausgang = `V12`.
- eFuse U261: ILIM 3,33 A typ. (2,93–3,66 A, R268 1,0k nach TPS25947 Gl. 7), Soft-Start 19,8 ms typ. (11,5–54 ms, C265 3,3 nF), Rechnung in `sheets/usbpd.tsx` (F-21, C-PWR-3).
- MV89A-Zuschaltung (C-PWR-4, F-28/F-29): `V12` → Q280 AO4407C → `OCXO_SW` → R80 → FB5∥FB220 → `VCC_OCXO`.
  Freigabe `OCXO_EN` = RC an V12 (R282 100k / R283 **43k** (C-5, F-38c) / C282 10 µF) ∧ U261 AUXOFF (Open-Drain), D280 BAT54W setzt bei
  V12-Einbruch zurück; Miller-Rampe 3,7–7,2 ms (C281 47 nF, R281 68k, C280 4,7 µF, D281). Zuschaltung ≈ 0,07–0,28 s nach Ende
  der eFuse-Rampe. Rechnung in `sheets/usbpd.tsx`. Neues globales Netz `OCXO_SW` (lib/config.ts), TP220 an `OCXO_SW`.
  C-5 (AP-27 F-36): Q280 gegen Datenblatt AOS Rev. 1.0 belegt (SOA 10 ms @ 12 V ≈ 41 W, bei 50 °C ≈ 33 W ≥ 24 W Spitze;
  R_DS(on) warm ≤ 16 mΩ bei −6,8 V; V_GS(th) −1,3…−2,3 V); Teil-Einbruch selbstheilend (F-35, Test M2a in 03 §3).
  SOIC-8 von Q280, U5, U16 in v5 mit IPC-Land-Pattern `lib/footprints/soic8_ipc.tsx` (F-37).

## GNSS-Modul J6 (C-5, O13 geschlossen)
- J6 = 2×6-Buchsenleiste 2,54 mm (C541855) für gnss.store ELT0068 NEO-M8N, Modul liegend, Bauteilseite oben, SMA zur
  Rückwand (direkt durch die Rückwand, kein Pigtail). Pinnummern/Skizze `lib/footprints/neo_elt0068.tsx`:
  1 RX ← `NEO_RX` (nur J7), 2 +5V `VCC_NEO`, 3 TX → `NEO_TX` (J7), 4 SCL `NEO_SCL`, 6 SDA `NEO_SDA`, 10 TIMEPULSE → `PPS`,
  12 GND; 5 EXTINT1, 7/8 USB D±, 9 EXTINT0, 11 TIMEPULSE2 offen. Lage: J6-Mitte (175,9/73,9), Modul x 166,0–185,0 /
  y 70,6–106,6 (rechts neben dem MV89A). Q250/Q251 BSS138, R250/R251 10k (3,3 V), R252/R253 4k7 (5 V), C250 100 nF.
- C-6 (AP-27 F-39–F-44): 3,3-V-Referenz `NEO_3V3` = U250 XC6206P332MR-G (C5446) aus `VCC_NEO` mit C251/C252 1 µF (Gates
  Q250/Q251, R250/R251, C250); Nano-3V3 (A1.17) wieder frei. MV89A + Halter −5 mm in x (Mitte 135/60, Spalt zum Modul
  5,45 mm, Trennrippe 10,5 mm), U14/R90/C46/C47, TP1, R91/R221/C221/U203/R222/C222, C223 mitgezogen. Modul am SMA-Ende mit
  2 × M2-Bolzen 11 mm (NPTH Ø 3,0 bei 167,95/104,63 und 182,95/104,63); J260 → x 175,45, D260 → (176,3/100,5) rot. 0,
  H4 → (181/87). SEL-Brücke des Moduls auf UART/I²C (M2b, F-41). Option Alu-Schirm im Deckel (`NEO_SHIELD`), M3: Modul ≤ 45 °C.
- J_I2C (J205) bleibt als 5-V-Erweiterung mit den Pull-ups R252/R253 (kein 3,3-V-Modul an J205).
- Firmware: `Wire` an A4/A5 unverändert; interne AVR-Pull-ups sind jetzt unkritisch (5-V-Seite).

## MV89A-Pinlage (C-7, N13 – O2 Pinlage geschlossen)
- Nutzerfestlegung N13, Freigabebild `docs/review/mv89a_pinlage_freigabe.png`: Draufsicht Bestückseite, Rückkante RF (114,7/80,3),
  Uref (135/80,3), Uin (155,3/80,3); Front GND (114,7/39,7), Us (155,3/39,7). Gegenüber C-6 („as_drawn“) um 180° gedreht.
  `lib/mv89a_params.ts`: feste Tabelle `MV89A_PIN_POS`, kein Drehsinn-Schalter; `MV89A_VERIFIED` = false (offen: Bodenauflage/
  Noppen → U14, Gehäuse-GND, Gewicht, Stiftmaß). Pinnummern/Netzliste unverändert.
- Vorläufige Platzierung (Phase D fein; Puffer seit C-8 am RF-Pin, s. unten): RF-Kette + C223 hinten links am RF-Pin; L1/C32/TP1 hinten rechts am Uin-Pin (EFC ≈ 8 mm);
  Teiler JP220/R103/RV2/R104 + R102 in der Kammer an deren hinterer rechter Ecke (Thermik); Us-Versorgung (R80, FB5, FB220,
  C33, C34, C220, TP220, TP221) und Q280 + R280/C280/C281/D281/R281 vorn rechts am Us-Pin; OCXO_EN-Glied (R282, R283, C282,
  D280, Q281) bleibt hinten an U261. Puffer U206 bleibt am SMA 10 MHz (Abgriff RF_TAP_BUF ≈ 81 mm, Option Phase D: Puffer an
  den RF-Pin, RF_SMA als CPWG). Guard für `F_ADJUST` (≈ 82 mm) und `OCXO_REF5V` (≈ 53 mm).

## Mechanik und RF-Puffer (C-8, AP-27 F-46–F-52, O8; Arch. Rev. C.6)
- **Puffer am Quellpin:** U206 + R223–R228, C223–C228, TP222 im Streifen links neben dem MV89A (x 101,3–109,3 / y 64–81);
  RF-Pin → C223 6,2 mm, `RF_TAP_BUF` ≈ 5,7 mm (vorher ≈ 81 mm), V8 lokal 100 nF + 10 µF. `RF_SMA` als CPWG 50 Ω
  (C-8: 1,2/0,2 mm; seit C-9/F-56 1,2/0,3 mm, GND-Gegenlage, Via-Zaun) zum J202, Korridor Streifen → y 36 (Unterseite) → x 165 → J202, ≈ 120 mm.
- **Platinenbohrungen aus `lib/mechanics.ts` = `enclosure/params.py`:** Kammerklemmlöcher NPTH Ø 3,4 + Keepout r 3,7 (F-46),
  H4 (181,3/86,2) mit R253 → (166,5/85) (F-50), Schirmschlitze 2 × 1,4 × 5,4 bei x 163,2 / y 70 und 84,5 (F-48).
  `enclosure/check_enclosure.py` prüft alle Löcher/Schlitze des gebauten `circuit.json` gegen `params.py`.
- D260 senkrecht rechts neben J260 (182,6/97,6, rot. 270, K oben) – Fanout-Streifen vor J260 frei (F-49).
- BOM: `tools/bom_check.py` (Design ↔ CSV, Typenzählung, F-52). C32 = 4,7 µF X7R 50 V 1206 C29823 (O8).

## Front-SMA, Gehäuseabgleich, Layout-Vorgaben (C-9, AP-27 F-53–F-58; Arch. Rev. C.7)
- **F-53:** J202/J203 = Winkel-SMA BWSMA-KWE-Z001 (C496551, THT, Hand), Steckgesicht −y durch die Frontplatte; J202 (165/4,2),
  J203 (149/4,2). **Einzige Quelle der Lage: `hardware/tscircuit/lib/panel_io.json`** (`lib/mechanics.ts` → `PANEL_POS`/`SMA_RA`,
  `enclosure/params.py` → `PANEL_IO`-x, Hüllkörper `sma_*_body`, `usbc_body`). Frontplatte Senkung Ø 13 × 1,4 außen, Kontermutter innen.
- **G-5 erweitert:** `check_enclosure.py` prüft J202/J203/J260/J6 (± 0,3 mm, Rotation, Winkel-SMA-Stifte + LCSC) und J204/J5/A1
  (Existenz); `circuit.json` nur noch vom festen Pfad `hardware/tscircuit/dist/index/circuit.json` (`npm run build`) bzw.
  `GPSDO_CIRCUIT_JSON`, und nur wenn jünger als `index.tsx`, `check/ap27.tsx`, `sheets/`, `lib/` – sonst ROT „neu bauen“ (F-57a).
- **F-54:** `bom_check.py` zählt einen Typ als JLC, sobald eine CSV-Zeile `assembly = jlc` hat → 68 = 39/13/16.
- **F-56:** CPWG `RF_SMA` 1,2 mm / Spalt 0,3 mm (50,8 Ω mit 35 µm, alle Toleranzen 45–56 Ω), Rechenweg Arch. 3e.
- **F-55:** Masseführung MV89A (Sternpunkt GND-Pin, Bezugsbahn zu C32.2 und Kammer-GND, Us-Rückstrom getrennt; CLK10M ↔
  F_ADJUST/OCXO_REF5V ≥ 3 mm + Guard, getrennte Lanes/Kammereintritte) als Tabelle in Arch. 3e – Pflicht für Phase D.
- **F-58:** J260 mit 4 eigenen Schirm-Ports (SH13A/B, SH14A/B → GND), keine netzlosen `*_internal_1` mehr an J260.
- **F-57b/c:** Kammerschlitze laufen durch die Klemmlöcher (Arch. 3d); `.pyc` aus dem Repo, `.gitignore` im Wurzelverzeichnis.

## Teile (aus AP-30a, sofern nicht anders vermerkt)
- PD-Trigger: **CH224A** (C42459160) statt CH224K (nicht lieferbar) – Pinbelegung/CFG aus Datenblatt, 12-V-Einstellung belegen.
- RF-Puffer: OPA690 o. ä. **aus V8 versorgen** (OPA690 max. 12 V).
- C17: **22 µF X5R/X7R** bleibt (R20 10M × C17 = 220 s Integrator, Heater.png) – O15 damit geschlossen; „NPO“ war Tippfehler.
- D8/D9: Bestückungsvarianten; in V5 nur **D8 BZX84C7V5 (SOT-23)**, D9 entfällt (intended change).
- FB4/FB5: JLC-Ersatz laut parts_selection.

## Agentenschnitt Phase C (Dateieigentum)
| Paket | Dateien (nur v5-Zweig ändern, v42 muss bitgleich bleiben!) |
|---|---|
| C-RF (AP-20/22) | sheets/ocxo.tsx, sheets/dac.tsx, lib/footprints/mv89a.tsx, lib/mv89a_params.ts |
| C-PWR (AP-23 + N12; Heizsperre/N9 entfallen) | sheets/power.tsx, sheets/usbpd.tsx, sheets/heater.tsx |
| C-IO (AP-24) | sheets/panel_io.tsx, sheets/controller.tsx |
| C-FW (AP-25) | firmware/ (Kopie von gpsdo_V4_2.ino → firmware/gpsdo_v5/gpsdo_v5.ino) |
Gemeinsame Dateien (index.tsx, lib/config.ts, hardware/intended_changes.json) pflegt der Hauptagent; Wünsche in den Bericht.
Neue globale Netze: `V12_OK`, `PPS` (bereits Controller), `OCXO_REF5V`, `EFC`, `RF_TAP_BUF`, `V12_RF`, `VBUS`, `OCXO_SW` (C-PWR-4).

## Abnahme Phase C
- v42-Build unverändert: Netzlisten-Diff gegen JLC-IPC weiterhin 0 (Regression).
- v5: jede Abweichung gegenüber V4.2 steht in intended_changes.json (VV-01), `tsci check netlist` 0 Fehler.
