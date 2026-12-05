# GPSDO V4.2 → V5 – Projektplan

Stand: 2026-12-05 · Basis: `docs/00_requirements.md` (R1–R7) · Rolle: Projektplaner

## 0. Ausgangslage (Fakten aus dem Repo)
- Board-Outline (Edge_Cuts): Rechteck **100,354 × 80,0 mm** (X 59,5–159,854 / Y −84,9…−164,9), 2 Lagen.
- IPC-356-Netzliste: `JLCPCB_production.zip → netlist.ipc` (identisch zu `PCBWay_netlist.ipc` zu prüfen), Einheit 0,1 mil (CUST 0).
- Bauteile: 101 Zeilen `top.pos`, 96 Zeilen `bottom.pos`. **Auf der Unterseite liegen heute nicht nur Heizung**, sondern auch
  C15 C22 C24 C26 C27 C29 C31 C32 C33 C35 C46 C47 D2 D4 D6 FB2 FB3 FB5 R77 R79 R80 R81 R82 R83 R91 U7 U9 → müssen nach oben (R4.1).
- Heizung (Heater.png): R22–R75 (54× 68R 2512, 9 Stränge à 6) + Q1–Q9 (AO3400A), ≈3,15 W @12 V lt. Schaltplannotiz.
  Regler: U5 OPA1641, U4 LM45, Sollwert **hardwareseitig** über R16/R17/R18 an V-Ref (512 mV ≙ 51 °C), nicht in Firmware.
- Power (Power.png): J3 12 V → FB2 → D2 SS54 → +12V; U6 LM317 (TO-220, Rückwand) → `5V OCXO`; U7 LM317 → +8V; U8/U9 AMS1117-5.0 → VCC LOGIC / VCC NEO.
- OCXO-Sheet: U10 CTI OC5SC25 / U11 Bliley NV47M1008 (alternativ), EFC über L1/C32, RF über C35/R81/R82 bzw. R91 an `10MHz`.
- DAC: U15 DAC8531, U16 REF5040 (V-Ref 4,096 V), Teiler R102/R103/RV2/R104 → `f-adjust`.
- Controller: A1 Nano, U12 74HC390 (10 MHz→1/5 MHz), U13 74HC4046 (Phasendetektor/TIC), J6 NEO-Buchse, J2 „RF conn“ (1PPS/10MHz zur Output-Board), J9 Lock-LED.
- Firmware: DAC SW-SPI SS=D12/MISO=D9/CLK=D7, `decharge`=D10, `ppsLockedLED`=D13, ADC A0 TIC, A1/A2 Temp, A3 Raumtemp.
- Fehlend: MV89A-Datenblatt (`docs/datasheets/` leer) → **BLOCKER B1**. Keine KiCad-Quellen.

## 1. Rollen / Agententypen
| Kürzel | Agententyp | Darf |
|---|---|---|
| ARCH | Systemarchitekt (Planung) | `docs/02_system_architecture.md`, Entscheidungen, Leistungsbudget |
| VVP | Unabhängiger V&V-Planer | `docs/03_vv_plan.md` (Prüfmethoden je AP) |
| X-NET | Ausführung: Netzlisten-/Daten-Agent (Python) | `tools/`, `hardware/reference/` |
| X-SCH | Ausführung: tscircuit-Schaltplan-Agent (je Sheet eigene Instanz) | `hardware/tscircuit/` |
| X-PCB | Ausführung: tscircuit-Layout-Agent | `hardware/tscircuit/board/` |
| X-SRC | Ausführung: Sourcing-Agent (JLC); Pcbparts-MCP **nur im Hauptagenten** → Hauptagent führt Abfragen aus oder liefert Ergebnisse als Input | `hardware/parts/` |
| X-MFG | Ausführung: Fertigungs-Export-Agent | `production/jlcpcb/` |
| X-CAD | Ausführung: CadQuery-Gehäuse-Agent | `enclosure/` |
| X-FW | Ausführung: Firmware-Agent | `firmware/` |
| VER | Verifikations-Agent – **nie dieselbe Instanz wie die ausführende**; schreibt nur `verification/<AP>/report.md` | lesend + Prüfskripte in `verification/` |

Regel: Jedes AP endet mit Status `DONE-X` (Ausführung) → `VERIFIED` erst nach VER-Bericht ohne offene Major-Findings.
Jeder Brief an einen Subagenten enthält: AP-ID, Inputs (Pfade), erwartete Outputs (Pfade), Abnahmekriterium, „Nicht ändern“-Liste.

## 2. Arbeitspakete

### Phase A – Grundlagen
**AP-00 Architektur & Budget** (ARCH) – Ziel: Systemarchitektur V5 festlegen.
- Inputs: `docs/00_requirements.md`, Schaltplan-PNGs, dieser Plan. Outputs: `docs/02_system_architecture.md` (Blockdiagramm, Spannungsschienen nach Wegfall 5V-OCXO-LM317, PD-Budget, 10-MHz-Signalpfad Sinus→Logik/SMA, LED-/1PPS-Treiber, Pinbelegung Nano).
- Abh.: –. Abnahme: alle R-IDs einer Architekturentscheidung zugeordnet; offene Punkte als TBD mit Annahme. VER: VVP-Instanz.

**AP-01 V&V-Plan** (VVP) – Outputs: `docs/03_vv_plan.md` (Prüfmethode je AP, Prüfskripte-Liste). Abh.: AP-00 (Entwurf genügt).

**AP-02 Netzlisten-Extraktion IPC-356 → JSON** (X-NET)
- Inputs: `.../src/jlc/JLCPCB_production/netlist.ipc`, `.../src/gerber/PCBWay_netlist.ipc`, `GPSDO V4_2-top.pos`, `-bottom.pos`, `GPSDO V4_2-BOM.csv`.
- Outputs: `tools/ipc356_to_json.py`, `hardware/reference/v4_2_netlist.json` (Schema: `{nets:{name:[{ref,pin,x_mm,y_mm,side}]}, components:{ref:{value,footprint,x,y,rot,side}}}`), `hardware/reference/v4_2_netlist_summary.md` (Netze, Pins je Bauteil, unbenannte Netze, Vias ignoriert).
- Abh.: –. Abnahme: Skript reproduzierbar; jede Ref aus BOM in JSON; beide IPC-Dateien netzidentisch (oder Diff dokumentiert); Pinzahl je Ref = Footprint-Padzahl.
- VER: unabhängiger Agent prüft 10 Stichproben-Netze gegen Schaltplan-PNGs.

**AP-03 Netzlisten-Diff-Werkzeug** (X-NET, andere Instanz als AP-02 empfohlen)
- Output: `tools/netlist_diff.py` (tscircuit-Circuit-JSON vs. `v4_2_netlist.json`, Ausgabe: fehlende/zusätzliche Verbindungen, Abgleich gegen Whitelist `hardware/reference/intended_changes.yaml`).
- Abh.: AP-02. Abnahme: Selbsttest mit künstlich manipulierter Netzliste erkennt jede Änderung (R1.2).

**AP-04 tscircuit-Projektgerüst** (X-SCH)
- Outputs: `hardware/tscircuit/package.json`, `tsconfig.json`, `index.tsx` (Top-Level mit Subcircuits je Sheet), `lib/footprints/` (Custom-Footprints aus Pos/IPC-Pads abgeleitet: Nano, NEO-Buchse, 2512-HandSolder), `README.md` (Build: `npx tsci build`).
- Abh.: –. Abnahme: leeres Board 100,354×80 mm baut fehlerfrei; Circuit-JSON-Export funktioniert.

### Phase B – Schaltplan-Rekonstruktion (parallel, je Sheet ein X-SCH-Subagent)
Gemeinsam: Input `v4_2_netlist.json`, zugehörige PNG, `docs/02_system_architecture.md`; Netznamen exakt wie PNG-Labels
(`+12V`, `+8V`, `VCC LOGIC`, `VCC NEO`, `V-Ref`, `f-adjust`, `10MHz`, `1PPS` …). Zunächst **1:1-Rekonstruktion V4.2**
(Git-Tag `v4.2-recon`), danach Änderungen als eigene APs. Abnahme jeweils: `netlist_diff.py` = 0 Abweichungen für das Sheet.

| AP | Sheet | Output |
|---|---|---|
| AP-10 | Power | `hardware/tscircuit/sheets/power.tsx` |
| AP-11 | Controller (Nano, 74HC390, 74HC4046, NEO, TIC, Temp) | `hardware/tscircuit/sheets/controller.tsx` |
| AP-12 | DAC (DAC8531, REF5040, RV2-Teiler) | `hardware/tscircuit/sheets/dac.tsx` |
| AP-13 | OCXO (Platzhalter OC5SC25, nur für Rekonstruktions-Diff) | `hardware/tscircuit/sheets/ocxo.tsx` |
| AP-14 | Heater | `hardware/tscircuit/sheets/heater.tsx` |
Abh.: AP-02, AP-04 (AP-03 für Abnahme). **AP-15 VER** (anderer Agent): Gesamt-Diff V4.2-Rekonstruktion = 0 → Meilenstein M1.

### Phase C – Design-Änderungen V5
**AP-20 MV89A-Integration – Annahmestand** (X-SCH)
- Inputs: AP-13, `docs/02_system_architecture.md`. Outputs: `hardware/tscircuit/sheets/ocxo.tsx` (V5), `hardware/tscircuit/lib/footprints/mv89a.tsx`,
  `docs/mv89a_assumptions.md` (jede Annahme mit Kennzeichnung **ANNAHME/TBD**, Quelle „Morion-Standarddaten, nicht verifiziert“).
- Inhalt: 12-V-Versorgung (Pfad ersetzt `5V OCXO`/U6/R80), EFC-Netz, Vref-Pin optional, Sinus→Logik-Wandler-Platzhalter für 74HC390 und SMA-Ausgang (Topologie aus AP-00).
- Abh.: AP-13, AP-00. Abnahme: alle MV89A-Pin-/Footprintdaten zentral in **einer** Konstantendatei (`hardware/tscircuit/lib/mv89a_params.ts`), damit Rework lokal bleibt; Diff nur in Whitelist.
- **Keine erfundenen Datenblattwerte** als Fakt; Footprint wird bis B1 nicht für Fertigung freigegeben.

**AP-21 MV89A-Rework nach Datenblatt** (X-SCH, Trigger: Datei in `docs/datasheets/`)
- Inputs: Datenblatt, AP-20-Outputs. Outputs: aktualisierte `mv89a_params.ts`, `mv89a.tsx`, `docs/mv89a_assumptions.md` (Annahme→bestätigt/korrigiert, Tabelle), Änderungsliste an AP-22/AP-30/AP-60/AP-50.
- Abnahme: VER vergleicht jeden Parameter mit Datenblattseite/-tabelle (Zitat Seitenzahl). **Gate G1 für Fertigungsfreigabe.**

**AP-22 EFC-Skalierung** (X-SCH) – DAC 0–4,096 V an MV89A-EFC-Bereich anpassen (R102/R103/R104/RV2 bzw. Offset/Teiler). Output: `dac.tsx`, Rechnung `docs/efc_scaling.md` (inkl. Gain-Ziel 300–500 lt. DAC.png-Notiz). Abh.: AP-20 (vorläufig), AP-21 (final).

**AP-23 USB-C-PD-Power** (X-SCH)
- Ziel: J3-Klemme ersetzen durch USB-C-Buchse nur Power + PD-Trigger 12 V (CH224K oder HUSB238, Wahl in AP-00/AP-40). U6 entfällt/Umbau lt. Architektur; U7/U8/U9 bleiben auf Oberseite.
- Outputs: `sheets/power.tsx` (V5), `docs/power_budget.md` (MV89A-Warm-up [TBD aus Datenblatt] + Heizung ~3,15 W + Logik; PD-Profil, Fallback z. B. Power-Good-Anzeige/Hinweis bei <12 V-Quelle).
- Abh.: AP-10, AP-00. Abnahme: Budget mit Reserve ≥20 % gegen gewähltes PD-Profil; Verhalten bei nicht-PD-Quelle dokumentiert.

**AP-24 Panel-Anschlüsse** (X-SCH)
- SMA-Buchse 10 MHz (Board-Mount, Treiber/Pegel lt. AP-00), 1PPS-Ausgang (Buchse + Puffer), LEDs Power/GPS-PPS/Lock (Panel-LEDs über Stiftleiste oder Board-LEDs mit Lichtleiter – Entscheidung AP-00), Nano-USB über Panel-Kabel (nur mechanisch, kein Netz), GPS-SMA am Modul (nur mechanisch → AP-50).
- Ersetzt/ergänzt J2, J9, J4. Output: `sheets/panel_io.tsx`, `hardware/reference/intended_changes.yaml` (ergänzt). Abh.: AP-11, AP-00.

**AP-25 Firmware-Anpassungen** (X-FW)
- Inputs: `gpsdo_V4_2.ino`, `docs/02_system_architecture.md`, `docs/efc_scaling.md`. Outputs: `firmware/gpsdo_v5/gpsdo_v5.ino`, `firmware/CHANGES.md`.
- Inhalte (nur falls nötig): Pins neuer LEDs (freie Nano-Pins lt. Controller.png zu verifizieren), DAC-Startwert/Grenzen für MV89A-EFC, Temperatur-Referenzen. Heizungs-Sollwert ist Hardware (R16–R18) → in AP-14/AP-22 ändern, nicht Firmware.
- Abh.: AP-22, AP-24. Abnahme: `arduino-cli compile --fqbn arduino:avr:nano` fehlerfrei (falls verfügbar), sonst Review durch VER; Diff minimal und kommentiert.

**AP-26 Heizungs-Sollwert** (X-SCH) – Sollwert prüfen/anpassen (MV89A-Wärmeabgabe, PETG-Tg ~75–80 °C, Innengehäuse-Temperatur). Output: `heater.tsx`, `docs/heater_setpoint.md`. Abh.: AP-14, AP-21 (final), AP-50 (thermische Annahmen).

**AP-27 VER Schaltplan V5** (VER) – Diff V5 vs. V4.2 ausschließlich in `intended_changes.yaml`; ERC/DRC-Report tscircuit. → Meilenstein M2.

### Phase D – Bauteile, Layout, Fertigung
**AP-30 JLC-Sourcing / BOM-Optimierung** (X-SRC + Hauptagent für MCP)
- Inputs: Circuit-JSON V5, `GPSDO V4_2-BOM.csv`, QA-PDFs. Outputs: `hardware/parts/jlc_parts.csv` (Ref, Wert, Footprint, LCSC#, Basic/Extended, Lagerstand-Datum), `hardware/parts/substitutions.md`.
- Ziel: Basic bevorzugen (Werte-Konsolidierung, z. B. 0805-Standardwerte); Extended minimieren und begründen. Abh.: AP-27. Abnahme: jede SMD-Ref oben hat LCSC# oder ist als Handbestückung markiert; keine LCSC# ohne MCP-Nachweis.

**AP-40 Platzierung** (X-PCB)
- Inputs: Pos-Dateien V4.2 als Startpunkt, Circuit-JSON, `jlc_parts.csv`, Gehäuse-Schnittstellen aus AP-50 (Bohrbild/Kantenpositionen).
- Regeln: Heizung R22–R75 + Q1–Q9 **Unterseite** (Handbestückung); alle anderen SMD **Oberseite** (inkl. der heute unten liegenden ~27 Teile, s. §0); USB-C, SMA, 1PPS, LED-Header an Platinenkante passend zum Gehäuse; MV89A-Footprint nur als Annahme bis G1; Nano/NEO steckbar (Buchsenleisten).
- Output: `hardware/tscircuit/board/placement.ts`, `docs/placement.md` (Abweichungen zu V4.2). Abh.: AP-27, AP-30, AP-50 (Schnittstellenmaße v0).

**AP-41 Routing** (X-PCB) – Autorouter für unkritische Netze; **manuelle Traces** (tscircuit `<trace>`/pcbPath) für 10 MHz/RF, EFC/f-adjust, V-Ref, TIC, Heizungsstrom; GND-Fläche. Output: `hardware/tscircuit/board/routing.tsx`, `docs/routing_notes.md`. Abnahme: DRC 0 Fehler mit JLC-Regeln (2-Lagen), Netzliste nach Routing = Schaltplan (AP-03-Tool).

**AP-42 VER Layout** (VER) – DRC, Netzlisten-Abgleich, Bestückseiten-Regel, Kantenpositionen vs. Gehäuse-CAD, 3D-Kollision (STEP aus tscircuit vs. `enclosure/`). → M3.

**AP-43 Fertigungs-Export** (X-MFG)
- Outputs: `production/jlcpcb/gerber.zip`, `production/jlcpcb/bom_jlc.csv` (Comment, Designator, Footprint, LCSC Part #), `production/jlcpcb/cpl_jlc.csv` (Designator, Mid X, Mid Y, Layer, Rotation – **nur top**), `production/jlcpcb/hand_assembly.csv` (Heizung unten + THT: Nano-/NEO-Buchsen, Elkos, L1, RV2, Panel-Stecker), `production/jlcpcb/README.md`.
- Abh.: AP-42, **G1**. Abnahme: Gerber in Viewer (z. B. `gerbv`/tracespace) geprüft; CPL-Rotationen gegen JLC-Footprint-Ausrichtung geprüft (bekanntes Rotationsproblem); BOM-Refs = CPL-Refs.
**AP-44 VER Fertigung** (VER) – unabhängige Prüfung AP-43 inkl. Stichprobe 10 Rotationen. → M4.

### Phase E – Gehäuse
**AP-50 Gehäuse CadQuery** (X-CAD)
- Inputs: Board-Outline + Steckerpositionen (v0 aus AP-00/AP-24, final aus AP-40), Höhen MV89A (TBD), Nano/NEO-Maße.
- Outputs: `enclosure/gpsdo_enclosure.py` (alle Maße als Parameter oben), `enclosure/params.yaml`, `enclosure/out/{inner,outer,front,back}.{step,stl}`, `enclosure/README.md`.
- Anforderungen: PETG, Innengehäuse um Board/OCXO + Außengehäuse, **5 mm stehender Luftspalt**, Abstandshalter mit minimaler Wärmebrücke; jedes Teil ≤250×250 mm Grundfläche (Höhe lt. S1 prüfen); Durchbrüche USB-C, Nano-USB-Panelkabel, SMA 10 MHz, 1PPS, 3 LEDs, GPS-SMA; Lüftung/Abwärme-Betrachtung.
- Abh.: AP-00 (v0), AP-40 (final), AP-21 (MV89A-Maße). Abnahme: Skript läuft headless, STL wasserdicht, Bauraumcheck automatisiert.
**AP-51 VER Gehäuse** (VER) – Kollision Board-STEP ↔ Gehäuse, Durchbrüche vs. Steckerpositionen ±0,5 mm, Druckbarkeit (Überhänge, Wandstärke). → M5.

### Phase F – Abschluss
**AP-60 Integrations-Review** (VER, neue Instanz) – Requirements-Traceability R1–R7 → Artefakt; offene TBDs; Freigabeempfehlung. Output: `verification/release_review.md`. → M6.

## 3. Abhängigkeiten / kritischer Pfad
```
AP-02 → AP-03 ┐
AP-04 ────────┼→ AP-10..14 → AP-15(M1) → AP-20 → AP-23/24/22 → AP-27(M2) → AP-30 → AP-40 → AP-41 → AP-42(M3) → AP-43 → AP-44(M4) → AP-60(M6)
AP-00 ────────┘                              ↑ B1: Datenblatt → AP-21 ──(G1)──────────────────────────────────────┘
AP-50 v0 (ab AP-00) ─────────────────────────────────→ AP-40 ↔ AP-50 final → AP-51(M5)
```
**Kritischer Pfad:** AP-02 → AP-11 (größtes Sheet) → AP-15 → AP-20 → AP-24 → AP-27 → AP-30 → AP-40 → AP-41 → AP-42 → AP-43 → AP-44.
**Externer Blocker** B1 (MV89A-Datenblatt) gated AP-21 → G1 → AP-43. Liegt es bis AP-42 nicht vor, stoppt der Pfad vor Export.
Parallelisierbar: AP-10..14 (5 Agenten), AP-50 parallel zu Phase C/D, AP-25 parallel zu AP-30–41.

## 4. Meilensteine
| M | Inhalt | Kriterium |
|---|---|---|
| M0 | Architektur + V&V-Plan | AP-00, AP-01 verifiziert |
| M1 | V4.2 in tscircuit rekonstruiert | Diff = 0 (AP-15), Tag `v4.2-recon` |
| M2 | Schaltplan V5 (Annahmestand MV89A) | AP-27, alle Diffs in Whitelist |
| G1 | MV89A-Datenblatt eingearbeitet | AP-21 verifiziert |
| M3 | Layout fertig | AP-42 ohne Major |
| M4 | Fertigungsdaten freigegeben | AP-44, G1 erfüllt |
| M5 | Gehäuse druckfertig | AP-51 |
| M6 | Release-Review | AP-60 |

## 5. Risiken-Register
| ID | Risiko | W/A | Maßnahme | Owner-AP |
|---|---|---|---|---|
| RK1 | MV89A-Datenblatt fehlt (Pinout, Footprint, EFC, Vref, Warm-up, Ausgangspegel) | hoch/hoch | Annahmen zentral in `mv89a_params.ts`, Rework-AP-21, Gate G1 vor Export | AP-20/21 |
| RK2 | Gerber/IPC nicht direkt nach tscircuit konvertierbar; IPC enthält nur Pads/Netze, keine Symbole/Pinnamen | sicher/mittel | Rekonstruktion aus IPC+PNG, Pinnamen aus PNG; Diff-Tool (AP-03) als objektives Kriterium | AP-02/03 |
| RK3 | Unbenannte IPC-Netze (`N-0000x`) schwer zuordenbar | mittel/mittel | Zuordnung über Ref+Pin, nicht Netzname | AP-02 |
| RK4 | tscircuit-Autorouter-Qualität bei RF (10 MHz), EFC, V-Ref, TIC, Heizstrom unzureichend | hoch/hoch | kritische Netze manuell routen, V4.2-Geometrie als Vorlage, GND-Fläche, Review AP-42 | AP-41 |
| RK5 | PD-Leistungsbudget: MV89A-Warm-up + 3,15 W Heizung + Logik; nicht-PD-Netzteile liefern nur 5 V | mittel/hoch | Budget AP-23, PD-Profil mit Reserve, Fallback-Verhalten dokumentiert | AP-23 |
| RK6 | SS54-Verpolschutz (D2) senkt 12 V → MV89A-Versorgungstoleranz ggf. verletzt | mittel/mittel | in AP-00/AP-23 gegen Datenblatt prüfen, ggf. Ideal-Diode/entfallen | AP-23 |
| RK7 | Sinusausgang MV89A erreicht keine Logikpegel für 74HC390/4046 | mittel/hoch | Squarer/Komparator in AP-20, Pegel nach G1 prüfen | AP-20/21 |
| RK8 | Viele heutige Unterseiten-Teile → Platzmangel oben (100×80 mm) | mittel/mittel | frühe Platzierungsstudie AP-40, ggf. Outline-Änderung mit Gehäuse abstimmen | AP-40/50 |
| RK9 | Basic-Parts nicht für alle Werte (OPA1641, DAC8531, REF5040, 74HC4046 vermutl. Extended) | hoch/niedrig | Extended akzeptieren, begründen; Kosten in `substitutions.md` | AP-30 |
| RK10 | CPL-Rotation/Offset falsch (JLC-Footprint ≠ tscircuit) | mittel/mittel | Stichprobenprüfung AP-44, JLC-Vorschau | AP-43/44 |
| RK11 | PETG-Erweichung: Heizung 51 °C + Ofenabwärme im Innengehäuse | mittel/hoch | Sollwert-Review AP-26, Temperaturabschätzung, Abstand Heizfläche↔PETG | AP-26/50 |
| RK12 | Gehäuseteile >250×250 mm oder Druckhöhe S1 überschritten | niedrig/mittel | Bauraumcheck im Skript | AP-50 |
| RK13 | Lizenz/Attribution Originaldesign | niedrig/mittel | LICENSE übernehmen, Quellenhinweis in READMEs | AP-60 |
| RK14 | Pcbparts-MCP nur im Hauptagenten verfügbar | sicher/niedrig | Sourcing-Abfragen durch Hauptagent, Subagent erhält Ergebnis-CSV | AP-30 |

## 6. Ausführung vs. Verifikation
- Ausführende Agenten schreiben nur in die im AP genannten Output-Pfade; Verifikationsagenten schreiben nur nach `verification/<AP>/`.
- Ein Agent, der an einem AP ausgeführt hat, darf dieses AP und davon direkt abhängige Diffs **nicht** verifizieren.
- Verifikation stützt sich auf objektive Werkzeuge (AP-03-Diff, tscircuit-DRC, Skript-Checks) plus Stichproben gegen Originalquellen (PNG, IPC, Datenblatt).
- Findings: Major (blockiert Status VERIFIED) / Minor (Ticket in `verification/<AP>/report.md`). Rework geht zurück an eine Ausführungsinstanz.
- Keine Bauteildaten ohne Quelle: jede Zahl zu MV89A, PD-Controller, Steckern trägt Quelle (Datenblatt-Seite, LCSC-Seite) oder Marker **ANNAHME/TBD**.
