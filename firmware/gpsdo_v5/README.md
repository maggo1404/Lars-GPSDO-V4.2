# Firmware GPSDO V5 (`gpsdo_v5.ino`)

Basis: `gpsdo_V4_2.ino` (Lars Walenius / Paul Versteeg, MIT-Lizenz). Arbeitspaket AP-25 (C-FW).
Verbindliche Vorgaben: `docs/04_v5_integration.md` (Pins, Strommessung, Heizsperre N9), `docs/00_requirements.md` (N4–N11),
`docs/02_system_architecture.md` Rev. B (EFC-Hybrid, Firmware-Hinweise).

Die Änderungen sind bewusst klein gehalten. Jede Stelle ist im Code mit `*** V5` markiert, Werte, die erst am Gerät
bestimmt werden können, mit `TODO V5`. Der Kopfkommentar der `.ino` enthält die Änderungsliste.

## 1. Änderungen gegenüber V4.2

| # | Änderung | Stelle im Code |
|---|---|---|
| 1 | **Heizsperre (N9):** D4 = `HTR_INH` (high = gesperrt). Strommessung an A6 = `I12_SENSE`. Zustandsautomat siehe Abschnitt 4. | `heaterControl()`, `setup()`, `loop()` |
| 2 | **`V12_OK` an D2** als Eingang. Fehlen 12 V, erscheint etwa alle 10 s ` No 12V (V12_OK low)` und die Heizsperre wird auf den Power-On-Zustand zurückgesetzt. | `heaterControl()` |
| 3 | **Report-Zeile:** drei Felder am Zeilenende, siehe Abschnitt 3. Die bisherigen Spalten bleiben unverändert. | `printDataToSerial()`, `printHeader3_ToSerial()` |
| 4 | **Neue Befehle** `v`, `y`, `z`. Die Werte werden mit `s1` gespeichert (EEPROM 980–985) und von `f2` angezeigt. | `getCommand()`, `printHeaterParams()` |
| 5 | **`gain`-Default 12 → 655** für MV89A mit Hybrid-EFC (Rechnung in Abschnitt 6). | `long gain` |
| 6 | Version `FW_VERSION`/`HW_VERSION` = `5.0`. | Kopf |
| 7 | **Unverändert:** Lock-LED D13 samt Blinklogik, DAC8531 (D7/D9/D12), TIC (A0, D8 ICP1, D10 Entladung, D5 T1), Temperaturen A1–A3, qErr-I²C A4/A5, DAC-Start 32767 und Grenzen 0…65535. | – |

## 2. Pinbelegung Arduino Nano (V5)

| Pin | Richtung | Funktion | Netz | Änderung |
|---|---|---|---|---|
| D0/D1 | – | USB-Serial (9600 Bd) | – | = |
| **D2** | Eingang (ohne Pull-up) | 12 V vorhanden (Teiler 100k/68k, ≈ 4,9 V bei 12 V) | `V12_OK` | **neu** |
| D3 | – | frei (Reserve) | – | = |
| **D4** | Ausgang | Heizsperre, high → Q_INH zieht `HTR_GATE` auf GND | `HTR_INH` | **neu** |
| D5 | Eingang | T1, 5 MHz vom 74HC390 | – | = |
| D6 | – | frei (Reserve) | – | = |
| D7 / D9 / D12 | Ausgang | DAC8531 CLK / DIN / SYNC (Soft-SPI) | `DAC_SCLK`/`DAC_DIN`/`DAC_SYNC` | = |
| D8 | Eingang | 1PPS, Input Capture ICP1 | `PPS` | = |
| D10 | Ein/Aus | TIC-Entladung C1 | – | = |
| D11 | – | frei (Reserve) | – | = |
| D13 | Ausgang | Lock-LED | `LOCK_DRV` | = |
| A0 | analog | TIC (1,1-V-Referenz) | – | = |
| A1 / A2 / A3 | analog | Temperatur OCXO-Zone / PCB (Kompensation) / Raum | – | = |
| A4 / A5 | I²C | qErr vom NEO (`J_I2C`) | `I2C_SDA`/`I2C_SCL` | = |
| **A6** | analog (nur ADC) | Gesamtstrom 12 V: 10 mΩ + **INA180A2 (G = 50) → 0,5 V/A**, 1,1-V-Referenz wie TIC | `I12_SENSE` | **neu** |
| A7 | – | frei (Reserve) | – | = |

Wichtig: Auf V5 darf **D2 nicht mit D8 gebrückt** werden. Der alte Hinweis im Kopf der V4.2-Firmware gilt nur für alte Shields.

## 3. Report-Zeile

Jede Sekundenzeile endet jetzt mit drei Feldern im Format `key=value`. Sie sind immer die **letzten drei** Tab-getrennten
Felder, auch im Kurzmodus (`i`) und hinter den wechselnden 5-min-/3-h-Einträgen. Bestehende Auswerte-Tools lesen die
Spalten ab Zeilenanfang und bleiben damit kompatibel. Neue Tools lesen die Felder vom Zeilenende her.

| Feld | Werte | Bedeutung |
|---|---|---|
| `I12=<n>mA` | 0…≈ 2200 | Gesamtstrom im 12-V-Pfad (MV89A + Heizung + V8-Zweig), skaliert mit `i12Cal` |
| `HTR=` | `INH` / `ON` / `TO` | Heizung gesperrt / regulär freigegeben / per Timeout freigegeben (Warnung wurde ausgegeben) |
| `V12=` | `OK` / `--` | Pegel an D2 (`V12_OK`) |

Beispiel: `	1234	3	32767	51.0	Locked	… 	I12=612mA	HTR=ON	V12=OK`.
Die Kopfzeile (`printHeader3`) ist um `I12 HTR V12` ergänzt. Zusätzliche Meldezeilen:
` No 12V (V12_OK low)`, ` Warning: heater released by timeout, I12 >= I_REL`, ` Heater inhibited: I12 > I_LOCK`.

## 4. Heizsperre: Ablauf und neue Befehle

Ablauf, wie in `04_v5_integration.md` festgelegt:
1. Nach Power-On oder Reset ist die Heizung gesperrt. D4 wird als erste Aktion in `setup()` auf high gesetzt.
   Während des Bootloaders (≈ 1–2 s) ist D4 hochohmig, die Heizung ist dann durch den Pull-down an Q_INH frei. Das ist unkritisch (eFuse 2,5 A).
2. **Freigabe**, wenn `I12 < I_REL` ununterbrochen **≥ 30 s** gilt.
3. **Timeout:** Ist die Heizung nach **20 min** Sperre noch nicht freigegeben, wird sie trotzdem freigegeben (`HTR=TO`, Warnung im Log).
4. **Wiedersperre**, wenn `I12 > I_LOCK` in zwei aufeinanderfolgenden Messungen (≈ **1 s**) gilt oder der ADC übersteuert ist.
   Danach gilt wieder Schritt 2, der 20-min-Timeout beginnt neu.
5. **Hysterese:** `I_REL < I_LOCK` wird von den Befehlen erzwungen. Dazu kommen die Zeitbedingungen 30 s / 1 s.
6. Fehlt 12 V (`V12_OK` low, Nano nur über USB versorgt), wird der Zustand auf Schritt 1 zurückgesetzt, weil der MV89A abkühlt.

Gemessen wird etwa einmal pro Sekunde: direkt nach jedem PPS, also im ADC-freien Fenster der TIC, und ohne PPS aus `loop()`.
Die Messung nutzt **dieselbe interne 1,1-V-Referenz wie die TIC**, es gibt keinen Referenzwechsel.
Die Hardware verwendet dafür INA180A2 (G = 50) statt INA180A3, das ist eine Entscheidung des Hauptagenten zum früheren Befund T5.
- Skalierung: 0,5 V/A, also 1,8 A ≙ 0,9 V. Vollausschlag ≈ 2,2 A, Auflösung ≈ 2,15 mA/LSB.
- ADC-Werte ≥ 1020 (≈ 2,19 A) gelten als Übersteuerung und zählen wie `I12 > I_LOCK`.
- Gilt `04_v5_integration.md` noch mit INA180A3 und 5-V-Referenz, muss das Dokument nachgezogen werden.

| Befehl | Bereich | Default | EEPROM | Bedeutung |
|---|---|---|---|---|
| `v<mA>` | 100 … I_LOCK−1 | 650 | 980/981 | `I_REL`, Freigabeschwelle |
| `y<mA>` | I_REL+1 … 20000 | 1800 | 982/983 | `I_LOCK`, Wiedersperrschwelle |
| `z<mA>` | 500 … 20000 | 2200 | 984/985 | `i12Cal` = Strom bei ADC-Vollausschlag (1,1 V / 0,5 V/A) |
| `s1` | – | – | – | speichert wie bisher alle Parameter, jetzt auch v/y/z |
| `f2` | – | – | – | zeigt zusätzlich `I_REL/I_LOCK/I12cal mA` |

Jeder der drei Befehle antwortet mit allen drei Werten. Ein ungültiger Wert wird mit `Not a valid value - ` abgelehnt.
Beim Start werden die EEPROM-Werte nur übernommen, wenn sie plausibel sind (`100 ≤ I_REL < I_LOCK ≤ 20000`, `500 ≤ i12Cal ≤ 20000`).
Sonst gelten die Defaults, das betrifft auch ein gelöschtes EEPROM (`e22`/`e33`).

**EEPROM-Belegung:**
- Bestand V4.2: 0…863 (3-h-Speicher, `k + 0/144/288/432/576/720` mit k < 144) und 991…1023 (Parameter).
- Neu: 980…985.
- Frei bleiben 864…979 und 986…990.
- `e1` löscht nur 0…863 und lässt die Heizparameter stehen.

## 5. Inbetriebnahme der Heizsperre (Schwellen kalibrieren)

Benötigt: USB-C-PD-Leistungsmesser oder Amperemeter im 12-V-Pfad, serielles Terminal (9600 Bd).

0. **Nano aus V4.2 weiterverwenden?** Dann stehen V4.2-Werte im EEPROM, die Vorrang vor den Defaults haben
   (`gain`, `dacValueOut`, `tempRef`/`tempCoeff`, `warmUptime`).
   - `e22` setzt alles zurück. Das löscht auch die 3-h-Historie.
   - Alternativ die Werte einzeln setzen (`g655`, `d32767`, …), dann `s1` und `s2`.
1. **Strom kalibrieren (`z`):** Bei stabilem Strom die Anzeige `I12=` mit dem Messgerät vergleichen, am besten zweimal: im Warm-up (≈ 1,0–1,5 A) und stationär.
   - Neuer Wert: `i12Cal_neu = i12Cal_alt × I_Messgerät / I12_Anzeige`, z. B. `z5100`, dann `s1`.
   - Die Kalibrierung ist Pflicht. Die interne 1,1-V-Referenz des ATmega328P streut laut Datenblatt von 1,0 bis 1,2 V (±9 %), dazu kommen Shunt und INA180A2.
     Die Versorgung des Nano (USB oder Regler) spielt keine Rolle.
2. **Ströme aufnehmen** (Log mitschreiben), möglichst bei der kältesten Umgebung (15 °C, N5):
   - `I_peak`: Warm-up-Spitze bei gesperrter Heizung (Datenblatt < 1,5 A + V8-Zweig ≈ 0,16 A)
   - `I_off`: stationär, Heizung gesperrt. Dafür direkt nach dem Kaltstart `v100` eingeben (nicht mit `s1` speichern) und
     den Wert zwischen Minute 15 und 20 ablesen. Danach gibt der Timeout frei. Erwartet ≈ 0,51–0,57 A.
     Anschließend den alten Wert wieder setzen (`v650`).
   - `I_on`: stationär, Heizung frei (`HTR=ON`). Erwartet ≈ 0,61–0,76 A.
3. **`I_REL` setzen:** `I_off(15 °C) + ≈ 50–80 mA`, deutlich unter dem Strom am Ende des Warm-ups.
   - **Default 650 mA und die Erwartung dahinter (Arch. Rev. B 3b, nicht gemessen):**
     - I_off ≈ MV89A stationär 0,35 A (25 °C) bzw. ≈ 0,41 A (15 °C, geschätzt) + V8-Zweig 0,13 A + SMA-Puffer 0,03 A ≈ **0,51–0,57 A**.
     - Reserve damit 80–140 mA, also ≈ 37–65 LSB, plus ±9 % Referenztoleranz vor der Kalibrierung.
     - Der frühere Default 600 mA ließ nur 30–90 mA Reserve und hätte bei 15 °C ohne Kalibrierung leicht nur per Timeout freigegeben.
     - Die Warm-up-Spitze liegt bei < 1,5 A + 0,16 A. Wann der MV89A-Strom während des Warm-ups unter ≈ 0,5 A fällt, ist nicht spezifiziert.
       Deshalb ist die Messung am Gerät maßgeblich.
   - Ist `I_REL` zu niedrig, wird nur per Timeout freigegeben (Warnung im Log, `HTR=TO`). Dann `I_REL` erhöhen.
   - Ist `I_REL` zu hoch, gibt die Firmware schon im Warm-up frei. Dann kann die Spitze das 2-A-Netzteil überlasten.
4. **`I_LOCK` setzen:**
   - Mindestens `I_on(15 °C) + 0,2 A`, damit die Heizung im Normalbetrieb nicht wieder gesperrt wird.
   - Höchstens unter Warm-up-Spitze + Heizung (≈ 1,9 A) und unter dem eFuse-Limit 2,5 A.
   - Default 1800 mA.
5. Mit `s1` speichern, Gerät spannungslos machen und den Ablauf prüfen:
   - Beim Kaltstart steht `HTR=INH`, und `I12` fällt mit der Zeit.
   - Etwa 30 s nachdem `I12` unter `I_REL` gefallen ist, wechselt die Anzeige auf `HTR=ON`.
   - Danach sollte keine Wiedersperre auftreten.

## 6. DAC/EFC und `gain`

- **DAC-Startwert 32767 und Grenzen bleiben.** Beim Hybrid-EFC (Arch. Rev. B 3a) liegt die Mitte `V_mid` am Uref-Teiler
  R103/RV2/R104. Der DAC8531 liefert über R102 nur den Feinhub `V_mid ± ΔV/2`, mit `ΔV = 4,096 V · k` (Default 1,0 V, also ±0,5 V).
  Der Endabgleich erfolgt bei DAC = 0x7FFF. Die LED-Warnung bei DAC < 3000 oder > 62535 bleibt sinnvoll.
- **`gain`** ist bei Lars als „DAC-Bits pro ns/s“ definiert: `gain = 65536 / DAC-Bereich in ppb`.
  - MV89A [DS]: Ziehbereich > ±2,5·10⁻⁷ über 0…5 V, also Steilheit S ≥ 1·10⁻⁷/V = 100 ppb/V.
  - Mit Hub 1,0 V ergibt sich ein DAC-Bereich ≥ 100 ppb und damit **gain = 65536/100 = 655** (Obergrenze).
  - Bei S = 2·10⁻⁷/V wären es 328, bei Hub 0,5 V 1311.
  - Der alte Default 12 hätte die Schleifenverstärkung um den Faktor ≈ 55 zu klein gemacht.
- **Messung (TODO):**
  1. Im Hold-Modus `h16384` und `h49152` einstellen und die Frequenzdifferenz `df` in ppb bestimmen (z. B. über `diff_ns`).
  2. Dann `gain = 32768 / df`, mit `g<wert>` setzen und mit `s1` speichern.
- Die vom `gain` abgeleiteten Fangbereiche der Originalfirmware passen auch mit 655:
  - Ausreißergrenze ≈ 65536/gain + 200 ≈ 300 ns/s
  - `timer_us`-Reset bei `timeConst · 0,1 µs`
  - Sie entsprechen der V4.2-Praxis (gain 300–500).

## 7. Offene TODOs (am realen Gerät)

| TODO | Was | Wie |
|---|---|---|
| T1 | `gain` | Messung nach Abschnitt 6 (Steilheit/Polarität MV89A, O3) |
| T2 | `tempCoeff`, `tempRef` | Kompensation für MV89A und beheizte Kammer (51 °C) neu ermitteln. `tempCoeff` steht auf 0 = aus |
| T3 | `i12Cal`, `I_REL`, `I_LOCK` | Abschnitt 5 |
| T4 | `warmUptime` | MV89A erreicht ±5·10⁻⁸ erst nach < 15 min. Prüfen, ob 60 s reichen oder z. B. `w600` besser ist |
| T5 | Messbereich A6 | Prüfen, dass `I12` in der Warm-up-Spitze nicht übersteuert (Vollausschlag ≈ 2,2 A) und dass die A6-Messung direkt nach dem PPS die TIC nicht beeinflusst (nur Mux-Wechsel, wie bei A1–A3) |

## 8. Build

- Board: **Arduino Nano (ATmega328P)**, `arduino-cli compile --fqbn arduino:avr:nano` (bzw. `:cpu=atmega328old` für den alten Bootloader).
- Bibliotheken:
  - EEPROM, Wire, SPI (Core)
  - **DAC8551 von Rob Tillaart, Version ≥ 0.3.0** (`arduino-cli lib install DAC8551`). Ab 0.3.0 lautet der Konstruktor
    `(select, data, clock)`, das passt zu `DAC8531 mydac(12, 9, 7)` = SYNC D12, DIN D9, CLK D7.
    Mit 0.2.x kompiliert der Sketch ebenfalls, die Pins wären aber vertauscht.
- **Speicher** (arduino:avr 1.8.6, avr-gcc 7.3.0, DAC8551 0.4.3 und 0.3.0 identisch):

| | Flash (max. 30720 B) | RAM global (max. 2048 B) |
|---|---|---|
| V4.2 | 28588 B (93 %) | 1569 B |
| V5.0 | 30372 B (98,9 %, Rest 348 B) | 1600 B (+31 B, Stack-Reserve 448 B) |

Der Flash ist damit fast voll. Weitere Funktionen gehen nur, wenn an anderer Stelle gekürzt wird, z. B. bei den Hilfetexten in `f1`.
Deshalb teilen sich die Befehle v/y/z einen gemeinsamen Code-Block.
