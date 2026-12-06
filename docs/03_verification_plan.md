# GPSDO V5 – Prüf- und Validierungsplan (V&V)

Stand: 2026-12-05 · Ersteller: unabhängiger V&V-Planer · Grundlage: `docs/00_requirements.md` (verbindlich)
und Ausgangsmaterial im Repo. Lösungsarchitektur bewusst **nicht** gelesen – alle Prüfungen gehen gegen
Anforderungen. Wo Daten fehlen, steht **TBD/BLOCKER**.

## 0. Konventionen, Baseline, Platzhalter

- Prüf-Artefakte liegen unter `verification/` (Skripte `verification/scripts/`, Berichte
  `verification/reports/VV-xx_<name>.md|json`). Jeder Bericht: Datum, Prüfer-ID, geprüfter Git-Commit, PASS/FAIL je Kriterium.
- Platzhalter (vom Prüfer per `git ls-files` zu ermitteln, nicht von Implementierern erfragen):
  `<PCB>` = tscircuit-Projekt (enthält `*.tsx` + `package.json`), `<FAB>` = Fertigungsdaten (Gerber/BOM/CPL/Handbestückung),
  `<ENC>` = CadQuery-Projekt, `<CHG>` = Änderungsliste der beabsichtigten Netzlistenabweichungen (Pflichtartefakt, s. VV-01).
- **Baseline Original-Netzliste** (`GPSDO V4_2.GERBER.zip` → `PCBWay_netlist.ipc`, IPC-D-356, Einheit 0,0001 in):
  Datensätze `317` (THT) / `327` (SMD); Spalten (0-basiert) Netzname `[3:17]`, Ref `[20:26]`, Pin `[26:31]` (führendes `-` entfernen);
  Ref `VIA` ignorieren. Erwartet: **161 Netze, 476 Pins, 161 Bauteil-Refs** (davon 54× R22–R75 68R, 9× Q1–Q9).
  Achtung: Netznamen sind auf die **letzten 14 Zeichen** gekürzt, Leerzeichen als `?` (z. B. `ONTROLLER/1MHZ`, `VCC?OCXO`)
  → Abgleich primär **topologisch** (Pin-Mengen), Namen nur sekundär. Gegenprobe mit `JLCPCB_production.zip`/`netlist.ipc`.
- Original-Bestückung: Rückseite enthält heute u. a. C15, C22, C24, C26, C27, C29, C31–C33, C35, C46, C47, D2, D4, D6, FB2, FB3,
  FB5, R77, R79–R83, R91, U7, U9 – diese müssen laut R4.1 auf die Oberseite wandern (nur R22–R75, Q1–Q9 bleiben unten).
- Original-Firmware-Pins (`gpsdo_V4_2.ino`): D7=CLK, D9=MISO, D12=SS (DAC8531), D10=decharge (TIC), D13=Lock-LED,
  A0=TIC, A1/A2=Temperaturen, A3=Raumtemperatur, D5/D8 = Zähler-/Capture-Eingänge (laut Netzliste `NET-(A1-D5)`, `NET-(A1-D8)`).
- Annahmen MV89A (bis Datenblatt in `docs/datasheets/` vorliegt – **derzeit leer → R2.2 BLOCKER**): 12 V; Warm-up-Leistung
  und Dauerleistung, EFC-Bereich, Vref, Ausgangspegel/-form sind **TBD**. Jede Rechnung, die darauf beruht, wird mit
  „Annahme A-x“ markiert und nach Eingang des Datenblatts wiederholt (Regressionsauflage).

## 1. Traceability-Matrix

Methoden: **A** = Analyse, **I** = Inspektion, **T** = Test, **S** = Simulation/automatisierte Modellprüfung.

| Anf. | Meth. | Prüfschritt | Abnahmekriterium (messbar) | Artefakt |
|---|---|---|---|---|
| R1.1 | I, T | VV-02 Build `<PCB>`; Inspektion Quellcode (TSX, keine importierten KiCad-Binärdaten als „Design“) | `tsci build` Exit 0; 0 Elemente `*_error` in circuit.json; alle Bauteile aus Baseline (abzgl. `<CHG>`) vorhanden | VV-02 Bericht |
| R1.1 | A | Platzierungsabgleich gegen `GPSDO V4_2-top/bottom.pos` | Board-Outline ±0,5 mm zum Edge_Cuts-Gerber **oder** Abweichung in `<CHG>` begründet; Steckmodule (A1, J6) Raster 2,54 mm exakt | VV-03 |
| R1.2 | S | VV-01 topologischer Netzlistenabgleich IPC ↔ circuit.json | 0 nicht erklärte Abweichungen; jede Abweichung genau einem `<CHG>`-Eintrag zugeordnet; keine `<CHG>`-Einträge ohne Befund | VV-01 Diff-Report |
| R2.1 | I | BOM/Netzliste: MV89A vorhanden, U10/U11 (OC5SC25/NV47M1008) entfernt | genau 1 MV89A; alle MV89A-Pins (Vcc, GND, EFC, Vref, RF) beschaltet oder bewusst NC | VV-01, VV-04 |
| R2.2 | I | Datenblatt in `docs/datasheets/`; Footprint-Maße/Pinout gegen Datenblatt | Pinout 100 % gleich; Pad-/Bohrungsmaße ±0,1 mm; ohne Datenblatt: BLOCKER-Vermerk in BOM, Design-Doku und Bericht | VV-06 |
| R2.3 | A, S | VV-06 EFC-Skalierung; Sinus→Logik-Pegel | s. VV-06 Kriterien E1–E4, P1–P3 | VV-06 |
| R2.4 | A, T | VV-06 Leistungsbudget; M1/M2 Messung | Budget ≤ 80 % der ausgehandelten PDO-Leistung; Messung bestätigt ±20 % | VV-06, Protokoll M1 |
| R3.1 | I, S | VV-01: Heizungsnetze (R22–R75, Q1–Q9, U5 OPA1641, U4/U14 LM45, R16–R21) topologisch unverändert | 0 Abweichungen im Heizungsteil außer `<CHG>` | VV-01 |
| R3.2 | I | VV-04: R22–R75, Q1–Q9 auf Bottom, nicht in CPL, in Handbestückungsliste | 63/63 Refs bottom; 0 davon in CPL; 63/63 in Handliste | VV-04 |
| R3.3 | A, T | VV-06 thermisch; M3 Regelung | Sollwert ≥ max. Innenluft-Temp + 5 K; Gehäuse-Teiltemp ≤ 60 °C (≥ 15 K unter PETG-Tg 75 °C); Messung ±2 K | VV-06, VV-07, M3 |
| R4.1 | I, S | VV-04 CPL nur Top; Basic/Extended zählen; VV-03 Top-SMD | 100 % SMD (außer Heizung) top; Extended-Anzahl dokumentiert und jede begründet; Ziel ≤ 8 | VV-04 |
| R4.2 | I | VV-04 Vollständigkeit Fertigungsdaten | Gerber-Set (Cu/Mask/Silk/Paste top+bottom, Edge, PTH/NPTH-Drill), BOM-JLC, CPL-JLC, Handliste vorhanden und lesbar | VV-04 |
| R4.3 | I | Footprints A1 (Nano) und GPS-Modul als Buchsenleisten | Nano: 2×15 Buchse, 15,24 mm Reihenabstand; GPS: Buchsenleiste (Original J6 1×5) ; nicht in CPL (THT/Handbestückung) | VV-03, VV-04 |
| R5.1 | A, I, T | PD-Trigger-IC vorhanden, 12-V-Konfiguration; Budget; Fallback | Konfig. laut IC-Datenblatt = 12 V; definiertes Verhalten bei 5-V-only-Quelle (keine Schäden, Power-LED/Doku); M2 | VV-06, M2 |
| R5.2 | I | zwei getrennte Buchsen; USB-C-Datenleitungen nicht mit Nano verbunden | VV-01: D+/D− des USB-C nur an PD-IC/NC; Nano-USB-Panelkabel-Ausschnitt in Gehäuse | VV-01, VV-07 |
| R5.3 | I, T | SMA/BNC-Buchse auf Board, Netz `10MHZ` | Buchse im Netz 10 MHz; Gehäuseausschnitt fluchtet ±0,5 mm; M5 Pegel | VV-01, VV-07, M5 |
| R5.4 | I, T | 1PPS-Ausgang + LEDs Power, GPS/PPS, Lock | 3 LEDs mit Vorwiderstand, je an definierter Quelle; Firmware-Pins konfliktfrei (VV-08); Frontplatten-Ausschnitte | VV-01, VV-07, VV-08, M6 |
| R5.5 | I | GPS-SMA durch Gehäuse zugänglich | Ausschnitt fluchtet mit GPS-Modul-SMA-Position (Maße laut Modul, TBD) ±1 mm | VV-07 |
| R6.1 | S | Teile-Bounding-Box | jedes STL ≤ 245×245×245 mm (5 mm Rand im 250×250-Bauraum der Anycubic S1) | VV-07 |
| R6.2 | S, A | Doppelwand-Luftspalt | min. Abstand Innen-/Außenschale 5,0 mm −0,5/+1,0 über ≥ 90 % der Mantelfläche; Stege/Abstandshalter ≤ 10 % | VV-07 |
| R6.3 | T, S | CadQuery-Build, STEP/STL-Export, Ausschnitte | Skript läuft Exit 0, exportiert STEP+STL; alle 6 Ausschnitte (USB-C, Nano-USB, SMA 10 MHz, 1PPS, LEDs, GPS-SMA) vorhanden | VV-07 |
| R7 | I | Prozess-Audit: Review-Protokolle, Prüfer ≠ Ersteller | jeder Gate-Bericht nennt Ersteller- und Prüfer-Agent, verschieden; alle VV-Berichte PASS oder Abweichung freigegeben | Gate-Berichte `verification/reports/G*.md` |

## 2. Automatisierbare Prüfungen (Linux-Container: Node 22, npm tscircuit/@tscircuit/cli, Python 3, cadquery)

### VV-01 Netzlisten-Abgleich (topologisch)
1. **Original parsen** (Python, `-I`): IPC entpacken in eigenes Temp-Verzeichnis; Spalten wie in §0; Ergebnis
   `orig: Netzname → {(Ref, Pin)}`. Plausibilität: 161/476/161 (sonst FAIL „Parser“).
2. **Neu extrahieren**: `<PCB>` bauen (VV-02) → `circuit.json`. Union-Find über `source_trace.connected_source_port_ids`
   und `connected_source_net_ids`; `source_port` → (`source_component.name`, `pin_number`). Netzname = `source_net.name`, sonst
   generiert. Gegenprobe: dieselbe Konnektivität aus `pcb_trace`/`pcb_via` (geroutet) – Differenz = ungeroutete Verbindungen.
3. **Normalisieren**: Pinnamen auf Nummern; Bauteil-Umbenennungen nur über `<CHG>`-Mapping (`alt_ref → neu_ref`, Pinmapping).
4. **Vergleich als Partition**: Für jedes Original-Netz die Menge der (gemappten) Pins; Klassen: identisch / geteilt (split) /
   zusammengelegt (merge) / Pin fehlt / Pin neu. Einpin-Netze (NC) separat listen.
5. **`<CHG>`-Format** (YAML/CSV, vom Implementierer geliefert): `id, typ(remove|add|rename|rewire), refs/netze, begründung, anforderung`.
   Erwartete Kategorien: U10/U11 → MV89A (R2.1), J3 DC-IN → USB-C PD (R5.1), neue Teile USB-C/SMA/1PPS/LEDs (R5.x),
   Seitenwechsel (nur Layer, keine Netzänderung), EFC-Anpassung (R2.3).
6. **Abnahme**: Heizungsteil, DAC/REF5040, 74HC390/4046-TIC, Nano-Anschlüsse: 0 unerklärte Differenzen. Jede Differenz ↔ genau ein
   `<CHG>`-Eintrag. Ausgabe `verification/reports/VV-01_netlist_diff.{json,md}`.

### VV-02 tscircuit-Build und DRC (JLCPCB Standard 2-Lagen, 1 oz, 1,6 mm)
- `cd <PCB> && npm ci && npx tsci build` (bzw. Skript aus `package.json`); Logs sichern. Exit ≠ 0 → FAIL.
- circuit.json: 0 Elemente mit Typ `*_error` (z. B. `pcb_trace_error`, `pcb_placement_error`, `source_*_error`); ungeroutete
  Verbindungen = 0 (`pcb_autorouting_error`/fehlende Traces).
- Eigene DRC (Python über circuit.json, unabhängig vom tscircuit-DRC), Regelsatz (vor Prüfung mit aktueller JLC-Capabilities-Seite
  bzw. Pcbparts `get_design_rules` durch Hauptagent bestätigen):
  Leiterbreite ≥ 0,127 mm (Empf. ≥ 0,15); Abstand Kupfer–Kupfer ≥ 0,127 mm; Via Bohrung ≥ 0,3 mm, Via-Ø ≥ 0,6 mm
  (Restring ≥ 0,15 mm); PTH-Restring ≥ 0,25 mm; Loch-zu-Loch ≥ 0,5 mm; Kupfer zu Board-Kante ≥ 0,3 mm; Silk-Linie ≥ 0,15 mm,
  Text ≥ 1,0 mm hoch; Leistungsleiter: +12 V/Heizung ≥ 0,5 mm (≥ 1 A bei ΔT 10 K, 1 oz), USB-C VBUS ≥ 0,8 mm.
- Gerber-Export `npx tsci export … gerbers` (o. ä.) erzeugbar; Outline geschlossen.
- Bericht `VV-02_build_drc.md` mit Verletzungsliste (Ort, Regel, Ist/Soll).

### VV-03 Platzierung/Footprint-Plausibilität
- `pcb_component`-Positionen/Layer aus circuit.json. Kriterien: alle SMD außer R22–R75/Q1–Q9 auf `top`; R22–R75/Q1–Q9 auf `bottom`;
  keine Bauteil-Courtyard-Überlappung (Bounding-Box-Test, 0,2 mm Rand); Nano-/GPS-Buchsenleisten Raster 2,54 mm.
- Heizungs-Array liegt unter DAC/REF/TIC-Bereich (Fläche Überdeckung ≥ 50 % der Bounding-Box von U15/U16/U12/U13) – R3.1-Zweck.
- Rückseite der Handbestückung zugänglich: kein Top-THT-Pin innerhalb 1 mm um 2512-/SOT-23-Pads der Rückseite.

### VV-04 JLC-BOM/CPL/Handbestückungs-Konsistenz
- BOM-Spalten `Comment, Designator, Footprint, LCSC Part #`; CPL-Spalten `Designator, Mid X, Mid Y, Layer, Rotation`.
- Mengenregeln: Menge(SMD-Refs in circuit.json, Layer top) = Menge(CPL-Designators); CPL `Layer` ausschließlich `Top`;
  jede CPL-Ref hat BOM-Zeile mit nicht-leerer LCSC# (Regex `^C\d+$`); keine Ref doppelt.
- R22–R75 (68R 2512) und Q1–Q9 (AO3400) **nicht** in CPL/JLC-BOM, aber in Handbestückungsliste (Ref, Wert, Gehäuse, Seite,
  Bezugsquelle); ebenso THT (Buchsenleisten, Elkos, SMA, ggf. MV89A) entweder Handliste oder explizit als JLC-THT begründet.
- Basic/Extended: Liste der LCSC# an Hauptagent (Pcbparts-MCP `jlc_get_parts`) → Zählung, Lagerbestand ≥ 2× Bedarf, Abgleich Wert/Gehäuse
  mit BOM (z. B. 0805 10 µF ≥ 16 V bei 12-V-Netzen, 22 µF NPO-Plausibilität C17 prüfen).
- Rotation ∈ {0,90,180,270}; polarisierte Teile (Dioden, ICs, SOT-23, Elkos) in Liste „Rotation manuell im JLC-Viewer prüfen“
  mit erwarteter Pin-1-Lage aus circuit.json; Koordinaten CPL vs. circuit.json ±0,05 mm.

### VV-05 Fertigungsdaten-Inspektion (Gerber)
- Gerber parsen (z. B. `pip install pygerber` oder `gerbonara`): Lagenvollständigkeit, Outline-Maße = circuit.json-Board ±0,1 mm,
  Bohrdurchmesser-Liste gegen VV-02-Regeln, Paste-Layer bottom leer oder nur Heizungs-Pads (Handlötung → optional).
- Render top/bottom als PNG für Gate-Review G4.

### VV-06 Elektrische Analysen (Python-Rechenblatt, nachvollziehbar, jede Zahl mit Quelle)
- **EFC/DAC (R2.3)**: DAC8531 + REF5040 → 0…4,096 V, 16 bit (62,5 µV/LSB). Mit Netzwerk aus Design: V_EFC = f(Code).
  E1: benötigter EFC-Bereich MV89A (Datenblatt, A-1) liegt vollständig im Abbildbereich, Nominal-EFC zwischen 10 % und 90 % des Codes.
  E2: Abstimmauflösung ≤ 1·10⁻¹¹ pro LSB (Ziel ≤ 5·10⁻¹²). E3: Vref-Belastung durch Netzwerk ≤ zul. Vref-Last laut Datenblatt.
  E4: Ausgangsimpedanz/Rauschen: RC-Filter-Eckfrequenz dokumentiert, Last am DAC-Ausgang ≥ 2 kΩ.
- **Sinus→Logik (R2.3)**: Eingang 74HC390/74HC4046 bei VCC_LOGIC (5 V). P1: Signal am Logikeingang mit Bias VCC/2 ±10 %
  (vgl. Original R81/R82 10k/10k, C35 10 nF); P2: Amplitude ≥ 2 V_ss am Eingang bei min. MV89A-Ausgangspegel (A-2), oder
  Schmitt-/Komparatorstufe vorhanden; P3: 10-MHz-Ausgang an 50 Ω ≥ 0,5 V_eff bzw. laut Design-Spezifikation. Optional
  Transient-Simulation (ngspice per `apt`/`pip PySpice`, falls installierbar) – sonst analytisch.
- **Leistungsbudget USB-C PD (R2.4/R5.1)**: Summe Warm-up = MV89A Warm-up (A-3) + Heizung max. + Logik/Regler + GPS + Nano + LEDs.
  Heizung max. aus Schaltung: 9 Stränge × 6×68 Ω an 12 V → 9×(12²/408) = **3,18 W** (Rmin-Toleranz +5 % einrechnen).
  B1: P_warmup ≤ 0,8 × P_PDO (z. B. 12 V/1,5 A = 18 W → ≤ 14,4 W); B2: Einschaltstrom/Bulk-C verträglich mit PD-Quelle
  (C_bulk an VBUS vor Schalter ≤ 10 µF gem. USB-PD), B3: Fallback-Verhalten definiert.
- **Heizung/Temperatur (R3.3)**: Sollwert = V_REF·(R17+R18)/(R16+R17+R18) / 10 mV/°C (Original 4,096·14,3/114,3 = 0,512 V → 51 °C).
  H1: Sollwert ≥ T_innen,max + 5 K (sonst keine Regelreserve), T_innen,max aus Gehäuse-Wärmewiderstand (VV-07) bei T_amb = 30 °C
  und Dauerleistung (MV89A steady A-4 + Elektronik); H2: Gehäuseinnenseite ≤ 60 °C; H3: OPA1641-Ausgangsbegrenzung (D8/D9) <
  AO3400-V_GS(max) 12 V.
- **Regler-Verlustleistung**: je Linearregler P = (V_in − V_out)·I_max; T_j = T_board,max (Sollwert+10 K) + P·θ_JA(Datenblatt,
  Footprint) ≤ 110 °C (15 K Marge zu 125 °C). PD-IC/Schalter: R_DS(on)·I² dokumentiert.
- Bericht `VV-06_electrical.md` + Skript `verification/scripts/vv06_calc.py`; alle Annahmen A-x in Tabelle.

### VV-07 Gehäuse (CadQuery)
- `pip install cadquery` in venv; `python <ENC>/…py` → Exit 0, STEP + STL je Teil.
- G-1 Bauraum: jede Teil-BBox ≤ 245×245×245 mm. G-2 Wandstärke ≥ 1,6 mm (4 Perimeter à 0,4 mm), Boden/Deckel ≥ 1,2 mm:
  Prüfung durch Schnitte in 5-mm-Raster (Abstand Innen-/Außenfläche je Schnitt). G-3 Luftspalt: `BRepExtrema_DistShapeShape`
  bzw. Punktabtastung (≥ 2000 Punkte) Innen-Außenschale → 5,0 mm −0,5/+1,0, ausgenommen Stege; Stegfläche ≤ 10 %.
- G-4 Ausschnitte: Board-Koordinaten aus circuit.json (Positionen von USB-C, SMA 10 MHz, 1PPS, LEDs; Nano-USB über Panelkabel-
  Buchse; GPS-SMA aus Modulmaßen) mit dokumentierter Board→Gehäuse-Transformation; für jeden Anschluss Zylinder/Quader
  entlang Steckachse: Schnittvolumen mit beiden Wänden = 0 (Ausschnitt durchgängig), Freiraum ≥ 0,5 mm radial, Stecker-Überwurf
  (SMA 8 mm Schlüsselweite) ≥ 1 mm frei.
- G-5 Kollision: Board (1,6 mm) + Bauteil-Hüllkörper (Höhen aus 3D/Datenblatt; MV89A, Elkos, Nano+Buchse, GPS-Modul) ∩ Gehäuse = 0;
  Abstand ≥ 1 mm; Befestigungspunkte = Board-Bohrungen (H1–H4-Äquivalente) ±0,3 mm.
- G-6 Druckbarkeit: Flächen mit nach unten zeigender Normale und Winkel > 45° zur Vertikalen in Druckorientierung: Fläche
  ≤ 1 cm² oder Brücke ≤ 10 mm oder Support explizit dokumentiert; horizontale Bohrungen > 8 mm Ø mit Teardrop/Fase.
- G-7 PETG-Marge: Ergebnis aus VV-06 H2; Wärmewiderstands-Modell (Innenluft → Innenwand → 5 mm Luft (λ≈0,026 W/mK)
  → Außenwand → Konvektion 5–10 W/m²K) dokumentiert.
- Bericht `VV-07_enclosure.md` + Renders.

### VV-08 Firmware
- arduino-cli installieren (`curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | sh` oder Release-
  Tarball), `arduino-cli core install arduino:avr`, `arduino-cli compile --fqbn arduino:avr:nano <sketch>`; Exit 0, Flash ≤ 30720 B,
  RAM ≤ 1700 B (Stabilitätsreserve). Falls nicht installierbar: Status „nicht prüfbar“, Inspektion statt Test.
- Pin-Konflikte: alle `pinMode/digitalWrite/analogRead/SPI`-Nutzungen extrahieren → Pin-Tabelle; Abgleich mit Nano-Pins im
  Netz (circuit.json, A1-Pin 1…30 → D0…D13/A0…A7 nach Nano-Pinout). Kriterien: kein Pin doppelt belegt; D0/D1 nur Serial;
  D5 (T1) und D8 (ICP1) unverändert an TIC/Zähler-Netzen; jede neue LED (GPS/PPS, Lock, Power) an Pin oder Hardware-Quelle mit
  Firmware-Entsprechung; DAC-SPI D7/D9/D12 passend zu U15-Pins.

## 3. Manuelle Prüfungen nach Fertigung (Inbetriebnahme-Protokoll für den Nutzer)

Ausrüstung: USB-C-PD-Netzteil (≥ 18 W, 12-V-PDO), USB-C-Leistungsmesser (PD-fähig), Multimeter, Oszilloskop ≥ 50 MHz mit 50-Ω-Abschluss,
Thermometer/IR-Kamera, GPS-Antenne mit Himmelssicht, PC mit Serial-Terminal (115200 Bd o. Firmware-Angabe).
Jeder Schritt: Ist-Wert eintragen, PASS/FAIL, Datum, Name.

| Nr | Schritt | Abnahme |
|---|---|---|
| M0 | Sichtprüfung: Handbestückung Rückseite (63 Teile), Polarität Q1–Q9, Lötstellen; Widerstand +12 V–GND (kalt) | kein Kurzschluss (> 100 Ω), alle Teile laut Handliste |
| M1 | Stromaufnahme Warm-up: an 12-V-PD einschalten, Leistung alle 10 s für 15 min loggen | Spitze ≤ VV-06-Budget +20 % und ≤ 0,8·P_PDO; nach Warm-up auf Dauerwert ±20 % |
| M2 | PD-Aushandlung: Messgerät zeigt 12-V-Kontrakt; VBUS am Board 12 V ±5 %; Test mit 5-V-only-Quelle | 12-V-PDO aktiv; bei 5-V-Quelle definiertes Verhalten (kein Schaden, Anzeige laut Doku) |
| M2a | **MV89A-Zuschaltung und VBUS-Einbruch** (AP-27 F-35/F-38, C-5): Oszilloskop an V12, `OCXO_SW` (TP220), U261 FLT (Pin 4, Open-Drain, ggf. 10k nach V8 provisorisch) und I_IN (Stromzange/PD-Messgerät). (a) Normalanlauf aus 0 V; (b) Labornetzteil statt PD-Quelle (USB-C-Netzteil-Adapter) mit Einbruch 12 → 9 V für 5 / 20 / 50 ms im Betrieb (warmer MV89A) und während der ersten 0,5 s nach dem Einschalten; (c) Netzteil mit hoher Quellimpedanz/kleinem PDO: Hiccup beobachten | (a) eFuse-Rampe 11,5–54 ms ohne MV89A-Strom, `OCXO_SW` steigt 0,07–0,3 s nach Rampenende in 3,7–7,2 ms, I_IN-Spitze ≤ 2,5 A; (b) nach jedem Einbruch höchstens **ein** Anlauf mit angeschlossenem MV89A, danach TSD/Retry (110 ms) und wieder saubere Sequenz (selbstheilend, F-35); kein Dauer-Hiccup bei 12-V-Quelle; (c) Hiccup-Zyklus ≈ 0,3–0,5 s statt Betrieb = Netzteil ungeeignet (Diagnosehinweis Handbuch, F-38d). Bei auffälligem Ergebnis: Phase-D-Option aktive Gate-Rückführung Q280 |
| M2b | **GNSS-Modul ELT0068 vor dem ersten Stecken** (C-5): Modul ohne Platine: Durchgang SMA-Gehäuse ↔ Modulstift „hinten rechts“ (= J6.12 GND, Skizze `lib/footprints/neo_elt0068.tsx`), Durchgang +5V-Stift (J6.2) ↔ LDO-Eingang; **SEL-Lötbrücke des Moduls auf UART/I²C** (nicht SPI; Beschriftung „SEL“ neben der Stiftleiste, AP-27 F-41 – in SPI-Stellung sind J6.1/3/4/6 MOSI/MISO/CLK/CS, kein DDC/UART); an der Platine ohne Modul: J6.2 = 5 V (VCC_NEO), J6.12 = GND, `NEO_3V3` (U250-Ausgang, C252) 3,3 V ±2 % (C-6/F-40), unter Last SDA/SCL gegen GND gebrückt ≥ 3,0 V; Nano nur per USB (V12 aus): `VCC_NEO` und `NEO_3V3` ≈ 0 V (keine Rückspeisung); M2-Bolzen/Modul fest, SMA zentrisch im Rückwandloch (F-44) | Belegung wie Skizze (sonst Spiegelung → nicht stecken); danach mit Modul: TIMEPULSE an J6.10/PPS 1 Hz, I²C-Scan am Nano findet 0x42 (u-blox DDC), qErr im Log |
| M3 | Heizungsregelung: TP2 (PCB Temp, 10 mV/°C) und TP3 (Heater Reg) loggen, 60 min, geschlossenes Gehäuse, T_amb notieren | Einschwingen auf Sollwert ±0,5 K, Schwankung danach ≤ ±0,1 K; TP3 nicht dauerhaft in Begrenzung; Gehäuse außen ≤ 45 °C, innen ≤ 60 °C; **GNSS-Modul (AP-27 F-39, C-6): bei 35 °C Raum, Deckel zu, nach 2 h NEO-Schirmblech und Batterie CR621 ≤ 45 °C** (Thermoelement/NTC; ELT0068 0…+50 °C, 5 K Reserve), Messung ohne und – falls überschritten – mit Alu-Strahlungsschirm im Deckelschlitz |
| M4 | Lock-Zeit: Kaltstart mit Antenne, Serial-Log; Lock-LED | GPS-Fix ≤ 5 min; Lock ≤ 60 min (Ziel); EFC/DAC-Wert im Lock zwischen 10 % und 90 % des Bereichs |
| M5 | 10-MHz-Pegel: SMA-Ausgang an 50 Ω, Oszi | Frequenz 10 MHz; Pegel laut Design-Spez. (≥ 0,5 V_eff an 50 Ω o. Spez.); Logikeingang 74HC390: V_ss ≥ 2 V um VCC/2 |
| M6 | 1PPS + LEDs: 1PPS an Hi-Z und 50 Ω, Flanke; LEDs Power/GPS-PPS/Lock | 1-Hz-Puls, High ≥ 2,4 V (Hi-Z), Anstiegszeit dokumentiert; jede LED zeigt ihren Zustand korrekt |
| M7 | Nano-USB-Panelkabel: Serial-Log am PC; Sketch-Upload (J10-Jumper-Prozedur, falls übernommen) | Log lesbar; Upload erfolgreich |
| M8 | Langzeit 24 h: Frequenzvergleich gegen Referenz (falls vorhanden) oder DAC-Drift im Log | keine Lock-Verluste > 1 min; Temperatur stabil ±0,2 K |

## 4. Review-Gates (Regel: Prüfer ≠ Ersteller; Prüfer darf Ersteller-Artefakte lesen, nicht ändern)

| Gate | Eingangskriterien | Prüfung | Ausgangskriterien |
|---|---|---|---|
| G1 Architektur | Architektur-Dok., Anforderungsabdeckung je R | Inspektion gegen 00_requirements + §1; Annahmen A-x sichtbar | jede R einer Architekturentscheidung zugeordnet; BLOCKER R2.2 dokumentiert; VV-06-Erstrechnung PASS oder Risiko akzeptiert |
| G2 Schaltplan/Netzliste | `<PCB>` baut, `<CHG>` vorhanden | VV-01, VV-02 (Build), VV-06, VV-08 Pin-Teil | 0 unerklärte Netz-Diffs; VV-06 E/P/B/H PASS (mit A-x gekennzeichnet) |
| G3 Layout/DRC | Platzierung + Routing fertig | VV-02 DRC, VV-03 | 0 DRC-Verletzungen; Layer-Regeln R3.2/R4.1 erfüllt |
| G4 Fertigungsdaten | Gerber, BOM, CPL, Handliste | VV-04, VV-05; Hauptagent LCSC-Check | alle Konsistenzregeln PASS; Extended-Liste begründet; Renders freigegeben |
| G5 Gehäuse | CadQuery-Skript + STEP/STL, Board-Koordinaten eingefroren (G3) | VV-07 | G-1…G-7 PASS |
| G6 Gesamtabnahme | G1–G5 PASS, Datenblatt MV89A eingearbeitet (sonst bedingte Abnahme) | Regression VV-01…VV-08 auf finalem Commit; Prozess-Audit R7 | alle Berichte PASS auf demselben Commit; offene Punkte nur mit Nutzerfreigabe; Inbetriebnahme-Protokoll §3 übergeben |

Gate-Bericht `verification/reports/Gx.md`: Commit-Hash, Ersteller-Agent, Prüfer-Agent (≠), Liste Befunde (Schwere: Blocker/Major/Minor),
Entscheidung (Freigabe / bedingt / abgelehnt). Ein FAIL führt zurück zum Ersteller; Nachprüfung durch denselben oder einen anderen
unabhängigen Prüfer, nie durch den Ersteller.

## 5. Arbeitsanweisungen für Prüf-Subagenten (1:1 als Brief verwendbar)

Allgemeiner Kopf für jeden Brief: *„Du bist unabhängiger Prüfer. Du hast an diesem Artefakt nicht mitgearbeitet. Ändere keine
Design-Dateien; schreibe nur unter `verification/`. Arbeite auf Deutsch. Repo: /home/user/Lars-GPSDO-V4.2. Lies
docs/00_requirements.md und docs/03_verification_plan.md (§0 und deinen VV-Abschnitt). Notiere Git-Commit. Ergebnis: Bericht mit
PASS/FAIL je Kriterium, Ist/Soll-Werten und reproduzierbarem Skript. Kein git commit. Melde Befunde, behebe sie nicht.“*

**Brief VV-01 Netzliste:** Entpacke `GPSDO V4_2.GERBER.zip` in ein neues Temp-Verzeichnis, parse `PCBWay_netlist.ipc` gemäß §0
(prüfe 161 Netze/476 Pins/161 Refs). Baue `<PCB>` (`npx tsci build`), lies circuit.json, bilde Netze per Union-Find über
`source_trace`/`source_net`, zusätzlich aus `pcb_trace`/`pcb_via`. Lies `<CHG>`. Vergleiche topologisch (identisch/split/merge/
fehlt/neu). Schreibe `verification/scripts/vv01_netlist_diff.py` und `verification/reports/VV-01_netlist_diff.{json,md}`.
PASS nur, wenn jede Abweichung genau einem `<CHG>`-Eintrag entspricht und Heizung/DAC/TIC/Nano-Netze unverändert sind.

**Brief VV-02 Build/DRC:** `npm ci` + `npx tsci build` in `<PCB>`, Log sichern. Suche in circuit.json alle `*_error`-Elemente.
Schreibe eigene DRC `verification/scripts/vv02_drc.py` mit den Regeln aus §2 VV-02 (Breite, Abstand, Via, Restring, Lochabstand,
Randabstand, Leistungsleiter). Versuche Gerber-Export. Bericht `VV-02_build_drc.md` mit Verletzungsliste.

**Brief VV-03 Platzierung:** Aus circuit.json alle `pcb_component` mit Layer/Position/Footprint. Prüfe Layer-Regel (nur R22–R75,
Q1–Q9 bottom), Überlappungen, Buchsenleisten-Raster, Lage Heizarray unter U12/U13/U15/U16, Outline vs. Edge_Cuts-Gerber.
Bericht `VV-03_placement.md`.

**Brief VV-04 BOM/CPL:** Lies JLC-BOM, JLC-CPL, Handbestückungsliste aus `<FAB>` und circuit.json. Prüfe Spaltenformat,
Mengengleichheit SMD-top ↔ CPL, nur `Top`, LCSC# `^C\d+$`, keine Duplikate, Heizungsteile nur in Handliste, THT-Zuordnung,
Rotationen, Koordinaten ±0,05 mm. Erzeuge `verification/reports/VV-04_lcsc_list.txt` (für Basic/Extended-Abfrage durch Hauptagent
via Pcbparts-MCP) und Bericht `VV-04_bom_cpl.md` inkl. Liste polarisierter Teile zur manuellen Rotationskontrolle.

**Brief VV-05 Gerber:** Entpacke Fertigungs-Gerber in Temp-Verzeichnis, parse mit gerbonara/pygerber (pip). Prüfe Lagensatz,
Outline-Maße vs. circuit.json, Bohrliste, Paste-Bottom. Rendere top/bottom PNG nach `verification/reports/`. Bericht `VV-05_gerber.md`.

**Brief VV-06 Elektrik:** Lies Schaltung aus circuit.json (Werte der Bauteile im EFC-Pfad, Sinus-Aufbereitung, Heizung, Regler,
PD-IC) und Datenblätter in `docs/datasheets/` (fehlend → Annahme A-x mit Quelle, markiert). Schreibe `verification/scripts/vv06_calc.py`,
das E1–E4, P1–P3, B1–B3, H1–H3 und Regler-T_j berechnet und PASS/FAIL ausgibt. Bericht `VV-06_electrical.md` mit Annahmentabelle.

**Brief VV-07 Gehäuse:** venv anlegen, `pip install cadquery`. Führe `<ENC>`-Skript aus, prüfe Export STEP/STL. Implementiere
`verification/scripts/vv07_enclosure.py`: G-1 BBox, G-2 Wandstärke (Schnitte), G-3 Luftspalt (Distanzabtastung), G-4 Ausschnitte
via Board-Koordinaten aus circuit.json + dokumentierter Transformation, G-5 Kollision mit Bauteil-Hüllkörpern, G-6 Überhänge,
G-7 Temperaturmodell (Werte aus VV-06). Bericht `VV-07_enclosure.md` + Renders.

**Brief VV-08 Firmware:** Installiere arduino-cli (falls Netz erlaubt), `core install arduino:avr`, kompiliere die Firmware für
`arduino:avr:nano`; protokolliere Flash/RAM. Extrahiere Pin-Nutzung per Regex, vergleiche mit Nano-Pin-Netzen in circuit.json.
Kriterien §2 VV-08. Bericht `VV-08_firmware.md`. Bei Installationsfehler: Inspektion, Status „Test nicht möglich“.

**Brief Prozess-Audit R7 (G6):** Prüfe alle Gate-Berichte auf Ersteller ≠ Prüfer, gleiche Commit-Basis, Vollständigkeit VV-01…08,
offene Blocker (insb. R2.2 Datenblatt). Bericht `verification/reports/G6_audit.md`.

---
## Nachtrag (Hauptagent, nach Erstellung des Plans)
Der Plan entstand, bevor die MV89A-Unterlagen vorlagen. Inzwischen gilt (siehe R2.2 in `00_requirements.md`):
- `docs/datasheets/Basteltagebuch-MORION-MV89A_v03.pdf` ist vorhanden (kein offizielles Datenblatt; Schaltplan S. 22).
- EFC-Bereich ist **0–5 V** (Nutzervorgabe), damit nicht mehr TBD. VV-06 prüft den DAC-/EFC-Bereich gegen 0–5 V.
- Der MV89A hat einen eigenen Ausgang **Ref +5 V**.
- Weiterhin TBD: Ausgangspegel, Warm-up-/Dauerleistung, Pinraster und Pinzuordnung. Hierfür gelten die üblichen Internet-Maße, die vor der Fertigung am Bauteil verifiziert werden (Pflichtschritt in §3 M0).
