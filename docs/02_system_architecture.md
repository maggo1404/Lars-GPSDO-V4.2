# GPSDO V4.2 → V5: Systemarchitektur

Stand 2026-12-05 · Rolle: Systemarchitekt · Grundlage: `docs/00_requirements.md` (inkl. R2.2 neu, Nachträge N1–N3)
Quellen für die Analyse: Schaltplan-PNGs (OCXO, Heater, DAC, Controller, Power), IPC-356-Netzlisten (PCBWay + JLC, inhaltlich gleich;
die JLC-Liste enthält zusätzlich `VC`/`L1`), `GPSDO V4_2-BOM.csv`, `*-top/bottom.pos`, Edge_Cuts/PTH-Drill, `gpsdo_V4_2.ino`,
`docs/datasheets/Basteltagebuch-MORION-MV89A_v03.pdf` (DK7JB, Schaltplan S. 22 nach DL3OP). Den Blog paulvdiyblogs.net konnte
diese Sitzung nicht laden (Host gesperrt). Die Heizungsangaben stammen daher aus Heater.png.
Hinweis: Im Projektplan heißt die Datei `docs/02_architecture.md`, gemeint ist dieses Dokument.

Kennzeichnung: **[A]** = Annahme (nicht durch Datenblatt belegt), **[Q-BT]** = aus dem Basteltagebuch-PDF, **[V4.2]** = aus Originaldaten belegt.

---

## 1. Funktionsblöcke

### 1.1 Original V4.2 [V4.2]

| Block (Sheet) | Inhalt | Kernaussagen |
|---|---|---|
| POWER | J3 Schraubklemme 12 V → FB2 (2 A) → D2 SS54 → `+12V` (C21 330 µF, C22). U6 LM317 (TO-220, über Kabel J11 auf Rückwand) → `5V OCXO`. U7 LM317 TO-252 → `+8V`. U8/U9 AMS1117-5.0 → `VCC LOGIC`/`VCC NEO`. FB3 → J4 (5-V-Zähler bzw. PWR-LED) | Die Wärme fällt außerhalb der Platine an (U6) |
| OCXO | U10 CTI OC5SC25 (5 V; Warm-up 600–650 mA, normal 200–260 mA lt. Schaltplannotiz), Alternative U11 Bliley NV47M1008. Versorgung `5V OCXO` → R80 0,5 Ω (2512) → FB5 BLM41 → `VCC OCXO` (C33 10 nF, C34 100 µF). EFC: `F-ADJUST` → L1 10–100 µH → `VC` (C32 4,7 µF, TP1). RF → C35 10 nF → `10MHZ`, Bias R81/R82 10k/10k an VCC OCXO (2,5 V), optional R91 51 Ω | Uref am OCXO wird nicht genutzt |
| DAC | U16 REF5040 (aus +8 V über R93 10 Ω/FB4) → `V-REF` 4,096 V. U15 DAC8531 (VDD = VREF = V-REF), Soft-SPI. VOUT → R102 100k → `F-ADJUST`. Mittenteiler V-REF–R103 5k1–RV2 2k (Schleifer = F-ADJUST)–R104 13k–GND | Der Hub ist bewusst schmal: R_th ≈ 3,9 kΩ, Hub ≈ 4,096·3,9/103,9 ≈ 0,15 V, Mitte ≈ 2,65–3,06 V |
| CONTROLLER | A1 Arduino Nano (VIN = +8 V). U12 74HC390: 10 MHz → Q0 = `5MHZ` → (R92) CP1 → Q3 = `1MHZ`. U13 74HC4046: COMPin = 1 MHz, SIGin = 1PPS, PC3out = `TIC` → D7 BAT54C → R86 3k9 → A0 + C43 1 nF (TIC), Entladung über D10/R87 1k. D5 (T1) ← 5 MHz über R84, D8 (ICP1) ← 1PPS über R85. Temperatursensoren: U14 LM45 unter dem OCXO → A2, LM35 extern (J5) → A3. J6 NEO-Buchse, J7/J8 Seriell, J9 Lock-LED (D13 über R83 10k), J10 Auto-Reset-Jumper, J2 zur Output-Platine (1PPS, 10 MHz, GND) | `analogReference(INTERNAL)` = 1,1 V |
| HEATER | U4 LM45 (10 mV/°C) → R15 → R19 → U5 OPA1641 (−); Sollwert V-REF·(R17+R18)/(R16+R17+R18) = 4,096·14,3k/114,3k = **0,512 V ≙ 51 °C**. Ausgang → R21 10k → `Q1-G` (9× AO3400, TP3), je Strang 6× 68 Ω 2512 an +12 V (3 oberhalb, 3 unterhalb des FET). 9 · 12²/408 Ω = **3,15 W** max. D8/D9 klemmen den Ausgang | Elemente sitzen schon im Original auf der Unterseite (bottom.pos: x ≈ 10–55 mm, y ≈ 34–73 mm) |

Platine [V4.2]: 100,354 × 80,0 mm (Edge_Cuts: X 59,5…159,854, Y 84,9…164,9). 4× Ø 3,2 mm PTH, relativ zur linken oberen Ecke:
(3,0/5,0), (2,8/74,5), (66,0/9,2) und (96,5/76,3), davon H1 auf GND. Auf der Unterseite liegen derzeit 96 Teile: das Heizarray sowie
C15, C22, C24, C26, C27, C29, C31, C32, C33, C35, C46, C47, D2, D4, D6, FB2, FB3, FB5, R77, R79, R80, R81, R82, R83, R91, U7 und U9.

### 1.2 Zieldesign V5 – Blockdiagramm

```mermaid
flowchart LR
  subgraph PWR["POWER (sheets/power.tsx + usbpd.tsx)"]
    USBC["J_PWR USB-C<br/>(nur Power)"] -->|VBUS| TVS["TVS + Sicherung/eFuse<br/>UVLO 10,8 V / OVP 13,8 V"]
    USBC -->|CC1/CC2| PD["CH224K<br/>12-V-Trigger"]
    PD -->|PD_PG| TVS
    TVS -->|V12| U7["U7 LM317 → V8"]
    U7 -->|V8| U8["U8 AMS1117 → VCC_LOGIC"]
    U7 -->|V8| U9["U9 AMS1117 → VCC_NEO"]
  end
  subgraph OCXO["OCXO (sheets/ocxo.tsx)"]
    FILT["R80/FB5/C34 → VCC_OCXO"] --> MV["MV89A<br/>UE · GND · 1Out · Uat · Ref+5V"]
  end
  subgraph DAC["DAC (sheets/dac.tsx)"]
    REF["REF5040 → V_REF"] --> DACIC["DAC8531"]
    DACIC -->|DAC_OUT| SUM["R102 + Mittenteiler<br/>(Top: OCXO_REF5V oder V_REF)"]
  end
  subgraph CTRL["CONTROLLER (sheets/controller.tsx)"]
    SQ["Squarer 74LVC1GU04+1G04"] -->|CLK10M| DIV["74HC390 ÷2/÷5"]
    DIV -->|CLK5M| NANO["Arduino Nano"]
    DIV -->|CLK1M| PLL["74HC4046 PC3"]
    PLL -->|TIC_PC3| TIC["BAT54C/RC → A0"]
    TIC --> NANO
    GPS["NEO-Modul (steckbar)"] -->|PPS| PLL
    GPS -->|PPS| NANO
  end
  subgraph HEAT["HEATER (sheets/heater.tsx)"]
    LM45["U4 LM45"] --> OPA["OPA1641"] --> FET["9× AO3400 + 54× 68R<br/>(Rückseite, Hand)"]
  end
  subgraph IO["PANEL-IO (sheets/panel_io.tsx)"]
    SPL["Sternteiler 3×16,9 Ω"] -->|RF_SMA| SMA10["SMA 10 MHz (Sinus)"]
    DRV["74ACT244 4×∥ + 4×200 Ω"] --> SMAPPS["SMA 1PPS 50 Ω"]
    LEDS["LED-Header: PWR grün/rot, PPS, LOCK"]
  end
  V12 --> FILT
  V12 --> FET
  V8 --> REF
  V8 --> NANO
  MV -->|OCXO_RF| SPL
  SPL -->|RF_SQ_IN| SQ
  MV -->|OCXO_REF5V| SUM
  SUM -->|F_ADJUST → L1 → EFC| MV
  NANO -->|DAC_DIN/SCLK/SYNC| DACIC
  GPS -->|PPS| DRV
  NANO -->|D13 LOCK| LEDS
  PD -->|V12_OK → D2| NANO
```

Die Pfeile `V12`/`V8` zwischen den Subgraphen stehen für die gleichnamigen globalen Netze.

---

## 2. Netze und Schnittstellen zwischen den Blöcken

Die IPC-Namen sind auf 14 Zeichen gekürzt, `?` steht dort für ein Leerzeichen. Zugeordnet wird über Ref.Pin (siehe RK3 im Plan).
Spalte „V5“: **=** bleibt (nur umbenannt), **Δ** geändert, **−** entfällt, **+** neu.

| IPC-Netz (V4.2) | Endpunkte V4.2 (Ref.Pin) | V5-Name | V5 |
|---|---|---|---|
| `+12V` | J3/FB2/D2-Pfad, C21, C22, C15, C19, C18, C20, U5.7, U7.3, D3.1, D4.1, J11.3, R22/28/34/40/46/52/58/64/70.1 | `V12` | Δ Quelle jetzt USB-C-PD hinter eFuse. D2, FB2, J3, J11 und D3 entfallen (N2) |
| `NET-(J3-PIN_1)`, `NET-(D2-A)` | J3.1–FB2.1, FB2.2–D2.2 | – | − |
| `5V?OCXO` | U6 (J11.2), R78.1, D3.2, D5.1, C25, FB3.1, R80.1 | – | − (komplette 5-V-OCXO-Schiene entfällt). R80.1 hängt jetzt an `V12` |
| `NET-(D5-A)`, `NET-(J4-PIN_2)` | J11.1, R76, R78, D5, C23 / FB3, C27, J4 | – | − (J4 wird durch die PWR-LED im LED-Header ersetzt) |
| `NET-(FB5-PAD1)` | R80.2, FB5.1 | `OCXO_FILT` | = |
| `VCC?OCXO` | FB5.2, C33, C34, R81.1, U10.2, U11.3 | `VCC_OCXO` | Δ führt jetzt 12 V an MV89A UE. **R81 darf nicht mehr hier hängen** (sonst 6 V Bias am HC390) |
| `+8V` | U7.2, R79.1, D4.2, D6.1, C26, C42, C28, C29, A1.30 (VIN), U8.3, U9.3, R93.1 | `V8` | = |
| `NET-(D6-A)` | U7.1 (ADJ), R77, R79.2, D6.2, C24 | `V8_ADJ` | = |
| `VCC?LOGIC` | U8.2, C30, C11, C12, FB6.1, FB7.1, J7.1, R90.1, R94.1, U4.1 | `VCC_LOGIC` | = (+ Squarer/Treiber über eigene Ferrite) |
| `VCC?NEO` | U9.2, C31, J6.1 | `VCC_NEO` | = |
| `4046?VCC` | FB6.2, C36–C38, U13.16, U13.5 (INH) | `VCC_4046` | = |
| `NET-(U12C-VCC)` | FB7.2, C39–C41, U12.16 | `VCC_390` | = |
| `NET-(FB4-PAD1)`, `NET-(U16-VIN)` | R93.2–FB4.1; FB4.2, C49, C50, U16.2 | `REF_RC`, `REF_VIN` | = |
| `V-REF` | U16.6, C52, C55, C57, U15.1, U15.2, R95.1, R96.1, R103.1, R16.2 | `V_REF` | = (R103.1 je nach Teiler-Topf, siehe 3a) |
| `TRIM{SLASH}NR)` | U16.5, C51 | `REF_NR` | = |
| `MISO` / `CLK` / `SS` | A1.12 (D9)–R95–U15.7 DIN / A1.10 (D7)–R96–U15.6 / A1.15 (D12)–U15.5 | `DAC_DIN` / `DAC_SCLK` / `DAC_SYNC` | = (Firmware: `DAC8531 mydac(12, 9, 7)`) |
| `NET-(U15-VFB)` | U15.3, U15.4, R102.1 | `DAC_OUT` | = |
| `ET-(R103-PAD2)`, `ET-(R104-PAD1)` | R103.2–RV2.1, RV2.3–R104.1 | `EFC_DIV_H`, `EFC_DIV_L` | Δ Werte neu (3a) |
| `F-ADJUST` | R102.2, RV2.2, L1.1 | `F_ADJUST` | = |
| `VC` (nur JLC-IPC) | L1.2, C32, TP1, U10.5, U11.1 | `EFC` | Δ → MV89A **Uat** |
| `U10-UREF-PAD1)`, `U11-VREF-PAD2)` | unbeschaltet | `OCXO_REF5V` | + MV89A **Ref +5V** → Teiler-Top (Jumper) |
| `NET-(U10-RF)` | U10.3, U11.4, C35.2, R91.1 | `OCXO_RF` | Δ MV89A **1Out** → Sternteiler. C35, R81, R82 entfallen, R91 wird Teiler-Abschluss |
| `10MHZ` | C35.1, R81.2, R82.1, U12.1 (CP0), J2.2 | `CLK10M` | Δ Quelle ist jetzt der Squarer-Ausgang. + 74ACT244 (Option Rechteck) |
| `CONTROLLER/5MHZ` | U12.3 (Q0), R92.2, R84.2 | `CLK5M` | = |
| `-(U12A-~{CP1})` | R92.1, U12.4 | `U390_CP1` | = |
| `NET-(A1-D5)` | A1.8 (D5/T1), R84.1 | `CLK5M_T1` | = |
| `CONTROLLER/1MHZ` | U12.7 (Q3), U13.3 | `CLK1M` | = |
| `1PPS` | J6.5, R85.2, U13.14, J2.1 | `PPS` | Δ + PPS-Treiber-Eingang, + Gate des PPS-LED-FETs |
| `NET-(A1-D8)` | A1.11 (D8/ICP1), R85.1 | `PPS_ICP` | = |
| `CONTROLLER/TIC` | U13.15, D7.1 | `TIC_PC3` | = |
| `NET-(D7-PAD3)` | D7.3, R86.1 | `TIC_D7` | = |
| `NET-(A1-A0)` | A1.19, C43, R86.2, R87.2 | `TIC_ADC` | = |
| `NET-(A1-D10)` | A1.13, R87.1 | `TIC_DISCH` | = |
| `NET-(A1-D13)`, `NET-(J9-PIN_1)` | A1.16–R83.2; R83.1–J9.1 | `LOCK_DRV`, `LED_LOCK_A` | Δ R83 10k → 1k5, J9 geht im LED-Header auf |
| `PCB?TEMP` | A1.20 (A1), U4.2, R14.2, R15.1, TP2 | `PCB_TEMP` | = |
| `NET-(C13-PAD2)` | R14.1, C13.2 | `PCB_TEMP_RC` | = |
| `NET-(U14-VOUT)`, `NET-(C45-PAD2)`, `NET-(A1-A2)`, `NET-(U14-+VS)` | U14.2–C45–R88; C45.2–R89; R88.2–A1.21; R90.2–C46/C47–U14.1 | `OCXO_TEMP`, `OCXO_TEMP_RC`, `OCXO_TEMP_ADC`, `VS_U14` | = (U14 sitzt unter dem MV89A) |
| `ROOM?TEMP`, `NET-(J5-PIN_1/2)`, `NET-(C1-PAD2)` | A1.22–R1; J5.2–C1–R1.2; R94.2–C2/C3–J5.1; C1.2–R2 | `ROOM_TEMP`, … | = (LM35 extern, Kabel durch die Doppelwand) |
| `NET-(U5-+)`, `NET-(R17-PAD1)` | R16.1, R17.2, C14, U5.3; R17.1–R18.2 | `HTR_SET`, `HTR_SET_M` | Δ R17/R18 neu (3d) |
| `NET-(D8-A)`, `NET-(U5--)`, `NET-(C17-PAD2)` | R15.2, R19.1, D8.2, D9.1; R19.2, C16, C17, U5.2; C17.2–R20 | `HTR_SENSE`, `HTR_FB`, `HTR_INT` | = |
| `NET-(D8-K)`, `NET-(Q1-G)` | U5.6, R21.1, C16, R20, D8.1, D9.3; Q1–Q9.1, R21.2, TP3 | `HTR_OUT`, `HTR_GATE` | = (Gate-Netz führt per Via zur Rückseite) |
| `NET-(R22-PAD2)` … `NET-(Q9-S)` (45 Strangnetze) | 2512- und FET-Verbindungen der 9 Stränge | `HTR_S{1..9}_{A..E}` | = (Rückseite) |
| `NANO?TX/RX`, `NEO?TX/RX`, `RESET`, `ET-(J10-PIN_2)` | A1.1/2–J8; J6.3/4–J7; A1.3–J10.1; J10.2–C44 | `NANO_TX/RX`, `NEO_TX/RX`, `NANO_RESET`, `RESET_C` | = |
| `+5C` (A1.27), `A1-AREF`, `A1-3V3`, A1.D2/D3/D4/D6/D11/A4–A7 | unbeschaltet | – | Δ D2 → `V12_OK`, A4/A5 → `I2C_SDA/SCL` (J_I2C, qErr) |
| neu | USB-C VBUS/CC1/CC2, CH224K CFG/PG, eFuse | `VBUS`, `CC1`, `CC2`, `PD_CFG1`, `PD_PG`, `EFUSE_*` | + |
| neu | Sternteiler, Squarer | `SPLIT_STAR`, `RF_SMA`, `RF_SQ_IN`, `SQ_AC`, `SQ_MID` | + |
| neu | PPS-/Rechtecktreiber, Buchsen | `PPS_BUF`, `PPS_OUT`, `SQ10_OUT` | + |
| neu | LEDs | `LED_PWR_G_A`, `LED_PWR_R_A/K`, `LED_PPS_K`, `LED_LOCK_A` | + |

Für das Diff-Tool (AP-03) gilt: alle **−/+/Δ**-Zeilen gehören in `hardware/reference/intended_changes.yaml`.

---

## 3. Änderungsspezifikation gegenüber V4.2

### 3a) OCXO MV89A statt CTI OC5SC25

**Datenlage.** Ein offizielles Datenblatt fehlt. Aus [Q-BT] S. 5–8 und S. 22 sind belegt:
- Anschlüsse K1 **UE = +12 V**, K2 **GND**, K4 **1Out** (RF), K5 **Uat** (EFC), K3 **Ref +5V** (Referenzausgang).
- Intern sitzt ein L4940V10 (10-V-Low-Drop-Regler) mit BD677-Heiztransistoren.
- Der Außenofen regelt auf ca. 80 °C, der Innenofen auf ca. 83 °C, stationär nach ca. 8 min.
- Der Ausgang ist über einen Übertrager und einen 10-nF-Koppel-C ausgekoppelt. Die Kondensatoren reißen häufig, viele Exemplare liegen **> 4 dB unter** dem Datenblattpegel.
- Laut Schaltplan geht K3 „Ref+5V“ über einen Serienwiderstand (R27 ≈ 100 Ω, Lesung unsicher). Der Ausgang ist also nur gering belastbar **[A]**.
- **EFC 0–5 V ist Nutzervorgabe.**

**Mechanik [A].** Verbreitet wird 36 × 27 × ca. 16,7 mm (DIP-artig, 5 Stifte) genannt. Diese Angabe stammt aus Händlerangeboten und
der Morion-MV89-Übersicht (z. B. everythingrf „MV89“: 12 V, DIP). Das Morion-MV89-PDF (static.elitesecurity.org) war in dieser
Sitzung nicht abrufbar. Pinraster und Pinpositionen sind **nicht verifiziert**. Alle Werte gehören zentral in `lib/mv89a_params.ts`.
Vor der Fertigung prüft der Nutzer am realen Bauteil (Checkliste):
(1) Außenmaße mit dem Messschieber,
(2) Stiftdurchmesser,
(3) Stiftpositionen relativ zur Gehäusekante,
(4) Zuordnung der Stifte K1–K5 per Durchgangsprüfung bzw. Spannungsmessung: UE gegen GND hochohmig/ESR, Ref im Betrieb ≈ 5,0 V, 1Out am Oszilloskop 10 MHz,
(5) Ist das Gehäuse mit GND verbunden?
(6) Höhe für Gehäuse und Gehäusedeckel.
Das Footprint-Pad wird mit Bohrung ≥ Stift + 0,3 mm und Langloch-Toleranz ausgelegt.

**Zu verifizierende Parameter** (Tabelle in `docs/mv89a_assumptions.md`). Annahmewerte, ausdrücklich nicht belegt:

| Parameter | Annahme [A] | Wirkt auf |
|---|---|---|
| Warm-up-Strom @12 V | 0,5–0,6 A (≈ 6–7 W), Dauer ≈ 8 min [Q-BT: Zeit] | PD-Budget, R80, eFuse-ILIM |
| Stationär @25 °C | 0,2–0,25 A (≈ 2,5–3 W), sinkt bei warmer Umgebung ∝ (80 °C − Ti) | Thermik 3d |
| UE-Bereich | 12 V ±5 %, Minimum ≈ 10,5–11 V (L4940-Dropout ≈ 0,5 V [Herleitung]) | eFuse UVLO |
| EFC Uat | 0–5 V (Nutzer), Eingangswiderstand ≥ 100 kΩ [A], Steilheit ≈ +1·10⁻⁷/V [A], Sweet-Spot ≈ 2–3 V [A] | Teiler 3a |
| Ref +5V | 5,0 V, R_i ≈ 100 Ω, Last ≤ 1 mA [A] | Teiler-Top |
| Ausgang | Sinus, ca. +7 dBm an 50 Ω [A], real oft +3 dBm [Q-BT: −4 dB] | Squarer, Teiler |
| Max. Umgebungstemperatur | +60 °C [A] | Sollwert 3d |
| Alterung | ≤ 5·10⁻¹⁰/Tag [A] | EFC-Hub |

**Versorgung.** V12 → R80 → FB5 (BLM41PF800SN1L, bleibt) → `VCC_OCXO` mit C34 100 µF/**25 V**, C33 10 nF und neu C_OCXO 10 µF/25 V X7R 1206.
- Der 5-V-OCXO-Pfad (U6, J11, R76, R78, D3, D5, C23, C25, FB3, C27, J4) entfällt.
- R80 wird **0,1 Ω 2512** statt 0,5 Ω. Damit fallen bei 0,6 A nur 60 mV ab (36 mW), und N2 („volle 12 V an den MV89A“) ist erfüllt. Ein Testpunkt an beiden Enden erlaubt die Strommessung (6 mV ≙ 60 mA). Mit 0,1 Ω und FB5 bleibt die RLC-Dämpfung unkritisch, weil der ESR von C34 dominiert.
- Alle Kondensatoren an V12 werden mit ≥ 25 V spezifiziert.

**EFC-Interface: Empfehlung „Hybrid“.** Die Mitte kommt aus Ref +5V des MV89A, der Feinhub aus REF5040/DAC8531.
Bewertete Varianten:

| Variante | Prinzip | Bewertung |
|---|---|---|
| R: DAC-VREF = MV89A-Ref (voll ratiometrisch) | DAC8531 VREF = 5 V aus OCXO, Hub 0–5 V | **Nein.** DAC8531 verlangt VREF ≤ VDD. VDD wäre VCC_LOGIC (AMS1117, ±1–2 %) und könnte unter Ref fallen. Der Ref-Ausgang ist hochohmig (≈ 100 Ω) und würde code-abhängig belastet. V_REF speist außerdem den Heizungssollwert, die Eigenschaft der beheizten REF5040 ginge verloren. Bei vollem 0–5-V-Hub läge 1 LSB bei 76 µV ≈ 7,6·10⁻¹² [A] – zu grob |
| G: REF5040 + Op-Amp-Gain 1,221 (0–5 V) | Summierknoten wie V4.2, dahinter nichtinvertierend (Rf/Rg = 2,21k/10k) | Möglich. Kostet aber Op-Amp-Rauschen und Drift, Gain-Widerstände mit 0,1 %/25 ppm. Ein Ausgang nahe 0 V verlangt Rail-to-Rail. Rückfallebene, falls der Sweet-Spot > 4,3 V liegt |
| **H: Hybrid (empfohlen)** | Mittenteiler zwischen `OCXO_REF5V` und GND, DAC über R102 summiert | Rein passiv, kein zusätzliches Rauschen. Die Mitte erreicht den 0–5-V-Bereich und folgt der Referenz, an der der OCXO selbst abgeglichen ist (Ref liegt im 80-°C-Ofen). DAC und Referenz bleiben beheizt und rauscharm, V_REF bleibt Heizungsreferenz. Ein 0-Ω-Jumper `REFSEL` legt den Teiler-Top wahlweise auf V_REF (Fallback, Mitte dann ≤ 4,1 V) |

Rechnung H (Thevenin des Mittenteilers: V_c, R_c; Last durch den EFC-Eingang wird in R_c/V_c eingerechnet):
`V_EFC = V_c·R102/(R102+R_c) + V_DAC·R_c/(R102+R_c)`, Hub `ΔV = 4,096 V·k` mit `k = R_c/(R102+R_c)`.
- **Default-Hub 1,0 V:** k = 0,244, R102 = 100k → R_c = 32,3 kΩ. 1 LSB = 15,3 µV ≙ 1,5·10⁻¹² [A: 1·10⁻⁷/V]. Ziehbereich ±0,5 V ≙ ±5·10⁻⁸, das deckt ≥ 1 Jahr Alterung [A] plus Einbautoleranz.
  Mitte (DAC = 0x7FFF): `V_mid = 0,756·V_c + 0,5 V`. Mit V_c = 0…5 V ergibt sich V_mid = 0,5…4,28 V, abgedeckter EFC-Bereich 0…4,78 V.
- **Beispiel Sweet-Spot 2,5 V [A]:** V_c = 2,646 V → R_top = R_c·5/V_c = 61,0 kΩ, R_bot = R_c·5/(5−V_c) = 68,6 kΩ.
  Ausführung analog V4.2: R103 = 56k, RV2 = 10k Trimmer (3224W, Schleifer = F_ADJUST), R104 = 62k, sodass die Mitte um ca. ±0,2 V nachstellbar ist.
  Last für Ref: 39 µA. Endgültige Werte nach Messung: DAC auf 0x7FFF, EFC mit dem Labornetzteil auf 10 MHz ±1·10⁻⁹ stellen, dann R103/R104 nach obiger Formel festlegen.
- Wahlweise **Hub 0,5 V** (R_c = 13,9k, 1 LSB ≙ 7,6·10⁻¹³). Das entspricht dem V4.2-Ziel „Gain 300–500“, braucht aber früher eine Nachstellung wegen Alterung. Die Entscheidung fällt nach der Steilheitsmessung (offener Punkt O3).
- L1 wird SMD (47 µH, geschirmt, 1210) statt axial. C32 4,7 µF bleibt (X7R 25 V 1206 oder Folie, offener Punkt O8). Mit R_th ≈ 24 kΩ ist τ ≈ 0,1 s, weit unter der Regelzeitkonstante.
- Die Firmware startet bei 32767 = Mitte (passt). Die „DAC near limits“-Warnung bleibt sinnvoll. Das Leiterbahnnetz F_ADJUST/EFC wird im Heizbereich mit GND-Guard geführt.

**Sinus → Logikpegel und 10-MHz-SMA.**
- MV89A 1Out → **resistiver Sternteiler** 3× 16,9 Ω (E96; ideal 16,7 Ω). Die drei Ports sind (1) OCXO, (2) SMA 10 MHz und (3) R91 51 Ω Abschluss, an dem der Squarer abgreift. Der OCXO sieht so definiert ≈ 50 Ω, auch wenn am SMA nichts angeschlossen ist, und jeder Ausgang hat −6 dB.
  Pegel: +7 dBm [A] → je Port +1 dBm ≈ 0,71 Vss. Im schlechtesten Fall +3 dBm [Q-BT −4 dB] → −3 dBm ≈ 0,45 Vss.
- **Squarer:** RF_SQ_IN → 100 nF → 74LVC1GU04 (ungepuffert, selbstbiasiert mit Rf = 1 MΩ, Arbeitspunkt ≈ VCC/2 = 2,5 V) → 74LVC1G04 → `CLK10M` (5-V-CMOS) → U12.1.
  Der Eingang ist ab ca. 0,2 Vss empfindlich [A, typisch für LVC-U-Inverter]. Mit 0,45 Vss bleiben > 7 dB Reserve. Die Versorgung kommt aus VCC_LOGIC über einen eigenen Ferrit mit 100 nF + 10 µF.
- **Warum kein 74LVC1G14:** Die Schmitt-Hysterese liegt bei 5 V bei ca. 0,6–1,0 V [A]. Die Schwellen VT+ ≈ 2,9 V und VT− ≈ 2,0 V um die 2,5-V-Mitte würden bei 0,45–0,7 Vss (±0,23–0,35 V) **nicht** überschritten. Bei langsamen Sinusflanken bringt Hysterese außerdem keinen Jitter-Vorteil.
- Der alte Bias R81/R82 an VCC_OCXO wäre bei 12 V fatal (6 V am HC390). R81, R82 und C35 entfallen.
- **SMA-Empfehlung: Sinus** (Port 2, 50 Ω, ca. +1 dBm). Oberwellenarm und für Zähler, SDR und Messgeräte üblich, außerdem ohne zusätzlichen Logikjitter.
  Bestückungsoption Rechteck: 74ACT244-Hälfte (2A1–2A4 ∥ aus CLK10M, je 200 Ω Serie, ∥ = 50 Ω Quellimpedanz, Amplitude 2,5 V an 50 Ω), umschaltbar per 0-Ω-Brücke vor dem SMA.
  Die Ausgänge sind **nicht galvanisch getrennt** (V4-Output-Board war isoliert). Ein Übertrager 1:1 ist Option (O6).
- Nicht mehr bestückt: U11 (Bliley-Alternative) und J2 (Header zum V4-Output-Board, DNP-Footprint bleibt).

### 3b) Versorgung über USB-C PD

- **Buchse J_PWR:** USB-C, nur Power (6-Pin oder 16-Pin mit unbeschaltetem D+/D−), ≥ 3 A. Sie sitzt an der Rückkante.
- **Trigger U_PD:** CH224K (ESSOP-10; LCSC-Nr. im Hauptagenten prüfen, vermutlich C970725). CC1/CC2 gehen **direkt** an den CH224K (interne Rd/PD-Logik, keine externen 5,1k). Spannungswahl über einen Widerstand an CFG1, laut Datenblatt **24 kΩ → 12 V** (Wert prüfen: 6,8k = 9 V, 24k = 12 V, 56k = 15 V). Versorgung des Bausteins und PG-Polarität nach Datenblatt (Hauptagent verifiziert). Alternative HUSB238 (VSET-Widerstand).
- **Schutzkette:** VBUS → TVS SMBJ15A (oder SMAJ15A; Standoff 15 V, also oberhalb von 12 V +5 %) → **eFuse** (2,7–20 V, ILIM ≈ 1,6–2 A, einstellbare UVLO und OVP, Soft-Start gegen Inrush in C21/C34/C19; Kandidaten TPS2596x/TPS25947 o. ä., Auswahl über JLC-Suche) → `V12`.
  UVLO ≈ 10,8 V, damit bei 5 V oder 9 V nichts eingeschaltet wird. OVP ≈ 13,8 V, schützt vor einer 15/20-V-Fehlaushandlung.
  Basic-Part-Alternative: PTC 1,5 A hold + P-MOSFET (AO3401-Klasse) + TL431-Komparator (UVLO), dann allerdings ohne OVP.
  Kein Verpolschutz (N2: D2/FB2 entfallen). USB-C kann nicht verpolt werden. C21 330 µF bleibt als Bulk hinter der eFuse.
- **Leistungsbudget @12 V:**

| Verbraucher | Warm-up (kalt) | Stationär |
|---|---|---|
| MV89A [A] | 0,55–0,60 A | 0,12–0,25 A |
| Heizung (9 Stränge × 29,4 mA, voll an) | 0,265 A | 0–0,15 A |
| Linear über V8: Nano ~25 mA, NEO + Aktivantenne ~70 mA, HC390/4046/LVC ~15 mA, REF/DAC/LM45/OPA ~5 mA, LEDs 4×2 mA, PPS-Treiber Mittelwert 5 mA [A] | ≈ 0,13 A | ≈ 0,13 A |
| Option Rechteck 50 Ω (Mittelwert) | +0,025 A | +0,025 A |
| **Summe** | **≈ 1,0 A (12,2 W)** | **≈ 0,3–0,5 A (4–6 W)** |

- **Netzteilanforderung:** USB-PD-Quelle mit **fester 12-V-PDO ≥ 1,5 A (18 W)**, empfohlen 2 A, zum Beispiel ein 30-W-Netzteil mit 12-V-Profil.
  **Risiko:** 12 V ist im PD-Standard *optional*. Pflicht-PDOs sind 5/9/15/20 V, viele Netzteile (z. B. Apple) haben **kein** 12 V.
  Im Nutzerhandbuch steht deshalb „12-V-PDO erforderlich“. Option (O1): 15 V + LDO 12 V, Rechnung siehe Abschnitt 5.
- **Verhalten ohne 12 V:** Die eFuse bleibt aus, MV89A, Heizung und Elektronik sind stromlos. Die **rote PWR-LED** wird aus VBUS über 4,7k gespeist und von einem N-FET (AO3400) kurzgeschlossen, sobald V12 anliegt (Gate über Teiler 100k/47k aus V12).
  Die **grüne PWR-LED** hängt mit 4,7k an V12 (2 mA). Ergebnis: grün = 12 V ok, rot = Quelle ohne 12 V, aus = keine Quelle.
  `V12_OK` (Teiler 100k/68k → max. 4,9 V) geht an **Nano D2** (Interrupt-fähig), damit die Firmware Ausfälle loggen kann.

### 3c) Panel-Anschlüsse

**Nano-Pinbelegung** (aus .ino + IPC):
- Belegt: D0/D1 Serial (USB), D5 T1 (5 MHz), D7/D9/D12 DAC-Soft-SPI, D8 ICP1 (1PPS), D10 TIC-Entladung, D13 Lock-LED, A0 TIC, A1 PCB_TEMP, A2 OCXO_TEMP, A3 ROOM_TEMP.
- A4/A5 sind **reserviert** für I²C-qErr (`Wire`, UBX 0x42). Auf V4.2 sind sie per Draht verbunden, in V5 über den neuen Header J_I2C (2 Pins + GND) zum GPS-Modul.
- **Frei:** D2 (→ V12_OK), D3, D4, D6, D11 (MOSI/ICSP), A6/A7 (nur analog). Optional D6 → LED „Warm-up/Alarm“ (Firmware-Erweiterung) und A6 → V12-Monitor (Teiler 1:4 an 1,1 V Ref ist zu klein; Teiler 1:15 nehmen).

**Buchsen (Frontkante):**
- **SMA 10 MHz:** Sinus über den Sternteiler (3a). CPWG-50-Ω-Leitung kurz halten.
- **SMA 1PPS:** `PPS` (NEO, 3,3-V-CMOS) → 74ACT244 1A1–1A4 parallel. Die TTL-Schwellen (VIH = 2,0 V) passen zu 3,3-V-Eingang bei 5-V-Versorgung, ±24 mA je Kanal.
  Je Ausgang 200 Ω Serie, parallel 50 Ω Quellterminierung → `PPS_OUT` → SMA. An 50 Ω liegen 2,5 V an (TTL-High), hochohmig 5 V. Strom je Kanal ≈ 12,5 mA bei 50-Ω-Last.
  Vor dem Treiber 100 Ω Serie im Abzweig, damit Leitungsreflexionen den PPS-Knoten (U13/ICP) nicht stören.
- **LED-Header J_LED** (2×4, 2,54 mm) mit Kabel zur Frontplatte, LEDs in 5-mm-Haltern:

| LED | Quelle | Treiber |
|---|---|---|
| PWR grün | V12 | 4,7k (2 mA) |
| PWR rot | VBUS | 4,7k, AO3400 gegen GND schaltet ab (3b) |
| GPS/PPS (gelb) | `PPS` → Gate AO3400 (V_th max 1,45 V passt zu 3,3 V) | 1,5k von VCC_LOGIC, low-side. Unabhängig von der Firmware, blinkt mit 100 ms (NEO-Default) |
| LOCK (blau) | D13 | R83 → **1,5k** (vorher 10k ≈ 0,3 mA). Die Firmware-Blinkcodes bleiben. Die Nano-Onboard-LED liegt parallel |

**Buchsen (Rückkante):**
- USB-C PD.
- Nano-USB über ein **Panel-Einbaukabel** (Mini-USB bzw. je nach Nano-Version → USB-B/C-Einbaubuchse). Der Nano wird so gedreht, dass seine Buchse zur Rückkante zeigt.
  Achtung Masseschleife: PC-GND = Platinen-GND = SMA-Schirm, siehe O6.
- GPS-SMA des NEO-Moduls: Modul (J6, 1×5) an die Rückkante, sein SMA über einen Schott-Adapter bzw. das Modul-Pigtail.
- J5 (LM35 Raumtemperatur): Kabel nach außen.

**Gehäusedurchführung:** Doppelwand ≈ 2 + 5 + 2 mm. Board-Edge-SMA reichen nicht durch. Empfehlung: Board-SMA (Edge-Launch, Gewinde ≥ 9 mm) mit gedruckter Hülse über den Luftspalt **oder** Board-u.FL/SMA mit RG316-Pigtail zu Schott-SMA. Abstimmung mit R6 (O7).

### 3d) Heizung

**Topologie.** Wie V4.2: 54× 68 Ω 2512 und 9× AO3400 auf der **Rückseite**, von Hand bestückt.
- Ort wie im Original (Rückseite unter DAC/REF/OPA/TIC), unverändert x ≈ 10–55 mm / y ≈ 34–73 mm der alten Koordinaten. Bei neuen Boardmaßen wird nur verschoben.
- Gate-Netz `HTR_GATE` per Via nach unten. U4 LM45 bleibt oben, direkt über dem Array mit thermischem Via-Feld.
- Die Leistung bleibt 3,15 W (Option O5: 5×68 Ω/Strang → 3,8 W).

**Bewertung 51 °C.** Der alte Wert lag „etwas über 47 °C OCXO-Gehäuse“ (CTI) und ist für V5 **zu niedrig**. Der MV89A heizt seinen Ofen auf 80 °C [Q-BT]. Seine Abwärme plus Elektronik liegt bei P_int ≈ 3–3,5 W.
Im isolierten Innenraum steigt die Innenluft dadurch ohne Heizung um ΔT = P_int·R_th über die Umgebung. Bei 51 °C verlöre die Regelung schon bei ca. 25 °C Raumtemperatur ihre Wirkung (Heizung ständig aus).

**Grobe thermische Abschätzung** (Innenluft → Umgebung, flächenbezogen):

| Schicht | R'' [K·m²/W] |
|---|---|
| Innen: Konvektion ≈ 4 + Strahlung ≈ 5,5 W/m²K | 0,105 |
| PETG 2 mm (λ ≈ 0,2) | 0,010 |
| Luftspalt 5 mm: Leitung λ = 0,027 → 0,185, parallel Strahlung ε ≈ 0,9 → 0,18 | 0,091 (mit Alu-Folie im Spalt ≈ 0,17) |
| PETG 2 mm | 0,010 |
| Außen: Konvektion + Strahlung ≈ 10 W/m²K | 0,100 |
| **Summe** | **≈ 0,32** |

- Innenraum für Board 125 × 100 mm (N1) mit je 10 mm Rand und ≈ 50 mm Höhe: 145 × 120 × 50 mm, A ≈ 0,064 m², also **R_th ≈ 5,0 K/W**.
- P_int (stationär, MV89A bei Ti ≈ 50 °C [A]: 2,75 W·(80−50)/(80−25) ≈ 1,5 W, plus 1,7 W Elektronik) **≈ 3,3 W**.
- Kriterien:
  - N3a: Ti_max (ohne Heizung, Ta_max) ≤ T_set − 5 K, also `R_th ≤ (T_set − 5 − Ta_max)/P_int`.
  - Regelreserve kalt: `R_th ≥ (T_set − 5 − Ta_min)/(P_int + 3,15 W)`.
  - N3b: Wand ≤ 60 °C.
- Mit Ta = 15…30 °C **[A, Nutzer bestätigen]**:
  - T_set = 55 °C: R_th zwischen 5,3 und 6,1 K/W. Bei R_th = 5,0 ist das Kaltkriterium knapp verletzt (Ta_min ≈ 17 °C).
  - **T_set = 60 °C: R_th zwischen 6,1 und 7,6 K/W** → Zielwert R_th ≈ 6,2–7 K/W: Innenraum 145 × 120 × 50 mm (10 mm Wandabstand zum Board) **mit Alu-Folie/-Tape im Luftspalt** (R'' ≈ 0,395 → R_th ≈ 6,2 K/W). Ohne Folie wären ≈ 5,0 K/W zu wenig.
  - Prüfung bei Ta = 30 °C und R_th = 6,5: Ti = 30 + 3,3·6,5 ≈ 51,5 °C ≤ 55 → Kriterium N3a erfüllt.
    Wand innen ≈ Ti − P_int·0,105/A ≈ 51,5 − 5 = **≈ 46 °C ≤ 60 °C**. Lokal an MV89A und Heizzone mind. 10 mm Abstand zur Wand halten.
    Die Abstandshalter der Platine sind Metall (Messing-Einpressmutter + Stahl/Messing-Distanz), weil die Platine selbst bis 60 °C erreicht und PETG nahe Tg kriecht.
- **Empfehlung T_set = 60 °C** (bei Ta_max ≤ 30 °C). Bei Ta_max 35 °C müsste R_th auf ≤ 5,7 K/W sinken und T_set ≈ 62 °C steigen, dann wird die Wand > 55 °C knapp → nicht empfohlen.
  - Umsetzung: `R_b = R16·V_set/(V_REF − V_set)` = 100k·0,600/3,496 = 17,16k → **R17 = 8k2 + R18 = 9k1** (17,3k) → 0,604 V ≙ **60,4 °C**. Für 55 °C: 7k5 + 8k2 → 55,6 °C.
  - V_REF bleibt REF5040 (Variante H), damit ist der Sollwert unabhängig von der EFC-Wahl.
  - MV89A-Umgebung 55–60 °C liegt nahe der angenommenen Grenze von +60 °C [A] → verifizieren (O4).
  - Firmware: `tempCoeff`/`tempRef` neu ermitteln. Die Einstufung ist grob (±30 %), daher Messung im realen Gehäuse (V&V) und Sollwert per 0805-Paar leicht änderbar.

### 3e) Platzierung und Boardmaße

- **Boardmaße (N1): 125 × 100 mm** (statt 100,35 × 80). Platzbedarf zusätzlich:
  - ca. 1 100 mm² für ehemalige Rückseitenteile auf der Oberseite (U7 TO-252 mit Kupferfläche, U9, FB2/3/5 → nur FB5, R80, ≈ 20 Passive)
  - ca. 400 mm² für USB-C, CH224K, eFuse und TVS
  - ca. 12 mm Frontstreifen für 2 SMA, ACT244, Squarer und J_LED
  - MV89A 36 × 27 mm [A] statt 25 × 25 mm
  - abzüglich frei werdender Fläche: J3, J11, U6-Peripherie, U11, J4

  Gehäuse (Innen 145 × 120 mm) passt mit Doppelwand bequem in 250 × 250 mm.
- **Montagelöcher:** 4× M3 (Ø 3,2 mm, Pad, H1 auf GND) an den Ecken, 4 mm vom Rand. Ein fünftes Loch neben dem MV89A trägt dessen Masse (Gewicht [A] ≈ 50–80 g).
  Kompatibilität zu den alten Löchern ist nicht nötig, das Gehäuse wird neu konstruiert (R6).
- **Zonen (Oberseite, Draufsicht, Front = Unterkante):**

| Zone | Lage | Inhalt |
|---|---|---|
| H – beheizt | links-mitte, über dem Rückseiten-Array | REF5040, DAC8531, R102/Teiler/RV2, L1/C32, OPA1641, U4, TIC (D7, R86, C43, R87), 74HC4046, 74HC390 |
| O – OCXO | rechts-mitte | MV89A, U14 darunter, R80/FB5/C34, Sternteiler, Squarer direkt am 1Out-Pin, EFC-Zuleitung von Zone H kurz und mit Guard |
| P – Power | hinten rechts | USB-C, TVS, eFuse, CH224K, C21, U7 (+ Kupferfläche), U8, U9. Weg von Zone H, damit die LM317-Wärme die Regelung nicht moduliert |
| D – Module | hinten links | Nano (USB nach hinten), NEO-Buchse J6 an der Rückkante, J7/J8/J10/J_I2C |
| IO – Front | Frontstreifen | SMA 10 MHz, SMA 1PPS, 74ACT244, J_LED, J5 |

- **HF-Pfad:** MV89A 1Out → Teiler ≤ 10 mm → SMA ≤ 25 mm (CPWG 50 Ω auf 1,6-mm-FR4, Mittelleiter ≈ 1,1 mm/Spalt 0,2 mm bzw. Rechner) und Squarer ≤ 10 mm → U12 ≤ 30 mm.
  Massefläche durchgehend auf beiden Lagen mit Via-Stitching. Keine Heizstrom-Rückleitung unter EFC/V_REF.
- **Bestückseiten:** Oberseite nur SMD (JLC Economic). Steckleisten, SMA (THT), USB-C mit THT-Laschen, Elkos (radial), Testschleifen und Trimmer sind THT/Hand oder werden durch SMD-Varianten ersetzt:
  - Elkos → SMD-Alu/Polymer, wenn JLC verfügbar
  - L1 → SMD
  - TP → SMD-Pads

  Rückseite: nur Heizung (63 Teile, Hand).

---

## 4. Vorgaben für die tscircuit-Implementierung

- **Struktur** (Projektplan AP-04/10–14): `hardware/tscircuit/index.tsx` bindet je Sheet einen Subcircuit ein (`<group name="…" subcircuit>` bzw. `<subcircuit>`).
  - `sheets/power.tsx` (V12→V8→VCC_LOGIC/VCC_NEO)
  - `sheets/usbpd.tsx` (USB-C, CH224K, eFuse, PWR-LED-Logik)
  - `sheets/ocxo.tsx`
  - `sheets/dac.tsx`
  - `sheets/controller.tsx`
  - `sheets/heater.tsx`
  - `sheets/panel_io.tsx` (Teiler, Squarer, ACT244, Buchsen, LED-Header)

  Die MV89A-Konstanten stehen in `lib/mv89a_params.ts`, eigene Footprints in `lib/footprints/`. Rekonstruktion V4.2 (M1) und V5 sind zwei Konfigurationen desselben Codes (Flag `variant: "v42" | "v5"`), damit das Diff-Tool beide prüft.
- **Netznamen:** Großbuchstaben `[A-Z][A-Z0-9_]*` (beginnt mit Buchstabe, kein Leerzeichen, kein `/`, `+`, `-`). Die Tabelle in Abschnitt 2 ist die verbindliche Zuordnung IPC → V5, zum Beispiel `+12V`→`V12`, `10MHZ`→`CLK10M`, `1PPS`→`PPS`, `V-REF`→`V_REF`, `VC`→`EFC`.
  Globale Schienen: `GND`, `V12`, `V8`, `VCC_LOGIC`, `VCC_NEO`, `V_REF`, `VBUS`. Blockübergreifende Signale laufen nur über benannte `net.*`. Lokale Netze tragen ein Block-Präfix (`HTR_`, `TIC_`, `DAC_`, `PD_`).
  Die Ref-Designatoren der V4.2-Teile bleiben gleich (R80, U15, …). Neue Teile bekommen ab 200 aufwärts eigene Nummern (U201 CH224K, U202 eFuse, U203/204 LVC, U205 ACT244, J201 USB-C, J202/203 SMA, J204 LED, J205 I2C), damit IPC-Diff und Handbestückungsliste eindeutig bleiben.
- **Footprints:**
  - tscircuit-Standard für 0805/1206/2512, `soic8`, `soic16`, `sot23`, `sot223`, `sot23-5`/`sot353` (LVC1G) und `pinrow`/Buchsenleisten (Nano 2×15 im 15,24-mm-Raster, J6 1×5). Ob `vssop8`/`msop8` (DAC8531) und `2512` im Footprinter verfügbar sind, wird geprüft. Sonst eigener Footprint.
  - JLC-Import (`tsci import <LCSC>` bzw. easyeda-Konverter) für USB-C, SMA, CH224K (ESSOP-10 mit Thermalpad), eFuse, TO-252 (U7) und 3224W. Dabei die Pin-1-/Rotationsübereinstimmung mit der JLC-CPL prüfen (RK10).
  - **Eigener** Footprint für MV89A (`lib/footprints/mv89a.tsx`, parametriert aus `mv89a_params.ts`, Silkscreen-Umriss + Pinbeschriftung UE/GND/OUT/Uat/REF) und für die HandSolder-2512-Pads des Heizarrays (Rückseite: `layer="bottom"`).
- **Routing:**
  - Autorouter nur für Digital/Low-Speed (UART, SPI, LEDs, Temperatursensoren) und Versorgung < 100 mA.
  - **Manuell** (`<trace>` mit pcbPath bzw. feste Platzierung + kurze Wege):
    - OCXO_RF/RF_SMA/RF_SQ_IN als CPWG 50 Ω
    - CLK10M, CLK5M, CLK1M
    - F_ADJUST/EFC/DAC_OUT/V_REF (Guard)
    - TIC-Netze
    - V12-Hauptpfad und VCC_OCXO (≥ 1,0 mm für 1 A)
    - Heizstränge (≥ 0,5 mm)
    - USB-C VBUS ≥ 1,5 mm
  - GND-Pour auf beiden Lagen (wenn tscircuit-Pour nicht ausreicht, wird nach dem Gerber-Export geprüft).
  - DRC mit JLC-2-Lagen-Regeln.

---

## 5. Offene Punkte und Entscheidungen

| # | Punkt | Vorschlag / wer entscheidet |
|---|---|---|
| O1 | PD-Quelle ohne 12-V-PDO (häufig) | Nutzer: bei 12 V bleiben (Anforderung R5.1) **oder** Option 15 V + LDO 12 V (LM1084/LT-Klasse, 3 V·0,7 A ≈ 2 W Verlust im Innenraum, zählt zu P_int → T_set neu). Empfehlung: 12 V, im Layout CFG-Widerstand umbestückbar |
| O2 | MV89A-Mechanik/Pinout | **BLOCKER für das Layout:** Nutzer misst das Bauteil (Checkliste 3a) |
| O3 | EFC-Steilheit, Sweet-Spot, Eingangswiderstand | Messung am Exemplar → R103/R104/RV2, Hub 1,0 V vs. 0,5 V |
| O4 | MV89A max. Umgebungstemperatur vs. T_set 60 °C | Recherche/Messung; sonst T_set 55 °C mit kleinerem R_th |
| O5 | Heizleistung 3,15 W ergibt nur ≈ 20 K Regelfenster (P_h·R_th) | Option 5×68 Ω/Strang (3,8 W, +55 mA) |
| O6 | Galvanische Trennung 10 MHz/1PPS (V4-Output-Board war isoliert), Masseschleife über Nano-USB | Option HF-Übertrager 1:1 im SMA-Pfad (DNP-Footprint) |
| O7 | Durchführung durch die Doppelwand (SMA, USB-C, LEDs, GPS-SMA) | Mit R6/CAD: Hülse vs. Pigtail + Schott-SMA |
| O8 | C32 (EFC-Filter): X7R ist mikrofonisch und spannungsabhängig | Folie (PPS/PET SMD) oder C0G-Bank, falls JLC verfügbar |
| O9 | eFuse-Typ/LCSC, CH224K-Details (PG-Polarität, VDD-Beschaltung, CFG-Werte) | Hauptagent per Pcbparts/JLC-Suche + Datenblatt |
| O10 | Rechteck-Option für 10 MHz bestücken? | Default Sinus, ACT244-Hälfte DNP-fähig |
| O11 | Ta-Bereich für den Betrieb (Annahme 15–30 °C) | Nutzer bestätigen. Bestimmt T_set und Innenraum-R_th |
| O12 | THT-Teile vs. JLC Economic (Steckleisten, SMA, USB-C-Laschen, Elkos) | Liste Handbestückung (R4.2), SMD-Ersatz wo möglich |
| O13 | A4/A5-qErr: Hat das gewählte NEO-Modul SDA/SCL am Header? | Nutzer: Modultyp nennen, J_I2C bestücken oder DNP |

Quellen (Web, nur Übersicht, nicht verifiziert): [everythingrf – Morion MV89](https://everythingrf.com/products/ocxo/morion-inc/55-410-mv89),
[Morion MV89 OCXO PDF (in dieser Sitzung nicht abrufbar)](https://static.elitesecurity.org/uploads/3/4/3449760/MV89-OCXO.pdf),
[eBay-Angebot MV89A](https://www.ebay.de/itm/374835141213).
