# AP-27 Prüfbericht – Schaltplan V5 (Meilenstein M2, Gate G2)

| | |
|---|---|
| Datum | 2026-12-05 |
| Prüfer | unabhängiger Prüf-Agent AP-27 (an keinem Paket C-RF/C-PWR/C-IO/C-FW beteiligt) |
| Ersteller | Pakete C-RF (AP-20/22), C-PWR (AP-23 + N9), C-IO (AP-24), C-FW (AP-25), Hauptagent (index.tsx, config.ts, intended_changes.json) |
| Geprüfter Stand | HEAD `43207f7` (Arbeitsbaum sauber, nur zusätzlich `hardware/tscircuit/check/ap27.tsx` vom Prüfer) |
| Werkzeuge | Node v22.23.5, tscircuit 0.0.3313, @tscircuit/cli 0.1.2497, Python 3 (nur Standardbibliothek). arduino-cli nicht installiert |
| Grundlage | 00_requirements (R1–R7, N1–N11), 03_verification_plan (VV-01/06/08, G2), 04_v5_integration, 02_system_architecture Rev. B, Morion MV89 Rev. 1/2012 [DS], parts_selection.md |

Vom Prüfer angelegt: nur `hardware/tscircuit/check/ap27.tsx` (Gesamtboard wie `index.tsx`, Variante per Prop, `routeRemaining={false}`)
und dieser Bericht. Keine Design-Datei geändert. Hilfsskripte (unabhängiger Diff, Rechenblatt) liegen im Anhang B/C im Wortlaut.

**Hinweis zur Quellenlage:** Die Datenblätter von CH224A und TPS25947 lagen weder im Repo noch waren sie abrufbar. Aussagen dazu
beruhen auf den im Code genannten Annahmen (1,20-V-Schwellen, I_LIM = 7500 A·Ω / R_ILM) und sind als [A] markiert.
Die MV89A-Werte stammen aus [DS].

## Ergebnis je Prüfpunkt

| # | Prüfpunkt | Ergebnis |
|---|---|---|
| 1a | `npx tsci check netlist index.tsx` (v5 Default) | **PASS**: 0 Errors, 0 Warnings |
| 1b | `npm run typecheck` | **PASS**: Exit 0, keine Meldung |
| 1c | `tsci build check/ap27.tsx` v5 / v42 (`--ignore-errors`, ohne Autorouting) | **PASS**: Exit 0. v5: 243 Bauteile, 0 `source_*_error`. Nur Layoutfehler (31 Footprint- und 19 Courtyard-Überlappungen, 600 offene Ports), die erwartungsgemäß erst in Phase D relevant sind |
| 2 | Netzlisten-Diff v5 gegen `v4_2_netlist_jlc.json` + `intended_changes.json` | **PASS**: 0 unerklärte Abweichungen, 106/106 Einträge angewendet, 0 ohne Wirkung. Unabhängig nachgeprüft (eigenes Paarvergleichsskript, Anhang B): 418 gemeinsame Pins, 0 Split/Merge. Fachliche Durchsicht der Änderungsliste: alle Einträge begründet, 4 Anmerkungen (A-01 bis A-04) |
| 3 | v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen (161 Netze, 476 Pins, 189 Bauteile). Gegenprobe Anhang B: 476 Pins, 0 Split/Merge |
| 4a | EFC gegen MV89A 0–5 V | **PASS** (mit Minor F-07, F-08) |
| 4b | 10 MHz: Last, Squarer, SMA, OPA690 | **PASS** (Info F-14, F-15) |
| 4c | Power: CH224A, eFuse, Budget, Regler | **FAIL**: Major F-01 (UVLO falsch berechnet), Major F-02 (Einschaltstrom gegen 12 V/2 A), Minor F-03, F-04, F-05 |
| 4d | Heizsperre, V_GS, INA180A2 | **PASS** (Minor F-09, Info F-16, F-17) |
| 4e | PWR-LED-Logik | **PASS** (Minor F-10) |
| 4f | Pegelkonflikte 5 V / 3,3 V, I²C | **PASS mit Auflage**: Minor F-11 (I²C-Pegel), Info F-18 (DAC-Eingänge, Altlast V4.2) |
| 5 | Firmware gegen Hardware (VV-08, Inspektion) | **PASS**: Pins und Umrechnung stimmen, Logik entspricht 04_v5_integration. Minor F-09 (Kommentar), Kompilierung nicht geprüft (F-19) |
| 6 | TBD-VERIFY-Stellen | 9 Fundstellen an 7 Themen, davon 6 Fertigungsblocker (Tabelle unten) |

**Gesamturteil M2/G2: bedingt, derzeit FAIL wegen F-01 und F-02.** Die Netzliste ist vollständig und nachvollziehbar
(VV-01 PASS, Regression PASS). Zwei Auslegungsfehler im Versorgungseingang (UVLO-Teiler, Soft-Start gegen ein 12-V/2-A-Netzteil)
müssen vor Phase D behoben oder per Rechnung mit Datenblatt widerlegt werden. Beide Korrekturen ändern nur Bauteilwerte,
keine Netze.

## Befundliste

| ID | Schwere | Punkt | Befund | Korrekturvorschlag |
|---|---|---|---|---|
| **F-01** | **Major** | 4c | **eFuse-UVLO ist falsch berechnet.** `usbpd.tsx` gibt an: 1,20 V · (1 + 33k/4k7) = 10,8 V. Tatsächlich ergibt das **9,63 V**. Damit liegt die Schwelle nur 0,2 V über einer 9-V-PDO-Quelle an ihrer +5-%-Grenze (9,45 V). Mit 1-%-Widerständen und Schwellentoleranz ist ein Einschalten an 9 V möglich. Das verletzt N4 („fehlt 12 V → keine Versorgung“). Bei 9 V fiele zudem V8 aus der Regelung (LM317 braucht ≈ 10 V), und der MV89A läge außerhalb von 12 V ±5 %. Ob der CH224A ohne 12-V-PDO auf 9 V ausweicht, ist nicht belegt (Datenblatt fehlt). | R264 4,7k → **4,12 kΩ (E96) → 10,81 V** oder 4,3 kΩ → 10,41 V. Schwelle und Hysterese gegen das TPS25947-Datenblatt prüfen. Bedingung: UVLO_fallend > 9,45 V und UVLO_steigend < 11,4 V − Spannungsabfall. Kommentar korrigieren |
| **F-02** | **Major** | 4c | **Einschaltstrom unvereinbar mit 12 V/2 A (N9) und eventuell mit ILIM.** Hinter der eFuse hängen ≈ 0,56 mF direkt an V12/VCC_OCXO (C21 330 µ, C19 100 µ, C34 100 µ, C220/C266/C20 je 10 µ). Hinter U7/U8/U9 kommen ≈ 0,2 mF dazu. Der MV89A zieht beim Kaltstart sofort bis 1,5 A [DS]. Mit dem Soft-Start-Ziel des Codes (5–10 ms) wird das: I = C·dV/dt ≈ 1,34 A (5 ms) bzw. 0,67 A (10 ms), plus 1,5 A plus ≈ 0,2 A Logik, zusammen **≈ 2,4–3,0 A**. Das liegt über 2 A Netzteilnennstrom (PD-Quelle: OCP/Hard-Reset, Neustartschleife möglich) und bei 5 ms über ILIM 2,5 A (eFuse begrenzt und schaltet nach ITIMER ab). C265 = 22 nF ist nicht gegen eine Datenblattformel belegt. | Rampe **≥ 25–30 ms** auslegen (0,56 mF · 12 V / 25 ms = 0,27 A → Summe ≈ 2,0 A). C265 nach der TPS25947-dVdt-Formel neu bestimmen. Zusätzlich C21 von 330 µF auf 100 µF reduzieren (Option K7 der parts_selection) und den Abfall an Us bei 1,5 A neu nachweisen. Messung M1/M2 mit einem echten 12-V/2-A-PD-Netzteil verbindlich machen |
| F-03 | Minor | 4c | **Leistungsbudget B1 knapp verletzt.** Die Kaltstartspitze mit Heizsperre beträgt nach Arch. 1,66 A = 83 % von 2 A. Nach Prüferschätzung des V8-Zweigs (Nano 40, VCC_LOGIC 90 inkl. Squarer-Querstrom, 74ACT244 an 50 Ω und PPS-LED, NEO 70, OPA690 13 mA, zusammen ≈ 215 mA) sind es 1,72 A = 86 %. VV-06 B1 verlangt ≤ 80 %. Ohne Nano (Heizung frei) wären es ≈ 1,98 A. | Akzeptanz durch den Nutzer dokumentieren (N9 legt 2 A fest), da der Wert < 1,5 A [DS] ein Maximalwert ist. Alternativ Netzteil ≥ 2,5 A empfehlen (Gehäuseaufdruck). M1 misst die Ist-Spitze |
| F-04 | Minor | 4c | **VBUS-Kapazität vor der eFuse = 11,1 µF** (C260 1 µ + C262 10 µ + C263 100 n). Das liegt über dem VV-06-Kriterium B2 (≤ 10 µF, USB-C cSnkBulk). Effektiv ist es wegen DC-Bias etwas weniger, nominell aber über der Grenze. | C262 auf 4,7 µF (1206, 50 V) reduzieren. Summe dann ≈ 5,8 µF |
| F-05 | Minor | 4c | **U7 (LM317, TO-252) Sperrschichttemperatur hängt am Layout.** P = (12,6 − 8,07 V) · 0,215 A = 0,97 W worst case (typ. 0,63 W). Bei T_Board 50 °C (Zone P, Außengehäuse) ergibt θJA 50 K/W 99 °C (PASS). Mit Mindestkupfer (θJA ≈ 80 K/W) sind es 128 °C (FAIL gegen 110 °C). U8 (0,28 W, 75 °C) und U9 (0,21 W, 69 °C) sind unkritisch. | Auflage Phase D: Kupferfläche am Tab von U7 ≥ 1 in² (≈ 6,5 cm², beidseitig mit Vias), damit θJA ≤ 50 K/W. Nachweis in VV-06 mit Datenblattwert |
| F-06 | Minor | 2 | **Netzlisten-Export ignoriert `source_component_internal_connection`.** Die SOT-223-Laschen von U8/U9 (`pin2_internal_1`) erscheinen als unbeschaltete Einpin-Netze, ebenso die zweiten Schirmpads von J260. Mit `--strict-nc` meldet der Diff deshalb 2 Abweichungen (v42 und v5). Elektrisch sind die Pads intern verbunden, das Werkzeug zeigt das aber nicht. Ob der Autorouter das Laschenpad anschließt, ist ungeprüft. | `scripts/circuit_to_netlist.mjs` um interne Verbindungen erweitern (Union über `source_port_ids`). In Phase D prüfen, ob das Laschenpad Kupfer zu VO hat (Wärmeableitung U8/U9) |
| F-07 | Minor | 4a | **Hohe Quellimpedanz am EFC.** F_ADJUST hat ≈ 24 kΩ Thevenin (V4.2: ≈ 4 kΩ). Der Eingangswiderstand des MV89A-Uin ist nicht spezifiziert ([A] ≥ 100 kΩ). Bei 100 kΩ sinkt V_EFC um den Faktor 0,805 (Mitte 2,48 → 2,00 V), bei 47 kΩ um 0,66. Das ergibt Offset und Hubverlust, und dessen Temperaturgang geht direkt in die Frequenz ein. | Uin-Eingangswiderstand bei O3 messen. Liegt er unter ≈ 1 MΩ: Teiler und R102 um Faktor 3–5 niederohmiger dimensionieren (Last auf Uref dann ≈ 0,2 mA, noch ≤ 1 mA [A]) oder einen Puffer vorsehen |
| F-08 | Minor | 4a | **Schmaler Abgleichbereich.** RV2 verschiebt die EFC-Mitte nur zwischen 2,33 und 2,63 V. Erreichbar sind insgesamt 1,83–3,12 V, mit Code 10–90 % (E1) 1,93–3,02 V. Liegt der Sweet-Spot des Exemplars ([A] 2,0–3,0 V, nicht im [DS]) außerhalb, müssen die von JLC bestückten R103/R104 von Hand getauscht werden. | O3 (Sweet-Spot messen) vor der Bestellung abschließen und R103/R104 danach festlegen, oder RV2 auf 20–50 kΩ mit angepassten Festwiderständen vergrößern |
| F-09 | Minor | 4d/5 | **Firmware-Kommentar widerspricht der Hardware.** `gpsdo_v5.ino` Z. 123 sagt: „ohne Firmware/Reset: Pin hochohmig, Pull-down an Q_INH → Heizung frei“. Die Hardware (R260 100k nach NANO_5V, R261 1M) **sperrt** die Heizung aber bei Reset und Bootloader, solange ein versorgter Nano steckt. Frei ist sie nur ohne Nano. Auch Arch. 3b („ohne Firmware ist die Heizung freigegeben, Pull-down“) beschreibt den alten Stand. Die Funktion ist richtig und N9-konform, nur die Doku ist inkonsistent. | Kommentar Z. 123 und Arch. 3b an die Lösung R260/R261 (CHG-PWR-46/47/48) anpassen |
| F-10 | Minor | 4e | **Rote PWR-LED bei 5 V sehr dunkel.** (5 − 1,9 V)/4,7 kΩ = 0,66 mA, grün bei 12 V = 2,1 mA. Der Fehlerfall „USB-C ohne 12 V“ ist damit schlecht erkennbar. | R273 4,7k → 2,2 kΩ (1,4 mA bei 5 V; bei 12 V 5,5 mA über Q261, 65 mW in R273, unkritisch) |
| F-11 | Minor | 4f | **I²C-Pegel 5 V gegen 3,3 V.** `Wire.begin()` aktiviert die internen AVR-Pull-ups (≈ 30–50 kΩ nach 5 V) an A4/A5. J205 führt diese Leitungen und VCC_LOGIC = 5 V zum qErr-Modul (NEO, 3,3-V-Logik). Der AVR verlangt V_IH ≥ 0,7·VCC = 3,5 V. Ein auf 3,3 V hochgezogener Bus liegt also außerhalb der Spezifikation (Lesefehler), und die 5-V-Pull-ups speisen in die 3,3-V-Seite ein. Bisher war das eine Altlast ohne Wirkung, weil A4/A5 in V4.2 unbeschaltet waren. Mit J205 ist es neu wirksam. | Pegelwandler auf der Platine (2× BSS138 + 4k7 nach 3,3 V/5 V oder PCA9306) oder Spezifikation „Modul mit 5-V-tolerantem I²C und eigenem Regler“ an J205 dokumentieren. Interne Pull-ups in der Firmware nach `Wire.begin()` abschalten |
| F-12 | Info | 2 | Widersprüchliche Quellen: parts_selection.md (D03: „D9 BZX84C7V5, D8 entfällt“) gegen 04_v5_integration (D8 bleibt als BZX84C7V5, D9 entfällt). Umgesetzt ist die 04-Variante, die laut 04 Vorrang hat (CHG-PWR-14/15). | parts_selection.md nachziehen |
| F-13 | Info | 2 | Bewusste Abweichungen von Arch. Rev. B, alle durch 04_v5_integration gedeckt: OPA690 aus V8 mit V8/2-Bias statt `V12_RF`/6 V. Squarer als LVC2GU04 (zwei ungepufferte Stufen) statt LVC1GU04 + LVC1G04. L1 10 µH 0805 statt 47 µH. INA180A2 (G = 50) statt A3. | Architektur nachziehen (Rev. C) |
| F-14 | Info | 4b | Squarer: Kriterium P2 (≥ 2 Vss am Logikeingang) ist formal nicht erfüllt (1,12–1,78 Vss). Die Stufe arbeitet aber als selbstvorgespannter Linearverstärker (R222 1 MΩ, Arbeitspunkt ≈ V_CC/2) und braucht keine Logikschwellen. 2,5 V ± 0,56…0,89 V entspricht 1,61–3,39 V und liegt innerhalb der Rails. Funktional ist das gleichwertig zu einer Komparatorstufe. Der Querstrom eines LVCU04 im Linearbetrieb bei 5 V (geschätzt 5–15 mA) ist in keinem Budget enthalten. | Bei M5 Tastverhältnis und Pegel an CLK10M (U12.1) messen. In Phase D einen Serien-R (33–47 Ω) an U203.4 vorsehen, weil die Leitung zur Kammer (U12) ≈ 70 mm lang ist |
| F-15 | Info | 4b | Gesamtlast am RF-Pin des MV89A: 49,9 Ω ∥ 4,7 kΩ ∥ (100 Ω + C_in Squarer 5–25 pF) ergibt **48,6–49,3 Ω** (−1,3 … −2,8 %), also innerhalb 50 Ω ±5 % [DS]. Die Rückwirkung vom SMA ist durch den OPA690 entkoppelt. | – |
| F-16 | Info | 4d | Integrator-Windup: Während der Sperre läuft der PI-Regler (C17 22 µF, R20 10 MΩ, τ = 220 s) bis zur D8-Klemme (≈ 8 V) hoch. Nach der Freigabe liegt sofort volle Heizleistung an (3,18 W), und der Regler baut den Windup erst über Minuten ab. Ein Überschwingen der Kammer über 51 °C ist möglich. | Bei M3 das Überschwingen nach der Freigabe protokollieren. Bei Bedarf in der Firmware stufenweise freigeben (Pulspaket) |
| F-17 | Info | 4d | Beim Einschalten steigen V12 und damit der OPA1641 vor NANO_5V (LM317 → Nano-Regler). Die Heizung kann einige ms ungesperrt sein. Bei 0,27 A ist das unkritisch. | – |
| F-18 | Info | 4f | Altlast V4.2, unverändert: Der Nano treibt D7/D9/D12 im Push-Pull-Betrieb mit 5 V. Der DAC8531 wird aber aus V_REF = 4,096 V versorgt (Abs.-Max. Digitaleingang V_DD + 0,3 V = 4,4 V). Über die ESD-Dioden fließt Strom in V_REF (REF5040 muss ihn aufnehmen), besonders an SYNC, das im Ruhezustand high ist. Nicht Gegenstand der V5-Änderung, aber Risiko für V_REF und damit für Heizungssollwert und EFC. | Optional Serienwiderstände 1–2,2 kΩ in DAC_DIN/SCLK/SYNC nahe U15 (Zone H) oder Open-Drain-Ansteuerung in der Firmware (die Pull-ups R95/R96 sind schon vorhanden; für SYNC fehlt einer) |
| F-19 | Info | 5 | VV-08 Kompilierung: arduino-cli ist nicht installiert, die Kompilierung wurde deshalb nicht geprüft (nur Inspektion). Die Konstruktorreihenfolge `DAC8531 mydac(12, 9, 7)` hängt von der Bibliotheksversion ab (DAC8551 ≥ 0.3.0: select, data, clock). | Kompiliertest in VV-08 nachholen. Versionsprüfung per `#if`/`static_assert` auf die Bibliotheksversion einbauen |
| F-20 | Info | 4c | Bei einer Fehlkonfiguration des CH224A, die 15/20 V anfordert, schützt die eFuse per OVLO (13,76 V). Die TVS SMBJ15A (V_BR ≥ 16,7 V) leitet an 20 V aber dauerhaft und wird überlastet. Das unterstreicht, wie wichtig der Datenblattnachweis für CFG1 ist (TBD-Tabelle Nr. 5). | Siehe TBD-Tabelle. Alternativ TVS SMBJ20A (V_WM 20 V), weil die eFuse-OVLO den 12-V-Pfad ohnehin schützt. Die Abs.-Max. von IN der eFuse muss dann über der Klemmspannung liegen |

## 2. Durchsicht der Änderungsliste (106 Einträge)

Jeder Eintrag wurde im Ziel-Netz nachgeprüft (siehe Netzauszug in Anhang A) und einer Anforderung oder Architekturstelle zugeordnet.

| Gruppe | Einträge | Deckung | Bewertung |
|---|---|---|---|
| IO: J9 → J204, J202–J205, U205 + R240–R245, C240/C241, Q240 + R246–R248, Nano D2/D4/A6/A4/A5 | CHG-IO-01…23 | R5.3, R5.4, N9, Arch. 3c, 04 | OK. 74ACT244: 1OE/2OE auf GND, 2A-Eingänge auf GND, 2Y offen. 4 × 200 Ω ∥ = 50 Ω, 2,5 V an 50 Ω (≥ 2,4 V Hi-Z erfüllt). Die PPS-Last durch zusätzliche 100k/1k-Zweige ist unkritisch |
| RF: U10/U11/C35/R81/R82 → U200 MV89A, R80 an V12 (10 mΩ), JP220/EFC_DIV_TOP, FB220, C220, TP220/221, Squarer, OPA690-Puffer | CHG-RF-01…32 | R2.1, R2.3, N6, N8, Arch. 3a, 04 (OPA690 an V8) | OK. Anmerkung **A-01**: R80 (10 mΩ, nur MV89A) und R269 (10 mΩ, gesamt) messen beide. R80 ist damit nur noch ein Messpunkt; er ist zulässig, aber eigentlich verzichtbar (Arch.: „0 Ω zulässig“) |
| PWR: J3/FB2/D2/J11/D3/D5/R76/R78/C23/C25/FB3/C27/J4 entfallen; D9 entfällt, D8 als SOT-23 neu verdrahtet; USB-C/CH224A/TVS/eFuse/LED-Logik/V12_OK/Shunt/INA180/Q_INH | CHG-PWR-01…48 | N2, N4, N9, R5.1, R5.2, Arch. 3b, 04 | OK in der Topologie. **A-02**: C262 → F-04. **A-03**: R260 an NANO_5V (CHG-PWR-46/48) weicht vom Wortlaut der Arch. 3b ab. Die Lösung ist fachlich besser (N9: gesperrt ab Power-On), erfordert aber Doku-Nachzug (F-09). **A-04**: R264-Wert falsch (F-01). Das ist eine Wert-, keine Netzänderung |

Nicht in der Liste, aber zulässig, weil ohne Netzwirkung: Wertänderungen R83 10k → 1k5, R103/RV2/R104 (56k/10k/62k), L1 10 µH,
FB4/FB6/FB7 600 Ω, D4/D6 als SOD-123, Seitenwechsel (C15 u. a. nach oben). R5.2 ist erfüllt: CC1/CC2 gehen nur an U260, und
D+/D− des USB-C sind nicht vorhanden (6-Pin-Buchse).

## 4. Elektrische Analyse (eigene Rechnung, Anhang C)

### a) EFC (DAC8531 + REF5040, Hybridteiler, R102 100k, R103 56k / RV2 10k / R104 62k)
`V_EFC = V_th·R102/(R102+R_th) + V_DAC·k`, `k = R_th/(R102+R_th)`

| REFSEL | RV2 | V_th | R_th | k | EFC-Bereich (Code 0…FFFF) | Mitte 0x7FFF |
|---|---|---|---|---|---|---|
| 1-2 Uref 5,0 V (Default) | unten | 2,420 V | 32,0k | 0,2424 | 1,833–2,826 V | 2,330 V |
| 1-2 | Mitte | 2,615 V | 32,0k | 0,2422 | 1,982–2,974 V | 2,478 V |
| 1-2 | oben | 2,810 V | 31,5k | 0,2397 | 2,137–3,119 V | 2,628 V |
| 2-3 V_REF 4,096 V | unten/Mitte/oben | 1,984/2,144/2,304 V | ≈ 32k | ≈ 0,242 | 1,503–2,733 V gesamt | 2,000/2,121/2,243 V |

- Hub 0,98–0,99 V. LSB = 62,5 µV · 0,242 = **15,1 µV ≙ 1,5·10⁻¹²** bei 1·10⁻⁷/V (Minimum aus [DS]) bzw. 3,0·10⁻¹² bei 2·10⁻⁷/V.
  E2 (≤ 1·10⁻¹¹, Ziel ≤ 5·10⁻¹²): **PASS**. Ziehbereich über den DAC ±50 ppb (bei Min.-Steilheit).
- Lage in 0–5 V: Mit Toleranzen (Uref ±2 % [A], R 1 %, RV2 ±10 %) bleibt sie in ≈ 1,8–3,2 V, also weit innerhalb 0–5 V: **PASS**.
- E3 Uref-Last 39 µA (≤ 1 mA [A]): **PASS**. E4 Last am DAC ≥ 100 kΩ (≥ 2 kΩ): **PASS**. Filter τ = 24,2 kΩ · 4,7 µF = 0,11 s.
- Offen: F-07 (Quellimpedanz gegen unbekanntes R_in) und F-08 (Abgleichbereich gegen unbekannten Sweet-Spot).

### b) 10 MHz
- Pegel [DS] +7 ±2 dBm an 50 Ω entspricht **1,12 / 1,42 / 1,78 Vss**.
- Last am RF-Pin: **48,6–49,3 Ω** (F-15): **PASS**.
- Squarer U203 (LVC2GU04 an 5 V, R222 1 MΩ, Arbeitspunkt ≈ 2,5 V):
  - Am Eingang liegen 99–100 % der OCXO-Amplitude (100 Ω gegen C_in), also 1,61–3,39 V.
  - Die statischen Schwellen (V_IL ≈ 0,2–0,3·V_CC, V_IH ≈ 0,7–0,8·V_CC) werden nicht erreicht. Das ist für einen linear vorgespannten ungepufferten Inverter auch nicht nötig.
  - Zwei Stufen ergeben ein Rail-to-Rail-Signal an CLK10M für den 74HC390.
  - Ergebnis **PASS** (Info F-14).
- SMA-Puffer U206 OPA690 aus V8 = 1,25·(1 + 1200/220) = **8,07 V**, Bias 4,03 V, G = 2 (DC 1), 49,9 Ω Rückwärtsterminierung:
  - Ausgang 2,24–3,56 Vss → 2,25…5,81 V. Headroom zu den Ausgangsgrenzen (≈ 1,1 V von den Rails) ≥ 1,1 V. Eingang 3,14…4,92 V im Gleichtaktbereich (≈ 1,5…6,5 V).
  - I_peak 20 mA (≪ 190 mA). Benötigte Slewrate 112 V/µs (≪ 1800 V/µs). Bandbreite bei G = 2 ≈ 220 MHz (≫ 10 MHz).
  - DIS an V+ heißt dauerhaft aktiv. Rf 390 Ω (DB-Empfehlung ≈ 402 Ω).
  - Am SMA liegt der OCXO-Pegel 1:1: **+5…+9 dBm an 50 Ω (Ziel +7 ±2 dBm): PASS**.
  - Die Versorgung aus V8 statt V12 ist **sinnvoll**, weil 12,6 V das Versorgungsmaximum des OPA690 überschreiten würden (04_v5).

### c) Power
- **CH224A:** CFG1 = 24 kΩ → 12 V (Tabelle vom CH224K übernommen), VHV direkt an VBUS, CFG2/CFG3/DP/DM/PG offen. **Ohne Datenblattbeleg nicht prüfbar** (TBD-Tabelle Nr. 5, Fertigungsblocker).
- **eFuse TPS259470A** (Annahme 1,20 V / 7500 A·Ω):
  - UVLO = **9,63 V** statt der dokumentierten 10,8 V (**F-01**).
  - OVLO = 1,2·(1 + 104,7k/10k) = **13,76 V**: Bezogen auf 12,6 V max bleiben 1,16 V Abstand, und der Wert liegt unter V_WM 15 V der TVS. PASS.
  - ILIM = 7500/3000 = **2,5 A**: gegen die Spitze 1,66–1,93 A sind das +30–50 % Reserve. PASS, aber beim Einschalten F-02.
  - Gegen 12 V ±5 %: Kein Fehlauslösen zwischen 11,4 und 12,6 V. PASS.
- **Budget 12 V/2 A mit Heizsperre:** 1,66 A (Arch.) bzw. 1,72 A (Prüfer) entsprechen 83–86 % (B1 ≤ 80 %: **F-03**). Stationär ≈ 0,6–0,9 A. Einschaltvorgang **F-02**.
- **Regler bei 12 V (12,6 V):**

| Regler | Last (worst) | P | T_j bei T_Board 50 °C | Bewertung |
|---|---|---|---|---|
| U7 LM317 TO-252, 12 → 8,07 V | 215 mA | 0,85 W (0,97 W) | 92 °C (99 °C) @ 50 K/W; 128 °C @ 80 K/W | PASS nur mit Kupferfläche (F-05) |
| U8 AMS1117-5.0, 8,07 → 5 V | 90 mA | 0,28 W | 75 °C @ 90 K/W | PASS |
| U9 AMS1117-5.0, 8,07 → 5 V | 70 mA | 0,21 W | 69 °C @ 90 K/W | PASS |

  Die Mindestlast von U7 ist durch R79 sichergestellt (1,25 V / 220 Ω = 5,7 mA). Die Dropout-Reserve von U8/U9 beträgt 3 V.

### d) Heizsperre
- **Logik** (Q260 AO3400A zieht HTR_GATE auf GND, wenn HTR_INH high ist):

| Zustand | HTR_INH | Heizung |
|---|---|---|
| Power-On, Reset, Bootloader mit versorgtem Nano | 5 V · 1M/1,1M = **4,55 V** (R260/R261) | gesperrt |
| Firmware aktiv | D4 = HIGH (gesperrt) / LOW (frei) | wie Firmware |
| Kein Nano | 0 V (R261) | frei, wie V4.2 |
| Nano nur über USB, ohne 12 V | high | gesperrt; ohne V12 ohnehin aus |

  Das ist **N9-konform**. Gegenüber der Arch. ist es eine Verbesserung, die Doku ist nachzuziehen (F-09).
- **V_GS:**
  - Q260: 4,55–5,0 V (V_th ≤ 1,45 V, Abs.-Max. ±12 V). PASS.
  - Q1–Q9: Das Gate ist durch D8 BZX84C7V5 auf HTR_SENSE + 7,0…7,9 V geklemmt, also ≤ **8,4 V**; gesperrt 0 V. PASS (H3: < 12 V).
  - Q261: 4,61–5,10 V. PASS.
- **INA180A2** (G = 50, R269 10 mΩ, VS = VCC_LOGIC):
  - 0,5 V/A. 1,8 A → 0,90 V.
  - Vollausschlag bei interner Referenz 1,0/1,1/1,2 V: 2,0/2,2/2,4 A. I_LOCK 1,8 A bleibt auch im ungünstigsten Fall auflösbar.
  - LSB 2,15 mA. Gleichtakt 12 V im Bereich −0,2…26 V (unabhängig von VS). VS 5 V im Bereich 2,7–5,5 V.
  - Shunt 37 mW bei 1,93 A.
  - RC 1k/100 nF = 0,1 ms. Die ADC-Quellimpedanz von 1 kΩ ist für den AVR geeignet.
  - Ergebnis **PASS**.

### e) PWR-LED (Bicolor, gemeinsame Kathode über R276 an GND)

| Zustand | VBUS | V12 | grün | rot | Q261 |
|---|---|---|---|---|---|
| kein USB-C (auch Nano-USB allein) | 0 | 0 | aus | aus | aus |
| USB-C ohne 12-V-PDO (5 V) | 5 V | 0 (eFuse aus, UVLO) | aus | **an, 0,66 mA** (F-10) | aus |
| USB-C 12 V | 12 V | 12 V | **an, 2,1 mA** | aus (kurzgeschlossen, 2,6 mA in Q261) | an (V_GS 4,86 V) |
| 12 V, eFuse ausgelöst (OVLO/ILIM) | 12 V | 0 | aus | an (2,1 mA) | aus |

Die Logik ist vollständig und erfüllt N4. Die Schwelle von V12_OK an D2 liegt bei ≈ 7,4 V V12. Bei 12,6 V liegen an D2 5,10 V; das
ist ≤ VCC + 0,5 V und damit zulässig. **PASS**.

### f) Pegel
- PPS ist 3,3 V vom NEO. An den Eingängen ergibt sich:
  - 74ACT244: V_IH 2,0 V. PASS.
  - Q240: V_GS 3,3 V. PASS.
  - Nano D8 (V_IH 3,0 V) und 74HC4046 SIG_IN: knapp bzw. selbstvorgespannt, unverändert aus V4.2.
- D2: 4,86 V. PASS.
- I²C an J205: **F-11**.
- DAC8531-Eingänge: Altlast **F-18**.
- Die NEO-UART geht wie in V4.2 nur an J7, nicht an den Nano.

## 5. Firmware (`firmware/gpsdo_v5/gpsdo_v5.ino`, Inspektion)

| Funktion | Firmware | Hardware (Netz, A1-Pin) | Ergebnis |
|---|---|---|---|
| V12_OK | `v12OkPin = 2`, INPUT ohne Pull-up | V12_OK, A1.5 (D2), Teiler 100k/68k | PASS |
| Heizsperre | `htrInhPin = 4`: erst `digitalWrite HIGH`, dann `OUTPUT` (kein Glitch) | HTR_INH, A1.7 (D4) → Q260.G | PASS |
| Strom | `analogRead(A6)` mit Dummy-Lesung, `analogReference(INTERNAL)` | I12_SENSE, A1.25 (A6) | PASS |
| Lock-LED | `ppsLockedLED = 13` | LOCK_DRV, A1.16 (D13) → R83 1k5 → J204.6 | PASS |
| DAC Soft-SPI | `DAC8531 mydac(12, 9, 7)` = SYNC D12, DIN D9, SCLK D7 (Lib ≥ 0.3.0) | DAC_SYNC A1.15→U15.5, DAC_DIN A1.12→U15.7, DAC_SCLK A1.10→U15.6 | PASS (F-19) |
| TIC/Capture/Teiler | A0, D10, D8 (ICP1), D5 (T1) | unverändert gegenüber V4.2 (VV-01) | PASS |
| I²C | `Wire` an A4/A5 | J205 | PASS (Pegel F-11) |

- Pinkonflikte: keine. D2, D4 und A6 waren in V4.2 frei; D3, D6, D11 und A7 bleiben frei.
- Umrechnung: `i12Cal = 2200` mA bei 1024 LSB entspricht 1,1 V / (10 mΩ · 50) = 2,2 A, also 2,15 mA/LSB. Das stimmt mit der Hardware überein. Ein Kalibrierbefehl `z` ist vorhanden.
- Logik gegen 04_v5_integration (alles PASS):
  - Sperre nach Power-On;
  - Freigabe bei I12 < I_REL (650 mA) für ≥ 30 s, nur mit V12_OK;
  - Wiedersperre bei > I_LOCK (1800 mA) oder ADC ≥ 1020 für ≥ 0,9 s;
  - Timeout-Freigabe nach 20 min mit Warnung;
  - ohne 12 V Zustand „gesperrt“;
  - EEPROM 980–985;
  - Aufruf auch ohne PPS (> 1,5 s).
- Hinweis: I_REL 650 mA gegenüber stationär ohne Heizung 0,51–0,61 A bei 15 °C (Arch. 0,41 A MV89A + 0,13–0,2 A V8) lässt nur 40–140 mA Reserve. Notfalls greift die Timeout-Freigabe. Das ist als TODO V5 im Code vermerkt.

## 6. Rest-Annahmen: TBD-VERIFY im Code (`grep -rn "TBD-VERIFY" hardware/tscircuit/{sheets,lib} firmware`)

| Nr | Fundstelle | Inhalt | Fertigungsblocker? |
|---|---|---|---|
| 1 | `lib/mv89a_params.ts:61`, `lib/footprints/mv89a.tsx:6` | MV89A-Drehsinn/Pinlage (BLOCKER O2, N11) | **Ja**: Bei falscher Wahl liegt Us auf RF |
| 2 | `lib/footprints/cpwr_footprints.tsx:7` | Footprints USB-C 6P, ESSOP-10 (CH224A), QFN-10 (TPS25947) aus EasyEDA, nicht gegen Herstellerzeichnung geprüft | **Ja** |
| 3 | `lib/footprints/cpwr_footprints.tsx:78` | QFN-10-Eckpads als 0,6 × 0,6-Rechteck angenähert (Original L-Form) | **Ja** (Land Pattern prüfen, Lötbarkeit/Kurzschluss) |
| 4 | `lib/footprints/cpwr_footprints.tsx:106`, `sheets/ocxo.tsx:172` | SMD-Elko 6,3 mm: Pad 1 = Plus (C19, C21, C34) | **Ja**: Ein verpolter Elko an 12 V fällt aus. In der JLC-Vorschau prüfen |
| 5 | `sheets/usbpd.tsx:23/81` | CH224A: VHV direkt an VBUS, CFG1 24 kΩ = 12 V, CFG2/3 offen | **Ja**: Eine falsche Spannung zerstört die TVS (F-20) |
| 6 | `sheets/usbpd.tsx:114` | TPS25947: 1,20-V-Schwellen, ILIM-Formel, dVdt/ITIMER | **Ja**: hängt mit F-01/F-02 zusammen |
| 7 | `sheets/usbpd.tsx:120` | Pin 4 FLT#/PGTH an 100k nach GND | Nein: für beide Lesarten unkritisch |

Weitere offene Annahmen ohne TBD-VERIFY-Marke:
- `MV89A_CASE_IS_GND`, `MV89A_STANDOFF_MM` = "TBD": Fertigungsblocker für Phase D, weil U14 unter dem Gehäuse liegt.
- `slopePolarity` [A]: Firmware, kein Blocker.
- C42 THT (TBD SMD): kein Blocker.
- Sweet-Spot und R_in der EFC (O3, F-07/F-08): Blocker für die Wertfestlegung von R103/R104.
- Firmware `TODO V5` (I_REL, i12Cal, warmUptime, tempCoeff, tempRef, Gain): Inbetriebnahme, kein Fertigungsblocker.

## Reproduktion

```bash
cd hardware/tscircuit
npx tsci check netlist index.tsx                      # 0 Errors / 0 Warnings (≈ 2,5 min)
npm run typecheck                                     # Exit 0
npx tsci build check/ap27.tsx --disable-parts-engine --ignore-errors            # v5
cp dist/check/ap27/circuit.json /tmp/ap27_v5.json
npx tsci build check/ap27.tsx --disable-parts-engine --ignore-errors --inject-props '{"variant":"v42"}'
cp dist/check/ap27/circuit.json /tmp/ap27_v42.json
node scripts/circuit_to_netlist.mjs /tmp/ap27_v5.json  --simple -o /tmp/ap27_v5_net.json
node scripts/circuit_to_netlist.mjs /tmp/ap27_v42.json --simple -o /tmp/ap27_v42_net.json
cd ../..
python3 -I tools/netlist_diff.py /tmp/ap27_v5_net.json  --ref hardware/reference/v4_2_netlist_jlc.json --changes hardware/intended_changes.json   # PASS
python3 -I tools/netlist_diff.py /tmp/ap27_v42_net.json --ref hardware/reference/v4_2_netlist_jlc.json --changes none                           # PASS
python3 -I tools/netlist_diff.py /tmp/ap27_v42_net.json --ref hardware/reference/v4_2_netlist_jlc.json --changes none --strict-nc               # 2× *_internal_1 (F-06)
python3 -I indep_diff.py hardware/reference/v4_2_netlist_jlc.json /tmp/ap27_v5_net.json hardware/intended_changes.json   # Anhang B
python3 -I ap27_calc.py                                                                                                 # Anhang C
grep -rn "TBD-VERIFY" hardware/tscircuit/sheets hardware/tscircuit/lib firmware
```

## Anhang A – v5-Netze mit neuen/geänderten Bauteilen (Auszug aus der Export-Netzliste)

```
V12        C15.1 C18.2 C19.1 C20.2 C21.1 C22.1 D4.1 R22/28/34/40/46/52/58/64/70.1 R80.1 R269.2 R272.1 R274.1 TP220.1 U5.7 U7.3 U262.4
EFUSE_OUT  C266.1 R269.1 U261.6 U262.3          VBUS  C260.1 C262.1 C263.1 D260.1 J260.3/4 R263.1 R265.1 R273.1 U260.1/8 U261.5
EFUSE_UVLO R263.2 R264.1 U261.1    EFUSE_OVLO R266.2 R267.1 U261.2    EFUSE_ILM R268.1 U261.9    PD_CFG1 R262.1 U260.9
V8         A1.30 C26.1 C28.1 C29.1 C42.1 C227.1 C228.1 D4.2 D6.1 R79.1 R93.1 R227.1 U7.2 U8.3 U9.3 U206.5 U206.6
VCC_OCXO   C33.1 C34.1 C220.1 FB5.2 FB220.2 U200.1      OCXO_FILT FB5.1 FB220.1 R80.2 TP221.1
EFC        C32.1 L1.2 TP1.1 U200.4      F_ADJUST L1.1 R102.2 RV2.2      OCXO_REF5V JP220.1 U200.5   EFC_DIV_TOP JP220.2 R103.1
OCXO_RF    C223.1 R91.1 R221.2 U200.3   RF_SQ_IN C221.1 R222.1 U203.1   SQ_MID R222.2 U203.3 U203.6   CLK10M J2.2 U12.1 U203.4
RF_TAP_BUF C223.2 R223.1 U206.3   BUF_FB R224.1 R225.1 U206.4   BUF_OUT R224.2 R226.1 U206.1   RF_SMA C225.2 J202.5 TP222.1
HTR_GATE   Q1–Q9.1 Q260.3 R21.2 TP3.1   HTR_INH A1.7 Q260.1 R260.2 R261.1   NANO_5V A1.27 R260.1
I12_SENSE  A1.25 C271.1 R270.2   PWR_I12_RAW R270.1 U262.1   V12_OK A1.5 Q261.1 R274.2 R275.1
LED_PWR_R_A J204.8 Q261.3 R273.2   LED_PWR_G_A J204.1 R272.2   LED_PWR_R_K J204.3 R276.1
PPS        J2.1 J6.5 R85.2 R240.1 R246.1 U13.14   PPS_BUF R240.2 R245.1 U205.2/4/6/8   PPS_OUT J203.5 R241–R244.2
```

## Anhang B – unabhängiger Paarvergleich (`indep_diff.py`)

```python
"""Unabhängige Gegenprobe AP-27: Paarweiser Konnektivitätsvergleich Referenz vs. Ziel, ohne netlist_diff.py."""
import json, sys
from collections import defaultdict
ref = json.load(open(sys.argv[1])); tgt = json.load(open(sys.argv[2]))
chg = json.load(open(sys.argv[3]))['changes'] if len(sys.argv) > 3 else []
def norm(p): r, q = p.split('.', 1); return (r, q.replace('pin', ''))
R = {(p['ref'], str(p['pin'])): n for n, v in ref['nets'].items() for p in v['pins']}
T = {norm(p): n for n, pins in tgt['nets'].items() for p in pins if '_internal_' not in p}
excl_parts = {c['ref'] for c in chg if c['type'] in ('remove_part', 'add_part')}
excl_pins = {norm(c['pin']) for c in chg if c['type'] == 'move_pin'}
excl_pins |= {norm(p) for c in chg if c['type'] == 'add_net' for p in c['pins']}
common = [p for p in R if p in T and p[0] not in excl_parts and p not in excl_pins]
missing = [p for p in R if p not in T and p[0] not in excl_parts]
gR, gT = defaultdict(set), defaultdict(set)
for p in common: gR[R[p]].add(p); gT[T[p]].add(p)
bad = sum(len({T[p] for p in s}) > 1 for s in gR.values()) + sum(len({R[p] for p in s}) > 1 for s in gT.values())
print('Pins gemeinsam:', len(common), '| fehlend:', missing, '| Split/Merge:', bad)
```
Ergebnis: v5 418 Pins, fehlend [], Split/Merge 0. v42 476 Pins, fehlend [], Split/Merge 0.

## Anhang C – Rechenblatt (`ap27_calc.py`, Kernformeln)

```python
par = lambda *r: 1 / sum(1 / x for x in r)
# EFC: Schleifer w (0 = an R104, 1 = an R103); Uref-Quelle 100 Ω [Q-BT]
rt = 100 + 56e3 + (1 - w) * 10e3; rb = 62e3 + w * 10e3
vth = 5.0 * rb / (rt + rb); rth = par(rt, rb); k = rth / (100e3 + rth); efc = vth * 100e3 / (100e3 + rth) + vdac * k
lsb = 4.096 / 65536 * k                          # 15,1 µV
# RF-Last: 49,9 ∥ (100 + 1/(jωC_in)) ∥ (4,7k ∥ 1/(jω·3 pF)),  ω = 2π·10 MHz
# V8 = 1,25·(1 + 1200/220) = 8,068 V;  Puffer-Ausgang = 4,03 V ± Vss_OCXO
uvlo = 1.2 * (1 + 33e3 / 4.7e3)                   # 9,63 V (!)
ovlo = 1.2 * (1 + 104.7e3 / 10e3)                 # 13,76 V
i_inrush = 560e-6 * 12 / t_ramp                   # 5 ms: 1,34 A; 10 ms: 0,67 A; 25 ms: 0,27 A
p_u7 = (12.6 - 8.068) * 0.215                     # 0,97 W
i12_full = 1.1 / (0.01 * 50)                      # 2,2 A, LSB 2,15 mA
```
(Das vollständige Skript mit allen Ausgaben lag beim Prüfer unter dem Scratchpad und ist mit diesen Formeln nachvollziehbar.)

---

## Re-Test (Nachprüfung F-01, F-02, F-04, F-05, F-10)

| | |
|---|---|
| Datum | 2026-12-05 |
| Prüfer | derselbe unabhängige Prüf-Agent AP-27 (nicht Ersteller der Korrektur) |
| Geprüfter Stand | HEAD `c17d557` (Korrektur C-PWR) inkl. `6bbef47` (Doku/Firmware-Kommentar) |
| Änderungsumfang | `git diff 43207f7`: nur Bauteilwerte/LCSC und Kommentare in `sheets/usbpd.tsx`, `sheets/power.tsx`; Kommentarzeilen in `gpsdo_v5.ino` (Z. 123, F-09 erledigt; Datei dabei von CRLF auf LF umgestellt, inhaltlich nur 3 Zeilen) und `02_system_architecture.md` |

Werte im gebauten Circuit-JSON bestätigt: R264 = 4,3 kΩ (C17667, 1 %, preferred), C265 = 10 nF (C1710, X7R 50 V),
C21 = 100 µF/35 V (C2836437), C262 = 4,7 µF/50 V X7R 1206 (C29823, basic), R273 = 1,8 kΩ (C17398, 1 %, 125 mW).
Alle LCSC-Nummern per pcbparts.dev geprüft: vorhanden, Economic-PCBA-fähig.

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | PASS (Exit 0) |
| `npx tsci check netlist index.tsx` | PASS (0 Errors, 0 Warnings) |
| v5-Diff `netlist_diff.py` + `intended_changes.json` | PASS: 0 unerklärte Abweichungen; unabhängige Gegenprobe 418 Pins, 0 Split/Merge; v5-Netzliste **bitgleich** zum Erstbefund (reine Wertänderung) |
| v42-Regression (`--changes none`) | PASS: 0 Abweichungen; Gegenprobe 476 Pins, 0 Split/Merge |

### Nachrechnung

| Befund | Nachrechnung (eigene Werte) | Status |
|---|---|---|
| F-01 UVLO | 1,20·(1 + 33k/4,3k) = **10,41 V**; Toleranzband (V_th ±2 % [A], R 1 %) 10,02–10,81 V. 9-V-PDO (max. 9,45 V) liegt sicher darunter; 12 V −5 % (11,4 V) minus Abfall sicher darüber. Fallende Schwelle ist für den 9-V-Fall irrelevant (eFuse schaltet nie ein). OVLO 1,20·11,47 = **13,76 V** bestätigt | **erledigt** (Schwelle/Hysterese weiter TBD-VERIFY) |
| F-02 Einschaltstrom | C direkt an V12/VCC_OCXO ≈ 0,33 mF (C21/C19/C34 je 100 µ, C20/C220/C266 je 10 µ), ≈ 0,25 mF hinter U7/U8/U9. Rampe mit I_dVdt 2–4 µA [A]: 12 V·10 nF/I = 30–60 ms → I_C = 0,20/0,10 A; Summe mit MV89A 1,5 A + Logik 0,2 A = **1,90/1,80 A** (≤ 2-A-PDO, < ILIM 2,5 A). Reserve zum 2-A-Netzteil nur 5–10 %, und nur unter der Annahme I_dVdt ≤ 4 µA ohne Verstärkungsfaktor | **erledigt unter Auflage** (s. F-21, TBD-VERIFY) |
| F-04 VBUS-C | 1 µ + 4,7 µ + 0,1 µ = **5,8 µF** ≤ 10 µF | **erledigt** |
| F-05 U7 T_j | Auflage als Layout-Vorgabe in `power.tsx` dokumentiert (≥ 1 in², Vias, θJA ≤ 50 K/W → 99 °C worst case) | **offen als Auflage Phase D** (Nachweis in G3) |
| F-10 rote LED | (5 − 1,9 V)/1,8 kΩ = **1,7 mA** bei 5 V; bei 12,6 V über Q261: 7,0 mA, R273 88 mW (71 % von 125 mW, Zone P unkritisch) | **erledigt** |

### Neuer Befund aus dem Re-Test

| ID | Schwere | Befund | Korrekturvorschlag |
|---|---|---|---|
| F-21 | Major (bedingt; Fertigungsblocker bis Nachweis) | **Verlustenergie der eFuse während der langen Rampe.** Der MV89A zieht beim Kaltstart schon während der Rampe bis 1,5 A. Über U261 fallen dabei (V_IN − V_OUT)·I_Last ab: Ø 3 W (Last ohmsch) bis 9 W (Last konstant 1,5 A). Bei 30–60 ms Rampe sind das **0,09–0,54 J** in einem 2 × 2-mm-QFN. Je nach SOA und Thermik der TPS25947 kann das die Übertemperaturabschaltung auslösen (Neustartschleife). Durch die Verlängerung der Rampe (F-02) ist das Risiko gestiegen. | SOA-/Start-up-Kurve und Thermik der TPS25947 (Datenblatt) mit 1,5 A Last während der Rampe nachrechnen. Falls kritisch: Rampe auf ≈ 20–30 ms begrenzen (C265 nach echter I_dVdt-Formel) oder den MV89A erst nach PG der eFuse zuschalten (High-Side-Schalter). Inbetriebnahme M1/M2: Einschaltvorgang mit einem 12-V/2-A-PD-Netzteil am Oszilloskop (VBUS, V12, Strom) dokumentieren |

### Urteil M2/G2 nach Re-Test: **PASS mit Auflagen**

Netzliste PASS, Regression PASS, beide Major-Befunde des Erstberichts rechnerisch behoben (F-01 vollständig, F-02 unter
der Annahme I_dVdt). Freigabe der Fertigung (G4) erst nach Abarbeitung dieser Auflagen:

- **TBD-VERIFY-Fertigungsblocker** (unverändert aus Abschnitt 6, ergänzt):
  1. MV89A-Drehsinn/Pinlage (O2/N11) – `lib/mv89a_params.ts`, `lib/footprints/mv89a.tsx`
  2. Footprints USB-C 6P / ESSOP-10 (CH224A) / QFN-10 (TPS25947) gegen Herstellerzeichnung – `cpwr_footprints.tsx`
  3. QFN-10-Eckpads (L-Form) – `cpwr_footprints.tsx`
  4. SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`, `ocxo.tsx`
  5. CH224A: VHV an VBUS, CFG1 24 kΩ = 12 V – `usbpd.tsx`
  6. TPS25947: UVLO-/OVLO-Schwelle und Hysterese, ILIM-Formel, **I_dVdt/G_dVdt (F-02), Start-up-SOA (F-21)**, ITIMER – `usbpd.tsx`
  7. Ohne Marke, aber blockierend: MV89A-Gehäuse/GND und Abstandsnoppen (U14 darunter); EFC-Sweet-Spot und Uin-Eingangswiderstand (O3, F-07/F-08) vor Festlegung R103/R104
- **Auflagen Phase D/G3:** F-05 (Kupferfläche U7), F-06 (Laschenpads U8/U9 an VO, Netzlistenexport), F-14 (Serien-R an CLK10M).
- **Offen, nicht blockierend:** F-03 (Budget 83–86 %, Nutzerakzeptanz/M1), F-07, F-08, F-11 (I²C-Pegel), F-16–F-20, F-19 (Kompiliertest VV-08).

Reproduktion wie oben (Abschnitt „Reproduktion“), Rechnung:
`I_C = (0,33 mF·12 V + 0,25 mF·8 V)/t_ramp`, `E_eFuse = P̄·t_ramp` mit P̄ = 12 V·1,5 A/6 (ohmsch) bzw. 6 V·1,5 A (Konstantstrom).

---

## Re-Test 2 (N12: Netzteil 12 V / 3 A, Heizsperre und Strommessung entfernt, F-21)

| | |
|---|---|
| Datum | 2026-12-06 |
| Prüfer | unabhängiger Prüf-Agent (V&V), nicht Ersteller der Änderung |
| Geprüfter Stand | HEAD `437a52d`, Diff gegen `8afcfa5` (17 Dateien) |
| Änderungsumfang | N12 (00_requirements): Q260/R260/R261, `HTR_INH`, `NANO_5V`, R269, U262 INA180A2, R270, C270, C271, `I12_SENSE`, `EFUSE_OUT`, `PWR_I12_RAW` entfernt; U261.OUT direkt an `V12`; C265 10 nF 0805 → 3,3 nF 0603 (C1613); R268 3k → 2,4k (C17526); Firmware ohne Heizsperrlogik; Doku, CSV, Gehäuseaufdruck |
| Werkzeuge | wie oben, zusätzlich arduino-cli (Scratchpad, arduino:avr 1.8.6, avr-gcc 7.3.0, DAC8551 0.3.0), pcbparts.dev (`jlc_get_parts`). TPS25947-Datenblatt weiterhin nicht abrufbar (Proxy 403) |

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | **PASS** (Exit 0) |
| `npx tsci check netlist index.tsx` | **PASS** (0 Errors, 0 Warnings) |
| `tsci build check/ap27.tsx` v5 / v42 | **PASS** (Exit 0). v5: 235 Bauteile (−8 gegenüber Re-Test 1), 0 `source_*_error`; Layoutfehler 28 Footprint-/16 Courtyard-Überlappungen (vorher 31/19), Phase D |
| v5-Diff + `intended_changes.json` (95 Einträge, −11) | **PASS**: 0 unerklärte Abweichungen, 0 fehlerhafte/wirkungslose Einträge. `--strict-nc`: nur die bekannten 2× `*_internal_1` (F-06) |
| v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen |
| Verdeckungsprüfung Änderungsliste | Die entfernten Einträge CHG-IO-20/21 (A1.7, A1.25) und CHG-PWR-40…48 decken keine verbliebenen Pins mehr ab: Der Diff würde sonst A1.7/A1.25/A1.27 oder Restteile melden. Weil `add_part` alle Pins eines neuen Bauteils pauschal erklärt, wurden die Netze der eFuse von Hand geprüft (s. u.) – `HTR_GATE` hat keinen Änderungseintrag mehr und ist damit nachweislich **identisch zu V4.2** (`NET-(Q1-G)`: Q1–Q9.1, R21.2, TP3) |
| Netze von Hand (Export-Netzliste) | U261: IN = VBUS, OUT = **V12** (24 Pins inkl. C266, R272, R274, R80, U7.3, U5.7), EN_UVLO/OVLO/PGTH/DVDT/ILM/ITIMER wie vorher, Pin 3 (PG) offen. `V12_OK` = A1.5, Q261.1, R274.2, R275.1 (erhalten). A1.7 (D4), A1.25 (A6), A1.27 (+5V) unbeschaltet wie V4.2 (`+5C`-Einpin-Netz). Keine Netze `HTR_INH`, `I12_SENSE`, `NANO_5V`, `EFUSE_OUT`, `PWR_I12_RAW`; keine Restbauteile. Die übrigen 52 Einpin-Netze sind V4.2-Bestand bzw. bekannte NC-Pins (CH224A, ACT244, Montagelöcher) |
| C265-Footprint | 0603-Pads 0,95 × 0,8 mm, Mittenabstand 1,65 mm, Lage (160 / 96,2, 90°) unverändert – plausibel |
| LCSC (pcbparts.dev, Snapshot 2026-12-05) | **C1613** = CL10B332KB8NNNC, 3,3 nF 50 V X7R ±10 % **0603**, basic, economic, 347 k Lager – passt. **C17526** = 0805W8F2401T5E, 2,4 kΩ 1 % **0805**, basic, economic, 316 k – passt. Im gebauten Circuit-JSON: R268 = 2400 Ω/C17526, C265 = 3,3 nF/C1613 |
| Firmware Kompilierung (VV-08, F-19) | **PASS**: `arduino:avr:nano`, 29 236 B Flash (95 %), 1 582 B RAM – stimmt mit README überein. 13 Compiler-Warnungen, alle 1:1 auch in `gpsdo_V4_2.ino` vorhanden (keine neue). Damit ist **F-19 erledigt** (für DAC8551 0.3.0) |
| Firmware-Inspektion | Gegen `gpsdo_V4_2.ino` (CR ignoriert) bleiben nur: Kopfkommentar, Version 5.0, DAC8551-Hinweis, `gain` 655, TODO-Kommentare, `v12Check()` (D2, Warnung alle ≈ 10 s), Report-Feld `V12=`, Kopfzeile `\tV12`, `pinMode(v12OkPin, INPUT)`, Aufruf mit/ohne PPS. **Keine Reste** von D4, A6, `htr*`, `i12*`, `iRel/iLock`, EEPROM 980–985, Befehlen v/y/z (Enum wie V4.2 nur als Kommentar `// v`, `// y`, `// z`). Logik konsistent: ohne PPS > 1,5 s läuft `v12Check()` im 1-s-Raster |

### Unabhängige Nachrechnung Einschaltvorgang (eigene Zählung aus der Export-Netzliste)

Kapazitäten (nominal):
- An 12 V: `V12` 220,2 µF (C21 100 µ, C19 100 µ, C20 10 µ, C266 10 µ, C15/C18/C22) + `VCC_OCXO` 110,0 µF (C34 100 µ, C220 10 µ, C33; über R80/FB5) = **330 µF**.
- An 8 V: `V8` 152,1 µF (C42 100 µ, C26 22 µ, C28/C29/C228 je 10 µ, C227) + `V8_ADJ` 10 µF.
- An ≈ 4–5 V: `VCC_LOGIC` 42,3, `VCC_NEO` 22, `VCC_390`, `VCC_4046`, `VS_U14`, `ROOM_TEMP_VS`, `REF_VIN`, `RESET_C`, `BUF_BIAS` je ≈ 10, `V_REF` 20,1 µF → ≈ 155 µF.
- Ladung aus dem 12-V-Pfad (Linearregler: I_in = I_out): **Q ≈ 6,0 mC** (Ersteller: 5,96 mC – bestätigt).

Zeitbereichsrechnung (V12 linear 0 → 12 V in t_ramp; V8 = V12 − 2 V bis 8,07 V; V5 = V8 − 1,2 V bis 5 V; MV89A 1,5 A [DS],
Heizung 0,265 A ohmsch, Logik 0,16 A, SMA-Puffer 0,03 A; „CC“ = MV89A/Logik als Konstantstrom, „ohm“ = alles ∝ Spannung):

| t_ramp | I_Spitze CC | bei V12 | I am Rampenende | E(U261) CC | E(U261) ohm | P_Spitze CC |
|---|---|---|---|---|---|---|
| 9,9 ms (I_dVdt 4 µA [A]) | **2,66 A** | ≈ 8,2 V | 2,35 A | **142 mJ** | 75 mJ | 25 W |
| 19,8 ms (I_dVdt 2 µA [A]) | 2,26 A | ≈ 8,2 V | 2,15 A | **248 mJ** | 113 mJ | 23 W |
| Empfindlichkeit 5 ms (Faktor 2 schneller) | 3,42 A | | 2,75 A | 90 mJ | 56 mJ | 30 W |
| Empfindlichkeit 40 ms (Faktor 2 langsamer) | 2,07 A | | 2,05 A | 463 mJ | 191 mJ | 22 W |

- Die Energie stimmt mit dem Ersteller überein (0,074–0,244 J). Gegenüber Rev. B (bis 0,54 J) ist der Worst Case **etwa halbiert**.
- Der Spitzenstrom liegt nicht am Rampenende, sondern **mitten in der Rampe** (V12 ≈ 8 V), weil dort alle drei Schienen gleichzeitig laden.
  Mit Konstantstromlast: 2,66 A statt der dokumentierten 2,53 A (F-22).
- **Leistungsbudget (VV-06 B1) gegen den 3-A-PDO:** Der Warm-up dauert beim MV89A Minuten (nicht nur die Rampe). Mit der Prüferschätzung V8-Zweig 0,215 A
  (Erstbericht F-03) sind das 1,5 + 0,265 + 0,215 + 0,03 = **2,01 A ≈ 24 W (25 W bei 12,6 V)**. Das sind 67 % von 36 W, also ≤ 0,8 · P_PDO = 28,8 W:
  **PASS**. Damit ist **F-03 erledigt**.
- **ILIM ≈ 3,13 A gegen den 3-A-PDO:**
  - Abstand zur Anlaufspitze 0,47 A (15 %). Das reicht nur, wenn die ILIM-Toleranz der TPS25947 unter ≈ ±13 % liegt (Untergrenze ≥ 2,7 A). TBD-VERIFY.
  - Bei Kurzschluss begrenzt die eFuse auf ≈ ILIM, nach ITIMER folgt Abschaltung bzw. Auto-Retry. Ob ein Fold-back oder eine Startup-Strombegrenzung
    wirkt und ob die Variante „…470**A**“ latch oder auto-retry ist, ist nicht belegt (Datenblatt).
  - Bei Überlast 3,0…≈ 3,4 A greift nicht die eFuse, sondern nur die OCP der PD-Quelle (F-24). Das ist für eine PD-Quelle zulässig, weil sie selbst geschützt ist.
  - Ist die echte Rampe mindestens doppelt so schnell wie angenommen (G_dVdt, I_dVdt), läuft der Anlauf mit ≈ 3,4 A in die Strombegrenzung.
    Dann entscheidet ITIMER, ob die eFuse durchstartet. Ist sie doppelt so langsam, steigt E bis ≈ 0,46 J.
  - Fazit: Die Auslegung ist auf **beiden** Seiten empfindlich gegen die unbelegte dVdt-Formel.

**Neubewertung F-21:** Herabgestuft von **Major (bedingt) auf Minor (bedingt)**.
- Die Startenergie ist mit 0,08–0,25 J etwa halbiert.
- Der Fertigungsblocker bleibt bestehen, bis I_dVdt/G_dVdt, die ILIM-Toleranz und die Start-up-SOA/Thermal-Shutdown-Grenze aus dem TPS25947-Datenblatt belegt sind.
- M1/M2: Einschaltvorgang (VBUS, V12, Eingangsstrom) mit einem echten 12-V/3-A-PD-Netzteil am Oszilloskop aufnehmen.

Durch N12 entfallen bzw. sind erledigt:
- **F-03** (Budget, s. o.)
- **F-09** (Kommentar Heizsperre)
- **F-16** (Windup nach Freigabe)
- **F-17** (Heizung ungesperrt beim Einschalten)
- **F-19** (Kompiliertest)
- 4d INA180 (entfällt)
- F-13 nur noch ohne den INA180-Teil

### Befundliste Re-Test 2

| ID | Schwere | Befund | Korrekturvorschlag |
|---|---|---|---|
| F-22 | Minor | **Spitzenstrom im Kommentar zu optimistisch.** `usbpd.tsx` rechnet 1,93 A + mittlerer Ladestrom = 2,53 A „am Rampenende“. Die eigene Zeitbereichsrechnung ergibt bei 9,9 ms die Spitze in der Rampenmitte (alle Schienen laden): **2,66 A** (Konstantstrommodell). Die selbst gesetzte Vorgabe ≤ 2,7 A wird damit gerade noch eingehalten, der Abstand zu ILIM schrumpft aber auf 0,47 A (15 %). Zusätzlich widerspricht der Kopfkommentar von `usbpd.tsx` (Z. 7: „ILIM ≈ 3,0 A, Rampe ≈ 9–18 ms“) dem Rechenblock (3,13 A, 9,9–19,8 ms) | Kommentar korrigieren. Wenn das Datenblatt I_dVdt ≈ 4 µA ohne Verstärkung bestätigt, 3,9–4,7 nF erwägen (Spitze ≈ 2,4 A, E ≤ 0,35 J). Sonst nach der echten Formel neu bestimmen |
| F-23 | Minor | **12-V-PDO mit < 3 A wird nicht erkannt.** Der CH224A fordert 12 V an. Ob er dabei einen Mindeststrom prüft, ist nicht belegt (TBD, Datenblatt). Viele 18–30-W-Ladegeräte bieten 12 V nur mit 1,5–2,5 A an. Der Warm-up (≈ 2,0 A über Minuten) überlastet solche Quellen: OCP/Hard-Reset und damit Neustartschleifen ohne klare Anzeige (PWR-LED grün/aus im Wechsel). Die Rev.-B-Heizsperre hatte dieses Risiko für 2-A-Quellen abgefangen. N12 akzeptiert es bewusst. Es fehlt aber ein Hinweis in Anwender- und Inbetriebnahmedoku | In der Inbetriebnahme (Firmware-README Abschnitt 5, Gehäuse-/Bedienhinweis) „12-V-PDO **≥ 3 A** erforderlich, 12 V ist bei PD 3.0 optional“ ergänzen. M1: Verhalten mit einer 12-V/2-A-Quelle einmal dokumentieren. CH224A-Datenblatt (Operating Current im Request) prüfen |
| F-24 | Info | ILIM 3,13 A (+ Toleranz) liegt über dem 3-A-PDO und über dem Nennstrom der USB-C-Buchse J260/C30167331 („Current Rating-Power 3 A“). Bei 3,0–3,4 A schützt nur die Quell-OCP. Das ist unkritisch, solange die Quelle eine OCP hat (PD-Pflicht) | Phase D: VBUS-/V12-Leiterbahnen und die Ferrite FB5 ∥ FB220 für ≥ 3,5 A auslegen und den Kupferquerschnitt in VV-06 nachweisen |
| F-25 | Minor (Doku) | Reste nach N12:<br>• `02_system_architecture.md` Z. 117 („Δ + Q_INH (Drain)“ bei `HTR_GATE`, laut Netzliste jetzt „=“ V4.2) und Z. 349 („`sheets/heater.tsx` (inkl. Q_INH)“)<br>• `enclosure/preview/rueckplatte.png` (versioniert) wurde nicht neu erzeugt. `enclosure/out/*.stl` ist unversioniert und muss vor dem Druck neu gebaut werden (Aufdruck 3 A)<br>• Arch. 3b rechnet den V8-Zweig mit 0,13 A, der Prüfer mit ≈ 0,215 A (F-03). Das ist ohne Einfluss auf das Urteil | Zeilen nachziehen, `enclosure/build.py` laufen lassen |
| F-26 | Info | **Kostenschätzung `parts_selection.md` §4.** Die Zeile „CSV wie geliefert … 16 Extended“ zählt noch C21 330 µF (Gruppe C11, C7471878). Im Schaltplan ist C21 aber seit `c17d557` 100 µF (C2836437, K7 umgesetzt). Tatsächlich bestückt werden 15 Extended-Typen mit 10-mΩ-R80 bzw. 14 mit 0 Ω, also ≈ 45/42 USD Rüstgebühr. Die Gruppen-IDs R24/C13 sind eindeutig. Die 58 Typen (34 basic / 8 pref / 16 ext) sind laut CSV richtig gezählt. −0,85 USD für 5× INA180A2 ist plausibel | Gruppe C11 als „entfällt (K7)“ markieren oder entfernen, Szenarien anpassen |
| F-27 | Info | `gpsdo_v5.ino` wurde von LF wieder auf CRLF umgestellt (wie `gpsdo_V4_2.ino`). Der Commit-Diff zeigt deshalb 3 624 Zeilen, inhaltlich sind es ≈ 200 (`git diff --ignore-cr-at-eol`). Im README §8 steht für V4.2 „28 588 B“, der Prüfer misst mit derselben Toolchain 28 822 B. Die V5-Zahl 29 236 B stimmt | Zeilenenden per `.gitattributes` festlegen. V4.2-Zahl im README korrigieren |

### Urteil M2/G2 nach Re-Test 2: **PASS mit Auflagen**

- Netzliste PASS, Regression PASS, Typecheck/Netlist-Check PASS, Firmware kompiliert.
- Die Heizsperre ist vollständig und ohne Reste entfernt. `HTR_GATE`, D4, A6 und +5V entsprechen wieder V4.2, `V12_OK` ist erhalten.
- Keine neuen Major-Befunde. F-21 ist auf Minor (bedingt) herabgestuft.
- F-22/F-23 sind Kommentar- bzw. Doku-Auflagen vor G3. Sie ändern keine Netze.

**TBD-VERIFY-Fertigungsblocker (aktualisiert):**
1. MV89A-Drehsinn/Pinlage (O2/N11) – `lib/mv89a_params.ts`, `lib/footprints/mv89a.tsx`
2. Footprints USB-C 6P / ESSOP-10 (CH224A) / QFN-10 (TPS25947) gegen Herstellerzeichnung – `cpwr_footprints.tsx`
3. QFN-10-Eckpads (L-Form) – `cpwr_footprints.tsx`
4. SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`, `ocxo.tsx`
5. CH224A: VHV an VBUS, CFG1 24 kΩ = 12 V (F-20). Neu dazu: Stromanforderung im Request (F-23, nicht blockierend) – `usbpd.tsx`
6. TPS25947 (`usbpd.tsx`):
   - UVLO-/OVLO-Schwelle und Hysterese
   - **ILIM-Formel und Toleranz (Untergrenze ≥ 2,7 A)**
   - **I_dVdt/G_dVdt für C265 = 3,3 nF (Rampe 10–20 ms)**
   - **Start-up-SOA/Thermal-Shutdown bei ≤ 0,25 J / 25 W Spitze (F-21)**
   - ITIMER sowie Fault-Verhalten der Variante A (latch/auto-retry)
   - Pin 4 FLT/PGTH
7. Ohne Marke, aber blockierend: MV89A-Gehäuse/GND und Abstandsnoppen (U14 darunter); EFC-Sweet-Spot und Uin-Eingangswiderstand (O3, F-07/F-08) vor Festlegung R103/R104

**Auflagen Phase D/G3:** F-05, F-06, F-14 (unverändert), F-24 (Strombelastbarkeit ≥ 3,5 A), F-22/F-23/F-25 (Kommentar/Doku).

**Offen, nicht blockierend:** F-07, F-08, F-11, F-18, F-20, F-26, F-27.

Reproduktion wie oben, Ausgaben in `check/ap27.tsx`.
- Firmware:
  `arduino-cli compile -b arduino:avr:nano:cpu=atmega328 --warnings all --build-property runtime.tools.ctags.path=<ctags>` (Scratchpad-Konfiguration `acli.yaml`).
- Zeitbereichsrechnung:
  - C12 = 330 µF, C8 = 162 µF, C5 = 155 µF.
  - `I(t) = ΣC·dV/dt + I_Last(V)`.
  - `E = ∫(12 V − V12)·I dt`.

---

## Re-Test 3 (Datenblattabgleich, Commit `e3fa199` gegen `aec349b`)

Prüfer: unabhängiger V&V (nicht Ersteller). Primärquellen: [CH224] `docs/datasheets/WCH_CH224_datasheet_V2.0.pdf`,
[TPS] `docs/datasheets/TI_TPS25947_datasheet.pdf` (SLVSFC9C). Text per `pdftotext -layout`, Zeichnungen
([TPS] S. 18 Abb. 6-36, S. 72/73 RPW0010A, [CH224] S. 17 §9.1) per `pdftoppm` gerendert und nachgemessen.

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | **PASS** (Exit 0) |
| `npx tsci check netlist index.tsx` | **PASS** (0 Errors, 0 Warnings) |
| Build `check/ap27.tsx` v5 / v42 | PASS (Exit 0) |
| v5-Diff `netlist_diff.py` + `intended_changes.json` (94 Einträge) | **PASS**: 0 unerklärte Abweichungen, 0 fehlerhafte/wirkungslose Einträge (Rohabweichungen 90, alle erklärt) |
| v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen (161 Netze, 476 Pins, 189 Bauteile) |
| Netze U260/U261 (Export) | VBUS = J260.3/4, U260.1/8, U261.5, D260, C260/C262/C263, R263/R265/R273; `EFUSE_ILM` = R268.1–U261.9; U261.3 (AUXOFF), U261.4 (FLT), U260.2/3/4/5/10 offen; R271 und `EFUSE_PGTH` vollständig entfernt |
| Pads im Circuit-JSON | U261: 14 Pads, Eckpads je 2 Rechtecke mit demselben Port; U260: 11 Pads – Lage = Footprint-Quelle |
| Pcbparts (live 2026-12-06) | C17513 0805W8F1001T5E 1k 1 % basic, 35,4 M Lager ✔; C3662799 TPS259470ARPWR extended, 7 627 Lager, Active ✔ |

### Datenblattabgleich der Behauptungen

| Behauptung | Quelle | Prüfergebnis |
|---|---|---|
| ILIM: R_ILM = 3334/I_LIM, Tol. −11/+9 % | [TPS] Gl. 7; Tab. 6.5: 1,65k → 1,800/2,028/2,200 A (−11,2/+8,5 %), 750 Ω → 3,960/4,452/4,840 A (−11,0/+8,7 %) | ✔ 1k → 3,33 A typ., 2,93–3,66 A inkl. 1 % R. Alte Annahme 7500/R war falsch (2,4k = 1,39 A < MV89A-Kaltstart) – **wesentliche, richtige Korrektur**. ROC 549–6650 Ω, UL 2367 ≥ 750 Ω ✔ |
| Pin 4 = FLT (Open-Drain, aktiv low), Pin 3 = AUXOFF, Variante A = Auto-Retry | [TPS] §4 Tab., Tab. 5-1, §6.6 t_RST 110 ms | ✔. R271 war funktionslos, Entfall korrekt. Offene FLT/AUXOFF sind zulässig (Testbedingung Tab. 6.5 „Open“; „do not leave floating“ gilt nur EN/UVLO, OVLO, ILM) |
| UVLO 1,20/1,09 V → 10,41 V ein / 9,46 V aus; OVLO 13,76 V | [TPS] Gl. 1/2, Tab. 6.5 | ✔ (nachgerechnet; mit Toleranzen 10,08–10,80 V ein, 13,32–14,29 V OVLO) |
| dVdt Gl. 4 C[pF] = 2000/SR → 3,3 nF ≈ 19,8 ms (11,5–54 ms) | [TPS] Gl. 4, I_dVdt 0,81/2,21/3,82 µA, Bsp. §8.2.2.3 (3300 pF ≙ 20 ms) | ✔. C1613 50 V ≥ V_IN + 5 V ✔ |
| ITIMER 10 nF → 8,4 ms | [TPS] Gl. 8, ΔV 1,286/1,51/1,741 V, I 1,2/1,8/2,5 µA | ✔ (5,1–14,5 ms) |
| ILIM beim Anlauf ohne ITIMER-Verzögerung | [TPS] §7.3.5.3 Note 3 (Abb. 7-10) | ✔ (Zitat „Note 3“ bezieht sich auf die Notes unter Abb. 7-10, nicht unter Gl. 7 – nur Zitierungenauigkeit) |
| Anlaufspitze 2,03–2,54 A | eigene Überschlagsrechnung | ✔ plausibel (ohmsches Modell 11,5 ms: 2,30 A am Rampenende; CC-Modell ≈ 2,5 A in Rampenmitte) |
| Thermik nach Abb. 6-36 / 6-42: ohmscher MV89A ok, CC-MV89A → TSD | [TPS] Abb. 6-36 (gelesen: ≈ 1 ms @ 20 W, ≈ 6 ms @ 10 W, ≈ 0,1 ms @ 90 W), Abb. 6-42 | CC-Fall ✔ (Spitze 20–28 W → TSD in ≈ 1 ms sicher). **Ohm-Fall nicht belastbar**, s. F-28 |
| CH224A ESSOP-10 Pinbelegung, CFG1 24k = 12 V, VHV/VBUS an VBUS | [CH224] Tab. 3-1, 4-1, 5-1, §6.1.1, 8.1.1 | ✔ alle Pins identisch. Widerspruch §7.1 („VBUS 3,8 V tolerant“) zu Tab. 8.1.1 (V_IOHV VBUS 32 V) und Tab. 4-1/§6.1.1 („shorted to VHV“): Lesart des Erstellers geteilt (F-31) |
| CFG2/3 offen → I²C aktiv – Kollision mit Einzelwiderstand? | [CH224] §5.2.1, §5.2.3, §6.1.1 | **Keine Kollision.** §5.2.3: „When the chip is configured as a single resistor, the I²C configuration function is automatically enabled.“ Maßgeblicher Modus ist der Einzelwiderstand (CFG1 24k → 12 V); I²C ist nur zusätzlich verfügbar und bleibt ohne Busmaster wirkungslos (interne Pull-ups 7–15 kΩ, Register 0x0A ist nur schreibbar). Restrisiko nur im Fehlerfall, s. F-30 |
| Footprint QFN-10 RPW | [TPS] S. 73 Example Board Layout | ✔ nachgemessen (≈ 189 px/mm): Seitenpads 0,6 × 0,25 bei x ±0,9 / y ±0,225; IN/OUT 0,3 × 2,4 bei x ∓0,25; Eckpads waagerecht 0,6 × 0,3 Mitte (±0,9; ±0,70), senkrecht 0,25 × 0,65 bei x ±0,725, y 0,55…1,20 (Maß 4X (0,65), 4X (0,475), (1,45), (1,8), (2,4)). Pin 1 oben links, 1–4 links abwärts, 7–10 rechts aufwärts, 5 links/6 rechts ✔. Kein EP ✔. Pad-Abstände überall 0,20 mm |
| Footprint ESSOP-10 | [CH224] §9.1 | ✔ Raster 1,00, Spannweite 6,0, Fuß 0,5, Pin 0,43 → Pad 0,6 × 1,4 bei ±2,8 (2,1…3,5) deckt Fuß 2,5…3,0 inkl. ±0,2 mm. Pinfolge gegen Uhrzeigersinn, Pin 1 an Pin-1-Marke ✔. EPAD in §9.1 nur gestrichelt, **Zeichnung nicht maßstäblich** (Körper 3,9 × 5,0 mm erscheint fast quadratisch) → jede Abschätzung aus der Zeichnung ist wertlos; EasyEDA 3,3 × 2,1 mm bleibt TBD (F-32) |
| NEO-M8N ELT0068, O13 | Netzliste: PPS → J6.5, R85→D8 (ICP), U13.14 (SIG_IN), R240→ACT244, Q240 | Bewertung plausibel: ACT244 V_IH 2,0 V ✔, Q240 (V_th ≤ 1,45 V) ✔, D8 V_IH 3,0 V bei 5 V knapp (NEO V_OH min ≈ VCC − 0,4 V) wie V4.2 ✔. NEO_TX geht nur an J6/J7 (nicht an den Nano) ✔. I²C 5-V-Pull-ups gegen 3,3-V-DDC = F-11 bleibt offen ✔ |

### Befundliste Re-Test 3

| ID | Schwere | Befund | Empfehlung |
|---|---|---|---|
| F-28 | **Major** (Fertigungsblocker, ersetzt F-21) | **Thermische Anlaufreserve auch mit ohmschem MV89A nicht belastbar.** Die eigene Abschätzung in `usbpd.tsx` ergibt ΔT_j ≈ 114–123 K gegen 129 K (T_SD 154 °C − 25 °C). Das sind nur 6–15 K Reserve, und zwar aus einer **typischen** Kurve (Abb. 6-36), gemessen auf TI-Board bei vermutlich 25 °C. Das Projekt hat 2 Lagen und T_A bis 35 °C (N5) → Reserve ≈ 0. Zusätzlich: unterhalb V_OUT = 1,9 V faltet die Strombegrenzung zurück (Foldback, Wert nicht spezifiziert, [TPS] §7.3.5.3 Note 2) – eine Last, die schon bei < 2 V nennenswert Strom zieht, kann den Anlauf blockieren. Eine I(U)-Messung des MV89A kann das Risiko nicht ausräumen, nur bestätigen. | MV89A **unabhängig vom Messergebnis** erst nach Anlaufende zuschalten (Lösungsvorschlag unten). Dann sinkt die Anlaufleistung in U261 auf ≈ 0,4–0,6 A Last (Spitze ≈ 7 W zu Rampenbeginn, ≈ 50–70 mJ) – deutlich unter Abb. 6-42 (9 W/129 mJ). I(U)-Messung bleibt als Inbetriebnahmeprüfung sinnvoll |
| F-29 | Minor | **AUXOFF als Freigabe** (Vorschlag in `usbpd.tsx`/Arch. 3b): AUXOFF ist laut [TPS] Tab. 5-1 ein **Ausgang** (Open-Drain, high = Eingang gültig und Inrush beendet, §7.3.10) – als Freigabesignal grundsätzlich richtig. Aber: (a) Pull-up nur an ≤ 5 V (ROC, abs. max 6,5 V), nicht direkt an V12; (b) AUXOFF bleibt bei Übertemperatur, Überstrom und Auto-Retry **high** (Tab. 7-4: nur UVLO/UVP/OVLO/Verpolung setzen es zurück) → nach einem TSD-Retry würde der MV89A-Schalter nicht neu sequenziert; (c) ohne Versorgung kein aktiver Pull-down. AUXOFF allein ist daher nicht ausreichend | Freigabeknoten zusätzlich über eine Diode an V12 entladen (s. Vorschlag), damit jeder V12-Einbruch die Sequenz zurücksetzt |
| F-30 | Info (ergänzt F-20) | Einzelfehler **R262 kurzgeschlossen** (CFG1 = 0 V) bei offenen CFG2/3 (interne Pull-ups = 1/1) entspricht im I/O-Pegelmodus Tab. 5-2 „0 1 1“ = **20 V**. Ob der Chip den Kurzschluss als Widerstand oder als Pegel interpretiert, ist im Datenblatt nicht beschrieben. Folge wie F-20: OVLO schützt V12, SMBJ15A wird überlastet | Bei Erstinbetriebnahme VBUS vor dem Zuschalten messen (ist Teil von M1). Optional bei WCH erfragen, ob CFG2 an GND im Einzelwiderstandsmodus zulässig ist (dann ergäbe ein CFG1-Kurzschluss „0 0 1“ = 12 V) |
| F-31 | Info | [CH224] §7.1 nennt „VBUS of CH224A has 3.8 V tolerant voltage“, Tab. 8.1.1 dagegen 32 V für VBUS, und Tab. 4-1/§6.1.1/§7.2.1 verlangen VBUS = VHV. Lesart des Erstellers (Kopierfehler in §7.1) ist plausibel, aber nicht bewiesen | Bei Erstmuster VBUS-Pin mit 12 V prüfen bzw. WCH-Bestätigung einholen; kein Schaltungsänderungsbedarf |
| F-32 | Info | ESSOP-10-EPAD weiter ohne Herstellermaß (Zeichnung nicht maßstäblich). Risiko gering: CH224A ≤ 144 mW (12 V · 12 mA), Abstand EPAD–Signalpad 1,05 mm | TBD bleibt; bei Bestellung EasyEDA-/LCSC-Footprint und Bauteil vergleichen |
| F-33 | Info | Nach einem OVLO-Ereignis startet der 470x **ohne dVdt** strombegrenzt ([TPS] §7.3.3). Mit 0,65 mF und voller Last liegt die Verlustleistung zu Beginn bei ≈ 12 V · 3,3 A ≈ 40 W → TSD nach < 1 ms, danach Auto-Retry (110 ms) mit normalem Anlauf. Unschädlich, aber ein OVLO-Ereignis erzeugt einen Retry-Zyklus | Mit der MV89A-Zuschaltung (F-28) entschärft; in Inbetriebnahme-Doku erwähnen |
| F-34 | Minor (Doku) | Reste: `docs/04_v5_integration.md` Z. 16 („≤ 0,6 A → ≤ 2,53 A“), `intended_changes.json` CHG-PWR-31 („≈ 10–20 ms“) sind nicht auf 19,8 ms (11,5–54 ms) / 2,03–2,54 A nachgezogen. Zitat „§7.3.5.3 Note 3“ meint die Notes unter Abb. 7-10 | Text nachziehen |

### Lösungsvorschlag F-28/F-29 (nicht umgesetzt): MV89A verzögert über P-FET zuschalten

Prinzip: P-FET als High-Side-Schalter zwischen V12 und R80 (Shunt-/0-Ω-Platz, vor OCXO_FILT/FB5/FB220). Damit liegen
auch C34 (100 µF) und C220 (10 µF) hinter dem Schalter, die eFuse sieht beim Anlauf nur ≈ 0,22 mF + Logik + Heizung.

```
V12 ──┬──────────── S  Q_P AO3401A  D ──── R80 ── OCXO_FILT ── FB ── VCC_OCXO (MV89A)
      │            G│
      R_GS 47k      ├── C_GS 100 nF nach S (Gate-Rampe ≈ 2 ms)
      │             │
      └─────────────┴── R_G 47k ── D  Q_N AO3400A  S ── GND        (V_GS(Q_P) ≈ −6 V, AO3401A max ±12 V)
                                     G
                                     │
V12 ── R_a 100k ──┬── OCXO_EN ───────┘
                  ├── R_b 47k ── GND           (OCXO_EN max ≈ 3,8 V ≤ 5 V ROC AUXOFF)
                  ├── C_d 1 µF ── GND          (τ ≈ 32 ms, Freigabe ≈ 15–25 ms nach AUXOFF-high)
                  ├── U261.3 AUXOFF            (Open-Drain, hält OCXO_EN low bis Inrush fertig)
                  └── D_r 1N4148W ─► V12       (Anode OCXO_EN, Kathode V12: entlädt C_d bei jedem V12-Einbruch → F-29)
```

Grobe Bewertung: Zuschaltstrom ≈ 110 µF · 12 V / 2 ms ≈ 0,66 A + MV89A 1,5 A + Rest 0,45 A ≈ 2,6 A (< I_LIM min 2,93 A,
zusätzlich durch ITIMER-Blankzeit ≥ 5,1 ms und 2 × I_LIM gedeckt). Verlust in Q_P während der 2-ms-Rampe ≲ 30 mJ
(Ø ≈ 6 V · 2,2 A) → **SOA-Kurve AO3401A (10-ms-/1-ms-Linie bei 6–12 V) vor Übernahme prüfen**; Dauerverlust
1,5 A² · 60 mΩ ≈ 0,14 W (Kaltstart), stationär < 10 mW. Alternativ ohne AUXOFF nur RC an V12 mit τ ≥ 150 ms (dann
streut die Freigabe mit V_th(Q_N)) – AUXOFF + RC + Diode ist robuster. Firmware-Freigabe über den Nano wird nicht
empfohlen (Nano-Reset/Bootloader-Zeit, kein Schutz bei Retry).

Teileliste (grob, alle Typen außer AO3401A schon in der BOM): Q_P AO3401A C15127 (basic, 1,33 M Lager);
Q_N AO3400A C20917 (basic, vorhanden); R_GS/R_G/R_b 3 × 47k 0805 (basic, LCSC-Nr. noch wählen); R_a 100k C149504;
C_GS 100 nF C49678; C_d 1 µF C28323; D_r 1N4148W (K8-Typ der BOM). Summe ≈ 8 Bauteile, 0 neue Extended-Typen.
Nicht empfohlen: AO4407A C16072 (NRND, 259 Stück). Folgearbeiten: 2 neue Netze (`OCXO_EN`, Gate), Einträge in
`intended_changes.json`, U261.3 aus `noConnect` entfernen, Rechnung in `usbpd.tsx` mit MV89A-los-Anlauf neu.

### Urteil M2/G2 nach Re-Test 3: **PASS mit Auflagen** (Fertigungsfreigabe weiter blockiert)

- Netzliste PASS, Regression PASS, Typecheck/Netlist-Check PASS.
- Datenblattabgleich: alle geprüften Formeln, Schwellen, Pinbelegungen und beide Footprints **bestätigt**. Der ILIM-Fehler
  (2,4k = 1,39 A) war fertigungskritisch und ist richtig behoben.
- Neuer Major-Befund F-28 (Anlaufthermik, ersetzt F-21): Er verhindert G2 nicht, weil er eine bekannte, lokal begrenzte
  Schaltungsergänzung im Paket C-PWR betrifft, ist aber **Fertigungsblocker**.

**Fertigungsblocker (aktualisiert):**
1. MV89A-Drehsinn/Pinlage (O2/N11) – `lib/mv89a_params.ts`, `lib/footprints/mv89a.tsx`
2. **F-28: MV89A-Zuschaltung nach eFuse-Anlauf** (P-FET + AUXOFF/RC/Diode, s. o.) umsetzen und nachrechnen; danach Inbetriebnahmemessung V12/I_IN/T_case U261
3. Footprints USB-C 6P (kein Datenblatt) und SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`
4. Ohne Marke, aber blockierend: MV89A-Gehäuse/GND und Abstandsnoppen (U14 darunter); EFC-Sweet-Spot und Uin-Eingangswiderstand (O3, F-07/F-08) vor Festlegung R103/R104

**Erledigt durch Re-Test 3:** ehemalige Blocker 2 teilweise (ESSOP-10, QFN-10 inkl. L-Eckpads), 3 (QFN-Eckpads), 5 (CH224A-Beschaltung, CFG1 24k = 12 V), 6 (TPS25947: UVLO/OVLO, ILIM-Formel/Toleranz, I_dVdt, ITIMER, Auto-Retry, Pin 4 FLT). F-21 geht in F-28 auf.

**Auflagen Phase D/G3:** F-05, F-06, F-14, F-24 (I_LIM max jetzt 3,66 A: VBUS/V12-Kupfer und FB5 ∥ FB220 für ≥ 3,7 A), F-22/F-23/F-25, F-29, F-34.

**Offen, nicht blockierend:** F-07, F-08, F-11, F-18, F-20, F-26, F-27, F-30, F-31, F-32 (EPAD-Maß), F-33.

Reproduktion wie oben (`check/ap27.tsx`, `netlist_diff.py`); Zeichnungen: `pdftoppm -f 72 -l 73 -r 160 -png docs/datasheets/TI_TPS25947_datasheet.pdf`, `pdftoppm -f 17 -l 17 -r 200 -png docs/datasheets/WCH_CH224_datasheet_V2.0.pdf`.

## Re-Test 4 (F-28-Umsetzung, Commit `4b7a266` gegen `c777e83`)

Prüfer: unabhängiger V&V (nicht Ersteller). Geprüft: `sheets/usbpd.tsx` Block „MV89A-ZUSCHALTUNG“ (Q280/Q281, R280–R283,
C280–C282, D280/D281), `sheets/ocxo.tsx` (R80/TP220 an `OCXO_SW`), `power.tsx`, `lib/config.ts`, `intended_changes.json`
(CHG-RF-07, CHG-PWR-31, CHG-PWR-40…50), Doku 02/04, BOM. Primärquelle [TPS] §6.1/6.3 (AUXOFF −0,3…6,5 V abs., ≤ 5 V ROC),
§6.5 (V_PGD, I_PGLKG ≤ 3 µA), §7.3.10/Tab. 7-4, Abb. 6-36/6-42. Bauteildaten Pcbparts (live 2026-12-06).
Eigene Rechnungen: Zeitbereichsmodell eFuse-Rampe mit Z_th(t) = 129 K/P(t) aus Abb. 6-36 und Überlagerung; RC-/Schwellen-
Zeitablauf OCXO_EN und Q280-Gate.

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | **PASS** (Exit 0) |
| `npx tsci check netlist index.tsx` | **PASS** (0 Errors, 0 Warnings) |
| Build `check/ap27.tsx` v5 / v42 | PASS (Exit 0) |
| v5-Diff `netlist_diff.py` + `intended_changes.json` (105 Einträge) | **PASS**: 0 unerklärte Abweichungen, 0 fehlerhafte/wirkungslose Einträge (Rohabweichungen 100) |
| v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen (161 Netze, 476 Pins, 189 Bauteile) |
| Pcbparts | C469397 AO4407C: extended, **Active**, 46 578 Lager, −30 V, V_GS ±25 V, 11,5 mΩ @ −10 V, V_GS(th) 2,3 V (typ.), C_iss 2,05 nF, Q_g 40 nC, P_D 3,1 W; Pinout 1–3 S, 4 G, 5–8 D ✔. C20917 AO3400A basic, G/S/D = 1/2/3 ✔, V_GS ±12 V. C7502705 BAT54W (SOD-123, preferred) und C81598 1N4148W: Pin 1 = K, Pin 2 = A ✔ |

### Netze im Export (`circuit_to_netlist.mjs`, v5)

| Netz | Pins | Bewertung |
|---|---|---|
| `V12` (Auszug) | Q280.1/2/3 (S), R280.1, C280.1, R282.1, D280.1 (K), U261.6 | ✔ Source an V12 |
| `OCXO_SW` | Q280.5–8 (D), C281.1, R80.1, TP220.1 | ✔ Drain → R80; `VCC_OCXO` = C33, C34, C220, FB5.2, FB220.2, U200.1 – keine direkte V12-Verbindung mehr |
| `OCXO_SW_G` | Q280.4 (G), R280.2, C280.2, C281.2, R281.1, D281.1 (K) | ✔ |
| `OCXO_GDRV` | Q281.3 (D), R281.2 | ✔ |
| `OCXO_EN` | Q281.1 (G), R282.2, R283.1, C282.1, D280.2 (A), U261.3 (AUXOFF) | ✔ Wired-AND |
| `GND` (Auszug) | Q281.2 (S), D281.2 (A), R283.2, C282.2 | ✔ |

Pads im Circuit-JSON: Q280 Pin 1–4 links von oben nach unten, 5–8 rechts von unten nach oben (gegen Uhrzeigersinn) ✔;
Q281 G/S auf einer Seite, D gegenüber ✔; D280/D281 Pin 1 = K ✔. Body-Diode Q280 (Anode Drain, Kathode Source) sperrt
V12 → OCXO_SW im Aus-Zustand ✔. Kapazität an V12 aus dem Export: 224,9 µF inkl. C280 (C280 liegt nach Gate, nicht GND),
also ≈ 220 µF – C15 ist 10 nF, nicht „1 µF“ wie im Kommentar (vernachlässigbar, F-38).

### Schaltungslogik (Punkt 1)

- **Gate nur bei leitendem Q281 heruntergezogen:** Ja. Pfade vom Gate nach GND: R281 → Q281 (nur bei OCXO_EN > V_th),
  D281 (gesperrt, solange Gate ≥ 0 V), C281 → OCXO_SW (nur kapazitiv). Leckpfade: I_DSS Q281 ≤ 1 µA (25 °C) bzw.
  wenige µA heiß und I_R D281 ≤ 25 nA … wenige µA heiß → |V_GS| ≤ 0,1–0,5 V über R280, unter |V_GS(th)|.
- **D281 richtig herum:** Kathode am Gate, Anode an GND. Im Normalbetrieb liegt das Gate bei V12 (aus) bzw. ≈ 0,4 · V12
  (ein) → D281 sperrt mit 5–12 V, **kein Pfad**. Sie leitet nur, wenn V12 unter |V_GS| − V_F fällt, d. h. bei einem
  Einbruch unter ≈ 6–7 V: Dann würde C280 das Gate unter GND ziehen, D281 klemmt auf −0,6 V, C280 entlädt sich mit V12.
  Bei vollständigem Einbruch (V12 → 0) bleibt |V_GS| ≤ 0,6 V → Q280 sicher aus. Bei Teil-Einbruch nicht → F-35.
- **C280 während der eFuse-Rampe:** Drain liegt (MV89A-Last) auf 0 V, C281 koppelt das Gate nach unten, C280 nach oben;
  Teiler C281/(C280 + C281) = 47 n/4,75 µ → |V_GS| ≤ 12,6 V · 0,0109 = 0,14 V (Toleranzecken 0,15 V), unabhängig von der
  Anstiegsgeschwindigkeit, also auch beim dVdt-losen OVLO-Neustart (F-33). C280 steht dabei ohne DC-Vorspannung (kein
  Kapazitätsverlust). Ohne C280 ergäbe R280 · C281 · dV/dt = 100k · 47n · 1,04 V/ms = 4,9 V → C280 ist notwendig ✔.
- **Q281/AUXOFF:** V_GS(Q281) ≤ 4,03 V (12,6 V) bzw. 4,57 V an der OVLO-Obergrenze 14,29 V; mit BAT54W-Sperrstrom heiß
  (≈ 5–10 µA über 32 kΩ) ≤ ≈ 4,4 V bzw. 4,9 V → ≤ 5 V ROC, ≤ 6,5 V abs. ✔ (Rand bei OVLO, F-38). Senkenstrom AUXOFF
  12,6 V/100k = 126 µA (+ Sperrstrom D280) – [TPS] gibt V_PGD für VIN > UVP nur als 0 V typ., Testbedingung 242 µA für
  VIN < UVP; 126 µA liegen darunter ✔. Q281-Endwert bei 11,4 V und 3 µA AUXOFF-Leck: 3,55 V ≫ V_th max 1,45 V ✔.
- **V_GS(Q280)** = −V12 · 100k/168k = −6,8 … −7,5 V (−8,5 V an OVLO) < ±25 V ✔.

### Zeitablauf (Punkt 2, eigene Rechnung)

- Normalanlauf: AUXOFF high erst nach „full overdrive“ ([TPS] §7.3.10) → Q281 nach −τ·ln(1 − V_th/3,84 V) =
  48 ms (V_th 0,65 V, τ 260 ms inkl. DC-Bias C282) … 167 ms (1,45 V, 352 ms); Q280-Gate τ_on 173–211 ms bis
  |V_GS(th)| 1,0/1,5/3,0 V: 25–34 / 39–53 / 88–123 ms; Miller-Rampe 3,5–7,6 ms. Zuschaltung 0,08–0,3 s nach Rampenende ✔.
- Ohne AUXOFF (Neustart nach TSD-/Überstrom-Retry, AUXOFF bleibt high, Tab. 7-4): ungünstig gerechnet mit τ 230 ms
  (C282 −10 % und DC-Bias), Q281-Wirkschwelle 0,45 V, Restspannung 0,15 V, |V_GS(th)| 1,0 V: Q281 leitet bei der
  54-ms-Rampe schon 6 ms **vor** Rampenende, der MV89A-Strom beginnt aber erst ≥ 19 ms nach Rampenende (11,5 ms: ≥ 39 ms).
  Ersteller: ≥ 38 ms (mit |V_GS(th)| ≥ 1,5 V). Ergebnis gleichwertig: der MV89A liegt nie in der Rampe ✔.
- t_RST 110 ms: V12 fällt mit Heizung (45 Ω) aus 0,22 mF in ≈ 50 ms auf < 0,2 V; C282 über D280 auf 0,1–0,15 V, C280 über
  D281 → Rücksetzen innerhalb t_RST ✔.
- 5-V-Quelle / 9-V-PDO: UVLO (≥ 10,08 V) hält U261 aus, V12 = 0, OCXO_EN = 0, Q280 aus ✔. Langsames Netzteil: eFuse startet
  erst ab UVLO; Hiccup nur, wenn das Netzteil beim 2,5-A-Zuschaltereignis unter 9,17–9,85 V einbricht (F-38).
- OVLO: AUXOFF low, U261 aus. Hält OVLO länger als einige ms, fällt V12 vollständig → sauberer Neustart (F-33 entschärft:
  ohne dVdt nur 0,22 mF statt 0,65 mF + MV89A). Kurze Spitze → Teil-Einbruch → F-35.

### Zuschaltstrom, SOA, Us-Budget (Punkt 3)

- Miller-Rampe nachgerechnet: I_G = (V12 − |V_pl|)/68k − |V_pl|/100k = 81 / 115 / 143 µA; C281 47 nF ±10 % →
  1,57 / 2,44 / 3,39 V/ms ✔. C281 (X7R 50 V 0805) sieht zu Rampenbeginn ≈ 9–10 V → DC-Bias −5…−10 % → bis ≈ 3,7 V/ms.
  Ladestrom C34 + C220 + C33 (130 µF mit Elko +20 %) ≤ 0,48 A; I_eFuse ≤ 1,5 + 0,48 + 0,455 ≈ **2,44–2,5 A** <
  I_LIM min 2,93 A (Reserve ≥ 0,43 A / 15 %) < 3-A-PDO ✔. Kein ITIMER-Ablauf.
- Q280: P_Spitze 12,6 V · 1,94 A ≈ 24 W, E 41–71 mJ (Konstantstrom-MV89A, 3,5–7,6 ms) ✔ wie Ersteller. Mit typischem
  SO-8-Z_th(5–10 ms) ≈ 3–4 K/W → ΔT_j ≈ 35–50 K – plausibel, aber **SOA nicht belegt** (Datenblatt fehlt, F-36).
- Us-Budget: 0,15 V + Q280 (≈ 20–26 mΩ Annahme bei −6,8 V) ≈ 0,19 V bei 1,5 A, stationär ≈ 0,05 V – plausibel,
  R_DS(on) bei −6,8 V unbelegt (F-36). AO3401A-Verwerfung nachvollziehbar.
- **Ersatz durch Basic/Preferred?** Pcbparts-Suche P-Kanal, V_DS ≥ 20 V, no_fee: nur SOT-23 (15 Typen), bester HL3415A
  (20 V, 31 mΩ @ −4,5 V typ.), MDD2301 (20 V, 33 mΩ), AO3401A/HL3401 (30 V, ≈ 45–60 mΩ). **Kein Basic/Preferred-P-FET in
  SOIC-8/DFN mit ≤ 30 mΩ.** SOT-23 scheitert an SOA (24 W Spitze) und Wärmepfad. AO4407C (ein Extended-Typ) bleibt richtig.

### eFuse-Anlauf ohne MV89A (Punkt 4, eigene Rechnung)

Modell: 221 µF (bzw. 261 µF mit Elko +20 %) an 12 V, 162 µF bis 10 V, 155 µF bis 6,8 V, Heizung 0,265 A · V/12 V,
Logik 0,19 A ab 6,5 V. Gegenprobe Abb. 6-42 (470 µF, 5 Ω, 19,8 ms): **9,0 W, 129 mJ, ΔT_j 120 K** – Modell reproduziert
den Datenblattfall.

| t_Rampe | I_Spitze | E | P_Spitze | ΔT_j | Ersteller |
|---|---|---|---|---|---|
| 11,5 ms | 0,90–0,94 A | 45–48 mJ | 6,7–7,2 W | 64–68 K | 0,93 A / 48 mJ / 7,2 W / 73 K |
| 19,8 ms | 0,67–0,69 A | 52–55 mJ | 3,9–4,2 W | 46–49 K | 0,70 A / 62 mJ / 5,2 W / 61 K |
| 54 ms | 0,50–0,51 A | 78–81 mJ | 2,5 W | 32–33 K | 0,50 A / 119 mJ / 3,3 W / 48 K |

Ströme stimmen überein, Energie/ΔT_j des Erstellers sind konservativer (Logiklast ab 0 V). Reserve zu T_SD ≥ 56 K
(25 °C) bzw. ≥ 46 K (35 °C) ✔ – **F-28 thermisch erledigt.**

### Befundliste Re-Test 4

| ID | Schwere | Befund | Empfehlung |
|---|---|---|---|
| F-35 | Minor | **Teil-Einbruch von V12 setzt Q280 nicht zurück.** D281 wirkt erst bei V12 < ≈ 6–7 V. Bricht VBUS kurz unter UVLO ein (9,17–9,85 V) oder erzeugt eine kurze OVLO-Spitze einen Aus-Impuls, geht AUXOFF low und Q281 aus – Q280 bleibt aber über C280 (τ = R280 · C280 = 0,47 s) eingeschaltet, solange V12 nicht unter ≈ 6 V fällt. Der folgende eFuse-Neustart (bei OVLO ohne dVdt) läuft dann **mit angeschlossenem MV89A** ab, d. h. für diesen einen Anlauf gilt der Altzustand F-28 (bei Start aus 3–6 V bis ≈ 20 W). Folge: höchstens TSD → Auto-Retry 110 ms → V12 fällt vollständig → saubere Sequenz. Selbstheilend, keine Schädigung (TSD schützt), aber der Kommentar „Abschalten von OCXO_EN … nur zusammen mit dem Ausfall von V12“ trifft für Teil-Einbrüche nicht zu | Kommentar in `usbpd.tsx` korrigieren; Inbetriebnahmetest VBUS-Einbruch 12 → 9 V für 5/20/50 ms (V12, OCXO_SW, FLT/Retry am Oszilloskop). Optional Phase D, nur bei auffälligem Messergebnis: aktive Gate-Rückführung von Q280 bei OCXO_EN low (eigene Schaltungsergänzung, dann mit Kopplungs- und Miller-Rechnung neu nachweisen) |
| F-36 | Minor (Restnachweis, vor Bestellung) | **AO4407C ohne Datenblatt.** Proxy blockiert LCSC/AOS/pcbparts (auch für den Prüfer, 403). Belegt sind nur LCSC-Parameter (11,5 mΩ @ −10 V, V_GS(th) 2,3 V typ., ±25 V, 3,1 W) und Pinout. Unbelegt: SOA (24 W / ≤ 8 ms bei 12 V), Z_th, R_DS(on) bei −6,8 V, V_GS(th)-Spanne. Der Zeitablauf ist für |V_GS(th)| 1,0–3,0 V robust (s. o.) | Datenblatt `docs/datasheets/AOS_AO4407C_datasheet.pdf` ablegen, SOA-10-ms-Linie bei 12 V ≥ 2 A, R_DS(on) @ −6 V und V_GS(th) min/max gegen die Kommentarannahmen prüfen; TBD-VERIFY bleibt bis dahin |
| F-37 | Minor (Phase D) | **Footprint `soic8` (tscircuit-Standard) zu kurz:** Pads 1,0 × 0,6 mm bei x = ±2,15 mm → Außenkante 2,65 mm; Anschlussspitzen SOIC-8 bei ±2,9–3,1 mm (E 6,0 mm) → kein Zehen-Lötmeniskus, Bein steht über. EasyEDA-Land-Pattern C469397: 0,63 × 1,865 mm bei ±2,68 mm. Für Q280 (Strom- und Wärmepfad über die Drain-/Source-Beine) relevanter als für U5/U16 (gleicher Footprint, AP-15 „SOIC-Padlänge“) | In Phase D für Q280 (und sinnvollerweise U5/U16) IPC-/EasyEDA-Land-Pattern verwenden; Drain-/Source-Pads in Kupferflächen ≥ 2 cm² (wie Layout-Vorgabe) |
| F-38 | Info | Nebenpunkte: (a) C15 ist 10 nF, nicht „1 µF“ (usbpd.tsx/power.tsx-Kommentar, 220 statt 221 µF, ohne Auswirkung); (b) C281-DC-Bias → Zuschaltspitze bis ≈ 2,5 A statt 2,46 A, Reserve 15 %; (c) OCXO_EN an der OVLO-Obergrenze mit heißem BAT54W-Sperrstrom ≈ 4,9 V – unter 5 V ROC, aber ohne Reserve; (d) Netzteil mit hoher Quellimpedanz kann beim Zuschalten (≈ 2,5 A) unter UVLO fallen → Hiccup-Zyklus ≈ 0,3–0,5 s statt Betrieb (Diagnosehinweis für Inbetriebnahme/Handbuch); (e) Zitat „§7.3.5.3, Note 3“ (usbpd.tsx Z. 162) unverändert, gemeint sind die Notes unter Abb. 7-10 | (a)/(e) bei nächster Doku-Runde nachziehen; (c) optional R283 47k → 43k (OCXO_EN ≤ 3,79 V bei 12,6 V, ≤ 4,6 V an OVLO inkl. Leckstrom; Q281 bei 11,4 V weiterhin ≥ 3,3 V; Verzögerungen dann neu rechnen); (d) in Inbetriebnahme-Doku |

### Status der Vorbefunde

| ID | Status nach Re-Test 4 |
|---|---|
| F-28 | **Erledigt (Schaltung + Rechnung).** MV89A, C34 und C220 liegen hinter Q280; eFuse-Anlauf 0,50–0,94 A, ΔT_j ≤ 73 K (eigene Rechnung ≤ 68 K), Zuschaltung danach ≤ 2,5 A < I_LIM min. Restnachweis Q280-Datenblatt → F-36; Teil-Einbruch → F-35 |
| F-29 | **Erledigt.** AUXOFF nur an ≤ 4,03 V (Teiler aus V12), Rücksetzen über D280 BAT54W bei jedem V12-Einbruch; ohne AUXOFF (Retry) liegt der MV89A trotzdem ≥ 19 ms nach Rampenende an |
| F-33 | **Entschärft**, bleibt Info: OVLO-Neustart ohne dVdt lädt nur noch ≈ 0,22 mF; Sonderfall kurze OVLO-Spitze → F-35 |
| F-34 | **Erledigt** (`04_v5_integration.md`, CHG-PWR-31 nachgezogen); Restzitat „Note 3“ → F-38 (e) |

### Urteil M2/G2 nach Re-Test 4: **PASS mit Auflagen** (Fertigungsfreigabe weiter blockiert)

- Netzliste PASS (0 unerklärt), Regression v42 PASS, Typecheck/Netlist-Check PASS. Schaltungslogik und Polaritäten im
  Export korrekt; Zeitablauf, Zuschaltstrom und eFuse-Thermik unabhängig nachgerechnet und bestätigt.
- Der Fertigungsblocker F-28 ist in der Schaltung behoben. Verbleibend ist ein Datenblattnachweis für Q280 (F-36, klein,
  vor Bestellung) und ein Inbetriebnahmetest für Teil-Einbrüche (F-35, selbstheilend).

**Fertigungsblocker (aktualisiert):**
1. MV89A-Drehsinn/Pinlage (O2/N11) – `lib/mv89a_params.ts`, `lib/footprints/mv89a.tsx`
2. **F-36: AO4407C-Datenblatt ablegen, SOA/R_DS(on)/V_GS(th) bestätigen** (ersetzt Blocker F-28); danach Inbetriebnahmemessung
   V12/OCXO_SW/I_IN/T_case U261 und Q280 inkl. VBUS-Einbruchtest (F-35)
3. Footprints USB-C 6P (kein Datenblatt) und SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`
4. Ohne Marke, aber blockierend: MV89A-Gehäuse/GND und Abstandsnoppen (U14 darunter); EFC-Sweet-Spot und Uin-Eingangswiderstand (O3, F-07/F-08) vor Festlegung R103/R104

**Erledigt durch Re-Test 4:** F-28 (Schaltung), F-29, F-34.

**Auflagen Phase D/G3:** F-05, F-06, F-14, F-24 (I_LIM max 3,66 A: VBUS/V12/OCXO_SW-Kupfer und FB5 ∥ FB220 für ≥ 3,7 A), F-22/F-23/F-25, F-35, F-37.

**Offen, nicht blockierend:** F-07, F-08, F-11, F-18, F-20, F-26, F-27, F-30, F-31, F-32 (EPAD-Maß), F-33, F-38.

Reproduktion wie oben (`check/ap27.tsx`, `circuit_to_netlist.mjs`, `netlist_diff.py`); Rechenskripte des Prüfers
(eFuse-Rampe mit Abb.-6-36-Z_th, OCXO_EN-Zeitablauf) liegen nur im Scratchpad und sind oben mit Ergebnissen dokumentiert.

---

## Re-Test 5 (Paket C-5, Commit `f5b914b` gegen `d26f6df`)

Prüfer: unabhängiger V&V (nicht Ersteller). Geprüft: `lib/footprints/neo_elt0068.tsx`, `lib/footprints/soic8_ipc.tsx`,
`sheets/controller.tsx` (J6 v5, Q250/Q251, R250–R253, C250), `usbpd.tsx` (Q280-Nachweis, R283), `dac.tsx`/`heater.tsx`
(U16/U5), `panel_io.tsx` (J205), `enclosure/params.py`, Doku 02/03/04, BOM, `intended_changes.json` (122 Einträge).
Primärquellen: [ELT] `Eltehs_ELT0068_NEO-M8N.pdf` (mit 300 dpi gerendert, Zeichnung pixelvermessen), [AO]
`AOS_AO4407C_datasheet.pdf` (Abb. 9/10/11 gerendert, Kurven pixelgenau ausgelesen), [TPS]. Pcbparts live 2026-12-06:
C541855 (EasyEDA-Footprint), C7420339 (Pinout/Footprint).

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | **PASS** (Exit 0) |
| `npx tsci check netlist index.tsx` | **PASS** (0 Errors, 0 Warnings) |
| Build `check/ap27.tsx` v5 / v42 | PASS (Exit 0) |
| v5-Diff `netlist_diff.py` + `intended_changes.json` (122 Einträge) | **PASS**: 0 unerklärt, 0 fehlerhafte/wirkungslose Einträge (Rohabweichungen 114); 213 Netze, 681 Pins, 252 Bauteile |
| v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen (163 Netze/478 Pins Ziel, 189 Bauteile; nur `U8/U9.pin2_internal_1` NC wie bisher) |
| `enclosure/check_enclosure.py` (Kopie im Scratchpad, `build.py` vorher, cadquery 2.8.0) | **PASS** 68/68 GRÜN; zusätzlich mit korrigierter USB-C-Lage x = 170 (Prüfer-Kopie) ebenfalls 68/68 GRÜN (F-43) |

### Punkt 1 – J6 / ELT0068 (Spiegelprobe, unabhängig hergeleitet)

- **Lage des Belegungsbilds:** Das Belegungsbild unter der Zeichnung trägt dieselbe Bestückdruck-Kontur (Achteck-Rahmen mit
  Rauten zwischen den Spalten) wie die Draufsicht; diese Kontur gibt es nur auf der Bestückseite (Foto Unterseite: blanke
  Löcher, kein Rahmen). Zeile 1 (+5V) liegt am LDO/Tantal-Ende der Leiste (Foto und Zeichnung). → Belegungsbild = Draufsicht
  Bestückseite, gleiche Lage wie die Zeichnung: linke Spalte = äußere (Platinenkante), rechte = innere Spalte, Zeile 1 oben.
- **Drehung:** Draufsicht SMA → +x. Für SMA → +y (Rückwand) wird um 90° **gegen** den Uhrzeigersinn gedreht:
  (x, y) → (−y, x). Damit: äußere Spalte (−x) → vorn (−y), Zeile 1 (+y) → links (−x), Zeile 6 → rechts.
  Liegend mit Bauteilseite oben und Stiftleiste nach unten ändert sich an der Draufsicht nichts (keine Spiegelung).
  Ergebnis: hinten links **+5V**, hinten rechts **GND**, vorn links RX, vorn rechts TIMEPULSE2.
- **Export (Circuit-JSON v5):** J6.2 `VCC_NEO` (169,55/75,17) = hinten links ✔, J6.12 `GND` (182,25/75,17) = hinten rechts ✔,
  J6.1 RX (169,55/72,63, eckiges Pad) vorn links ✔, J6.10 TIMEPULSE → `PPS` ✔, J6.4/6.6 → `NEO_SCL/NEO_SDA` ✔, J6.3 TX →
  `NEO_TX` (J7) ✔; J6.5/7/8/9/11 NC ✔. `VCC_NEO` = U9.2 (AMS1117-5.0), C31.1, J6.2 – getrennt von `VCC_LOGIC` ✔.
- **Footprint gegen EasyEDA C541855:** Pad n identisch (EasyEDA y nach unten: Pad 1 (−6,35/+1,27) = vorn links,
  ungerade vorn, gerade hinten, Pad 1 eckig, Pad 1,7 mm, Bohrung 1,1 mm) ✔ – keine Drehung/Spiegelung. Die Buchse ist
  unpolarisiert, maßgeblich ist allein die Padlage im Footprint – sie stimmt.
- **+5V/GND-Vertauschung:** ausgeschlossen für die Lesart „Belegungsbild = Draufsicht“. Die Pflicht-Spiegelprobe M2b
  (Durchgang SMA-Gehäuse ↔ Stift hinten rechts, +5V ↔ LDO-Eingang) erkennt beide denkbaren Spiegelungen ✔.
- **Modulumriss (eigene Pixelmessung, 14,9–15,2 px/mm):** Lochspalten 2,01/4,55 mm von der Kante ✔; SMA-Gewindeende 11,6 mm
  hinter der Modulkante ✔ (Ersteller 11,7). **Abweichung:** Das Lochfeld ist quer um ≈ 0,74 mm (nicht 0,45 mm) zur
  Zeile-6-Seite versetzt, und die gezeichnete Modulbreite ist nur 18,2 mm statt 19 mm (Zeichnung nicht maßhaltig) → Abstand
  Modul ↔ MV89A nominal ≈ 0,15 mm, Unsicherheit ±0,4–0,5 mm, **Berührung möglich** → F-39.

### Punkt 2 – I²C-Pegelwandler Q250/Q251

- Export: `NANO_3V3` = A1.17, Q250.1/Q251.1 (G), R250.1/R251.1, C250.1; `NEO_SDA` = J6.6, Q250.2 (S), R250.2; `NEO_SCL` =
  J6.4, Q251.2 (S), R251.2; `I2C_SDA` = A1.23 (A4), Q250.3 (D), R252.2, J205.2; `I2C_SCL` = A1.24 (A5), Q251.3 (D), R253.2,
  J205.3; R252/R253.1 an `VCC_LOGIC` ✔. Standardschaltung (Source 3,3-V-Seite, Drain 5-V-Seite, Gate 3,3 V) korrekt.
- C7420339 (Pcbparts): Pin 1 G, 2 S, 3 D ✔; EasyEDA-Pads G/S auf einer Seite, D gegenüber; tscircuit-`sot23` = EasyEDA um 180°
  gedreht (keine Spiegelung) – CPL-Drehung wie bei den übrigen SOT-23 (Q261/Q281) behandeln. Preferred, 577 k Lager.
- Nano-Footprint: A1.17 = „V3V3“, A1.23/24 = A4/A5 (gleiche Reihe, Raster 2,54) ✔ (Nano-Pinout: 17 = 3V3).
- Pegel: 5-V-Seite high = 5 V ≥ V_IH AVR 3,5 V ✔ (F-11-Kern erledigt). Low-Übertragung beidseitig (Kanal/Body-Diode) ✔.
  Anstiegszeit 10k/4k7 bei ≈ 50 pF ≪ 1 µs → 100 kHz ✔. Interne AVR-Pull-ups jetzt unschädlich (5-V-Seite).
- **NANO_3V3 bei Klonen:** Original-Nano: FT232RL-3V3OUT (≤ 50 mA). CH340-Klone: 3V3-Stift meist am CH340-Pin V3 (interner
  Regler, laut WCH nur Abblockpin, externe Last nicht spezifiziert). Last hier ≤ 0,66 mA (beide Leitungen low) – in der Praxis
  meist ausreichend, aber unspezifiziert; einzelne Klonvarianten führen 3V3 anders. → F-40.
- **Rückspeisung:** Läuft der Nano nur über USB (Programmieren, V12 aus), liegt `NANO_3V3` an, `VCC_NEO` = 0. Über R250/R251
  fließen je ≈ 0,28 mA in die Schutzdioden des unversorgten NEO-M8N (Eingänge typ. abs. max. VCC + 0,5 V; NEO-Datenblatt nicht
  im Repo), bei aktivem `Wire` zusätzlich der AVR-Pull-up-Strom über den leitenden BSS138-Kanal (V_GS = 3,3 V, Source ≈ 0 V).
  Ströme ≪ Latch-up-Grenzen, aber Phantomspeisung des Moduls (undefinierter Zustand, Backup-Domäne). Beim normalen Anlauf
  (Nano-VIN und U9 beide aus V8) ist das Fenster nur ms lang – unkritisch. → F-40.
- SEL-Lötbrücke des ELT0068 (UART/I²C ↔ SPI, Beschriftung „RX/SPI MOSI …“) ist in M2b nicht erwähnt → F-41.

### Punkt 3 – Thermik GPS-Modul

- Geometrie: Modul x 165,95–184,95 (Prüfer: ≈ 165,65 ± 0,5), MV89A-Gehäuse bis x 165,5 und y 34,5–85,5 → das Modul liegt auf
  ≈ 15 mm seiner 36 mm Länge (y 70,6–85,5) neben der MV89A-Seitenwand, Modulebene z ≈ 8,6–16,8 mm; NEO-M8N-Schirmblech ≈ 3,5–4 mm
  von der Wand. MV89A-Oberfläche [02 §3d, A/M] 60–70 °C bei Raumtemperatur, bei 35 °C entsprechend ≈ 70–80 °C.
- Abschätzung bei 35 °C Raum, Deckel zu: Zone-O-Luft ≤ 35 + 8 K (O10, Kamin), Modul liegt aber im Zuluftstrom der rechten
  Seitenwand (Schlitze y 25–95, z 4–20) → Lufttemperatur am Modul ≈ 35–38 °C; Eigenerwärmung (< 0,23 W) ≈ 3–8 K; Kopplung an die
  heiße Wand ohne Berührung (Luftspalt 0,15–0,45 mm an der Modulkante, Grenzschicht der Wand) ≈ 3–10 K → **≈ 41–56 °C**.
  Bei Berührung leitet die GND-Kupferlage des Moduls die Wandwärme ein → sicher > 50 °C. Die 0…+50 °C-Grenze des ELT0068
  (Batterie CR621, Tantal, TCXO-Gradient) ist damit nicht eingehalten bzw. ohne Reserve. → **F-39 (Major)**.
- Abhilfe (Phase D, vor Layout-Freeze), Reihenfolge der Empfehlung:
  1. **MV89A samt Haltern um 5 mm nach −x** (Gehäuse x 109,5–160,5, Halter (103/60) und (167/60)); Abstand zur Trennrippe x 99
     dann 10,5 mm ≥ 10 mm (Nutzervorgabe) – Zone-O-Teile (U14, RF-Reihe, R91/Squarer) mitziehen. Spalt Modul ↔ MV89A ≥ 4,5 mm.
  2. Zusätzlich Strahlungsschirm: 0,3–0,5-mm-Alublech (oder Alu-Klebeband, niedriges ε) an der MV89A-zugewandten Modulkante
     bzw. als senkrechte Fahne zwischen Modul und MV89A, nicht auf GND des Moduls geklemmt; Modul im Zuluftstrom lassen.
  3. Rückfall, falls 1. nicht geht: Modul mit Pigtail an anderer Stelle (Zone P/D, weg vom MV89A), Schott-SMA (`GPS_MODE =
     "bulkhead"`).
  Abnahme M3 ergänzen: T am NEO-Schirmblech und an der Batterie bei 35 °C Raum, Deckel zu, nach 2 h: **≤ 45 °C** (5 K Reserve).
  Vor dem Layout das reale Modul vermessen (Lochfeld ↔ Kante, Breite, SMA-Achse, Gewindelänge).

### Punkt 4 – F-36 AO4407C (eigene Ablesung)

| Größe | Ersteller | Prüfer (Pixelauswertung) |
|---|---|---|
| Abb. 9 SOA bei 12 V: 1 ms / 10 ms / 100 ms / DC | 8,8 / 3,4 / 1,1 / 0,14 A | 8,7 / 3,3 / 1,09 / 0,15 A ✔ (10-ms-Linie bei 30 V 1,3 A → ≈ 39 W konstant) |
| Abb. 10 Einzelpuls 10 ms | ≈ 40 W | 39 W ✔ |
| Abb. 11 Einzelpuls r(5 / 7,2 / 10 ms) | 0,025 / – / 0,033 → 1,9 / – / 2,5 K/W | **0,032 / 0,037 / 0,043 → 2,4 / 2,8 / 3,2 K/W** |

Die Z_th-Werte des Erstellers sind ≈ 25 % zu niedrig und widersprechen seiner eigenen Gegenprobe (Abb. 10: 125 K/39 W =
3,2 K/W). Nachrechnung Rechteck-Ersatz 24 W × 7,2 ms: ΔT_j ≈ 24 · 2,8 = **67 K** (statt 55 K) → T_j ≤ 117 °C bei T_A 50 °C
< 150 °C ✔; SOA bei 50 °C (× 0,8) ≈ 31 W ≥ 24 W ✔; realistisch (E ≤ 71 mJ, abfallende Leistung) ≈ 20–35 K. **Ergebnis bleibt:
SOA belegt** (F-42 nur Korrektur der Zahlen). Hinweis: Abb. 9 ist nach Note F aus Z_th berechnet und für V_GS ≤ −4,5 V
angegeben; Q280 arbeitet im Miller-Plateau (≈ −2,5 V) – bei 24 W ≪ 39 W und ≤ 7 ms unkritisch, Messung M2a (T_case Q280).
V_GS(th) −1,3/−1,8/−2,3 V und R_DS(on) ≤ 18,5 mΩ @ −4,5 V (obere Schranke) ✔.

**R283 43k:** 12 V · 43/143 = 3,61 V; 12,6 V → 3,79 V; OVLO 14,29 V → 4,30 V + 10 µA · 30,1 kΩ = 4,60 V < 5 V ROC ✔; 11,4 V →
3,43 − 0,09 = 3,34 V ≫ V_th max 1,45 V ✔; τ = 30,1 kΩ · 10 µF = 301 ms ✔. Q281 nach AUXOFF: 0,45 V/3,79 V/271 ms → 34 ms …
1,45 V/3,34 V/331 ms → 188 ms ✔ (Ersteller 34–189). Q280-Gate τ_on 192 ms, |V_GS(th)| 1,3/1,8/2,3 V → 33/56/87 ms ✔.
Worst Case ohne AUXOFF, eigene Simulation (C282 7,2 µF, Start 0,15 V, Schwelle 0,45 V): 47k → 24,5/28,9/46,5 ms, 43k →
24,7/29,0/46,7 ms (+0,1…0,2 ms) ✔.

### Punkt 5 – F-37 `soic8_ipc`

- [AO] enthält **keine** Package-Outline (S. 5 = Testschaltungen); Vergleich daher gegen JEDEC MS-012 (E 5,8–6,2, L 0,4–1,27,
  b 0,31–0,51) und das bekannte IPC-7351B-Muster SOIC127P600X175-8N (TI D0008A: 8 × 1,55 × 0,6 mm, Mittenabstand 5,4 mm).
- Footprint: 1,55 × 0,60 mm bei ±2,70 mm → Außenkante 3,475 (Zehe 0,375 mm über E_max/2 ✔), Innenkante 1,925, Padspalt quer
  0,67 mm ✔, Breite 0,6 ≥ b_max 0,51 ✔. EasyEDA C469397 Mitte ±2,68 ✔.
- Pinlage im Export: Q280/U5/U16 Pin 1–4 links von oben nach unten, 5–8 rechts von unten nach oben, Pin-1-Punkt (−2,7/+3,1)
  über Pad 1 ✔ – identisch mit dem bisherigen `soic8` (v42-Build U5: gleiche Reihenfolge bei ±2,15). Netze unverändert
  (v5-Diff 0 unerklärt, v42-Regression 0). **F-37 erledigt.**

### Punkt 6 – Gehäuse

- `check_enclosure.py` GRÜN (s. o.). Neue Hüllkörper `neo`/`neo_sma` kollidieren nicht mit dem Gehäuse.
- **SMA-Durchführung:** Gewinde ≈ 7 mm (Zeichnung), Ende y ≈ 118,2 → ≈ 3,2–3,3 mm außerhalb der Rückwand (Außenfläche 115) ✔
  wie Ersteller; Loch Ø 9,5 lässt die Überwurfmutter des Antennensteckers eintauchen → Steckereingriff möglich. Aber: keine
  Mutter, keine Zugentlastung – Dreh-/Zugkräfte des Antennenkabels wirken über die Modul-SMA auf die reibschlüssige 2×6-Buchse
  (Herausziehen beim Abschrauben, Lötstellen). Maßkette aus einer nicht maßhaltigen Zeichnung (±0,5 mm). → F-44.
- **USB-C-Position veraltet:** `PANEL_IO["USB_C"]` x = 112 und Hüllkörper `usbc_body` x 107,5–116,5, im Layout sitzt J260 bei
  **x 170**, y 105,6 (rot. 180) – direkt unter dem SMA-Ende des NEO-Moduls. Prüfer-Kopie mit x = 170: alle 68 Prüfungen GRÜN,
  Steg zwischen USB-C-Ausschnitt (z ≤ 6,95) und GPS-Loch (z ≥ 12,65) 5,7 mm, Überwurf-Freiräume frei. Zusätzlich überlappt der
  Hüllkörper `zone_p` (z bis 13,6) den Hüllkörper `neo` (ab 8,6) – unter dem Modul liegen U260, C260, C262, R262, D260, J260,
  H4 (181/106), Q250–C250: alle flach (≤ 3,5 mm) ✔, aber der Hüllkörper ist widersprüchlich. → F-43.

### Befundliste Re-Test 5

| ID | Schwere | Befund | Empfehlung |
|---|---|---|---|
| F-39 | **Major** (Layout/Mechanik, vor Phase-D-Freeze) | **NEO-Modul praktisch am MV89A-Gehäuse.** Eigene Pixelmessung: Lochfeld quer 0,74 mm (nicht 0,45 mm) versetzt, Zeichnung 18,2 statt 19 mm breit → Spalt nominal ≈ 0,15 mm (±0,5) statt 0,45 mm, Berührung möglich. Thermisch bei 35 °C Raum ≈ 41–56 °C ohne, > 50 °C mit Berührung; ELT0068 nur 0…+50 °C (CR621-Batterie, TCXO) | MV89A + Halter um 5 mm nach −x (Spalt ≥ 4,5 mm, Trennrippe 10,5 mm), Alu-Strahlungsschirm, Modul im Zuluftstrom; Rückfall Pigtail/Schott-SMA mit Modul in Zone P/D. Reales Modul vor Layout vermessen. M3 ergänzen: T_NEO/Batterie ≤ 45 °C bei 35 °C, Deckel zu |
| F-40 | Minor | **3,3-V-Referenz `NANO_3V3`:** (a) Rückspeisung ins unversorgte NEO bei Nano-USB-Betrieb ohne V12 (≈ 0,28 mA je Leitung über R250/R251, dazu AVR-Pull-up über BSS138-Kanal); (b) 3V3 bei CH340-Klonen = CH340-Pin V3, externe Last unspezifiziert (hier ≤ 0,66 mA) | 3,3 V aus `VCC_NEO` über eigenen 3,3-V-LDO (SOT-23, Basic/Preferred, Iq klein) für Gates Q250/Q251 und R250/R251 – dann schalten Modul und Referenz gemeinsam, Klon-unabhängig. Mindestens: M2b um „3V3 unter Last (SDA/SCL low) ≥ 3,0 V“ und Hinweis „Modul ziehen oder V12 an, bevor Nano per USB programmiert wird“ ergänzen |
| F-41 | Minor (Inbetriebnahme) | SEL-Lötbrücke des ELT0068 wählt UART/I²C oder SPI; nicht in M2b | M2b: SEL-Stellung prüfen (UART + DDC), I²C-Scan 0x42 bleibt |
| F-42 | Info | Z_th-Ablesung Abb. 11 zu niedrig (Ersteller 1,9/2,5 K/W, Prüfer 2,4/3,2 K/W bei 5/10 ms; 2,8 K/W bei 7,2 ms); ΔT_j Rechteck 67 statt 55 K, T_j ≤ 117 °C – Ergebnis unverändert | Zahlen in `usbpd.tsx` und 02 §3 korrigieren |
| F-43 | Minor (Gehäuse, vor Druck) | `params.py`: USB-C x 112 / `usbc_body` veraltet (J260 x 170); Hüllkörper `zone_p` überlappt `neo` | Lage aus circuit.json übernehmen (x 170, `usbc_body` 165,5–174,5); `zone_p` unter dem Modul auf ≤ 7 mm begrenzen bzw. teilen; Prüfer-Kopie mit x 170: GRÜN |
| F-44 | Minor (Mechanik) | SMA-Direktdurchführung ohne Mutter/Zugentlastung, Maßkette aus nicht maßhaltiger Zeichnung | Modul mit 2 × M2-Abstandsbolzen (≈ 11 mm) an den beiden Modullöchern am SMA-Ende festlegen (Lage gegen J260 x 165–175 / y 102–109 prüfen – voraussichtlich Konflikt, dann J260 verschieben) oder Schott-Adapter; SMA-Achse/Gewinde am echten Modul messen, bevor die Rückplatte gedruckt wird |
| F-45 | Info | `parts_selection.md` Szenario „R80 als 0 Ω“ noch 36/9/15 (richtig 35/11/15); `usbpd.tsx` „R283 … verschiebt < 0,2 ms“ – eigene Simulation +0,1…0,23 ms | bei nächster Doku-Runde |

### Status der Vorbefunde

| ID | Status nach Re-Test 5 |
|---|---|
| F-11 | **Erledigt (Pegel).** BSS138-Pegelwandler korrekt verschaltet, 5-V-Seite mit 4k7, J205 als 5-V-Erweiterung. Referenzquelle → F-40 |
| F-35 | **Dokumentiert, offen als Inbetriebnahme-Auflage** (Kommentar korrigiert, Test M2a in 03 §3 angelegt) |
| F-36 | **Erledigt.** Datenblatt im Repo; SOA-Werte bestätigt, V_GS(th)/R_DS(on) belegt; Z_th-Zahlen → F-42 (ohne Auswirkung) |
| F-37 | **Erledigt** (IPC-Land-Pattern Q280/U5/U16, Pinlage unverändert) |
| F-38 | **Erledigt:** (a) C15 10 nF, (b) 2,5 A dokumentiert, (c) R283 43k nachgerechnet ✔, (d) M2a/Diagnosehinweis, (e) Zitat korrigiert |

### Urteil M2/G2 nach Re-Test 5: **PASS mit Auflagen** (Fertigungsfreigabe weiter blockiert)

- Netzliste PASS (0 unerklärt), Regression v42 PASS, Typecheck/Netlist-Check PASS, Gehäuseprüfung GRÜN.
- J6-Belegung unabhängig hergeleitet: +5V hinten links (J6.2), GND hinten rechts (J6.12) – **keine Spiegelung, keine
  +5V/GND-Vertauschung**; Footprint deckt sich mit EasyEDA C541855. Pegelwandler korrekt. F-36/F-37/F-38 erledigt.
- Neu: F-39 (Modullage am MV89A) ist ein Layout-/Mechanik-Blocker; die Schaltung selbst ist davon nicht betroffen.

**Fertigungsblocker (aktualisiert):**
1. MV89A-Drehsinn/Pinlage (O2/N11) – `lib/mv89a_params.ts`, `lib/footprints/mv89a.tsx`
2. **F-39: Lage NEO-Modul ↔ MV89A** (Spalt ≥ 4,5 mm, Thermik ≤ 45 °C am Modul nachweisen) – ersetzt Blocker F-36
3. Footprints USB-C 6P (kein Datenblatt) und SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`
4. Ohne Marke, aber blockierend: MV89A-Gehäuse/GND und Abstandsnoppen (U14 darunter); EFC-Sweet-Spot und Uin-Eingangswiderstand
   (O3, F-07/F-08) vor Festlegung R103/R104

**Erledigt durch Re-Test 5:** F-11, F-36, F-37, F-38.

**Auflagen Phase D/G3:** F-05, F-06, F-14, F-24, F-22/F-23/F-25, F-35 (Test M2a), F-40, F-41, F-43, F-44.

**Offen, nicht blockierend:** F-07, F-08, F-18, F-20, F-26, F-27, F-30, F-31, F-32 (EPAD-Maß), F-33, F-42, F-45.

Reproduktion wie oben; Gehäuseprüfung in einer Kopie von `enclosure/` (damit `preview/*.png` im Repo unverändert bleibt).
Pixelauswertungen (ELT-Zeichnung, AO4407C Abb. 9–11) und die OCXO_EN-Simulation liegen nur im Scratchpad; Ergebnisse oben.

---

## Re-Test 6 (Paket C-6, Commit `bfec8f7` gegen `d071bd2`)

Prüfer: unabhängiger V&V (nicht Ersteller). Geprüft: `lib/mv89a_params.ts`, `lib/footprints/neo_elt0068.tsx`,
`sheets/ocxo.tsx`, `controller.tsx` (U250/C251/C252, NPTH M2), `usbpd.tsx` (J260, D260), `heater.tsx` (H4),
`enclosure/params.py`, `enclosure.py`, `check_enclosure.py`, Doku 02/03/04, BOM, `intended_changes.json` (124 Einträge).
Lagen aus dem Circuit-JSON (`check/ap27.tsx`, alt und neu gebaut) und aus `params.py` selbst nachgemessen.
Pcbparts live 2026-12-06: C5446 (Pinout, EasyEDA-Footprint, Teiledaten). Torex-Datenblatt nicht abrufbar (Proxy 403, nicht im Repo).

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | **PASS** (Exit 0) |
| `npx tsci check netlist index.tsx` | **PASS** (0 Errors, 0 Warnings) |
| Build `check/ap27.tsx` v5 / v42 | PASS (Exit 0) |
| v5-Diff `netlist_diff.py` + `intended_changes.json` (124 Einträge) | **PASS**: 0 unerklärt, 0 fehlerhafte/wirkungslose Einträge (Rohabweichungen 117); 214 Netze, 688 Pins, 255 Bauteile |
| v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen (163 Netze/478 Pins, 189 Bauteile; nur `U8/U9.pin2_internal_1` NC wie bisher). Lage v42 alt ↔ neu: alle 189 Bauteile identisch, keine Löcher |
| Lageabgleich v5 alt ↔ neu | genau die angegebenen Teile verschoben: U200, U14, R90, C46, C47, TP1, R91, R221, C221, U203, R222, C222, C223 je −5,00 mm in x; J260 170 → 175,45; D260 (176,5/102, 90°) → (176,3/100,5, 0°); H4 (181/106) → (181/87); neu U250/C251/C252, 4 `pcb_hole` (103/60 und 167/60 Ø 3,2; 167,95/104,63 und 182,95/104,63 Ø 3,0). Keine weiteren Lageänderungen |
| Build `index.tsx` v5 alt / neu | beide Exit 1 wie bisher. Alt 667 Fehler (623 port_not_connected, 25 footprint_overlap, 16 courtyard_overlap, 2 pad_pad_clearance, 1 autorouting), neu 671 (629/23/16/2/1). Wegfall: J260-Lasche ↔ Courtyard und H4 ↔ Courtyard. Übrige Overlaps nur umbenannt (C49/R86, C49/R21, C50/C18). Zuwachs port_not_connected = neue Ports U250/C251/C252 (Routing übersprungen: 41 statt 43 Platzierungsfehler). **Keine neue Fehlerart** |
| `enclosure/check_enclosure.py` (Kopie im Scratchpad, `build.py` vorher, cadquery 2.8.0) | **PASS** 68/68 GRÜN. MV89A ↔ PETG min **10,4 mm** (zu den Schirmrippen im Deckel; vorher 15 mm) |

### Punkt 1 – Abstände (eigene Messung)

| Maß | Prüfer | Soll | |
|---|---|---|---|
| MV89A-Gehäuse x 109,5–160,5 ↔ NEO-Modul x0 165,95 (Umriss Ersteller) | 5,45 mm | ≥ 4,5 | ✔ |
| dto. mit Prüfer-Pixelmessung Re-Test 5 (Versatz 0,74 mm; Breite 19 bzw. 18,2 mm) | 5,16–5,56 mm ± 0,5 → ≥ 4,66 | ≥ 4,5 | ✔ |
| MV89A ↔ Trennrippe (x 99) | 10,5 mm | ≥ 10 | ✔ |
| MV89A ↔ PETG gesamt (`check_enclosure`) | 10,4 mm (Schirmrippen z ≥ 50,0 über MV89A-Oberkante 39,6) | ≥ 10 | ✔ knapp, s. F-48 |
| Schirmblech (x 163,2, 1 mm) ↔ MV89A / Modul | 2,2 / 2,25 mm (nominal) | – | nur bei senkrechtem Blech, s. F-48 |
| M2-Bolzen Ø 4 ↔ J260-Körper (x 170,98–179,92) | 1,03 mm je Seite | ≥ 1 | ✔ |
| M2-Bolzen Ø 4 ↔ J260-Schirmlaschen-Pad (THT, GND) | 0,70 mm (SW 4 über Ecke 0,39 mm) | – | ✔ (Pad = GND) |
| NPTH Ø 3,0 ↔ J260-Laschenpad | 1,20 mm | – | ✔ (Ersteller 1,2) |
| rechter Bolzen ↔ Deckelsäule (x ≥ 186, y 95–105) | 1,05 mm (SW 4 über Ecke 0,74 mm) | ≥ 1 | ✔ (Schlüsselfläche zur Wand, wie README) |
| MV89A-Halter 167/60 ↔ Modul (y ≥ 70,6) / J6 | ≥ 10,6 mm in y / 10,9 mm | – | ✔ |
| H4-Kopf Ø 5,5 (181/87) ↔ R253 / R262 / C252 | 0,60 / 0,91 / 1,05 mm | – | s. F-50 |

- **Montagelöcher:** Ecken (4/4), (181/4), (4/106), H4 (181/87) + MV89A (103/60), (167/60) = 6 Abstandshalter zum Boden.
  `params.py` `HOLES_CORNER`/`HOLES_MV89A`/`NEO_HOLES` stimmen mit dem Circuit-JSON überein (0,00 mm). Ecke hinten rechts ragt
  jetzt 23 mm frei über H4 hinaus (J260 bei y 105,6); Steckkräfte des USB-C laufen überwiegend über den Panel-Ausschnitt –
  vertretbar, in M2b (Stecken/Ziehen unter Sicht) beobachten. **Kammerklemmlöcher fehlen → F-46.**
- MV89A-Halterlöcher sind jetzt erstmals als NPTH auf der Platine (vorher gar nicht vorhanden) ✔.

### Punkt 2 – Elektrik U250 / NEO_3V3

- **Pinout C5446 (Pcbparts, live):** 1 GND, 2 Vout, 3 Vin; EasyEDA SOT-23-3: Pad 1 (1,235/0,95), Pad 2 (1,235/−0,95), Pad 3
  (−1,235/0). Code `XC6206_PINS` = 1 GND / 2 VOUT / 3 VIN ✔ (deckt sich mit dem bekannten Torex-SOT-23-Pinout VSS/VOUT/VIN).
- **Footprint im Export:** U250 Pad 1 (168,86/89,45), Pad 2 (168,86/87,55), Pad 3 (171,14/88,5). Umlaufsinn 1→2→3 wie EasyEDA
  (beide gegen den Uhrzeigersinn) → **keine Spiegelung, keine VIN/VOUT-Vertauschung**; Lage = EasyEDA um 180° gedreht wie bei
  Q250/Q251/Q261 → CPL-Rotation wie dort behandeln.
- Netze (Export): `VCC_NEO` = U9.2, C31.1, J6.2, **U250.3**, C251.1; `NEO_3V3` = **U250.2**, C252.1, C250.1, Q250.1, Q251.1,
  R250.1, R251.1; GND U250.1, C251.2, C252.2 ✔. `NANO_3V3` existiert nicht mehr, **A1.17 = `unconnected-(A1-Pad17)`** ✔.
- Pegelwandler unverändert korrekt (Source NEO_SDA/SCL, Drain I2C_SDA/SCL, Gate NEO_3V3, R252/R253 an VCC_LOGIC) ✔.
- Eingang: `VCC_NEO` = AMS1117-5.0 (U9) 5,0 V ≤ 6 V (Pcbparts „Voltage - Supply 6 V“), 1 V Reserve ✔. Last ≤ 0,66 mA + 1 µA Iq ✔.
  C251/C252 1 µF X7R 50 V 0805 (C28323): DC-Bias bei 3,3/5 V vernachlässigbar, Torex-Vorgabe 1 µF Keramik ✔.
- Rückspeisung (F-40a): Nano nur per USB → `VCC_NEO` = `NEO_3V3` = 0; BSS138 mit V_GS = 0 sperrt, Body-Diode (Anode Source
  0 V, Kathode Drain 5 V) in Sperrrichtung, R250/R251 ziehen nach 0 V → kein Strom ins Modul ✔. F-40b (Klon-3V3) entfällt ✔.
- Basic-Teil, 670 k Lager, aktiv ✔. Doku 02/04, M2b (NEO_3V3 3,3 V ±2 %, ≥ 3,0 V unter Last, Rückspeiseprobe) ✔.

### Punkt 3 – RF-, EFC- und Us-Wege nach der −5-mm-Verschiebung

| Weg | vorher | jetzt | Regel (02 §3e) |
|---|---|---|---|
| RF-Pin (155,3/39,7) → R91 | 7,2 mm | 7,2 mm | ≤ 10 ✔ |
| RF-Pin → Abgriffe C223 / R221 | 9,7 / 9,7 mm | 9,7 / 9,7 mm | ≤ 10 ✔ |
| RF-Pin → U203 (Squarer) | 15,7 mm | 15,7 mm | „≤ 10 mm“ (Zone O) ✗ unverändert |
| RF-Pin → U206 +IN (Puffer, nicht verschoben) | 14,2 mm | **17,0 mm** | „≤ 10 mm“ ✗ schlechter; C223 → R223 (hochohmiger Knoten `RF_TAP_BUF`, 4k7 ∥ 3 pF) 3,5 → 7,5 mm |
| U206 → SMA 10 MHz | unverändert | | ≤ 30 ✔ |
| EFC: C32 (83,5/45) → Uin (114,7/39,7), Mitte–Mitte | 36,6 mm | **31,6 mm** (Kante–Kante ≈ 29,7, geroutet ≈ 33) | ≤ 30 mm mit Guard: besser, aber noch nicht sicher eingehalten |
| Us (114,7/80,3) → C33 10 nF | 7,7 mm | 7,6 mm | Pin liegt 5,2 mm innerhalb der Gehäusekante; ≈ 6 mm wäre das Minimum |
| Us → C34 100 µF / C220 10 µF | 12,2 / 16,0 mm | 14,5 / 20,1 mm | Bulk, unkritisch; Us-Gruppe wurde nicht mitgezogen |

Bewertung: Die Verschiebung verbessert EFC (−5 mm) und lässt die RF-Abgriffe unverändert. Der Puffer-Abgriff wird 2,8 mm länger,
die Bulk-Kondensatoren an Us 2–4 mm weiter weg. Für C33 bringt das Zone-P-Layout nichts mehr (Gehäusekante). → F-51 (Phase D).

### Punkt 4 – Kammerklemmlöcher

Die vier Klemmschrauben M3 × 50 der Doppelwandkammer (`HOLES_CHAMBER` (10,5/28,5), (89,5/28,5), (10,5/99,5), (89,5/99,5),
02 §3e „Montagelöcher … Kammerklemmung“) gehen durch die Platine. Im Circuit-JSON gibt es dort **kein Loch** (alt und neu; nur
H1–H4 und die 4 neuen `pcb_hole`). Die Stellen sind heute noch frei (nächstes Pad: H3 2,3 mm vom Ø-5,8-Kopf an (10,5/99,5), sonst
≥ 4,7 mm), Autorouting läuft aber noch nicht – ohne Löcher/Keepouts legt der Router Bahnen hindurch. `check_enclosure.py` G-5
vergleicht die Bohrbilder nur mit `params.py`, nicht mit der Platine, und kann das daher nicht erkennen. → **F-46**.

### Punkt 5 – Aufdruck Rückplatte

`build_panel()` setzt den Text „USB-C PD 12 V / 3 A“ fest bei x 112, z 16 (`enclosure.py` Z. 361, nicht aus `PANEL_IO`). Die
Buchse sitzt jetzt bei x 175,45 → Aufdruck 63 mm neben der Buchse, mittig unter nichts. Alle anderen Rückwandbeschriftungen folgen
`PANEL_IO`. Text ≈ 50 mm breit bei 4 mm Schrift → zentriert über der Buchse ragt er über die Panelkante (x ≤ 194). → F-47.

### Befundliste Re-Test 6

| ID | Schwere | Befund | Empfehlung |
|---|---|---|---|
| F-46 | **Major** (Fertigung/Mechanik, vorbestehend) | 4 Kammerklemmlöcher fehlen auf der Platine (Circuit-JSON alt und neu); 02 §3e führt sie als Montagelöcher; G-5 prüft nur `params.py` gegen Gehäuse, nicht gegen `circuit.json` | NPTH Ø 3,4 (`CH_SCREW_HOLE_D`) an den 4 Stellen + Keepout (Kopf Ø 5,8, Mutter SW 5,5 + 1 mm) vor dem Autorouting; Prüfskript-Zusatz: alle `pcb_hole`/`H*` aus `circuit.json` ↔ `HOLES_*`/`NEO_HOLES` ± 0,3 mm |
| F-47 | Minor (Gehäuse, vor Druck) | Netzteil-Aufdruck auf der Rückplatte fest bei x 112, Buchse bei x 175,45 | Lage aus `PANEL_IO["USB_C"]` ableiten, z. B. zweizeilig „USB-C PD / 12 V 3 A“ über bzw. links neben dem Ausschnitt (Steg zum GPS-Loch beachten) oder kleinere Schrift unter der Buchse |
| F-48 | Minor (Option Schirm) | (a) Schlitz nur 4,6 mm tief (z 50,0–54,6), Spiel 0,4 mm (1-mm-Blech) bzw. 0,9 mm (0,5-mm-Blech) → Blechunterkante (48,5 mm tiefer) kann ±4,2 bzw. ±9,5 mm auspendeln, Luft je Seite nur 2,2 mm → Blech kann MV89A **und** Modul berühren (Wärmebrücke, schlechter als ohne Schirm). (b) PETG-Abstand MV89A sinkt 15 → 10,4 mm; `MV89A_STANDOFF_MM` = TBD (Noppen/U14 darunter) hebt die Oberkante, dann < 10 mm | Blech unten führen (z. B. isolierter Abstandshalter am Modul oder Halter auf der Platine bei x 163,2) oder als Alu-Klebeband auf der Modulflanke ausführen; Rippen-Unterkante an `MV89A_STANDOFF_MM` koppeln (≥ Oberkante + Noppen + 10 mm) |
| F-49 | Minor (Layout Phase D) | D260 (SMB) liegt 0,74 mm vor der J260-Padreihe: K-Pad (VBUS) vor GND_B/VBUS_B/CC1, A-Pad (GND) teilweise vor VBUS_A → 3 von 6 Pins ohne direkten Ausgang auf der Oberseite; Routbarkeit unbelegt (Autorouting weiter übersprungen) | D260 ≥ 2 mm weiter nach −y oder quer neben J260; VBUS-Führung (3 A) beim Layout prüfen |
| F-50 | Minor (Mechanik) | H4 (181/87): Schraubenkopf Ø 5,5 0,6 mm von R253-Pad (VCC_LOGIC/SCL), 0,9 mm von R262, 1,05 mm von C252; eine M3-Scheibe Ø 7 überdeckt R253 (−0,15 mm). Montageanleitung lässt die Scheibe nur an (4/106) weg. H4 sitzt unter dem Modul → vor dem Modul montieren | „H4 ohne Scheibe“ in README/Montage ergänzen oder R253/R262/C252 ≥ 1,5 mm abrücken (Keepout Ø 8); Reihenfolge: H4 → Modul/M2-Bolzen → Rückplatte |
| F-51 | Minor (Layout Phase D) | RF-Pin → U206 +IN 14,2 → 17,0 mm (R223/U206 nicht mitgezogen), U203 15,7 mm – Zone-O-Regel „Squarer und Puffer ≤ 10 mm“ weiter verletzt; EFC C32 → Uin 31,6 mm Mitte–Mitte (vorher 36,6), ≤ 30 mm geroutet noch nicht sicher; Us-Bulk C34/C220 2–4 mm weiter weg | In Phase D: R223/U206-Gruppe 3–5 mm nach −x, Us-Gruppe (R80, FB5/FB220, C33, C34, C220, TP220/221) −5 mm; L1/C32 an die Kammerinnenwand x ≈ 85, EFC-Länge nach dem Routing messen |
| F-52 | Info (BOM, vorbestehend) | 6 LCSC-Typen im Design fehlen in `parts_selection.csv` (C29823 C262, C17633 R263, C17667 R264, C17398 R273, C17477 R276, C17655 R224/R225); Typenzahl in md (63 = 36/11/16) aus CSV nicht nachvollziehbar (62 = 35/11/16, alt 61) | CSV ergänzen, Zählung aus CSV generieren |

### Status der Vorbefunde

| ID | Status nach Re-Test 6 |
|---|---|
| F-39 | **Layout erledigt** (Spalt 5,45 mm nominal, ≥ 4,66 mm mit Prüfermaßen; Trennrippe 10,5 mm). Offen als Auflage: M3 (NEO/Batterie ≤ 45 °C bei 35 °C, Deckel zu – Abnahme in 03 ergänzt ✔) und reales Modul vermessen (Umriss, Lochlage M2) vor Layout-Freeze. Kein Fertigungsblocker mehr |
| F-40 | **Erledigt** (U250 XC6206P332MR, NEO_3V3; Pinout/Footprint geprüft; A1.17 frei; M2b ergänzt) |
| F-41 | **Erledigt** (SEL-Brücke in M2b und Footprint-Kommentar) |
| F-42 | **Erledigt** (`usbpd.tsx`: 2,4/2,8/3,2 K/W, ΔT_j 67 K, T_j ≤ 117 °C) |
| F-43 | **Erledigt** (USB-C x 175,45 = J260, `usbc_body` 170,98–179,92, `zone_p` bis x 165 + `zone_p_neo` ≤ 3,5 mm); Rest-Aufdruck → F-47 |
| F-44 | **Teilweise erledigt:** 2 × M2-Bolzen 11 mm, NPTH Ø 3,0, Kollisionen frei (s. Punkt 1). Lochlage aus Foto (TBD-VERIFY) → Auflage: am Modul messen vor Layout-Freeze/Druck |
| F-45 | **Erledigt** (Szenario R80 = 0 Ω, R283-Satz) |

### Urteil M2/G2 nach Re-Test 6: **PASS mit Auflagen** (Fertigungsfreigabe weiter blockiert)

- Netzliste PASS (0 unerklärt, 124 Einträge), Regression v42 PASS (Netze und Lage unverändert), Typecheck/Netlist-Check PASS,
  Gehäuseprüfung GRÜN, Build ohne neue Fehlerart (zwei Overlaps weniger).
- U250 elektrisch und im Footprint korrekt (keine VIN/VOUT-Drehung), Rückspeisung beseitigt. F-39-Geometrie erfüllt.
- Neu: F-46 (fehlende Kammerklemmlöcher, vorbestehend) ist Fertigungsblocker; F-47–F-51 vor Druck bzw. in Phase D.

**Fertigungsblocker (aktualisiert):**
1. MV89A-Drehsinn/Pinlage (O2/N11) – `lib/mv89a_params.ts`, `lib/footprints/mv89a.tsx`
2. **F-46: Kammerklemmlöcher (4 × Ø 3,4) + Keepouts auf der Platine** – ersetzt Blocker F-39
3. Footprints USB-C 6P (kein Datenblatt) und SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`
4. Ohne Marke, aber blockierend: MV89A-Gehäuse/GND und Abstandsnoppen (U14 darunter; jetzt auch für F-48b); EFC-Sweet-Spot und
   Uin-Eingangswiderstand (O3, F-07/F-08) vor Festlegung R103/R104

**Erledigt durch Re-Test 6:** F-40, F-41, F-42, F-43, F-45; F-39 (Layout).

**Auflagen Phase D/G3:** F-05, F-06, F-14, F-24, F-22/F-23/F-25, F-35 (Test M2a), F-39 (M3-Thermik, Modul vermessen), F-44
(Lochlage M2), F-47, F-48, F-49, F-50, F-51.

**Offen, nicht blockierend:** F-07, F-08, F-18, F-20, F-26, F-27, F-30, F-31, F-32 (EPAD-Maß), F-33, F-52.

Reproduktion wie oben. Zusätzlich: Lageabgleich alt ↔ neu aus `pcb_component.center` beider `check/ap27`-Builds; Vollbuild
`npx tsci build index.tsx --disable-parts-engine` in Kopien beider Commits (Scratchpad), `errors.json` nach Typ/Meldung verglichen;
Gehäuseprüfung in einer Kopie von `enclosure/` (`preview/*.png` im Repo unverändert).

## Re-Test 7 (Pakete C-7/C-8, Commits `b3c3f89` + `06ea1e7` gegen `dda0b52`)

Prüfer: unabhängiger V&V (nicht Ersteller). Grundlage N13 (bindend) und Freigabebild `docs/review/mv89a_pinlage_freigabe.png`
(angesehen: oben = Rückkante, oben links RF, Mitte Uref, rechts Uin; unten links GND, rechts Us; 40,6 mm zentriert).
Geprüft: `lib/mv89a_params.ts`, `lib/footprints/mv89a.tsx`, `lib/mechanics.ts`, Sheets ocxo/dac/usbpd/controller/heater,
`enclosure/params.py`/`enclosure.py`/`check_enclosure.py`, `tools/bom_check.py`, CSV/MD, Doku 00/02/04/READMEs.
Alle Builds in Kopien beider Commits im Scratchpad (`git archive`), Repo-`dist/` und `enclosure/preview` unverändert.
Pcbparts live 2026-12-06: C29823, C1779, C17633, C17667, C17398, C17477, C17655, C3837965, C496549, C530661.

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | **PASS** (Exit 0) |
| `npx tsci check netlist index.tsx` | **PASS** (0 Errors, 0 Warnings) |
| Build `check/ap27.tsx` v5 / v42 | PASS (Exit 0) |
| v5-Diff `netlist_diff.py` + `intended_changes.json` (124) | **PASS**: 0 unerklärt, 0 fehlerhafte Einträge; 214 Netze, 688 Pins, 255 Bauteile. Export-Netzliste v5 alt ↔ neu **identisch** (214/214 Netze) |
| v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen (163 Netze/478 Pins/189 Bauteile, nur `U8/U9.pin2_internal_1`); v42 ohne `pcb_hole`/`pcb_cutout`/`pcb_keepout` (Board 100,35 × 80) |
| Lageabgleich v5 alt ↔ neu | 45 Bauteile verschoben, genau die in C-7/C-8 genannten (RF-Kette, Puffer, EFC, Teiler, Us-Gruppe, Q280-Zweig, D260, H4, R253); U200-Mitte unverändert (135/60), Pads 180° gedreht; neu 4 NPTH Ø 3,4, 2 `pcb_cutout` 1,4 × 5,4, 6 Keepouts |
| Vollbuild `index.tsx` v5 alt / neu | beide Exit 1. Alt 671 (629 port_not_connected/23 footprint_overlap/16 courtyard/2 pad_pad/1 autorouting), neu **658** (629/15/11/2/1). Weggefallen: C32↔U12, L1↔U12, R103/R104/RV2↔U12/U13, C34↔C26/D6, FB5↔C24/R77 u. a.; **keine neue Meldung, keine neue Fehlerart**; Keepouts erzeugen keine Platzierungsfehler. Platzierungsfehler 41 → 28 |
| `check_enclosure.py` (Kopie, `build.py` vorher, `GPSDO_CIRCUIT_JSON` = v5-Build) | **PASS 71/71 GRÜN**, darunter neu „Bohrbild Platine“ (14 Soll = 14 Ist, 0,000 mm), „Schirmführung“ (±0,45 mm), „Aufdruck Netzteil“ (x 127,0–166,6, 2,3 mm zu Ausschnitten). MV89A ↔ PETG 10,4 mm |
| G-5 Negativtest (manipulierte JSON-Kopien) | **wirksam**: Klemmloch +0,5 mm verschoben → „fehlt“ + „nicht in params.py“; Schlitz gelöscht → „fehlt“; Halter Ø 3,0 statt 3,2 → „Maß ≠“; Klemmloch gelöscht → „fehlt“; kein JSON → ROT mit Hinweis |
| `tools/bom_check.py` (v5-Build) | PASS (73 Design-Typen, 242 Teile mit LCSC; 13 ohne: H1–H4, TP, JP220, U200, C42). **Zählung falsch → F-54** |

### Punkt 1 – MV89A-Pinlage im gebauten Circuit-JSON (kritisch)

| Pin | Pad (Board) | Gehäuse rel. (Mitte 135/60) | Netz (Export) | N13 | |
|---|---|---|---|---|---|
| RF | (114,7/80,3) | (−20,3/+20,3) hinten links | `OCXO_RF` (R91, R221, C223) | oben links | ✔ |
| Uref | (135,0/80,3) | (0/+20,3) hinten Mitte | `OCXO_REF5V` (JP220.1) | oben Mitte | ✔ |
| Uin | (155,3/80,3) | (+20,3/+20,3) hinten rechts | `EFC` (L1.2, C32.1, TP1) | oben rechts | ✔ |
| GND | (114,7/39,7) | (−20,3/−20,3) vorn links | `GND` | unten links | ✔ |
| Us | (155,3/39,7) | (+20,3/−20,3) vorn rechts | `VCC_OCXO` (C33, C220, C34, FB5/FB220) | unten rechts | ✔ |

- U200: `pcb_component` layer **top**, Rotation 0, kein `botRot`; Pads `pcb_plated_hole` Ø 2,3/1,3, Pin 1 (Us) quadratisch;
  Bestückdruck-Texte RF/Uref/Uin hinten, GND/Us vorn an den richtigen Pads. Board-Ursprung vorne links, +y = Rückkante
  (J260/NEO-SMA bei y ≈ 105) → Draufsicht = Freigabebild. **Keine Us/RF-Vertauschung, keine Spiegelung.**
- Gegenüber C-6 exakt 180° gedreht (Us/RF diagonal, GND zwischen beiden, Uref auf Kante Uin–RF wie [DS]). Netzliste unverändert.
- Restrisiko liegt nur noch in der Nutzerangabe selbst (bindend); Erstbestückung: Uref ≈ 5 V und RF am Oszilloskop vor dem
  Einlöten der Nahbeschaltung bzw. Durchgang GND ↔ Gehäuse (in 02 §3a genannt) – als M2b-Schritt beibehalten.

### Punkt 2 – Umplatzierung (Luftlinien aus Pad-Koordinaten)

| Weg | Prüfer | Regel | |
|---|---|---|---|
| Uin → L1.2 / C32.1 / TP1 | 8,0 / 6,5 / 9,0 mm | EFC ≤ 30 | ✔ |
| RF → R91 / R221 / C223 | 6,8 / 8,1 / 6,2 mm | Abgriffe ≤ 10 | ✔ |
| RF → U203 A1 (hinter R221/C221) | 11,9 mm | Abgriff R221 ≤ 10 erfüllt | ✔ (Regel in 3e präzisiert) |
| `RF_TAP_BUF` (R223–C223–U206 +IN, MST) | 5,7 mm | ≤ 10 | ✔ (vorher 17 bzw. 81 mm) |
| U206 VCC → C227 100 nF / C228 10 µF | 2,8 / 4,6 mm | lokal | ✔; GND-Seite der C bei x 102,1, VEE (108,3/76,9) gegenüber → je ein GND-Via direkt an C227 und VEE (Phase D) |
| Us → C33 / C220 / C34 | 7,0 / 9,5 / 17,1 mm | C33 ≤ 10 | ✔ |
| Q280 D → R80 / OCXO_SW-Gruppe | ≈ 6 mm (MST 20,9 inkl. TP220, C281) | nah | ✔; V12-Zuleitung von hinten ≈ 85 mm ≥ 1,5 mm und `OCXO_GDRV` 73 mm (unkritisch, langsam) |
| `F_ADJUST` R102/RV2 → L1 | 81,7 / 82,6 mm | Guard | plausibel (≈ 83) |
| `OCXO_REF5V` Uref → JP220.1 | 53,4 mm | Guard | plausibel (≈ 53) |

- **Teiler in der Kammer (Arch. 3a/3d):** Gleichlauf zweier 100-ppm/K-Widerstände → Δ(Teilerverhältnis) ≈ k(1−k)·200 ppm/K ≈
  5·10⁻⁵/K → ≈ 2,5·10⁻⁴ V/K am Schleifer (Ersteller ≈ 2·10⁻⁴) → ≈ 2·10⁻¹¹/K bei 1·10⁻⁷/V. Außen (mehrere K Umgebungshub) wäre
  das ≥ 10⁻¹⁰, in der Kammer (mK) vernachlässigbar. Begründung **nachvollzogen**. L1/C32 (f_g ≈ 1,4 Hz, bei 10 MHz > 100 dB)
  am Pinende filtert Einkopplungen auf der langen hochohmigen `F_ADJUST`-Leitung wirksamer als die frühere Lage. Offen → F-55
  (GND-Bezug, CLK10M im selben Korridor).
- **U14/R90/C46/C47** unter dem MV89A (135/60 ± 5): ≥ 15 mm von allen Pins; Höhe 1,1 mm hängt weiter an
  `MV89A_STANDOFF_MM` = TBD (Blocker unverändert).
- Puffer-Streifen x 101,3–109,3 hält Trennrippe (x 96–98) und Gehäuse (x 109,5) frei; CPWG-Korridor (x ≈ 108,5 → y 36 → x 165 →
  J202) ist auf Platzierungsebene pad-frei (Prüfung Pads x 162,5–167,5 / y 9–37 und y 34–38,5: keine).

### Punkt 3 – F-46 bis F-52, C32

- **F-46:** 4 × `pcb_hole` Ø 3,4 an (10,5/28,5), (89,5/28,5), (10,5/99,5), (89,5/99,5) = `HOLES_CHAMBER`; Keepout Kreis r 3,7
  top+bottom. Nächste Pads: H3 5,2 mm, A1 7,6, FB7 7,7, JP220 10,8 mm; Unterseite (Heizarray) ≥ 19,6 mm (R75/R27) ✔.
  Hinweis: Die Löcher liegen genau auf der Wandmitte (x 10,5/89,5; y 28,5/99,5), also auf der Linie der noch fehlenden
  Kammer-Trennschlitze (02 §3d, Phase D) → Schlitzenden/Stege an den Löchern festlegen (F-57).
- **F-47:** Aufdruck aus `PANEL_IO["USB_C"]`, linksbündig 2 mm neben dem Ausschnitt, läuft von der Buchse weg; Vorschau
  (Kopie) zeigt ihn rechts neben der Buchse (Außenansicht) ✔.
- **F-48:** `pcb_cutout` rect 1,4 × 5,4 bei (163,2/70) und (163,2/84,5) → Edge-Cuts-Fräsung (innen), Breite 1,4 ≥ JLC-Minimum
  1,0 mm ✔; Fräserradius 0,5 → 5-mm-Lasche 1 mm dick passt auch mit Eckradien (Ecke liegt 0,42 mm vom Radiusmittelpunkt) ✔.
  Kupfer-Keepout 0,5 mm umlaufend; unter dem Blech (x 162–164,4, y 65–89,5) keine Pads; R253 1,9 mm vom Keepout ✔.
  Pendeln ±0,45 mm, Luft ≥ 1,75 mm ✔.
- **F-49:** D260 (182,6/97,6, 270°): K (VBUS) y 99,75, A (GND) y 95,45; Fanout-Streifen x 172,4–180,3 / y 98–102,4 frei ✔;
  K-Pad ↔ M2-Bolzen 1,3 mm (SW 4 über Ecke), Kante 1,25 mm ✔. Nebenbefund F-58 (Schirmlaschenpad ohne Netz).
- **F-50:** H4 (181,3/86,2): Scheibe Ø 7 frei zu C252 0,71 / C250 0,78 / R262 0,90 mm ✔ (Soll ≥ 0,5).
- **F-51:** durch C-7/C-8 erfüllt (Tabelle Punkt 2).
- **F-52:** 6 Typen nachgetragen, Refs ergänzt; `bom_check` PASS – aber Zählung fehlerhaft (F-54). Manuelle Stichprobe
  (C29823 → C32, C262; C1779 → C280; C17655 → R224/R225; C524799 → U206; C116660 → U203; C469397 → Q280) stimmt mit CSV.
- **C32 (O8):** C29823 = FH 1206B475K500NT, 4,7 µF 50 V **X7R** ±10 % 1206, basic, 969 k Lager ✔. Bessere Wahl als X5R 25 V
  (DC-Bias bei ≤ 5 V am 50-V-Typ klein, „kein Verlust“ leicht überzeichnet); Mikrofonie bleibt (Klasse II) → M3-Klopftest wie
  in O8. C0G-Größtwerte (330 nF C3837965) bestätigt.

### Punkt 4 – CPWG nachgerechnet (konforme Abbildung, Wadell/Gupta, h 1,51 mm, εr 4,5)

| Geometrie | t → 0 | t = 35 µm (Δ/2 … Δ) |
|---|---|---|
| 1,2 / 0,2 mm | **50,4 Ω** (εr 4,3: 51,4; 4,6: 49,9) | 46,6 … 42,3 Ω |
| 1,5 / 0,3 mm | 50,9 Ω | 48,3 … 45,4 Ω |
| 1,2 / 0,15 bzw. 0,25 mm (Ätztoleranz Spalt ±0,05) | 47,2 / 53,1 Ω | – |
| Mikrostreifen 1,2 mm ohne Koplanar-GND | 77,5 Ω | – |

Angabe 50 Ω für die Nullstärke-Näherung **bestätigt**; die Kupferdicke senkt Z₀ beim 0,2-mm-Spalt um 4–8 Ω, die
Spalt-Toleranz macht ±3 Ω. Bei 10 MHz und ≈ 120 mm (≪ λ/10 ≈ 1,5 m) mit Rückwärtsterminierung R226 ohne Folge → F-56 (Info).

### Punkt 5 – Panel-Elemente gegen Circuit-JSON

| Element | `params.py` | Circuit-JSON | |
|---|---|---|---|
| SMA 10 MHz | x 160 (Hülle `sma_10m_body` 156,8–163,2) | **J202 (165/6)** | ✗ 5 mm |
| SMA 1PPS | x 125 (Hülle `sma_pps_body` 121,8–128,2) | **J203 (151/6)** | ✗ 26 mm |
| Bauform | Winkel-SMA, Achse z = BOARD_TOP + 3,2 durch die Frontplatte | `SmaVerticalFootprint`, BWSMA-KE-Z001 (C496549, Pcbparts: senkrechte Platinen-SMA) | ✗ |
| USB-C | x 175,45 | J260 175,45 | ✔ |
| GPS-SMA | x 174,7 | Modul-SMA (J6 175,9, Modulgeometrie [M]) | ✔ (wie C-5) |
| LEDs PWR/PPS/LOCK | x 30/42/54, Frontplatte | Kabel über J204 (111/6), LEDs Handteil am Panel | ✔ (keine Platinenlage) |
| Nano-USB / LM35 | Rückwand x 50 / 80, Kabel | Panelbuchse/Kabel | ✔ (keine Platinenlage) |
| J7 „NEO Serial“ | – | (140/104), kein Panel-Element | – |

Seit AP-50 / Phase C (`a1a9d4b`, `1b9353a`) vorbestehend, nie geprüft: G-4/G-5 prüfen Frontausschnitte und Hüllkörper gegen eine
Lage, an der keine Buchse sitzt; an x 125 liegen R240/R245 (127/11–17), an x 165 kein Panelloch. → **F-53**.

### Befundliste Re-Test 7

| ID | Schwere | Befund | Empfehlung |
|---|---|---|---|
| F-53 | **Major** (Mechanik/Fertigung, vorbestehend) | Front-SMA: `PANEL_IO` SMA_10MHZ x 160 ↔ J202 x 165, PPS x 125 ↔ J203 x 151; Hüllkörper `sma_*_body` ebenso falsch. Zusätzlich Bauform: J202/J203 sind senkrechte Platinen-SMA (C496549, `SmaVerticalFootprint`), das Gehäuse rechnet mit Winkel-SMA durch die Frontplatte (Achse z 4,8) – so nicht montierbar | Bauform festlegen (Winkel-/Kanten-SMA, z. B. C530661 aus der CSV-Alternative, mit passendem Footprint an der Frontkante) und Footprint/Lage J202/J203 anpassen; dann `PANEL_IO`/`ENVELOPES` aus dem Circuit-JSON ableiten und in `check_enclosure.py` einen Abgleich Panel-Buchsen ↔ `pcb_component` (J202, J203, J260, ± 0,3 mm) ergänzen. CPWG-Korridor auf die neue Lage nachziehen |
| F-54 | Minor (Werkzeug/BOM) | `bom_check.py` bestimmt `assembly`/`library_type` je LCSC aus der **ersten** CSV-Zeile: C20917 (AO3400A) steht in Q01 (Q1–Q9, Unterseite, hand) **und** Q02 (Q240/Q261/Q281, top, jlc) → nicht gezählt. Richtig: **68 = 39 basic / 13 preferred / 16 extended**; md (67 = 38/13/16) und Szenariotabelle um 1 basic zu niedrig, Tool meldet trotzdem PASS | Typ zählen, wenn **eine** Zeile `assembly = jlc` hat; md/Tabelle korrigieren (Kosten unverändert, basic) |
| F-55 | Minor (Layout Phase D) | EFC-Bezug: Us-Strom (0,4–1,5 A) fließt jetzt vorn rechts hinein und aus dem GND-Pin vorn links zurück zur Quelle hinten rechts (J260/U261) – quer unter dem MV89A. EFC-Masse (C32 hinten rechts, R104 in der Kammer) liegt nicht am GND-Pin; 1 mV Masseversatz ≈ 1·10⁻¹⁰ und folgt dem OCXO-Heizstrom (Umgebungstemperatur). Zudem laufen `F_ADJUST`, `OCXO_REF5V` und `CLK10M` (5-V-Rechteck von U203 → U12) im selben hinteren Korridor y 85–90 | GND-Sternpunkt am MV89A-GND-Pin: Us-Rückstrom getrennt von der EFC-Bezugsmasse führen (eigene Bezugsleitung Pin → C32-GND/Teiler-GND oder Pour-Schnitt), `CLK10M` ≥ 3 mm/Guard zu `F_ADJUST`/`OCXO_REF5V`; Messpunkt in M3 (DC-Versatz GND-Pin ↔ R104-GND über Warm-up) |
| F-56 | Info (Layout-Vorgabe) | CPWG 1,2/0,2 mm = 50,4 Ω nur für Kupferdicke → 0; mit 35 µm 42–47 Ω, Spalt 0,2 mm toleranzempfindlich (±3 Ω) | Text „50 ± 2 Ω“ relativieren oder 1,5/0,3 mm (45–51 Ω) bzw. JLC-Impedanzrechner nutzen; bei 10 MHz funktional unkritisch |
| F-57 | Info (Werkzeug/Mechanik) | (a) G-5 „Bohrbild Platine“ nimmt das **jüngste** `circuit.json` aus `dist/`, ohne Bezug zum Quellstand → veralteter Build kann PASS/FAIL verfälschen. (b) Kammerklemmlöcher liegen auf der Wandmitte = Linie der künftigen Kammerschlitze (02 §3d); jeder neue `pcb_cutout` muss in `params.py` stehen (sonst G-5 ROT – gewollt). (c) `tools/__pycache__/bom_check.cpython-313.pyc` eingecheckt | (a) Zeitstempel JSON ≥ jüngste Quelle prüfen oder Build im Skript anstoßen; (b) Schlitzenden/Stege an den Löchern festlegen; (c) `.pyc` entfernen, `__pycache__/` in `.gitignore` |
| F-58 | Minor (Layout Phase D, vorbestehend) | J260: zweite Schirmlaschen-Pads (179,75/103,83) und (179,75/108,03) heißen `pin7/pin8_internal_1` und haben **kein Netz** (wie F-06); die C-8-Fanoutvorgabe „GND_A direkt an die Schirmlasche (179,75/103,83)“ zielt auf ein netzloses Pad (DRC/Router verbinden es nicht) | Footprint so anlegen, dass beide Laschen-Pads `pin7`/`pin8` = GND tragen (eigene Ports oder Netz explizit), oder GND_A an SH13 führen |

### Status der Vorbefunde

| ID | Status nach Re-Test 7 |
|---|---|
| O2/N11 (Blocker Pinlage) | **Erledigt** durch N13; Circuit-JSON entspricht dem Freigabebild (Punkt 1). Rest-[M] (Noppen, Gehäuse-GND, Gewicht, Stiftmaß) bleibt |
| F-46 | **Erledigt** (Löcher, Keepouts, G-5-Abgleich wirksam; Hinweis F-57b) |
| F-47 | **Erledigt** |
| F-48 | **Erledigt** (Schlitze fertigbar, Pendeln ±0,45 mm) |
| F-49 | **Erledigt** (Fanout frei, Abstände ✔); Nebenbefund F-58 |
| F-50 | **Erledigt** (Scheibe ≥ 0,71 mm frei) |
| F-51 | **Erledigt** (EFC 8 mm, `RF_TAP_BUF` 5,7 mm, C33 7,0 mm) |
| F-52 | **Teilweise erledigt** (CSV vollständig, Tool vorhanden); Zählung → F-54 |
| O8 (C32) | Teil umgesetzt (X7R 50 V 1206); Mikrofonie-Test M3 offen |

### Urteil M2/G2 nach Re-Test 7: **PASS mit Auflagen** (Fertigungsfreigabe weiter blockiert)

- Netzliste PASS (unverändert gegenüber C-6, 0 unerklärt), v42-Regression PASS, Typecheck/Netlist-Check PASS, Gehäuseprüfung
  71/71 GRÜN, Vollbuild 13 Meldungen weniger, keine neue Fehlerart.
- **MV89A-Pinlage im gebauten Circuit-JSON = N13** (Us → `VCC_OCXO` vorn rechts, RF → `OCXO_RF` hinten links, Top-Lage, keine
  Spiegelung). F-46–F-51 erledigt, neue G-5-Prüfung nachweislich wirksam.
- Neu: F-53 (Front-SMA Lage und Bauform, vorbestehend) wird Fertigungsblocker; F-54/F-55/F-58 vor bzw. in Phase D.

**Fertigungsblocker (aktualisiert):**
1. **F-53: Front-SMA J202/J203 – Bauform (senkrecht ↔ Winkel durch die Frontplatte) und Lage ↔ `params.py`** – `sheets/panel_io.tsx`, `enclosure/params.py`
2. Footprints USB-C 6P (kein Datenblatt) und SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`
3. Ohne Marke, aber blockierend: MV89A-Bodenauflage/Abstandsnoppen (U14 darunter, F-48b) und Gehäuse-GND; EFC-Sweet-Spot und
   Uin-Eingangswiderstand (O3, F-07/F-08) vor Festlegung R103/R104

**Entfallen gegenüber Re-Test 6:** Blocker MV89A-Pinlage (O2/N11 → N13), Blocker F-46.

**Erledigt durch Re-Test 7:** F-46, F-47, F-48, F-49, F-50, F-51; O2-Pinlage.

**Auflagen Phase D/G3:** F-05, F-06, F-14, F-24, F-22/F-23/F-25, F-35 (Test M2a), F-39 (M3-Thermik, Modul vermessen), F-44
(Lochlage M2), F-54, F-55, F-58; M2b: Plausibilität Pinlage an der Erstbestückung (Uref ≈ 5 V, RF am Oszilloskop, GND ↔ Gehäuse).

**Offen, nicht blockierend:** F-07, F-08, F-18, F-20, F-26, F-27, F-30, F-31, F-32 (EPAD-Maß), F-33, F-52 (Rest → F-54), F-56, F-57,
O8 (Mikrofonie M3).

Reproduktion wie oben, zusätzlich: Builds in `git archive`-Kopien beider Commits; Pad-/Netzlage aus `pcb_plated_hole`/`pcb_smtpad`
+ `source_trace` des v5-Builds; G-5-Negativtest mit manipulierten JSON-Kopien (`GPSDO_CIRCUIT_JSON=…`,
`check_enclosure.check_board_holes()`); `python3 -I tools/bom_check.py <v5>/circuit.json --md production/jlcpcb/parts_selection.md`
plus unabhängige Zählung (Typ gilt als JLC, wenn eine CSV-Zeile `assembly = jlc` hat); CPWG nach Wadell/Gupta (elliptische
Integrale, Dickenkorrektur Δ = 1,25 t/π · (1 + ln(4πw/t))).

---

## Re-Test 8 (Paket C-9, Commit `a614b64` gegen `e5ed059`)

Prüfer: unabhängiger V&V (nicht Ersteller). Geprüft: `lib/panel_io.json`, `lib/mechanics.ts`, `lib/footprints/panel_io_sma.tsx`,
`cpwr_footprints.tsx`, Sheets panel_io/usbpd/ocxo/dac, `enclosure/params.py`/`enclosure.py`/`check_enclosure.py`/README,
`tools/bom_check.py`, CSV/MD, Doku 02/04/READMEs. Alle Builds in einer `git archive`-Kopie von `a614b64` im Scratchpad;
Vorher-Stand = Re-Test-7-Builds von `06ea1e7` (Hardware identisch mit `e5ed059`, dort nur der Bericht). Repo-`dist/` und
`enclosure/preview` unverändert. Pcbparts live 2026-12-06: C496551 (`jlc_get_part` live, `jlc_get_pinout` footprint=true),
`cse_get_kicad` „BWSMA-KWE-Z001“ → kein ECAD-Modell; LCSC-/pcbparts-Datenblatt über den Proxy nicht erreichbar (403 bzw. Host
nicht freigegeben) → Körpermaße bleiben auch für den Prüfer unbelegt.

### Wiederholte Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck` | **PASS** (Exit 0; JSON-Import über `resolveJsonModule`) |
| `npx tsci check netlist index.tsx` | **PASS** (0 Errors, 0 Warnings) |
| Build `check/ap27.tsx` v5 / v42 | PASS (Exit 0) |
| v5-Diff (`intended_changes.json`, 124 Einträge) | **PASS**: 0 unerklärt, 0 fehlerhafte Einträge; 212 Netze, 688 Pins, 255 Bauteile. Export v5 alt ↔ neu: einzige Änderung `GND` + `J260.9`, `J260.10`; die Netze `unconnected-(J260-Padpin7/8_internal_1)` entfallen (214 → 212). Erklärung „nur J260.9/J260.10 neu auf GND (add_part)“ **korrekt** (CHG-PWR-16 deckt J260 als add_part; damit prüft der Diff J260-Pins nicht einzeln – unabhängig nachgesehen, s. Punkt 5) |
| v42-Regression (`--changes none`) | **PASS**: 0 Abweichungen (nur `U8/U9.pin2_internal_1`, F-06) |
| Vollbuild `index.tsx` v5 alt / neu | beide Exit 1; 658 → **660** (631 port_not_connected / 15 / 11 / 2 / 1). Differenz vollständig: −`J260.SH13`, −`J260.SH14`, +`J260.SH13A/SH13B/SH14A/SH14B` (je „not connected to GND by a PCB trace“, ungeroutet wie alle). **Keine** neue Overlap-/Courtyard-/Clearance-Meldung durch die Winkel-SMA, keine neue Fehlerart |
| `check_enclosure.py` (Kopie, `build.py` vorher, fester Pfad `dist/index/circuit.json` aus dem Vollbuild) | **PASS 74/74 GRÜN**, neu „Panel-Steckverbinder“ (4 Lageprüfungen, Δ 0,000 mm; Pads ab y 0,55, Körperfront y 1,03) und 2 × „Gewinde SMA Front“ (Überstand 3,37 ≥ 3,0 mm) |
| G-5 Negativtest (eigene JSON-Kopien) | **wirksam**: J202 +0,5 mm in x (Bauteil samt Pads) → ROT „Δ 0,50 … PANEL_IO … Stift fehlt“; J203 +0,4 mm in y → ROT; J6 −0,4 mm → ROT (PANEL_IO GPS_SMA); J202 −0,35 mm in y → ROT; J260 +0,25 mm → GRÜN (in Toleranz, richtig); J260 Rotation 0 → ROT; J203 LCSC C496549 → ROT; J202 Signalstift gelöscht → ROT; GND-Bohrungen Ø 1,5 → ROT; J204 fehlt → ROT. **Frische:** `panel_io.json` nach dem JSON berührt → beide Platinenprüfungen ROT „veraltet … neu bauen“, mtime zurückgesetzt → GRÜN; JSON fehlt → ROT. Hinweis: Nur `center` zu verschieben bleibt GRÜN – die Prüfung nutzt korrekt `footprint_origin` (das tscircuit beim Verschieben mitführt) |
| `tools/bom_check.py` (v5-Vollbuild) | **PASS**: 73 Design-Typen, 242 Teile; „68 = 39/13/16 – stimmt“, C20917 als gemischt bestückt erkannt. Unabhängige Zählung (Typ JLC, wenn eine Zeile `assembly = jlc`): 68 = 39 basic / 13 preferred / 16 extended ✔. Stichprobe: C496551 → J202/J203 (Design und CSV, `hand`, extended, 88 k Lager, 0,52 USD) ✔; md-Szenariotabelle je +1 basic ✔ |
| `.pyc`/`.gitignore` | keine `.pyc`/`__pycache__` mehr versioniert, `.gitignore` im Wurzelverzeichnis ✔ |

### Punkt 1 – Winkel-SMA: Footprint gegen Pcbparts

| Merkmal | Pcbparts (EasyEDA `SMA-TH_BWSMA-KWE-Z001`) | `SmaRightAngleFootprint` / Circuit-JSON | |
|---|---|---|---|
| Teil | C496551 BWSMA-KWE-Z001, BAT WIRELESS, „Style: Elbow“, 50 Ω, THT, extended, 88 k | `SMA_RA.lcsc`/`mpn`, J202/J203 `supplier_part_numbers` C496551 | ✔ |
| Pads 1–4 | (±2,55/±2,55), Ø 2,2, Bohrung 1,6 | J202: (162,45/1,65), (162,45/6,75), (167,55/1,65), (167,55/6,75), Ø 2,2/1,6 | ✔ |
| Pad 5 | (0/0), Ø 2,0, Bohrung 1,3 | J202 (165/4,2), J203 (149/4,2), Ø 2,0/1,3 | ✔ |
| Restring | – | GND 0,30, SIG 0,35 mm (JLC ≥ 0,18) | ✔ |
| Netze (Export) | Symbol nennt nur Nummern; Mittelstift = Innenleiter (SMA-Bauart) | `RF_SMA` = C225.2, **J202.5**, TP222.1; `PPS_OUT` = **J203.5**, R241–R244.2; J202.1–4/J203.1–4 = `GND` | ✔ |
| Kantenabstand | JLC Kupfer ↔ Fräskante ≥ 0,20 mm (Pcbparts DFM; Vorgabe hier ≥ 0,3) | vordere Pads 0,55 mm, Bohrungskante 0,85 mm von y = 0 | ✔ |
| Nachbarn | – | nächste Pads: J203 ↔ R241 2,8 mm, J202 ↔ R280 ≥ 3,9 mm (konservativ, Diagonale) | ✔ |

- Der Footprint ist punktsymmetrisch, die y-Spiegelung EasyEDA ↔ tscircuit wirkungslos; Pinnummern 1–4 sind alle GND, daher
  keine Vertauschungsgefahr. Steckgesicht −y ist im Footprint nur als Silk-Doppellinie und im Gehäusemodell abgebildet –
  die **Lage des Körpers relativ zum Stiftquadrat** (mittig, Körperfront 3,175 mm vor Stiftmitte), die **Gewindelänge 8 mm**
  und die **Achshöhe 3,2 mm** sind Annahmen [A]; für den Prüfer ebenfalls nicht belegbar (kein ECAD, kein Datenblatt).
- Lage zur Kante: Körperfront y 1,03 liegt 1,0 mm **hinter** der Platinenkante, das Gewinde ragt 7,0 mm über die Kante hinaus.

### Punkt 2 – Mechanik (eigene Maßkette, y in Boardkoordinaten, außen = −y)

| Maß | Wert |
|---|---|
| Körperfront / Gewindeende [A] | y +1,03 / −6,97 |
| Platinenkante / Panel innen / Senkungsgrund / Panel außen / Gehäuselippe | 0 / −2,0 / −3,6 / −5,0 / −7,0 |
| Außen: Scheibe 0,5 + Mutter 2,0 ab Senkungsgrund → Mutteraußenseite | y −6,1 |
| **Freies Gewinde vor der Außenmutter** | **0,87 mm (≈ 1,2 Gänge à 0,706 mm)** |
| Freies Gewinde ohne Außenmutter, ab Senkungsgrund / ab Panel außen | 3,37 / 1,97 mm |
| Raum für die Kontermutter innen: Panel innen ↔ **Platinenkante** | **2,0 mm** (Prüfung rechnet 3,03 ab Körperfront) |
| Kontermutter SW 8, Eckmaß 9,24, Achse z = 4,8 → Unterkante z 0,18 | 1,42 mm unter der Bestückseite (z 1,6) |
| J202 ↔ J203 Mitte–Mitte | 16 mm (≥ 12 ✔); Steg zwischen den Senkungen Ø 13 = 3 mm; LEDs x 30–54 weit weg; Seitenwand innen x 193 ✔ |

- **Steckeingriff nicht berücksichtigt (→ F-59):** Die ZUS-Prüfung verlangt nur Scheibe + Mutter + 0,5 mm. Ein SMA-Stecker
  braucht aber selbst freies Gewinde: seine Kupplungsmutter schiebt sich beim Verschrauben über die Bezugsebene der Buchse
  hinaus auf deren Gewinde (Prüferannahme ≈ 3–4 mm für vollen Eingriff, typ. SMA-Kupplungsmutter; MIL-STD-348 nicht im Repo).
  Mit montierter Außenmutter bleiben 0,87 mm – **der Stecker lässt sich nicht verschrauben**. Ohne Außenmutter wären 3,4 mm
  im Senkungsraum (Ø 13 nimmt die Kupplungsmutter Ø ≈ 9,2 auf) knapp, dann geht das Anzugsmoment aber in die Lötstellen
  (4 THT-Stifte + Platinenbefestigung), und die Frontplatte ist nicht geklemmt.
- **Kontermutter (→ F-60):** Über der Platine (y ≥ 0) kann die Mutter nicht drehen (Ecken bzw. Flächen 0,8–1,4 mm unter der
  Bestückseite); sie passt nur in die 2,0-mm-Lücke Platinenkante ↔ Panel – ohne Spiel und nur bei Mutterdicke ≤ 2,0 mm
  (gängige SMA-Panelmuttern 2,0–2,4 mm [A]). Die Montagefolge „Kontermutter bis kurz vor den Körper drehen“ (enclosure/README)
  ist so nicht ausführbar. Ohne Kontermutter zieht die Außenmutter die Buchse nach vorn (Körperfront 3 mm hinter dem Panel)
  → Zug auf die Lötstellen.
- **Abhängigkeit von den TBD-Maßen:** Überstand und Steckeingriff hängen 1 : 1 an Körperfront und Gewindelänge [A]; die
  Reserve der jetzigen Prüfung beträgt 0,37 mm. Die Stiftlage (y 4,2) geht in die Gerber-Daten ein → **vor der Bestellung**
  zu klären (Fertigungsblocker), nicht erst am Muster.

### Punkt 3 – `panel_io.json` als gemeinsame Quelle

- Platine: `PANEL_POS.J202/J203/J260` aus der JSON (`mechanics.ts` → `panel_io.tsx`, `usbpd.tsx`), Footprintmaße aus `SMA_RA`;
  keine Restzahlen 165/149/175,45 in den Sheets. Gehäuse: `PANEL_IO`-x (PPS, SMA_10MHZ, USB_C, GPS_SMA), `sma_*_body`,
  `usbc_body`-x, Achshöhe und Gewinde aus der JSON; `assert` gegen fehlende x ✔.
- Restduplikate (→ F-61, Info): **J6** wird weiter in `controller.tsx` (`atK` J6: 175,9/73,9) platziert, die JSON führt die Lage
  nur als Kopie (durch G-5 abgesichert, Negativtest wirksam); `usbc_body`-y, NEO-Hüllkörper und `NEO_HOLES` bleiben in
  `params.py` von Hand (NEO_HOLES über „Bohrbild Platine“ abgesichert). `BOARD_SOURCES` erfasst `scripts/` und die
  tscircuit-Version nicht (Frische nur für Quellen).
- G-5-Frische und Lageprüfung nachweislich wirksam (Tabelle oben).

### Punkt 4 – CPWG unabhängig nachgerechnet

| Verfahren (h 1,51, εr 4,5, t 35 µm) | 1,2 / 0,3 mm |
|---|---|
| Wadell (konforme Abbildung, GND-Gegenlage), t → 0 | 55,3 Ω |
| + Dickenkorrektur Gupta Δ = 0,098 mm (Δ … Δ/2, Mitte 0,75 Δ) | 49,1 … 52,3 Ω, nominal 50,8 Ω (= Ersteller) |
| **2-D-Finite-Differenzen** (Laplace, Leiter 35 µm, Seitenmasse 3,1 mm, Gitter 10 / 7 µm) | **52,6 / 53,2 Ω** (ε_eff 2,69–2,71) |
| Ecken w ±0,05, s ±0,05, εr 4,3–4,7, h 1,45–1,55, Δ/2…Δ zusammen | 44,4–56,7 Ω |

Ergebnis: 50 Ω-Ziel **bestätigt**, die Feldrechnung liegt eher bei 52–53 Ω (Gupta-Korrektur überschätzt die Dickenwirkung
leicht). Die angegebene Spanne 45,3–55,6 Ω enthält die Leiterbreiten-/h-Toleranz nicht; mit allen Ecken knapp ±12 % → F-62
(Info). Bei 10 MHz und Rückwärtsterminierung funktional unkritisch; JLC-Rechner wie vorgesehen.

### Punkt 5 – J260-Schirm (F-58)

- Circuit-JSON: vier Langlöcher mit eigenen Ports SH13A (171,15/103,83), SH13B (179,75/103,83), SH14A (171,15/108,03),
  SH14B (179,75/108,03); Export: `GND` enthält J260.5–J260.10; **keine** `*_internal_*`-Pads mehr an J260 (übrig nur U8/U9 v42-Erbe,
  F-06). Fanout-Hinweis GND_A → SH13B (179,75/103,83) zielt jetzt auf ein GND-Pad ✔. Vollbuild: +2 „port not connected“ (4 statt 2
  Schirmports) – erwartet, beim Routen anbinden.

### Punkt 6 – F-55/F-57b (Doku)

- F-55: Regeltabelle (Sternpunkt GND-Pin, Bezugsbahn zu C32.2/Kammerbrücke, Us-Rückstrom getrennt, CLK10M ↔ F_ADJUST/OCXO_REF5V
  ≥ 3 mm + Guard, M3-Messpunkt) in Arch. 3e, `ocxo.tsx`, `dac.tsx` – sachlich richtig, als Layout-Vorgabe ausreichend; Nachweis
  im Layout (Phase D).
- F-57b: Schlitze laufen durch die Klemmlöcher, Bohrbild im selben Schritt nachziehen – festgelegt ✔.
- Nebenbefund: `parts_selection.csv` von CRLF auf LF umgestellt (Diff 156 Zeilen für 1 inhaltliche Zeile) → F-63 (Info).

### Befundliste Re-Test 8

| ID | Schwere | Befund | Empfehlung |
|---|---|---|---|
| F-59 | **Major** (Mechanik, Fertigungsblocker) | Front-SMA-Maßkette ohne Steckeingriff: mit Scheibe + Außenmutter in der Senkung bleiben vom 8-mm-Gewinde [A] nur **0,87 mm** frei – ein SMA-Stecker braucht ≈ 3–4 mm [A]; ZUS „Gewinde SMA Front“ ist GRÜN, prüft aber nur Scheibe + Mutter + 0,5. Alle Maße hängen an unbelegten Körpermaßen (Körperfront, Gewindelänge, Achshöhe) von C496551, die über die Stiftlage y 4,2 in die Gerber eingehen | Vor Bestellung: Maßzeichnung C496551 beschaffen (LCSC-Datenblatt, Nutzer) oder Muster vermessen. Befestigungskonzept so wählen, dass ≥ 3,5 mm Gewinde vor jeder Mutter frei bleibt: z. B. Variante mit langem Gewinde (≥ 11 mm, z. B. „KWE“-Langgewinde), oder Panel nur als Durchführung ohne Mutter (Moment über Lötstellen bewusst akzeptieren), oder `GAP_FRONT`/Panel lokal dünner. ZUS-Prüfung um den Steckeingriff erweitern |
| F-60 | Minor (Mechanik/Montage) | Kontermutter innen: Platz nur 2,0 mm (Platinenkante ↔ Panel innen), nicht 3,03 (Körperfront); über der Platine kann die SW-8-Mutter (Eckmaß 9,24, Achse 3,2 über der Bestückseite) nicht drehen. Nullspiel, Mutterdicke 2,0 [A]; Montagefolge im README nicht ausführbar. Ohne Kontermutter Zug der Außenmutter auf die Lötstellen | Mit F-59 lösen (Konzept ohne Kontermutter oder Platz schaffen); `sma_thread_check` gap_in ab Platinenkante rechnen und Mutter-Eckmaß gegen die Platine prüfen |
| F-61 | Info (Single Source) | J6-Lage doppelt (`controller.tsx` atK und `panel_io.json`), `usbc_body`-y, NEO-Hüllkörper händisch; `BOARD_SOURCES` ohne `scripts/`/Paketversion | J6 aus `PANEL_POS` platzieren oder Duplikat bewusst dokumentieren (G-5 sichert ab) |
| F-62 | Info (Layout-Vorgabe) | CPWG-Toleranzangabe 45,3–55,6 Ω ohne Leiterbreiten-/h-Toleranz; vollständig 44,4–56,7 Ω; Feldrechnung nominal ≈ 53 Ω | Text auf „≈ 51–53 Ω nominal, Ecken 44–57 Ω“ korrigieren; JLC-Rechner (bereits vorgesehen) |
| F-63 | Info (Repo) | `parts_selection.csv` Zeilenenden CRLF → LF (ganze Datei im Diff) | `.gitattributes` (`*.csv text eol=lf`) oder bewusst belassen |

### Status der Vorbefunde

| ID | Status nach Re-Test 8 |
|---|---|
| F-53 | **Teilweise erledigt**: Bauform Winkel-SMA, Footprint = Pcbparts, Lage/Hüllkörper aus gemeinsamer Quelle, G-5-Abgleich wirksam, CPWG-Endpunkt nachgezogen. Offen: Maßkette/Steckeingriff → **F-59**, Kontermutter → F-60 |
| F-54 | **Erledigt** (Tool, md, Szenariotabelle; unabhängige Zählung 68 = 39/13/16) |
| F-55 | **Umgesetzt als Layout-Vorgabe** (Arch. 3e, Sheets); Auflage Phase D + M3-Messung |
| F-56 | **Erledigt** (1,2/0,3 mm, unabhängig bestätigt; Textkorrektur F-62) |
| F-57 | a **erledigt** (fester Pfad + Frische, Negativtest), b **festgelegt** (Umsetzung Phase D), c **erledigt** |
| F-58 | **Erledigt** (4 Schirmports GND, keine netzlosen J260-Pads; Routing Phase D) |

### Urteil M2/G2 nach Re-Test 8: **PASS mit Auflagen** (Fertigungsfreigabe weiter blockiert)

- Netzliste PASS (einzige Änderung J260.9/10 → GND, erklärt), v42-Regression PASS, Typecheck/Netlist-Check PASS, Vollbuild ohne
  neue Fehlerart (+2 erwartete Schirmport-Meldungen), Gehäuseprüfung 74/74 GRÜN, neue G-5-Prüfungen (Lage, Footprint, Frische)
  nachweislich wirksam, BOM-Zählung richtig.
- F-53 ist in Lage, Bauform und Datenfluss gelöst; der Fertigungsblocker verlagert sich auf die **Maßkette der Front-SMA**
  (F-59): Mit dem vorgesehenen Mutter-Konzept ist kein Stecker anschließbar, und die Stiftlage hängt an unbelegten Körpermaßen.

**Fertigungsblocker (konsolidiert):**
1. **F-59 (+ F-53-Rest, F-60): Front-SMA J202/J203** – Maßzeichnung C496551 (Körperfront, Gewindelänge, Achshöhe) belegen;
   Befestigungskonzept mit ≥ 3,5 mm freiem Gewinde für den Stecker; danach Stiftlage `panel_io.json` bestätigen und ZUS-Prüfung
   um Steckeingriff/Kontermutter erweitern.
2. Footprint USB-C 6P J260 (kein Herstellerdatenblatt, EasyEDA-Stand) und SMD-Elko-Polarität Pad 1 = Plus (C19, C21, C34) – `cpwr_footprints.tsx`.
3. MV89A-Bodenauflage/Abstandsnoppen (`MV89A_STANDOFF_MM` TBD, U14/R90/C46/C47 darunter) und Gehäuse-GND; EFC-Sweet-Spot und
   Uin-Eingangswiderstand (O3, F-07/F-08) vor Festlegung R103/R104.

**Auflagen für Phase D (Layout/G3):** F-05, F-06, F-14, F-22/F-23/F-25, F-24, F-44 (Lochlage M2), F-55 (Masse-Regeln Arch. 3e),
F-56/F-62 (CPWG 1,2/0,3 mm, JLC-Rechner, Via-Zaun, Korridor bis J202 165/4,2), F-57b (Kammerschlitze durch die Klemmlöcher,
Bohrbild/`params.py` im selben Schritt), F-58 (vier Schirmpads J260 anbinden), F-61; nach jeder Lageänderung `npm run build` +
`check_enclosure.py` (Frischeprüfung).

**Messungen am Muster:** M2a F-35; M2b Pinlage-Plausibilität MV89A (Uref ≈ 5 V, RF am Oszilloskop, GND ↔ Gehäuse); M3 F-39
(Thermik, Modul vermessen), F-55 (DC-Versatz GND-Pin ↔ R104.2 über den Warm-up < 50 µV), O8 (Mikrofonie C32, Klopftest), O10
(Gehäuse-Messwerte laut enclosure/README); Front-SMA: Körpermaße bestätigen und Steckprobe mit Drehmomentschlüssel (falls F-59
bis dahin nur rechnerisch geschlossen).

**Offen, nicht blockierend:** F-07, F-08 (s. Blocker 3), F-18, F-20, F-26, F-27, F-30, F-31, F-32 (EPAD-Maß), F-33, F-63.

**Erledigt durch Re-Test 8:** F-54, F-56, F-57a/c, F-58; F-53 teilweise.

Reproduktion wie oben, zusätzlich: `git archive a614b64` in den Scratchpad, dort `npm run build` (Vollbuild, liefert den festen
Pfad für G-5), `check/ap27`-Builds v5/v42, `circuit_to_netlist.mjs` + `netlist_diff.py`; Fehlerlisten alt/neu als Multimenge
(Typ, Meldung) verglichen; `enclosure/build.py` + `check_enclosure.py` in der Kopie; Negativtest: JSON-Kopien mit verschobenem
Bauteil (`center`, `footprint_origin`, Pads/Ports gemeinsam), geänderter LCSC/Rotation/Bohrung, gelöschtem Stift/Bauteil, sowie
`os.utime` auf `lib/panel_io.json` (Frische), jeweils `GPSDO_CIRCUIT_JSON=…` und `check_panel_connectors()`/`check_board_holes()`;
CPWG zusätzlich mit eigenem 2-D-FD-Löser (Energie-Methode C = ε₀ Σ ε ΔV², Z₀ = 1/(c·√(C·C_Luft))).
