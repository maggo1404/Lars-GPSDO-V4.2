# Firmware GPSDO V5 (`gpsdo_v5.ino`)

Basis: `gpsdo_V4_2.ino` (Lars Walenius / Paul Versteeg, MIT-Lizenz). Arbeitspaket AP-25 (C-FW).
Verbindliche Vorgaben: `docs/04_v5_integration.md` (Pins), `docs/00_requirements.md` (N4–N12),
`docs/02_system_architecture.md` Rev. C (EFC-Hybrid, Firmware-Hinweise).

**Stand N12 (2026-12-06):** Netzteil USB-C PD 12 V / 3 A. Heizsperre und Strommessung (N9) sind aus Hardware und Firmware
entfernt: kein `HTR_INH` an D4, kein `I12_SENSE` an A6, keine Befehle v/y/z, EEPROM 980–985 wieder unbenutzt.

Die Änderungen sind bewusst klein gehalten. Jede Stelle ist im Code mit `*** V5` markiert, Werte, die erst am Gerät
bestimmt werden können, mit `TODO V5`. Der Kopfkommentar der `.ino` enthält die Änderungsliste.

## 1. Änderungen gegenüber V4.2

| # | Änderung | Stelle im Code |
|---|---|---|
| 1 | **`V12_OK` an D2** als Eingang. Fehlen 12 V, erscheint etwa alle 10 s ` No 12V (V12_OK low)`. | `v12Check()`, `setup()`, `loop()` |
| 2 | **Report-Zeile:** ein Feld `V12=OK\|--` am Zeilenende, siehe Abschnitt 3. Die bisherigen Spalten bleiben unverändert. | `printDataToSerial()`, `printHeader3_ToSerial()` |
| 3 | Keine Heizsperre, keine Strommessung (N12). Die PCB-Heizung regelt wie in V4.2 ab Power-On. | – |
| 4 | Befehle wie V4.2 (v/y/z unbenutzt). | `getCommand()` |
| 5 | **`gain`-Default 12 → 655** für MV89A mit Hybrid-EFC (Rechnung in Abschnitt 6). | `long gain` |
| 6 | Version `FW_VERSION`/`HW_VERSION` = `5.0`. | Kopf |
| 7 | **Unverändert:** Lock-LED D13 samt Blinklogik, DAC8531 (D7/D9/D12), TIC (A0, D8 ICP1, D10 Entladung, D5 T1), Temperaturen A1–A3, qErr-I²C A4/A5, DAC-Start 32767 und Grenzen 0…65535. | – |

## 2. Pinbelegung Arduino Nano (V5)

| Pin | Richtung | Funktion | Netz | Änderung |
|---|---|---|---|---|
| D0/D1 | – | USB-Serial (9600 Bd) | – | = |
| **D2** | Eingang (ohne Pull-up) | 12 V vorhanden (Teiler 100k/68k, ≈ 4,9 V bei 12 V) | `V12_OK` | **neu** |
| D3 | – | frei (Reserve) | – | = |
| D4 | – | frei (Reserve; N12) | – | = |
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
| A6 / A7 | – | frei (Reserve; A6 nach N12) | – | = |

Wichtig: Auf V5 darf **D2 nicht mit D8 gebrückt** werden. Der alte Hinweis im Kopf der V4.2-Firmware gilt nur für alte Shields.

## 3. Report-Zeile

Jede Sekundenzeile endet jetzt mit einem Feld im Format `key=value`. Es ist immer das **letzte** Tab-getrennte Feld,
auch im Kurzmodus (`i`) und hinter den wechselnden 5-min-/3-h-Einträgen. Bestehende Auswerte-Tools lesen die Spalten ab
Zeilenanfang und bleiben damit kompatibel.

| Feld | Werte | Bedeutung |
|---|---|---|
| `V12=` | `OK` / `--` | Pegel an D2 (`V12_OK`) |

Beispiel: `	1234	3	32767	51.0	Locked	… 	V12=OK`. Die Kopfzeile (`printHeader3`) ist um `V12` ergänzt.
Zusätzliche Meldezeile: ` No 12V (V12_OK low)` (etwa alle 10 s, solange 12 V fehlen).

## 4. Entfallene Heizsperre (N9 → N12)

Die Rev.-B-Firmware hatte eine Heizsperre mit Strommessung (D4 `HTR_INH`, A6 `I12_SENSE`, Schwellen I_REL/I_LOCK,
20-min-Timeout, Befehle `v`/`y`/`z`, EEPROM 980–985). Mit dem Netzteil 12 V / 3 A (N12) ist sie unnötig und entfernt.
Ein Nano mit Rev.-B-Firmware hinterlässt in EEPROM 980–985 Werte, die von V5.0 ignoriert werden. `e1`/`e22` sind dafür nicht nötig.

## 5. Inbetriebnahme

**Netzteil:** USB-C PD mit einem 12-V-PDO **≥ 3 A** (36-W-Klasse) ist Pflicht. 12 V ist bei PD 3.0 optional, viele
18–30-W-Ladegeräte bieten 12 V nur mit 1,5–2,5 A. Solche Quellen überlastet der MV89A-Warm-up (≈ 2 A über Minuten):
Neustartschleifen, PWR-LED wechselt grün/aus (AP-27 F-23).

0. **Nano aus V4.2 weiterverwenden?** Dann stehen V4.2-Werte im EEPROM, die Vorrang vor den Defaults haben
   (`gain`, `dacValueOut`, `tempRef`/`tempCoeff`, `warmUptime`).
   - `e22` setzt alles zurück. Das löscht auch die 3-h-Historie.
   - Alternativ die Werte einzeln setzen (`g655`, `d32767`, …), dann `s1` und `s2`.
1. Kaltstart mit einem PD-Netzteil 12 V / 3 A: Die Report-Zeile zeigt `V12=OK`. Ohne 12-V-PDO (z. B. 5-V-Netzteil, Nano nur
   über USB) erscheint ` No 12V (V12_OK low)`.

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
| T4 | `warmUptime` | MV89A erreicht ±5·10⁻⁸ erst nach < 15 min. Prüfen, ob 60 s reichen oder z. B. `w600` besser ist |
| T5 | – | entfallen (keine A6-Messung, N12) |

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
| V5.0 Rev. B (mit Heizsperre, nachgemessen) | 30606 B (99,6 %, Rest 114 B) | 1603 B |
| **V5.0 (N12, ohne Heizsperre)** | **29236 B (95,2 %, Rest 1484 B)** | **1582 B (+13 B, Stack-Reserve 466 B)** |

Compiliert 2026-12-06 mit arduino-cli 1.1.1, `--fqbn arduino:avr:nano:cpu=atmega328old`, arduino:avr 1.8.6, avr-gcc 7.3.0,
DAC8551 0.3.0. Durch den Wegfall der Heizsperre sind ≈ 1,4 kB Flash wieder frei.
