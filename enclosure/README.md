# GPSDO V5 – 3D-Druck-Gehäuse (AP-50)

Parametrisches CadQuery-Modell für das Gehäuse des GPSDO V5 mit Zwei-Zonen-Thermik
(REQ N10, Architektur Rev. B §3d/§3e):

- **Zone H (Regelkern):** gedämmte Doppelwandkammer (2 + **5** + 2 mm, stehender Luftspalt) als Haube über
  und Bodenschale unter der Platine (Heizarray auf der Rückseite).
- **Zone O (MV89A):** belüftet, Zuluft unten in der rechten Seitenwand und im Boden, Abluft im Deckel über dem
  MV89A, Trennrippe vom Deckel bis 2 mm über die Platine.
- Außengehäuse einwandig, PETG 3 mm. Front- und Rückplatte werden in Nuten eingeschoben.

> **Platinen-Steckverbinder (C-9):** J202/J203 (Winkel-SMA), J260 (USB-C) und J6/GPS-SMA kommen aus
> `hardware/tscircuit/lib/panel_io.json` (gemeinsam mit der Platine) und werden gegen das gebaute circuit.json geprüft.
> LED-, Nano-USB- und LM35-Durchführungen (Kabel) sind frei platzierbar und weiter vorläufig.

## Dateien

| Datei | Inhalt |
|---|---|
| `params.py` | alle Maße zentral, kommentiert, mit Quelle ([ARCH 3x], [REQ], [VV-07], [A] Annahme, [V] vorläufig) |
| `enclosure.py` | CadQuery-Geometrie aller Teile, Druckorientierung, Bauteil-Hüllkörper |
| `build.py` | Export `out/<teil>.step` (Einbaulage), `out/<teil>.stl` (Druckorientierung), `out/assembly.step`, Vorschau `preview/*.png` |
| `check_enclosure.py` | automatische Prüfung G-1…G-6 + Zusatzprüfungen, Exit 0 = grün; seit C-8 auch Bohrbild Platine (`circuit.json`) ↔ `params.py`, Schirmführung, Netzteil-Aufdruck; seit C-9 Panel-Steckverbinder ↔ `panel_io.json`, Gewinde Winkel-SMA |
| `preview/` | Vorschau-PNGs (im Repo); `out/` ist in `.gitignore` |

```bash
pip install cadquery          # getestet: cadquery 2.8.0, OCP 7.9.3, Python 3.13
python enclosure/build.py     # ≈ 10 s
python enclosure/check_enclosure.py   # ≈ 20 s, braucht out/*.stl für die Dichtheitsprüfung
```

`check_enclosure.py` braucht seit C-8 (AP-27 F-46) zusätzlich ein gebautes v5-`circuit.json`. Seit C-9 (F-57a) gilt **ein fester
Pfad**: `hardware/tscircuit/dist/index/circuit.json` (`cd hardware/tscircuit && npm run build`), überschreibbar mit
`GPSDO_CIRCUIT_JSON=…` (z. B. `dist/check/ap27/circuit.json` nach `npx tsci build check/ap27.tsx --disable-parts-engine --ignore-errors`).
Das JSON muss **jünger als alle tscircuit-Quellen** sein (`index.tsx`, `check/ap27.tsx`, `sheets/`, `lib/` inkl. `panel_io.json`,
mtime-Vergleich) – sonst ROT „veralteter Build … neu bauen“. Geprüft werden:
- **Bohrbild Platine:** alle Löcher und Schlitze (Montagelöcher H1–H4, MV89A-Halter, Kammerklemmung, M2-Bolzen NEO,
  Schirmschlitze) ↔ `params.py` (Lage ± 0,3 mm, Ø ± 0,05 mm, in beide Richtungen).
- **Panel-Steckverbinder (C-9, F-53):** J202 (SMA 10 MHz), J203 (SMA 1PPS), J260 (USB-C), J6 (NEO, GPS-SMA = J6-x − 1,2) im
  `circuit.json` ↔ `hardware/tscircuit/lib/panel_io.json` ↔ `PANEL_IO` (± 0,3 mm, Rotation); bei J202/J203 zusätzlich die
  5 Stifte der Winkel-SMA (Lage, Bohrung), LCSC C496551 und Padabstand zur Platinenkante; J204 (LED-Kabel), J5 (LM35), A1 (Nano)
  nur Existenz. Die x-Lagen in `PANEL_IO` und die Hüllkörper `sma_*_body`/`usbc_body` kommen **aus derselben JSON-Datei**
  (keine doppelte Pflege).

**Koordinaten:** Alle Teile liegen im Board-Koordinatensystem (Ursprung vordere linke Platinenecke, x nach
rechts, y nach hinten, z = 0 an der Platinen-**Unterseite**). Die Board→Gehäuse-Transformation ist also die
Identität. Die STEP-Dateien taugen direkt für die 3D-Kollisionsprüfung gegen das Board-STEP (AP-42/AP-51).

## Teileliste

| Teil | Druck-BBox [mm] | Druckorientierung | Funktion |
|---|---|---|---|
| `unterteil` | 207 × 124 × 82,6 | Boden auf dem Bett | Boden, Seitenwände, 4 Deckelsäulen, Nuten für Panels, Zuluftschlitze Zone O (Seitenwand 12 × 3,5 × 16 mm, Boden 3 × 20,7 × 4 mm), 6 Bohrungen für Metall-Abstandshalter |
| `deckel` | 207 × 124 × 54 | Oberseite auf dem Bett | Deckel, Trennrippe Zone O ↔ H/D (x 97–99), 7 Abluftschlitze 4 × 48 mm über dem MV89A (x 113–157 seit C-6), Schlitz für den optionalen Alu-Schirm (2 Rippen x 161–165,4, y 66–88,5, ab z 50) |
| `frontplatte` | 203 × 81,2 × 3 | Innenseite auf dem Bett, Gravur oben | 3 LEDs (PWR, PPS, LOCK), SMA 1PPS (x 149), SMA 10 MHz (x 165): Bohrung Ø 7,4 + Senkung außen Ø 13 × 1,4 (C-9) |
| `rueckplatte` | 203 × 81,2 × 3 | Innenseite auf dem Bett, Gravur oben | USB-C PD, Nano-USB-Panelbuchse, GPS-Schott-SMA, LM35-Kabel (optional), Aufdruck „USB-C PD 12 V / 3 A“ auf Achshöhe direkt neben der USB-C-Buchse (Lage aus `PANEL_IO["USB_C"]`, C-8/F-47) |
| `kammer_oben_aussen` | 89 × 81 × 31 | Deckfläche auf dem Bett | Außenschale der Haube, Senkungen für die Klemmschrauben, 4 Abstandsnoppen im Spalt |
| `kammer_oben_innen` | 83,4 × 75,4 × 24 | Deckfläche auf dem Bett | Innenschale (Innenraum 70 × 62 × 22 mm), Folienfelder, 8 Zentrierrippen |
| `kammer_unten_aussen` | 89 × 81 × 21 | Bodenfläche auf dem Bett | Außenschale der Bodenschale, 4 Mutternester, 4 Abstandsnoppen |
| `kammer_unten_innen` | 83,4 × 75,4 × 14 | Bodenfläche auf dem Bett | Innenschale unten (Innenraum 70 × 62 × 12 mm, Heizarray) |

**Außenmaße gesamt: 207 × 124 × 85,6 mm** (ohne Füße). Alle Teile passen mit 5-mm-Brim auf das 250 × 250-mm-Bett
und sind ohne Stützmaterial druckbar (G-6: nur kleine Überhänge ≤ 1 cm² bzw. Brücken ≤ 10 mm,
z. B. Schlitzoberkanten 3,5 mm und Mutternest-Decken).

Abweichungen von Architektur §3e (≈ 207 × 132 × 83 mm), begründet:
- **Tiefe 124 statt 132 mm:** Platinenkante → Panel nur 2 mm statt 8 mm, damit Board-SMA und USB-C durch die
  3-mm-Panels reichen (O7). Seitlich bleiben 8 mm.
- **Höhe 85,6 statt 83 mm:** Deckel 15 mm über dem MV89A (Arch §3d: ≥ 15 mm zu PETG; Nutzer: ≥ 10 mm).
- Kammer-Außenschale an Loch (4/106) mit R 4 mm freigeschnitten (Eckloch liegt 2,8 mm neben der Kammerecke).

## Druckeinstellungen PETG (Anycubic S1)

| Einstellung | Wert |
|---|---|
| Düse / Schicht | 0,4 mm / 0,2 mm (Panels mit Gravur gern 0,16 mm) |
| Düsentemperatur | 235–245 °C (Datenblatt der Rolle beachten) |
| Bett | 75–85 °C, PEI-Platte; Brim 5 mm für Unterteil und Deckel |
| Wände | 4 Perimeter (1,6 mm); oben/unten je 5 Schichten (1,0 mm) |
| Infill | Gehäuse 20 % Gyroid; Kammerschalen 15 % Gyroid (eingeschlossene Luft dämmt zusätzlich) |
| Kühlung | 30–50 %, Brücken 100 % |
| Stützmaterial | **aus** (nicht nötig) |
| Orientierung | wie in der Teileliste; die STL-Dateien in `out/` liegen schon so |
| Nacharbeit | Gewindeeinsätze M3 mit dem Lötkolben (≈ 230 °C) in die 4 Deckelsäulen |

PETG-Grenze: Wand ≤ 60 °C (REQ N3/N5). Die Kammerwand liegt bei ≤ 51 °C (Sollwert). Die Außenhaut in Zone O
muss in der V&V gemessen werden (O10).

## Montage

1. **Abstandshalter:** 6 × M3 × 25 Messing (SW 5) von oben an die Platine schrauben: 4 Ecken (H4 seit C-8 bei 181,3/86,2, Scheibe Ø 7 passt (≥ 0,5 mm zu allen Pads, F-50); H4 vor dem NEO-Modul montieren,
   unter dem NEO-Modul) + 2 MV89A-Löcher (103/60, 167/60; C-6/F-39: MV89A −5 mm in x). NEO-Modul: 2 × M2-Bolzen 11 mm
   (Innen/Innen, rund Ø 4 oder SW 4, Schlüsselfläche zur Seitenwand) an (167,95/104,63) und (182,95/104,63), M2 × 4 von unten
   und durch die Modulbohrungen (AP-27 F-44). An Loch **(4/106) ohne Unterlegscheibe** (Freischnitt Kammerecke).
2. **Folie:** Alu-Tape (0,05–0,1 mm) auf die vier Folienfelder (0,3 mm vertieft) der Innenschalen und auf deren
   Deckfläche kleben, glänzende Seite in den Spalt. Die Noppen der Außenschale drücken auf die Deckfläche.
   Die Zentrierrippen am Rand bleiben frei. Optional die Innenseite der Außenschale ebenfalls bekleben.
3. **Kammer:** Innenschale oben auf den Regelkern setzen (Rippen zeigen nach außen), Außenschale darüber. Unten
   ebenso mit der Bodenschale (Heizarray). Die Kabelkerben (Innen x = 22, Außen x = 40, Vorderseite) liegen
   versetzt (Labyrinth) und sind z. B. für ein Thermoelement (VV-06). Die Randkerben (0,5 mm) liegen über den
   Platinenstegen der geschlitzten Kammergrenze.
   4 × **ISO 4762 M3 × 50** von oben durch die Kammerklemm-Löcher (10,5/28,5), (89,5/28,5), (10,5/99,5),
   (89,5/99,5) (seit C-8 als NPTH Ø 3,4 auf der Platine, F-46), Muttern **DIN 934 M3** unten in die Sechskantnester. Handfest anziehen (PETG kriecht warm).
   Die Schrauben laufen frei durch den Spalt; der Kraftfluss geht über die Außenschalen auf die Platine.
4. **Panels:** SMA-, USB-C- und LED-Teile durch Front- und Rückplatte stecken und verschrauben
   (Board-SMA mit Mutter, Nano-USB-Panelbuchse mit 2 × M3 × 8 + Mutter, GPS-Schott-SMA mit Mutter,
   Pigtail zum NEO-Modul).
   **Front-SMA J202/J203 (C-9, Winkel-SMA):** zuerst je eine Kontermutter (1/4"-36, SW 8, 2 mm) bis kurz vor den Körper drehen,
   Frontplatte aufstecken, außen Scheibe + Mutter in die Senkung (Ø 13 × 1,4), Kontermutter innen gegen die Platte ziehen,
   dann außen handfest kontern – die Lötstellen dürfen keinen Zug bekommen. Gewindeüberstand über dem Senkungsgrund 3,4 mm
   (ZUS „Gewinde SMA Front“; Gewindelänge 8 mm [A], am Muster prüfen).
5. **Einsetzen:** Platine mit Kammer und beiden Panels als Einheit senkrecht ins Unterteil absenken. Die Panels
   gleiten dabei in die Nuten (Seitenwand und Boden), die Abstandshalter landen auf den Bodenbohrungen.
   6 × M3 × 6 von unten durch den Boden.
6. **MV89A:** Gewicht ≈ 100–150 g. Haltebügel aus Metall oder Kabelbinder über die Löcher (103/60) und
   (167/60). **Kein PETG am MV89A** (Oberfläche 60–70 °C [A]).
   **Option Strahlungsschirm** (AP-27 F-39/F-48, `NEO_SHIELD`): Alublech 0,5–1 mm, 22,5 × 52 mm (y 66–88,5, z 2,1–54,1)
   mit zwei Laschen 5 × 2,1 mm an der Unterkante (Mitte y 70 und 84,5, Laschenecken R ≥ 0,7). Vor dem Deckelaufsetzen mit den
   Laschen in die zwei Platinenschlitze 1,4 × 5,4 mm bei x 163,2 stecken; der Deckel fasst die Oberkante mit seinem Rippenschlitz.
   Unten geführt pendelt das Blech höchstens ±0,45 mm (C-8, vorher ±4,2 mm), Luft je Seite ≥ 1,75 mm zu MV89A und Modul.
   Nicht mit Modul-GND verbinden (Schlitze ohne Kupfer). Nur nötig, wenn M3 > 45 °C am Modul ergibt.
7. **Deckel** aufsetzen (Nuten fassen die Panel-Oberkanten, Trennrippe zwischen Kammer und MV89A) und mit
   4 × M3 × 8 ISO 7380 in die Gewindeeinsätze schrauben.
8. 4 Gummifüße Ø 12 mm auf die Markierungsringe am Boden kleben.

## Schraubenliste / Zukaufteile

| Anz. | Teil | Verwendung |
|---|---|---|
| 6 | Abstandsbolzen M3 × 25, Innen/Innen, Messing SW 5 | Platine ↔ Boden (keine PETG-Dome) |
| 6 | ISO 7380 / DIN 912 M3 × 6 | Abstandsbolzen von unten |
| 4 | DIN 912 M3 × 6 | Platinenecken oben (ohne Scheibe an 4/106) |
| 4 | ISO 4762 M3 × 50 | Kammerklemmung (Kopf in der Senkung oben) |
| 4 | Mutter DIN 934 M3 | Kammerklemmung unten (Mutternest) |
| 4 | Gewindeeinsatz M3 (Heat-Set, Ø 4,0 × 5,7) | Deckelsäulen |
| 4 | ISO 7380 M3 × 8 | Deckel |
| 2 + 2 | M3 × 8 + Mutter M3 | Mini-USB-Panelbuchse (Lochabstand 28 mm [A]) |
| 1 | Mini-USB-Panelkabel (Buchse B mit Laschen) | Nano-USB nach außen (REQ R5.2) |
| 1 | SMA-Schott-Buchse + Pigtail SMA–SMA ≈ 10 cm | GPS-Antenne (REQ R5.5) |
| 2 + 2 | Mutter 1/4"-36 SW 8 (meist bei der Buchse) + Scheibe | Front-SMA J202/J203: je Kontermutter innen + Mutter/Scheibe außen (C-9) |
| 3 | LED-Fassung 5 mm (Clip, Bohrung 6,2) | PWR, PPS, LOCK (`LED_TYPE` umschaltbar auf 3/5-mm-Lichtleiter oder Chromfassung) |
| 4 | Gummifuß Ø 12 mm, selbstklebend | Boden |
| – | Alu-Tape 50 mm, 0,05–0,1 mm | Folienfelder Kammer |
| 2 | Metallbügel oder Kabelbinder | MV89A-Halter |
| 2 | Abstandsbolzen M2 × 11, Innen/Innen, Messing rund Ø 4 (oder SW 4) + 4 × M2 × 4 | NEO-Modul am SMA-Ende (F-44) |
| 1 | Alublech 0,5–1 mm, ≈ 22,5 × 49 mm (optional) | Strahlungsschirm MV89A ↔ NEO (F-39) |

## Parameter anpassen (nach AP-40)

- `PANEL_IO`: je Anschluss `(panel, x, z, typ)`; x = Board-x, z = Achshöhe über Platinen-Unterseite.
- `PPS_CONNECTOR = "SMA" | "BNC"`, `GPS_MODE = "bulkhead" | "direct"`, `LED_TYPE`, `NANO_USB_CUT`,
  `USBC_CUT`, `SMA_BOARD_AXIS_Z` (Bauform der Winkel-SMA).
- `ENVELOPES`: Hüllkörper (Nano, NEO, Buchsenkörper, Zonen) → aus dem Board-STEP übernehmen. SMA-/USB-C-Körper kommen seit
  C-9 aus `hardware/tscircuit/lib/panel_io.json` (`sma_ra_body()`), ebenso die x-Lagen der Platinenbuchsen in `PANEL_IO`.
- `SMA_RECESS_D/DEPTH`, `SMA_THREAD_MARGIN`: Senkung außen an der Frontplatte und geforderte Gewindereserve (C-9).
- `GAP_FRONT/GAP_BACK`: Platinenkante ↔ Panel. Mit dem Überstand der Buchsen abstimmen.
- Nach jeder Änderung: `build.py`, dann `check_enclosure.py` (muss grün sein).

## Prüfung (`check_enclosure.py`, Stand dieser Version (C-9): 74 Prüfungen, 0 FAIL)

| ID | Inhalt | Ergebnis |
|---|---|---|
| G-0 | gültiger Einzel-Festkörper je Teil | 8/8 |
| G-1 | Bauraum ≤ 245 mm, mit Brim ≤ 250 × 250 mm; STL wasserdicht | größtes Teil 207 × 124 (+Brim 217 × 134); 0 offene Kanten |
| G-2 | Wandstärke (2500 Strahlen je Teil): Wand ≥ 1,6 mm, Boden/Deckel ≥ 1,2 mm | min 1,60 mm (Rippen/Folienfeld), Böden ≥ 2,0 mm |
| G-3 | Luftspalt ≥ 5,0 mm (≤ 6,0) auf ≥ 90 %, Kontaktfläche ≤ 10 % | oben 92,9 % / 0,18 %, unten 90,9 % / 0,25 % (Rest: 1 mm unter den Schraubenköpfen) |
| G-4 | 8 Pflicht-Ausschnitte + LM35 vorhanden, Kern frei (+0,5 mm radial), Überwurf ≥ 1 mm frei | alle frei |
| G-5 | Platine, MV89A, Nano, NEO (+ M2-Bolzen, Alu-Schirm), Buchsen, Abstandshalter, Schraubenköpfe, Panel-Einbauteile ∩ Gehäuse = 0, ≥ 1 mm; MV89A ≥ 10 mm; Bohrbilder ± 0,3 mm | knappste 1,0 mm; MV89A 10,4 mm (Schirm-Rippen im Deckel, C-6; ohne Schirm 15 mm); Bohrbilder 0,00 mm; Bohrbild Platine 14/14; Panel-Steckverbinder J202/J203/J260/J6 Δ 0,000 mm (C-9) |
| G-6 | Überhänge > 45°: ≤ 1 cm² oder Brücke ≤ 10 mm | stützfrei |
| Zusatz | Lüftung ≥ 640 mm² je Richtung, Kammerschraube, Kammermaße, Schirmführung, Aufdruck, Gewinde Front-SMA (C-9) | Zuluft 920, Abluft 1344 mm²; Muttereingriff 2,3 mm; SMA-Gewindeüberstand 3,37 mm (≥ 3,0), Lücke für Kontermutter 3,03 mm |

Die Prüfung ist eine Vorstufe zu VV-07. G-2 tastet stichprobenartig ab, und die Anschluss-Positionen sind
vorläufig. G-7 (thermisches Modell) gehört zu VV-06.

## Offene Punkte

1. **Achshöhen und Körpermaße** (Winkel-SMA BWSMA-KWE-Z001: Körperfront, Gewindelänge 8 mm, Achse 3,2 mm [A] – Datenblatt
   nicht abrufbar; USB-C, Nano-USB-Panelbuchse, NEO-Modul-SMA) sind Annahmen → am Muster messen, Werte in
   `panel_io.json` (`sma_ra`) bzw. `params.py` nachtragen. Die Lagen der Platinenbuchsen sind seit C-9 fest (JSON + G-5).
2. **Eckloch (4/106)** liegt 2,8 mm neben der Kammerecke (6/104). Das Gehäuse löst das mit einem Freischnitt
   und SW-5-Bolzen. Besser in AP-40 das Loch oder die Kammer um ≥ 2 mm verschieben.
3. **Netzteil-Aufdruck:** entschieden (N12, ersetzt N9; O1 geschlossen): `LABEL_BACK_TEXT = "USB-C PD 12 V / 3 A"`.
   Gleiche Zeichenzahl wie der bisherige Aufdruck „… 12 V / 2 A“, die Textgeometrie ändert sich nicht.
4. **Zuluft Zone O:** Die Platine deckt den Boden fast ganz ab. Die Zuluft kommt deshalb vor allem durch die
   Seitenwandschlitze knapp über der Platine, dazu die Bodenschlitze im 8-mm-Randspalt. Ob die Kaminwirkung
   reicht, zeigt erst die Messung (O10). Optional Platinenausschnitte neben dem MV89A vorsehen (AP-40).
5. Die Trennrippe braucht die bauteilfreie Zone x 95–101 auf der Platine (Arch §3e).
6. MV89A-Haltebügel aus Metall ist nicht modelliert.
