# GPSDO V4.2 → V5 (tscircuit / MV89A) – Anforderungen

Quelle: Nutzerinterview 2026-12-05. Basis-Design: Lars Walenius & Paul Versteeg, GPSDO V4.2
(Blog: https://www.paulvdiyblogs.net/2023/06/gpsdo-version-4.html). Lizenz siehe LICENSE.

## Ausgangsmaterial im Repo (keine KiCad-Quellen vorhanden!)
- `GPSDO V4_2.GERBER.zip` (Gerber, Drill, PCBWay_netlist.ipc, PCBWay_positions.csv)
- `JLCPCB_production.zip` (bom.csv, positions.csv, netlist.ipc, Gerber)
- `GPSDO V4_2-BOM.csv`, `GPSDO V4_2-top.pos`, `GPSDO V4_2-bottom.pos`, `ibom.html`
- Schaltplanbilder: `OCXO.png`, `Heater.png`, `DAC.png`, `Controller.png`, `Power.png`
- Firmware: `gpsdo_V4_2.ino` (Arduino Nano, DAC8531 über SPI SS=D12, MISO=D9, CLK=D7)
- QA-PDFs zur BOM

## R1 – Konvertierung
- R1.1 Design in **tscircuit** (TypeScript/TSX) neu erstellen, rekonstruiert aus IPC-Netzliste + Schaltplan-PNGs + Positionsdaten. Gerber selbst sind nur Referenz für Outline/Platzierung.
- R1.2 Netzliste des neuen Designs muss gegen die Original-IPC-Netzliste nachvollziehbar abgeglichen werden (Abweichungen nur durch beabsichtigte Änderungen unten).

## R2 – OCXO
- R2.1 Morion **MV89A** (12 V, eigener Ofen) ersetzt CTI OC5SC25 / Bliley NV47M1008.
- R2.2 Kein offizielles Datenblatt vorhanden. Quellen: `docs/datasheets/Basteltagebuch-MORION-MV89A_v03.pdf`
  (DK7JB/DL3OP, Schaltplan S. 22: Anschlüsse UE=+12V, GND, 1Out (RF), Uat (EFC), Ref +5V (Referenzausgang);
  intern L4940V10-Regler, Außenofen ~80 °C, Innenofen ~83 °C, stationär nach ~8 min).
  **Nutzervorgabe: EFC (Regelpin) 0–5 V.** Gehäusemaße/Pinraster: die üblichen, im Internet veröffentlichten
  MV89A-Maße verwenden (Quelle im Design dokumentieren); Pin-Zuordnung vor Fertigung per Messschieber/Durchgangsprüfung
  am realen Bauteil bestätigen lassen (Checkliste für Nutzer).
- R2.3 EFC-Ansteuerung (DAC8531 + REF5040 = 0–4,096 V) an den EFC-Bereich des MV89A anpassen (Skalierung/Offset prüfen), Sinusausgang → Logikpegel für 74HC390/74HC4046 und 10-MHz-Ausgang sicherstellen.
- R2.4 Versorgung: MV89A Warm-up-Strom bei 12 V berücksichtigen.

## R3 – Heizung (thermische Stabilisierung der Regelelektronik)
- R3.1 Die PCB-Heizung (68R-2512-Array, AO3400, OPA1641-Regler, LM45) **bleibt** – Zweck: Stabilisierung der gesamten Regelung (DAC, Referenz, TIC) außerhalb des MV89A, siehe Blog.
- R3.2 Heizelemente (68R 2512 + AO3400) auf die **Rückseite**, werden **von Hand bestückt**.
- R3.3 Sollwert ggf. an MV89A/Gehäuse anpassen (bisher 51 °C), Grenze PETG (Glasübergang ~75–80 °C) beachten.

## R4 – Fertigung JLCPCB
- R4.1 **Economic PCBA, nur Oberseite**; alle SMD außer Heizung oben. Basic Parts bevorzugen, Extended minimieren (LCSC-Teilenummern angeben).
- R4.2 Liefern: Gerber, BOM (JLC-Format mit LCSC#), CPL/Positions (JLC-Format), Liste Handbestückung.
- R4.3 Arduino Nano und NEO-GPS bleiben **steckbare Module** (Buchsenleisten). GPS-Modul hat eigene SMA-Buchse auf seiner Platine.

## R5 – Anschlüsse / Power
- R5.1 Versorgung über **USB-C PD** (12-V-Trigger, z. B. CH224K/HUSB238), Leistungsbudget inkl. Warm-up MV89A + Heizung prüfen; ggf. Fallback.
- R5.2 **Zwei Buchsen**: USB-C nur Power (PD); Nano-USB separat über Panel-Kabel nach außen (Serial-Log).
- R5.3 10 MHz auf **SMA/BNC** (Board-Buchse, durch Gehäuse).
- R5.4 **1PPS-Ausgang** + **Status-LEDs** (Power, GPS/PPS, Lock) in der Frontplatte.
- R5.5 GPS-Antenne: SMA vom GPS-Modul durch Gehäuse zugänglich machen.

## R6 – Gehäuse
- R6.1 3D-gedruckt, **PETG**, Drucker **Anycubic S1, 250×250 mm** Bauraum.
- R6.2 Thermische Isolierung: **Doppelwand mit ~5 mm stehendem Luftspalt** (Innengehäuse um Board/OCXO + Außengehäuse), rein gedruckt.
- R6.3 Parametrisches CAD (CadQuery/Python im Repo, STL/STEP-Export), Bohrungen für alle Anschlüsse aus R5.

## R7 – Prozess
- Subagenten: Projektplaner, Systemarchitekt, unabhängiger V&V-Planer; Ausführung durch unabhängige Subagenten; Verifikation durch Agenten, die nicht selbst implementiert haben.
- Tools verfügbar: Node 22 + npm (`tscircuit`, `@tscircuit/cli`), Python 3 + pip (`cadquery`), Pcbparts-MCP (JLC-Suche) im Hauptagenten.

## Nachträge Nutzer (2026-12-05)
- N1 **Platine darf größer werden** als 100,354 × 80 mm (Platz für Umzug der Rückseiten-Teile nach oben, Panel-Buchsen, USB-C-PD).
- N2 **Kein Verpolschutz (D2/SS54) bei USB-C-PD** – entfällt; volle 12 V gehen an den MV89A.
- N3 Gehäuse: **Innenraum darf vergrößert werden**, um die Heizungs-/Temperaturmarge einzuhalten (Sollwert ≥ 5 K über max. Innentemperatur, Wand ≤ 60 °C wegen PETG).
- N4 **USB-C-PD nur 12 V** (kein 15-V-Fallback). Netzteil muss ein 12-V-PDO ≥ 1,5 A bieten; das wird in der Doku/am Gehäuse vermerkt. Fehlt 12 V → PWR-LED rot, keine Versorgung.
- N5 **Umgebungstemperatur 15–35 °C.** Sollwert, Heizleistung und Gehäuse-R_th sind darauf auszulegen; Wand ≤ 60 °C (PETG) bleibt hart.
- N6 **10-MHz-Ausgang: Sinus** (SMA), kein Rechteck-Ausgang nötig.
- N7 Nutzer hat ein **MV89A-Datenblatt gefunden** → wird nach `docs/datasheets/` geliefert; bis dahin Annahmen.
- N8 **Offizielles Datenblatt** `docs/datasheets/Morion_MV89_datasheet_rev1_2012.pdf` (Rev. 1, April 2012) ersetzt die Annahmen:
  Us 12 V ±5 %; Strom stationär < 350 mA @25 °C (still air), **Warm-up-Spitze < 1,5 A**; EFC (Uin) 0…+5 V, Ziehbereich > ±2,5·10⁻⁷;
  Uref +5 V; Ausgang **Sinus +7 ±2 dBm an 50 Ω ±5 %**; Oberwellen > 30 dBc; Warm-up < 15 min auf ±5·10⁻⁸.
  **Gehäuse 51 × 51 × 38 mm** (nicht 36×27!), Pins Ø 1 mm, Pinabstände 40,6 mm (Us, GND, Uin, Uref, RF). Lagerung −55…+80 °C;
  Betriebsbereich je nach Variante (A 0…+55 °C, B −10…+60 °C …).
  Exakte Pinkoordinaten sind aus der Zeichnung nicht vollständig bemaßt → vor Fertigung am Bauteil nachmessen.
- N9 ~~**Netzteil 12 V / 2 A mit Heizsperre**~~ **– ersetzt durch N12 (2026-12-06).** (Ersetzte ursprünglich „≥ 1,5 A“ aus N4.) Die Platinenheizung wird gesperrt (`HTR_INH`), solange der MV89A im Warm-up viel Strom zieht. Die Freigabe erfolgt **anhand des gemessenen Stromverbrauchs** (Strommessung im 12-V-Pfad, z. B. Shunt + Messverstärker auf einen ADC-Pin des Nano; Freigabe mit Hysterese, wenn I_MV89A unter eine Schwelle fällt).
- N10 **Zwei-Zonen-Thermik bestätigt**: MV89A belüftet im Außengehäuse; nur der Regelkern (REF, DAC, TIC, Heizung) in der gedämmten Doppelwandkammer (innen ca. 70×62×34 mm), Sollwert 51 °C. Ersetzt R6.2 im Sinne von Architektur Rev. B.
- N11 MV89A-Pinlage: Nutzer verweist auf http://ve2azx.net/technical/MV89A-1.pdf, Folien 17/18 (abrufen und auswerten; bis dahin BLOCKER O2 fürs Layout). **Erledigt durch N13.**

## Nachtrag Nutzer (2026-12-06)
- N12 **Netzteil USB-C PD 12 V / 3 A** (ersetzt N9 und „≥ 1,5 A“ aus N4). Der Nutzer akzeptiert die 36-W-Klasse, weil die
  Schaltung dadurch deutlich einfacher wird. **Heizsperre (`HTR_INH`) und Strommessung (Shunt + INA180, `I12_SENSE`) entfallen**,
  Nano D4/A6 bleiben wie in V4.2 frei. Budget Kaltstart ≈ 1,93 A (MV89A 1,5 A + Heizung 0,265 A + Logik 0,16 A) plus
  Ladestrom des Soft-Starts < 3 A (Architektur Rev. C, 3b). Gehäuse-/Doku-Aufdruck „USB-C PD 12 V / 3 A“.
- N13 **MV89A-Pinlage festgelegt (Nutzer, 2026-12-06, ersetzt die Auswertung aus N11).** Freigegebenes Bild
  `docs/review/mv89a_pinlage_freigabe.png`. Draufsicht auf die Bestückseite (MV89A bestückt, Pins durch das Gehäuse gesehen),
  **oben = Rückkante der Platine (+y), unten = Frontkante (−y)**:
  oben links **RF**, oben Mitte **Uref**, oben rechts **Uin**; unten links **GND**, unten rechts **Us**.
  Pinquadrat 40,6 mm, zentriert im 51-mm-Gehäuse, Uref auf der Mitte der oberen Kante. Gehäusekoordinaten (Ursprung
  Gehäusemitte, +y = Rückkante): RF (−20,3/+20,3), Uref (0/+20,3), Uin (+20,3/+20,3), GND (−20,3/−20,3), Us (+20,3/−20,3).
  Das ist die frühere „as_drawn“-Tabelle um 180° gedreht (nicht gespiegelt). Schließt BLOCKER O2 für Pinlage und Uref-Lage;
  Bodenauflage/Abstandsnoppen, Gehäuse-GND und Gewicht bleiben am Bauteil zu messen.
