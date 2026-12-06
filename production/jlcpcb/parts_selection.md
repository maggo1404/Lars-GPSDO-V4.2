# GPSDO V5 – JLCPCB-Teileauswahl (AP-30a)

Stand der Daten: 2026-12-05, Nachtrag 2026-12-06 (N12: Netzteil 12 V / 3 A, Heizsperre und Strommessung entfallen; eFuse-Werte F-21; C-PWR-3: Datenblätter CH224A/TPS25947 eingearbeitet, R268 1k, R271 entfällt, F-26 korrigiert; C-PWR-4: MV89A-Zuschaltung Q280 AO4407C + Treiber/Freigabe, AP-27 F-28; C-5: J6 2×6 für ELT0068, I²C-Pegelwandler BSS138, R283 43k, AO4407C-Datenblatt; C-6: LDO U250 XC6206P332MR für NEO_3V3, AP-27 F-40/F-45; C-9: Winkel-SMA J202/J203 C496551 (F-53), Typenzählung korrigiert 68 = 39/13/16 (F-54)). Quelle: pcbparts.dev-MCP (JLCPCB-Snapshot und Live-Abfrage, Lebenszyklus von DigiKey/Mouser).
Ziel: JLC **Economic PCBA**, nur Oberseite. Basic- und Preferred-Teile bevorzugt, Extended-Teile minimiert (ca. 3 USD Rüstgebühr pro Typ).
Die Teileliste steht in `parts_selection.csv` (eine Zeile pro Gruppe, `assembly` = jlc/hand).

Konventionen:
- `R2xx`/`C2xx`/`Q2xx` = neue V5-Teile, deren Referenz in der Architektur noch nicht vergeben ist (Anzahl vorläufig).
- `[K#]` = Konsolidierungsvorschlag (siehe Abschnitt 2). Die CSV enthält bereits die empfohlene Wahl. Bei kritischen Bauteilen bleibt der Status quo, die Option wird nur genannt.
- Alle aufgeführten LCSC-Nummern meldet das Tool als `pcba_type = economic`. Folgende Teile sind **standard_only**. Sie würden die ganze Bestellung auf Standard-PCBA heben und sind deshalb **nicht verwenden**: C72478, C3151829 (Elkos), C27974759 (3224W-Trimmer), C496550 (SMA-SMD).

## 1. Bauteilgruppen (Übersicht)

Entfallen gegenüber V4.2: J3, FB2, FB3, D2 (SS54), D3, D5, U6/J11, R76, R78, R81, R82, C23, C25, C27, C35, J4, U10/U11.

| Gruppe | Refs | Wert | LCSC | Typ | Lager | USD/Stk | Bestückung |
|---|---|---|---|---|---|---|---|
| R01–R21 | Chip-Widerstände 0805 (21 Werte) | 10R…10M | C174xx/C177xx u. a. | basic/pref. | 14 k–40 M | 0,002–0,006 | jlc |
| R07 | R1 R2 R14 R88 R89 | 75R (0603) | C4275 | basic | 1,7 M | 0,0017 | jlc |
| R22 | R80 | 10 mΩ 2512 | C5375464 | ext | 217 k | 0,052 | jlc (Messshunt an Us, ARCH 3a; 0 Ω C17477 zulässig) |
| R23 | R22–R75 | 68R 2512 1 W | C25492 | ext | 69,5 k | 0,024 | **Hand, Unterseite** |
| RV2 | RV2 | 10k 3224W | C81348 | ext | 10 k | 1,08 | jlc |
| C01 | 13 Stk. | 10 µF 25 V X5R 0805 | C15850 | basic | 8,9 M | 0,022 | jlc |
| C12 | neu (10 µF/25 V 1206) | 10 µF 50 V X5R 1206 | C13585 | basic | 4,1 M | 0,083 | jlc |
| C02 | 10 + neu | 100 nF X7R 0805 | C49678 | basic | 17 M | 0,014 | jlc |
| C03 | C26 C30 C31 | 22 µF 25 V X5R | C45783 | basic | 4,4 M | 0,093 | jlc (DigiKey: obsolete) |
| C04–C07 | 1 µF / 10 nF / 1 nF / 100 pF | | C28323 / C1710 / C46653 / C1790 | basic | | | jlc |
| C08 | **C17** | 22 µF (s. 3.) | C45783 | basic | | | jlc, kritisch |
| C09 | **C32** + C262 | 4,7 µF 50 V **X7R 1206** | C29823 | basic | 969 k | 0,056 | jlc, kritisch (C-8/O8: vorher X5R 0805 C1779, s. 3.) |
| C14 | C280 (Q280 Gate-Source) | 4,7 µF 25 V X5R 0805 | C1779 | basic | 2,1 M | 0,020 | jlc (seit C-8 allein) |
| R25–R29 | R263 33k, R264 4k3, R273 1k8, R276 0R, R224/R225 390R | 0805 1 % | C17633 / C17667 / C17398 / C17477 / C17655 | basic / pref / pref / basic / basic | 157 k–4,3 M | 0,002–0,003 | jlc (C-8, AP-27 F-52: im Design, fehlten in der CSV) |
| C15 | C281 (Q280 Miller-C) | 47 nF 50 V X7R 0805 | C53134 | basic | 101 k | 0,025 | jlc (C-PWR-4; 68 nF nur ext) |
| R24 | R283 (OCXO_EN-Teiler) | **43k** 1 % 0805 | C17695 | pref | 67 k | 0,003 | jlc (C-5, F-38c: vorher 47k C17713); R280/R282 100k (R02), R281 68k (R20), C282 10 µF (C01) |
| C13 | C265 (eFuse dVdt) | 3,3 nF X7R 50 V **0603** | C1613 | basic | 347 k | 0,0088 | jlc (TPS25947 Gl. 4: 19,8 ms typ.; 0805 nur ext) |
| (R03) | R268 (eFuse ILM) | 1k 0805 → I_LIM 3,33 A | C17513 | basic | 35 M | 0,0028 | jlc (C-PWR-3; 2k4 C17526 entfällt, gab nur 1,39 A) |
| C10 | C19 C34 C42 | 100 µF 35 V Elko SMD | C2836437 | ext | 416 k | 0,049 | jlc |
| FB1 | FB4 FB6 FB7 | 600 Ω 0805 | C1017 | basic | 587 k | 0,015 | jlc |
| FB2 | FB5 (2× parallel) | 120 Ω 2 A 0603 | C14709 | basic | 1,5 M | 0,015 | jlc |
| L1 | L1 | 10 µH 0805 | C1046 | basic | 277 k | 0,041 | jlc |
| D01 | D4 D6 D281 | 1N4148W SOD-123 | C81598 | basic | 3,7 M | 0,012 | jlc |
| D04 | D280 (OCXO_EN-Rücksetzen) | BAT54W SOD-123 | C7502705 | pref | 105 k | 0,008 | jlc (C-PWR-4, F-29: V_F bei µA ≈ 0,1 V) |
| D02 | D7 | BAT54C | C37704 | pref | 586 k | 0,014 | jlc |
| D03 | D9 (D8 entfällt) | BZX84C7V5 | C22379470 | pref | 42 k | 0,019 | jlc |
| U01 | U4 U14 | LM45CIM3X | C129975 | ext | **38** | 1,56 | jlc, **Problem** |
| U02 | U5 | OPA1641AIDR | C2057597 | ext | 2 851 | 1,85 | jlc |
| U03 | U7 | LM317 DPAK | C75510 | pref | 16,9 k | 0,22 | jlc |
| U04 | U8 U9 | AMS1117-5.0 | C6187 | basic | 171 k | 0,27 | jlc |
| U05 | U12 | 74HC390D (Nexperia) | C5440882 | ext | **22** | 0,87 | jlc |
| U06 | U13 | CD74HC4046AM96 | C6542 | ext | **445** | 0,90 | jlc |
| U07 | U15 | DAC8531E/2K5 | C57186 | ext | **242** | 6,57 | jlc |
| U08 | U16 | REF5040AIDR | C46274 | ext | 15,6 k | 1,71 | jlc |
| Q01 | Q1–Q9 | AO3400A | C20917 | basic | 1,05 M | 0,075 | **Hand, Unterseite** |
| Q02 | Q261 (PWR-LED-FET), Q281 (Q280-Treiber) | AO3400A | C20917 | basic | | | jlc (Q_INH entfällt, N12) |
| Q03 | **Q280** (MV89A-High-Side-Schalter, C-PWR-4) | AO4407C P-MOSFET −30 V SOIC-8 | C469397 | ext | 46,6 k | 0,143 | jlc (AP-27 F-28; Datenblatt/SOA belegt C-5/F-36; IPC-Footprint `soic8_ipc`; AO3401A C15127 verworfen; AO4407A C16072 NRND) |
| Q04 | Q250 Q251 (I²C-Pegelwandler, C-5) | BSS138 SOT-23 | C7420339 | pref | 577 k | 0,027 | jlc (AP-27 F-11; Gate an `NEO_3V3` (C-6); R250/R251 10k (R01), R252/R253 4k7 (R05), C250 100 nF (C02)) |
| U250 | U250 (3,3-V-Referenz `NEO_3V3`, C-6) | XC6206P332MR-G SOT-23 | C5446 | basic | 670 k | 0,131 | jlc (AP-27 F-40; VIN = `VCC_NEO` 5 V ≤ 6 V, Iq 1 µA, Pinout pcbparts 1 GND/2 VOUT/3 VIN; C251/C252 1 µF (C04)) |
| U201 | U201 | CH224A | C42459160 | ext | 14,6 k | 0,44 | jlc |
| U202 | U202 | TPS259470ARPWR | C3662799 | ext | 7 675 | 1,43 | jlc |
| D201 | TVS | SMBJ15A | C19077569 | pref | 54 k | 0,055 | jlc |
| U203 | U203 (+U204) | SN74LVC2GU04DCKR | C116660 | ext | 3 035 | 0,34 | jlc |
| U205 | U205 | 74ACT244MTCX TSSOP-20 | C5496 | ext | 5 182 | 0,42 | jlc |
| U206 | U206 | OPA690IDBVR | C524799 | ext | 5 808 | 2,76 | jlc |
| J201 | J201 | USB-C 6P (20 V) | C30167331 | ext | 35 k | 0,12 | jlc |
| J202 | J202 J203 | SMA **Winkel** THT 50 Ω (BWSMA-KWE-Z001, Frontkante, C-9/F-53; vorher senkrecht C496549) | C496551 | ext | 88 k | 0,52 | Hand |
| J204 | LED Frontplatte | 5 mm bicolor rt/gn | C52034714 | ext | 24 k | 0,04 | Hand (Kabel) |
| J01–J03 | Nano-, NEO-Buchsen (J6 2×6 für ELT0068, C-5), Stiftleisten | | C2932676 / C541855 / C2337 | ext | | | Hand |
| X01 | OCXO | MV89A | – | – | – | – | Hand |

Lebenszyklus: Alle ICs mit Angabe sind laut DigiKey/Mouser **active**. Einzige Abweichung ist C45783 (22 µF 0805), laut DigiKey **obsolete** (LTB 2020), bei JLC aber mit 4,4 M Stück auf Lager. Ersatz: C602037 (CL21A226MAYNNNE, gleiche Daten, active, aber extended) oder C12891 (22 µF 25 V 1206, basic, active).

Die Footprints `sod123`, `sot223`, `sot23_5`, `sot23_6`, `sc70_6`, `tssop20`, `qfn10_2x2`, `essop10`, `usbc_6p` und Elko-SMD 6,3×7,7 fehlen bisher in tscircuit und sind dort neu anzulegen (in der CSV mit „(neu)“ markiert).

## 2. Konsolidierungsvorschläge

| # | Vorschlag | Begründung | Wirkung | Status |
|---|---|---|---|---|
| K1 | R1 R2 R14 R88 R89: 75R → 100R 0805 (C17408) | 75R gibt es in 0805 nicht als Basic. Der LM45 braucht ≥ 75 Ω als kapazitive Entkopplung, mehr ist zulässig, die Zeitkonstante steigt nur um 33 %. | Spart 1 Typ und den 0603-Footprint. | **Nur Option** (LM45-Pfad kritisch). In der CSV bleibt 75R 0603 C4275 (basic). |
| K2 | FB4 (BLM21AH102SN1D) und FB6/FB7 (1k 0603) → C1017 600 Ω 0805 | BLM21AH102SN1D gibt es bei JLC nicht. Ein Typ für alle drei Signal-/Versorgungsferrite. | Ersatz für ein nicht verfügbares Teil, 1 Typ statt 2. FB6/FB7 wechseln von 0603 auf 0805. | in CSV übernommen |
| K3 | FB5 (BLM41PF800SN1L 1806) → 2× C14709 (120 Ω, 2 A, 50 mΩ) parallel | Das 1806-Teil gibt es bei JLC nicht. Die Parallelschaltung ergibt ca. 4 A und 25 mΩ, nur Basic. | Kein Extended. Alternative: C357013 1206 6 A (ext, +3 USD). | in CSV übernommen |
| K4 | L1 → 10 µH 0805 C1046 statt 47 µH SMD | Die V4.2-BOM erlaubt 10–100 µH. L1 führt praktisch keinen DC-Strom (15 mA Nenn). Ist das 47-µH-Filter wichtig: C167974 (ext). | Spart 1 Extended. | in CSV übernommen, mit Hinweis |
| K5 | D8/D9: nur **eine** Zener-Diode (BZX84C7V5 SOT-23, C22379470, preferred) | Laut Heater.png sind D8 (7V5 1206) und D9 (BZX84C6V2) **Bestückungsalternativen** („Alternative packages … 6V2, 6V8 or 7V5“). BZX84C6V2 gibt es nur als Extended (C82470). | 1 Bauteil, kein Extended. Bei 6V2: BZT52C6V2 SOD-123 C19077403 (pref). | in CSV übernommen |
| K6 | U203 + U204 → ein SN74LVC2GU04DCKR (C116660) | Beide Squarer-Stufen in einem IC. Die 2. Stufe ist ungepuffert (U04) statt gepuffert. Bei Rechteck-Eingang sind die Flanken etwas weniger steil, für den 74HC390/4046 ausreichend. | Spart 1 Extended-Typ und 1 Bauteil. | in CSV übernommen. Rückfall: C81934 + C7827 |
| K7 | C21 330 µF → 100 µF C2836437 (1–2×) | Der 330-µF-Typ ist ein eigener Extended-Typ. | Spart 1 Extended (3 USD). | **Umgesetzt** (c17d557): C21 = 100 µF C2836437 (Gruppe C10), Gruppe C11 aus der CSV entfernt (AP-27 F-26) |
| K8 | D4/D6 1N4148 „D_0805“ → 1N4148W SOD-123 | Es gibt keine Basic-Diode im 0805-Gehäuse. | Basic, Footprint-Wechsel. | in CSV übernommen |
| K9 | neuer 10 µF/25 V 1206 → optional 10 µF 25 V 0805 (C15850) | In 1206 gibt es C13585 (10 µF **50 V**, basic). Das ist ohne Rüstgebühr und hat weniger DC-Bias-Verlust bei 12 V. 0805 würde nur den Typ einsparen, hat aber bei 12 V nur noch ca. 3–4 µF. | Basic in beiden Fällen, K9 spart nur einen Basic-Typ. | **nicht empfohlen**. CSV nutzt C13585 1206 |
| K10 | ~~N9 Strommessung: Variante A (eFuse-IMON) / Variante B (INA180A2 + Shunt)~~ | **Entfällt durch N12** (Netzteil 12 V / 3 A, keine Heizsperre, keine Strommessung). U207/U262 INA180A2 und der 10-mΩ-Shunt R269 sind aus Schaltplan und CSV entfernt. | spart 1 Extended (INA180A2) | erledigt (2026-12-06) |
| K11 | U206 (OPA690) aus V8 (8 V, Bias 4 V) statt V12_RF | Alle geeigneten Puffer-OPVs (OPA690, OPA820, AD8055) haben 12 V als Maximum. V12_RF mit 12 V ±5 % überschreitet das. 2,8 Vss an 50 Ω × G = 2 passen problemlos an 8 V. | Architekturänderung (02_system_architecture: V12_RF / 6-V-Bias). | **Architektur-Entscheidung**, markiert |
| K12 | Q201/LED-FETs auf HL3400 (C22469448, preferred, 0,042) statt AO3400A | Ist billiger, bringt aber keine Typ-Ersparnis, weil AO3400A basic ist. | Nur Preis. | nicht empfohlen (AO3400A bleibt, ein Typ für Heizung und Logik) |

Kritische Teile (REF5040, DAC8531, OPA1641, 74HC390, 74HC4046, LM45, C17, C32, EFC-Filter mit R103/R104/RV2) bleiben **unverändert** im Typ. Abweichungen werden nur als Option genannt.
- REF5040: „REF5040AD“ aus V4.2 ist als REF5040**A**IDR (8 ppm/K, C46274) interpretiert. Die bessere Klasse REF5040IDR (3 ppm/K) ist C524002, kostet aber 10,49 USD.
- 74HC390: Die CSV setzt das Original Nexperia SO-16 (C5440882, nur 22 Stück, reicht für 5 Boards). Ausweichen kann man auf den JSMSEMI-Klon C53114298 (SOP-16, 1777 Stück), das wäre ein ungeprüfter Zweithersteller, oder auf Nexperia TSSOP-16 C546903, was einen Footprint-Wechsel bedeutet.

## 3. Optionen C17 und C32

**C17 (Heizregler, Rückkopplung des OPA1641: C17 in Serie mit R20 10M, parallel C16 100 pF; R19 100k).** V4.2 nennt „22uF NPO“. 22 µF in C0G gibt es nicht. Befund aus Heater.png: Ti = R20·C17 = 220 s bei 22 µF und 0,22 s bei 22 nF. Für eine OCXO-Heizschleife ist 220 s plausibel. Wahrscheinlich ist also **22 µF richtig und „NPO“ der Fehler**, entgegen der Annahme in O15.

| Option | LCSC | Typ | Kommentar |
|---|---|---|---|
| a) 22 µF 25 V X5R 0805 (**Default**) | C45783 | basic (gleicher Typ wie C03) | Status quo des Werts. X5R hat DC-Bias- und Leckstrom-Effekte, bei ~0–5 V im Integrator unkritisch. |
| b) 22 nF C0G 0805 | C77069 Murata | ext | Nur wenn O15 (22 nF) bestätigt wird. Ändert Ti um Faktor 1000. |
| c) 22 nF X7R 0805 | C1729 | basic | Wie b, aber billiger und mit schlechterem Dielektrikum. |

→ Vor der Bestellung den Wert mit dem V4.2-Original/Autor klären. O15 ist zu aktualisieren.

**C32 (EFC-Filter, 4,7 µF).** SMD-Folienkondensatoren (PPS) sind bei JLC praktisch nicht verfügbar (nur C178430 47 nF).

| Option | LCSC | Typ | Kommentar |
|---|---|---|---|
| a0) 4,7 µF 50 V **X7R 1206** (**Default seit C-8**) | C29823 | basic | Typ schon in der BOM (C262), keine Rüstgebühr. X7R ±15 % über −55…125 °C statt X5R; bei 0–5 V praktisch kein DC-Bias-Verlust (50-V-Typ). Mikrofonie bleibt (Klasse II), C32 liegt seit C-7 außerhalb der Kammer am Uin-Pin. τ = 24 kΩ · 4,7 µF ≈ 0,11 s unverändert. |
| a) 4,7 µF 25 V X5R 0805 (Status quo bis C-7) | C1779 | basic | Piezo-/Mikrofonie-Effekt und DC-Bias bei X5R. Wie V4.2. |
| b) 220 nF C0G 1206 | C464977 Murata | ext (+3 USD) | Ohne Mikrofonie, aber τ wird ca. 21× kleiner. R103/R104 bzw. die Filterauslegung müssten angepasst werden. |
| b2) 2 × 330 nF C0G 1206 parallel (0,66 µF) + Serien-R ≈ 150 kΩ statt L1 | C3837965 Murata (4,7 k Lager) | ext (+3 USD) | C-8-Prüfung (Pcbparts 2026-12-06): **C0G ≥ 1 µF gibt es bei JLC nicht** (größter: 660 nF 2220 C3833598, 16 Stk., 11 USD), SMD-Folie gar nicht. τ = 0,11 s nur mit ≈ 170 kΩ Quellwiderstand → EFC-Teiler mit dem unbekannten Uin-Eingangswiderstand (O3, F-07): erst nach dessen Messung. |
| c) Folien-THT (z. B. WIMA MKS2 4,7 µF) von Hand | – | Hand | Bestes Dielektrikum, braucht THT-Pads und ist nicht bei JLC. |

## 4. Kostenschätzung (5 Boards, Economic, Oberseite)

Gezählt sind eindeutige LCSC-Typen, die JLC bestückt (`assembly = jlc`). Laut CSV sind das **68** (39 basic / 13 preferred / 16 extended; C-9 (AP-27 F-54): Zählregel korrigiert – ein Typ zählt, sobald **eine** CSV-Zeile `assembly = jlc` hat; AO3400A C20917 (Q01 Unterseite/Hand + Q02 Oberseite/JLC) wurde bisher übersehen (+1 basic). Winkel-SMA C496551 (J202/J203, F-53) ist Handteil und zählt nicht; C-8: Zählung aus der CSV mit `tools/bom_check.py` erzeugt und gegen das Design geprüft – AP-27 F-52: +C17633, C17655, C17477, C29823 (basic), +C17667, C17398 (pref), C1779 bleibt für C280; Stand vorher: C-6: +XC6206P332MR C5446 (basic), 1 µF C28323 schon vorhanden; F-45: Szenario „R80 als 0 Ω“ korrigiert; C-5: +BSS138 C7420339 (pref), R283 47k C17713 (basic) → 43k C17695 (pref); C-PWR-4: +AO4407C C469397 (ext), +47 nF C53134, +47k C17713 (basic), +BAT54W C7502705 (pref); Stand C-PWR-3: −2k4 C17526 (R268 jetzt 1k C17513, vorhandener Typ), −330 µF C7471878 (K7 umgesetzt, F-26)).

Basic-Spalte seit C-9 (F-54) je +1 (AO3400A); Rüstgebühr unverändert (basic).

Prüfung (C-8, F-52; Zählregel C-9/F-54): `python3 -I tools/bom_check.py hardware/tscircuit/dist/index/circuit.json --md production/jlcpcb/parts_selection.md` – sammelt alle LCSC-Nummern (`jlc(...)`/`supplierPartNumbers`) aus dem Build, vergleicht sie in beide Richtungen mit der CSV und prüft die Zählung oben (Exit 0 = PASS).

| Szenario | Basic | Preferred | Extended | Rüstgebühr (≈3 USD/Ext.) |
|---|---|---|---|---|
| **CSV wie bestückt** (R80-Shunt 10 mΩ, C21 = 100 µF, Q280 AO4407C, U250 XC6206) | 39 | 13 | **16** | ≈ 48 USD |
| R80 als 0 Ω (C17477, schon als R276 vorhanden) | 39 | 13 | **15** | ≈ 45 USD |
| Q280 als AO3401A C15127 (basic, nicht empfohlen, F-28) | 40 | 13 | 15 | ≈ 45 USD |
| Ohne Konsolidierung (2× LVC, 330 µF, 47 µH) | 36 | 8 | 18 | ≈ 54 USD |

Die 15 Extended-Typen mit R80 = 0 Ω (mit 10-mΩ-Shunt zusätzlich C5375464): RV2, Elko 100 µF, LM45, OPA1641, 74HC390, 74HC4046, DAC8531, REF5040, CH224A, TPS259470, LVC2GU04, 74ACT244, OPA690, USB-C, AO4407C.

**Bauteilkosten JLC-bestückt** (1-Stk-Preise × 5, ohne Ausschuss-Zuschlag): ≈ **124,5 USD** (C-6: +0,20 USD/Board für U250 + 2 × 1 µF; N12: −0,85 USD INA180A2, neue Passive < 0,1 USD; C-PWR-4: +0,21 USD/Board für Q280/Q281/D280/D281 und 7 Passive; C-5: +0,07 USD/Board für 2 × BSS138 und 5 Passive), also ≈ 24,9 USD pro Board.
Die größten Posten pro Board: DAC8531 6,57; LM45 2×1,56; OPA690 2,76; OPA1641 1,85; REF5040 1,71; eFuse 1,43; RV2 1,08; 74HC4046 0,90; 74HC390 0,87. Alle Passive zusammen kosten < 1,5 USD.
Hinzu kommen JLC-Grundgebühren (Setup, Schablone, Economic-Pauschale). Die sind nicht Teil dieser Schätzung.

**Gesamt grob:** 124,5 USD Teile + 45–48 USD Rüstgebühr ≈ **170–173 USD** für 5 Boards (ohne PCB, Grundgebühr, Versand und Hand-Teile).

## 5. Handbestückungsliste (nicht über JLC-PCBA)

| Teil | Refs | Menge/Board | LCSC | Kosten 5 Boards |
|---|---|---|---|---|
| 68R 2512 1 W (Heizung, **Unterseite**) | R22–R75 | 54 | C25492 (Alt. C2999608 1 %) | ≈ 6,6 USD (zzgl. Reserve) |
| AO3400A (Heizung, **Unterseite**) | Q1–Q9 | 9 | C20917 | ≈ 3,4 USD |
| OCXO MV89A | – | 1 | – (separat beschaffen) | – |
| Buchsenleiste 1×15 (Arduino Nano) | A1 | 2 | C2932676 | ≈ 1,9 USD |
| Buchsenleiste 2×6 (NEO ELT0068, C-5) | J6 | 1 | C541855 | ≈ 0,7 USD |
| Stiftleiste 1×40, abtrennen | J2 J5 J7 J8 J9 J10 J205 | 1 | C2337 | ≈ 0,8 USD |
| SMA-Winkelbuchse THT (Frontkante, C-9) | J202 J203 | 2 | C496551 (Alt. C411575 Winkel 50 Ω) | ≈ 5,2 USD |
| LED 5 mm bicolor (Frontplatte, an Kabel J204) | – | 1 | C52034714 | ≈ 0,2 USD |
| optional: RV2, Elkos, falls nicht bei JLC bestückt | | | | |

Summe Handteile ≈ 18,5 USD für 5 Boards (ohne MV89A; C-9: Winkel-SMA +1,2 USD).
Hinweis: Mehrere der Hand-Teile (Stiftleisten, SMA) gibt es bei JLC auch als THT-Bestückung. Das wäre aber nicht Economic. Für Economic müssen sie von Hand bestückt werden.

## 6. Problemteile / offene Punkte

1. **CH224K (C970725) ist nicht lieferbar (Lager 0).** Ersatz ist CH224A (C42459160). **Geprüft (C-PWR-3, Datenblatt V2.0):** Pinbelegung wie CH224K, CFG1 24k = 12 V, VHV/VBUS direkt an VBUS. Der CH224A prüft den PDO-Strom nicht (F-23).
2. **LM45 hat nur 38 Stück (CIM3X) bzw. 20 (BIM3X).** Benötigt werden 10. Vor der Bestellung live prüfen. Ersatz TMP235/MCP9700 hat dieselbe Pinbelegung, aber 500 mV Offset. Dann müssen Sollwert und Firmware angepasst werden.
3. **DAC8531 hat nur 242 Stück**, 74HC4046 SOIC 445, 74HC390 Nexperia SO-16 nur 22. Für 5 Boards reicht das, ein Puffer fehlt aber.
4. **C45783 (22 µF 0805)** ist laut DigiKey obsolete, bei JLC aber reichlich auf Lager.
5. BLM21AH102SN1D und BLM41PF800SN1L gibt es bei JLC nicht. Ersatz siehe K2/K3.
6. Fallen beim Bestellen: standard_only-Teile C72478, C3151829, C27974759, C496550 nicht verwenden.
7. TPS259470: **Geprüft (SLVSFC9C):** kein eigener IMON-Pin, der ILM-Pin ist zugleich Strommonitor (182 µA/A an R_ILM). ILIM-Formel R_ILM = 3334/I_LIM → R268 1k (3,33 A typ., 2,93–3,66 A). K10 entfällt ohnehin (N12).
8. Puffer-Versorgung V12_RF liegt über dem 12-V-Maximum des OPV. Siehe K11.
9. C17: Der Wert 22 µF vs. 22 nF ist zu klären (Abschnitt 3).
