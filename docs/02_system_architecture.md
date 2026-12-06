# GPSDO V4.2 → V5: Systemarchitektur

Stand 2026-12-06, **Rev. C.7** (Änderungshistorie am Ende) · Rolle: Systemarchitekt · Grundlage: `docs/00_requirements.md` inkl. N1–N13.

**Quellen**
- Schaltplan-PNGs (OCXO, Heater, DAC, Controller, Power).
- IPC-356-Netzlisten (PCBWay und JLC, inhaltlich gleich): 189 Bauteile, Netz `VC` in **beiden** Listen. RV2 ist bei PCBWay gespiegelt (Pin 1/3), es gilt die **JLC-Variante**.
- `GPSDO V4_2-BOM.csv`, `*-top/bottom.pos`, Edge_Cuts/PTH-Drill, `gpsdo_V4_2.ino`.
- **Offizielles Datenblatt** `docs/datasheets/Morion_MV89_datasheet_rev1_2012.pdf` (Rev. 1, April 2012), im Folgenden [DS].
- `Basteltagebuch-MORION-MV89A_v03.pdf` (DK7JB/DL3OP), im Folgenden [Q-BT].
- Der Blog paulvdiyblogs.net war in dieser Sitzung nicht erreichbar.

Hinweis: Im Projektplan heißt die Datei `docs/02_architecture.md`, gemeint ist dieses Dokument.

**Kennzeichnung:** [DS] Datenblatt · [Q-BT] Basteltagebuch · [V4.2] Originaldaten · [N13] Nutzerfestlegung MV89A-Pinlage · **[A]** Annahme, nicht belegt · **[M]** am realen Bauteil messen.

---

## 1. Funktionsblöcke

### 1.1 Original V4.2 [V4.2]

| Block | Inhalt | Kernaussagen |
|---|---|---|
| POWER | J3 12 V → FB2 → D2 SS54 → `+12V` (C21 330 µF, C22); U6 LM317 (TO-220 extern via J11) → `5V OCXO`; U7 LM317 TO-252 → `+8V`; U8/U9 AMS1117-5.0 → `VCC LOGIC`/`VCC NEO`; FB3 → J4 | – |
| OCXO | U10 CTI OC5SC25 (5 V; Warm-up 600–650 mA lt. Notiz), Alternative U11 Bliley NV47M1008. `5V OCXO` → R80 0,5 Ω → FB5 → `VCC OCXO` (C33, C34 100 µF). `F-ADJUST` → L1 → `VC` (C32 4,7 µF, TP1). RF → C35 → `10MHZ`, Bias R81/R82 an VCC OCXO, optional R91 51 Ω | Uref des OCXO unbenutzt |
| DAC | U16 REF5040 (aus +8 V über R93/FB4) → `V-REF` 4,096 V. U15 DAC8531 (VDD = VREF = V-REF, Soft-SPI). VOUT → R102 100k → `F-ADJUST`. Mittenteiler V-REF–R103 5k1–RV2 2k (Schleifer)–R104 13k–GND | Hub schmal: R_th ≈ 3,9 kΩ → ≈ 0,15 V um 2,65–3,06 V |
| CONTROLLER | A1 Nano (VIN = +8 V). U12 74HC390: 10 MHz → Q0 `5MHZ` → CP1 → Q3 `1MHZ`. U13 74HC4046 PC3 (COMPin 1 MHz, SIGin 1PPS) → `TIC` → D7 BAT54C → R86 3k9 → A0/C43 1 nF, Entladung D10/R87. D5 (T1) ← 5 MHz, D8 (ICP1) ← 1PPS. U14 LM45 unter dem OCXO → A2; LM35 extern (J5) → A3. J6 NEO, J7/J8 seriell, J9 Lock-LED (D13), J10 Reset-Jumper, J2 zur Output-Platine | `analogReference(INTERNAL)` 1,1 V |
| HEATER | U4 LM45 → OPA1641; Sollwert 4,096·14,3k/114,3k = **0,512 V ≙ 51 °C**; Ausgang → R21 → 9× AO3400, je Strang 6× 68 Ω 2512 an +12 V → **3,15 W** max; D8/D9 als Klemme | Array schon im Original unten (x ≈ 10–55, y ≈ 34–73 mm) |

**Platine [V4.2]**
- Maße 100,354 × 80,0 mm.
- 4× Ø 3,2 mm, relativ links oben: (3,0/5,0), (2,8/74,5), (66,0/9,2), (96,5/76,3). H1 liegt auf GND.
- Unterseite: das Heizarray und dazu C15, C22, C24, C26, C27, C29, C31, **C32**, C33, C35, C46, C47, D2, D4, D6, FB2, FB3, FB5, R77, R79, R80, R81, R82, R83, R91, U7, U9.

### 1.2 Zieldesign V5 – Blockdiagramm

```mermaid
flowchart LR
  subgraph PWR["Zone P – Power (power.tsx, usbpd.tsx)"]
    USBC["USB-C Power"] -->|VBUS| PROT["TVS + eFuse<br/>UVLO 10,4 / OVP 13,8 V / ILIM ≈ 3,33 A"]
    USBC -->|CC1/CC2| PD["CH224A 12 V"]
    PROT -->|V12| U7["U7 LM317 → V8"]
    PROT -->|V12| QSW["Q280 P-FET (Lage vorn am Us-Pin)<br/>Freigabe AUXOFF ∧ RC"]
    U7 --> U8["U8 → VCC_LOGIC"]
    U7 --> U9["U9 → VCC_NEO"]
  end
  subgraph ZO["Zone O – MV89A, belüftet (ocxo.tsx)"]
    MV["MV89A 51×51×38<br/>hinten RF·Uref·Uin, vorn GND·Us (N13)"] -->|OCXO_RF| TERM["49,9 Ω Abschluss"]
    TERM --> BUF["Puffer-OPV G=2 + 49,9 Ω"] -->|RF_SMA| SMA10["SMA 10 MHz Sinus"]
    TERM --> SQ["Squarer LVC1GU04+1G04"]
  end
  subgraph ZH["Zone H – gedämmte Kammer (dac.tsx, heater.tsx, Teil controller.tsx)"]
    REF["REF5040"] --> DACIC["DAC8531"] -->|DAC_OUT| SUM["R102 + Mittenteiler"]
    DIV["74HC390"] -->|CLK1M| PLL["74HC4046"] -->|TIC_PC3| TIC["TIC-RC"]
    HTR["LM45+OPA1641 → 9×AO3400/54×68R (unten)"]
  end
  subgraph ZD["Zone D – Module (controller.tsx)"]
    NANO["Arduino Nano"]
    GPS["NEO-Modul"]
  end
  subgraph IO["Front (panel_io.tsx)"]
    DRV["74ACT244 4×∥ 200 Ω"] --> SMAP["SMA 1PPS"]
    LED["J_LED: PWR gn/rt, PPS, LOCK"]
  end
  QSW -->|OCXO_SW→R80→FB5| MV
  PROT -->|V12| HTR
  MV -->|OCXO_REF5V| SUM
  SUM -->|F_ADJUST→L1→EFC| MV
  SQ -->|CLK10M| DIV
  DIV -->|CLK5M| NANO
  TIC -->|TIC_ADC| NANO
  NANO -->|SPI| DACIC
  GPS -->|PPS| PLL
  GPS -->|PPS| NANO
  GPS -->|PPS| DRV
  NANO -->|D13| LED
  PD -->|V12_OK→D2| NANO
```

---

## 2. Netze und Schnittstellen

Die IPC-Namen sind auf 14 Zeichen gekürzt, `?` steht dort für ein Leerzeichen. Zugeordnet wird über Ref.Pin.
Status: **=** bleibt (nur umbenannt), **Δ** geändert, **−** entfällt, **+** neu. **⊣** bedeutet, dass das Netz die Wand der Kammer (Zone H) kreuzt.

| IPC-Netz (V4.2) | Endpunkte V4.2 (Ref.Pin) | V5-Name | Status |
|---|---|---|---|
| `+12V` | J3/FB2/D2-Pfad, C21, C22, C15, C19, C18, C20, U5.7, U7.3, D3.1, D4.1, J11.3, R22/28/34/40/46/52/58/64/70.1 | `V12` | Δ Quelle ist die eFuse. D2, FB2, J3, J11, D3 entfallen (N2). ⊣ Heizung und OPA |
| `NET-(J3-PIN_1)`, `NET-(D2-A)` | J3.1–FB2.1, FB2.2–D2.2 | – | − |
| `5V?OCXO`, `NET-(D5-A)`, `NET-(J4-PIN_2)` | U6/J11, R76, R78, D3, D5, C23, C25, FB3, C27, J4, R80.1 | – | − (komplette 5-V-OCXO-Schiene). R80.1 → `OCXO_SW` (seit C-PWR-4, hinter Q280) |
| – (neu) | Q280.D, R80.1, TP220, C281 | `OCXO_SW` | + geschaltete MV89A-Versorgung (Q280 AO4407C, F-28); lokal `OCXO_SW_G`, `OCXO_GDRV`, `OCXO_EN` (U261.3 AUXOFF, Q281.G) |
| `NET-(FB5-PAD1)` | R80.2, FB5.1 | `OCXO_FILT` | = |
| `VCC?OCXO` | FB5.2, C33, C34, R81.1, U10.2, U11.3 | `VCC_OCXO` | Δ 12 V an MV89A **Us**. R81 kommt **nicht** mehr an dieses Netz (sonst 6 V Bias am HC390) |
| `+8V`, `NET-(D6-A)` | U7, R79, D4, D6, C26, C42, C28, C29, A1.30, U8.3, U9.3, R93.1; U7.1, R77, R79.2, D6.2, C24 | `V8`, `V8_ADJ` | = ⊣ (REF-Speisung) |
| `VCC?LOGIC`, `VCC?NEO` | U8.2, C30, C11, C12, FB6.1, FB7.1, J7.1, R90.1, R94.1, U4.1; U9.2, C31, J6.1 | `VCC_LOGIC`, `VCC_NEO` | = ⊣ (FB6/FB7 sitzen in der Kammer) |
| `4046?VCC`, `NET-(U12C-VCC)` | FB6.2, C36–C38, U13.16/5; FB7.2, C39–C41, U12.16 | `VCC_4046`, `VCC_390` | = |
| `NET-(FB4-PAD1)`, `NET-(U16-VIN)`, `TRIM{SLASH}NR)` | R93–FB4; FB4.2, C49, C50, U16.2; U16.5, C51 | `REF_RC`, `REF_VIN`, `REF_NR` | = |
| `V-REF` | U16.6, C52, C55, C57, U15.1/2, R95.1, R96.1, R103.1, R16.2 | `V_REF` | = (R103.1 geht im Default an `OCXO_REF5V`, siehe 3a) |
| `MISO` / `CLK` / `SS` | A1.12 (D9)–R95–U15.7 / A1.10 (D7)–R96–U15.6 / A1.15 (D12)–U15.5 | `DAC_DIN`/`DAC_SCLK`/`DAC_SYNC` | = ⊣ |
| `NET-(U15-VFB)` | U15.3/4, R102.1 | `DAC_OUT` | = |
| `ET-(R103-PAD2)`, `ET-(R104-PAD1)` | R103.2–RV2.1, R104.1–RV2.3 (JLC-Lage) | `EFC_DIV_H`, `EFC_DIV_L` | Δ Werte neu |
| `F-ADJUST` | R102.2, RV2.2, L1.1 | `F_ADJUST` | = |
| `VC` | L1.2, C32 (V4.2 unten), TP1, U10.5, U11.1 | `EFC` | Δ → MV89A **Uin**. ⊣ (L1/C32 an der Kammerwand, Leitung mit Guard) |
| `U10-UREF-PAD1)`, `U11-VREF-PAD2)` | unbeschaltet | `OCXO_REF5V` | + MV89A **Uref** → Teiler-Top (Jumper REFSEL) ⊣ |
| `NET-(U10-RF)` | U10.3, U11.4, C35.2, R91.1 | `OCXO_RF` | Δ MV89A **RF** → R91 = 49,9 Ω Abschluss + hochohmige Abgriffe. C35, R81, R82 entfallen |
| `10MHZ` | C35.1, R81.2, R82.1, U12.1, J2.2 | `CLK10M` | Δ Quelle ist der Squarer ⊣ |
| `CONTROLLER/5MHZ`, `-(U12A-~{CP1})`, `CONTROLLER/1MHZ` | U12.3, R92.2, R84.2; R92.1, U12.4; U12.7, U13.3 | `CLK5M`, `U390_CP1`, `CLK1M` | = (`CLK5M` ⊣ über R84) |
| `NET-(A1-D5)` | A1.8, R84.1 | `CLK5M_T1` | = |
| `1PPS`, `NET-(A1-D8)` | J6.5, R85.2, U13.14, J2.1; A1.11, R85.1 | `PPS`, `PPS_ICP` | Δ + Treiber, + LED-FET ⊣ |
| `CONTROLLER/TIC`, `NET-(D7-PAD3)`, `NET-(A1-A0)`, `NET-(A1-D10)` | U13.15, D7.1; D7.3, R86.1; A1.19, C43, R86.2, R87.2; A1.13, R87.1 | `TIC_PC3`, `TIC_D7`, `TIC_ADC`, `TIC_DISCH` | = ⊣ (TIC_ADC, TIC_DISCH) |
| `NET-(A1-D13)`, `NET-(J9-PIN_1)` | A1.16–R83.2; R83.1–J9.1 | `LOCK_DRV`, `LED_LOCK_A` | Δ R83 → 1k5, J9 wird Teil von J_LED |
| `PCB?TEMP`, `NET-(C13-PAD2)` | A1.20, U4.2, R14.2, R15.1, TP2; R14.1–C13 | `PCB_TEMP`, `PCB_TEMP_RC` | = ⊣ |
| `NET-(U14-VOUT)`, `NET-(C45-PAD2)`, `NET-(A1-A2)`, `NET-(U14-+VS)` | U14.2, C45, R88; C45.2–R89; R88.2–A1.21; R90.2, C46, C47, U14.1 | `OCXO_TEMP`, `OCXO_TEMP_RC`, `OCXO_TEMP_ADC`, `VS_U14` | = (U14 unter dem MV89A) |
| `ROOM?TEMP`, `NET-(J5-PIN_1/2)`, `NET-(C1-PAD2)`, `NET-(J5-PIN_2)` | A1.22–R1; J5, C1–C3, R1, R2, R94.2 | `ROOM_TEMP`, … | = |
| `NET-(U5-+)`, `NET-(R17-PAD1)` | R16.1, R17.2, C14, U5.3; R17.1–R18.2 | `HTR_SET`, `HTR_SET_M` | = (51 °C bleibt, siehe 3d) |
| `NET-(D8-A)`, `NET-(U5--)`, `NET-(C17-PAD2)`, `NET-(D8-K)` | R15, R19, D8, D9, C16, C17, R20, U5.2/6, R21.1 | `HTR_SENSE`, `HTR_FB`, `HTR_INT`, `HTR_OUT` | = |
| `NET-(Q1-G)` | Q1–Q9.1, R21.2, TP3 | `HTR_GATE` | Δ, Via zur Rückseite (Q_INH entfällt seit Rev. C) |
| `NET-(R22-PAD2)` … `NET-(Q9-S)` (45 Netze) | 9 Heizstränge | `HTR_S{1..9}_{A..F}` | = (Rückseite) |
| `NANO?TX/RX`, `NEO?TX/RX`, `RESET`, `ET-(J10-PIN_2)` | A1.1/2–J8; J6.3/4–J7; A1.3–J10.1; J10.2–C44 | `NANO_TX/RX`, `NEO_TX/RX`, `NANO_RESET`, `RESET_C` | Δ J6 wird 2×6 (ELT0068, C-5): `NEO_TX` = J6.3, `NEO_RX` = J6.1, `VCC_NEO` = J6.2, GND = J6.12, `PPS` = J6.10 |
| unbeschaltete Nano-Pins | +5C, AREF, 3V3, D2, D3, D4, D6, D11, A4–A7 | – | Δ D2 → `V12_OK`, A4/A5 → `I2C_SDA/SCL` (J_I2C + Pegelwandler), 3V3 bleibt frei wie V4.2 (C-6/F-40: Pegelwandler-Referenz jetzt `NEO_3V3` aus U250); D4/A6/+5C bleiben frei (N12) |
| – (neu, C-5) | J6.4/6, Q250/Q251 (BSS138), R250/R251 10k, R252/R253 4k7, C250 | `NEO_SDA`, `NEO_SCL` | + I²C-Pegelwandler 3,3 V ↔ 5 V (AP-27 F-11) |
| – (neu, C-6) | U250 XC6206P332MR (C5446) VIN = `VCC_NEO`, C251/C252 1 µF, Gates Q250/Q251, R250/R251, C250 | `NEO_3V3` | + eigene 3,3-V-Referenz aus VCC_NEO (AP-27 F-40) |
| neu | USB-C, CH224A, eFuse | `VBUS`, `CC1`, `CC2`, `PD_CFG1`, `PD_PG`, `EFUSE_*` | + |
| neu | Abschluss/Puffer/Squarer | `RF_TAP_BUF`, `RF_SMA`, `RF_SQ_IN`, `SQ_MID`, `V12_RF` | + |
| neu | PPS-Treiber, LEDs | `PPS_BUF`, `PPS_OUT`, `LED_PWR_G_A`, `LED_PWR_R_A/K`, `LED_PPS_K` | + |

Alle **−/+/Δ**-Zeilen gehören in `hardware/reference/intended_changes.yaml` (AP-03).

---

## 3. Änderungsspezifikation

### 3a) OCXO MV89A

**Datenblattwerte [DS], Ordering Code „MV89–B 01 E–10.0 MHz“**

| Parameter | Wert | Konsequenz |
|---|---|---|
| Us | 12 V ±5 % (11,4–12,6 V) | Spannungsabfall-Budget ≤ 0,1 V bei Spitzenstrom |
| Strom stationär | < 350 mA @25 °C, ruhende Luft (≈ 4,2 W) | Thermik 3d, Budget 3b |
| Warm-up-Spitze | < 1,5 A @25 °C; Warm-up < 15 min auf ±5·10⁻⁸ | eFuse-ILIM, PD-Mindeststrom |
| Uin (EFC) | 0…+5 V, Ziehbereich > ±2,5·10⁻⁷ → mittlere Steilheit ≥ 1·10⁻⁷/V | Teiler unten |
| Uref | +5 V (Belastbarkeit nicht angegeben → [A] ≤ 1 mA; [Q-BT] Serien-R ≈ 100 Ω) | nur hochohmig belasten |
| Ausgang | Sinus **+7 ±2 dBm an 50 Ω ±5 %**; Oberwellen > 30 dBc, Subharmonische < −40 dBc | definierter Abschluss, Puffer |
| Laständerung / Versorgungsänderung | < ±1·10⁻¹⁰ jeweils | Last am RF-Pin konstant halten |
| ADEV 1 s | < 2·10⁻¹² typ. | LSB-Ziel ≲ 1,5·10⁻¹² |
| Betriebstemperatur | Variante A 0…+55 °C, B −10…+60 °C, C −20…+70 °C, D −40…+70 °C | Kammerkonzept 3d, Marking prüfen (O4) |
| Alterung | Code E ±3·10⁻⁸/Jahr … B ±5·10⁻⁹/Jahr | EFC-Hub |
| Lagerung | −55…+80 °C | – |
| Gehäuse | **51 × 51 × 38 mm**, Pins Ø 1 mm, Abstände 40,6 mm | Footprint unten |

Weiter gelten als [Q-BT]: intern L4940V10, Außenofen ca. 80 °C, Innenofen ca. 83 °C, Koppel-C neigt zu Rissen (Pegelverlust > 4 dB). Nicht spezifiziert sind EFC-Eingangswiderstand, Sweet-Spot und Polarität der Steilheit, daher [A]/[M].

**Footprint (Pinlage nach N13, C-7)**
- Die vier Pins Us, GND, RF und Uin liegen auf den Ecken eines Quadrats 40,6 × 40,6 mm [DS]. Us und RF liegen diagonal, GND sitzt an der Ecke zwischen Us und RF, Uref auf der Kante Uin–RF [DS].
- **Lage festgelegt durch den Nutzer (N13)**, freigegebenes Bild `docs/review/mv89a_pinlage_freigabe.png`: Draufsicht auf die Bestückseite (MV89A bestückt, Pins durch das Gehäuse gesehen), oben = Rückkante der Platine (+y), unten = Frontkante (−y). Quadrat zentriert im 51-mm-Gehäuse (Randabstand 5,2 mm), Uref auf der Mitte der oberen Kante.

```
            Rückkante (+y)
   ┌──────────────────────────────┐
   │  RF ─────── Uref ─────── Uin │   y = +20,3
   │  │                        │  │
   │  │         MV89A          │  │   51 × 51 mm, Pinquadrat 40,6 mm
   │  │                        │  │
   │  GND ──────────────────── Us │   y = −20,3
   └──────────────────────────────┘
            Frontkante (−y)
```

| Pin | x [mm] | y [mm] | Platine absolut (Mitte 135/60) | Status |
|---|---|---|---|---|
| RF | −20,3 | +20,3 | (114,7/80,3) | [N13] |
| Uref | 0,0 | +20,3 | (135,0/80,3) | [N13] |
| Uin | +20,3 | +20,3 | (155,3/80,3) | [N13] |
| GND | −20,3 | −20,3 | (114,7/39,7) | [N13] |
| Us | +20,3 | −20,3 | (155,3/39,7) | [N13] |

- Gegenüber der Tabelle bis Rev. C.4 („as_drawn“: Uin/Uref/RF vorne, Us/GND hinten) ist das eine **Drehung um 180°**, keine Spiegelung. Der Drehsinn-Schalter in `lib/mv89a_params.ts` entfällt; die Tabelle dort ist fest (`MV89A_PIN_POS`). Pinnummern pin1…pin5 = Us, GND, RF, Uin, Uref bleiben (Netzliste unverändert).
- Bohrung 1,3 mm, Pad 2,3 mm. Bestückdruck: Umriss 51 × 51 mit Pinnamen. Das Gehäuse steht flach auf, U14 (SOT-23, 1,1 mm) braucht deshalb eine Ausfräsung oder wird neben das Gehäuse gesetzt [M: Ist der Boden plan? Gibt es Abstandsnoppen?].
- Weiter am Bauteil zu prüfen (Rest von O2, `MV89A_VERIFIED` bleibt false): Bodenauflage/Abstandsnoppen, Durchgang GND ↔ Gehäuse, Gewicht, Stiftmaß. Bei der Erstbestückung zusätzlich Uref im Betrieb ≈ 5 V und RF am Oszilloskop prüfen (Plausibilität der Pinlage).
- Das Gehäuse wiegt geschätzt [A] 100–150 g. Deshalb kommt links und rechts neben das Gehäuse je ein M3-Loch für einen Haltebügel oder Kabelbinder (C-6: (103/60) und (167/60), NPTH Ø 3,2 in `sheets/ocxo.tsx`, Lage aus `MV89A_PLACEMENT_V5`).

**Versorgung**
- V12 → **Q280 AO4407C** (High-Side-P-FET, C-PWR-4/F-28: MV89A erst nach dem eFuse-Anlauf, Schaltung 3b) → `OCXO_SW`
  → R80 → FB5 ∥ FB220 (2 × BLM18PG121SN1D) → `VCC_OCXO`.
  - C34 100 µF/25 V (SMD-Elko/Polymer), C33 10 nF, neu 10 µF/25 V X7R 1206.
  - R80 wird **10 mΩ 2512** (15 mV/225 µW bei 1,5 A; Messshunt mit Testpunkten; 0 Ω zulässig).
- Abfall-Budget bei 1,5 A: eFuse ≈ 45 mΩ, Buchse/Leitung ≈ 30 mΩ, R80 + FB5 ≈ 20 mΩ, Q280 ≤ 16 mΩ (warm, V_GS −6,8 V,
  [AO] Abb. 4/5; Schranke 22 mΩ), zusammen ≈ 0,17 V (≤ 0,18 V); stationär (0,35 A) ≈ 0,04 V.
  Bei einer PD-Quelle am Untergrenzwert 11,4 V läge Us während des Warm-ups knapp unter der Toleranz. Messpunkt in der V&V (Us am Pin, Warm-up, PD-Netzteil der Zielklasse).
- Der 5-V-OCXO-Pfad (U6, J11, R76, R78, D3, D5, C23, C25, FB3, C27, J4) entfällt.

**EFC: Variante H (Hybrid) bleibt die Empfehlung** und ist jetzt durch [DS] gestützt: Uref +5 V ist die vorgesehene Bezugsquelle für den Bereich 0–5 V.
- Mittenteiler zwischen `OCXO_REF5V` und GND, Feinhub über DAC8531/REF5040 und R102.
- Voll ratiometrisch scheidet aus: Der DAC8531 verlangt VREF ≤ VDD, der Uref-Ausgang ist hochohmig, und REF5040 bleibt beheizte Referenz sowie Heizungssollwert. Bei 0–5 V über den vollen DAC-Bereich läge 1 LSB bei ≈ 7,6·10⁻¹², fünfmal so viel wie die ADEV.
- Rückfall: Variante G (OPV mit Verstärkung 1,221), nur wenn der Sweet-Spot über 4,3 V liegt. Jumper REFSEL legt den Teiler-Top alternativ auf V_REF.

Formeln: `V_EFC = V_c·R102/(R102+R_c) + V_DAC·k` mit `k = R_c/(R102+R_c)`, Hub `ΔV = 4,096 V·k`.

| Hub | R_c (R102 = 100k) | LSB (bei 1·10⁻⁷/V) | Ziehbereich | Bewertung |
|---|---|---|---|---|
| **1,0 V (Default)** | 32,3 kΩ | 15 µV ≙ ≤ 1,5·10⁻¹² | ≥ ±5·10⁻⁸ | reicht ≥ 1,7 Jahre bei Alterung Code E, > 10 Jahre bei Code B |
| 0,5 V | 13,9 kΩ | 7,6 µV ≙ ≤ 7,6·10⁻¹³ | ≥ ±2,5·10⁻⁸ | entspricht V4.2 „Gain 300–500“, früher nachzustellen |

Ist die Steilheit größer als das Minimum, wird der LSB proportional gröber. Der Hub wird nach der Messung festgelegt (O3).

Mitte bei Hub 1,0 V: `V_mid = 0,756·V_c + 0,5 V`. Mit V_c = 0…5 V ist V_mid = 0,5…4,28 V.
Beispiel Sweet-Spot 2,5 V [A]: V_c = 2,646 V, R_top = 61,0k, R_bot = 68,6k. Ausführung R103 56k, RV2 10k (JLC-Pinlage), R104 62k.
Die Last auf Uref beträgt dann 39 µA.

Endabgleich:
1. DAC auf 0x7FFF setzen.
2. Uin mit dem Labornetzteil so einstellen, dass 10 MHz ±1·10⁻⁹ anliegen.
3. R103/R104 mit der Formel berechnen.

L1 wird SMD 47 µH (geschirmt). C32 4,7 µF sitzt **oben**. τ ≈ 0,1 s. **O8 (C-8):** C32 ist jetzt X7R 50 V 1206 (C29823,
Typ schon in der BOM) statt X5R 25 V 0805 (C1779). C0G ≥ 1 µF und SMD-Folie gibt es bei JLC nicht (größte C0G: 330 nF 1206
C3837965 / 220 nF C464977); eine C0G-Lösung (≈ 0,66 µF + Serien-R ≈ 150 kΩ für gleiches τ) hängt am unbekannten
Uin-Eingangswiderstand (O3) und bleibt Option (parts_selection.md §3).
**Lage seit C-7 (N13, Uin hinten rechts):** L1/C32/TP1 sitzen hinter dem Gehäuse direkt am Uin-Pin (L1 152,5/88,2, C32 156/88,2, TP1 159,5/88,2; EFC ≈ 8 mm Luftlinie). Der Mittenteiler (JP220, R103, RV2, R104) und R102 bleiben **in der Kammer**, rücken aber an deren hintere rechte Ecke (y ≈ 85–90, x 64–84), damit `OCXO_REF5V` zu Uref und `F_ADJUST` zu L1 an der Rückseite austreten. Grund: Teiler-Gleichlauf 2 × 100 ppm/K wirkt mit ≈ 2·10⁻⁴ V/K auf EFC, also ≈ 2·10⁻¹¹/K bei 1·10⁻⁷/V; außerhalb der Kammer wäre das ein Vielfaches des LSB-Ziels. Die lange Leitung ist jetzt `F_ADJUST` (Quellimpedanz ≈ 24 kΩ, ≈ 82 mm, Guard), die erst am Uin-Pin durch L1/C32 gefiltert wird; C32 liegt damit außerhalb der Kammer (Leckstrom-Temperaturgang, O8).

**RF-Pfad (neu gerechnet, N6: SMA führt Sinus)**
- **Last ±5 % [DS]:** Der Sternteiler aus Rev. A erfüllt das nicht. Bei offenem SMA sähe der OCXO 83 Ω, bei Kurzschluss 30 Ω. Auch mit 6-dB-Dämpfungsglied wären es noch 44–57 Ω. Er entfällt.
- **Neu:**
  - `OCXO_RF` wird mit **R91 = 49,9 Ω 1 %** abgeschlossen und über kurze Leitung abgegriffen.
  - (a) **Squarer-Abgriff:** 100 Ω → 100 nF → 74LVC1GU04 (Rf 1 MΩ, Arbeitspunkt 2,5 V) → 74LVC1G04 → `CLK10M`.
  - (b) **Puffer-Abgriff:** Puffer mit ≥ 2 kΩ Eingangsimpedanz.
  - Gesamtlast am OCXO: 49,9 ‖ ≈ 2 kΩ ‖ Eingangskapazitäten (≈ 5 pF ≙ 3 kΩ) ≈ **47,8–49 Ω**. Das liegt in 50 Ω ±5 % und ist unabhängig davon, was am SMA hängt.
- **Pegel:** +7 ±2 dBm an 50 Ω entspricht 1,12–1,78 Vss (Nenn 1,41 Vss).
  - Squarer: 1,12–1,78 Vss um 2,5 V ergibt 1,61–3,39 V. Das liegt in den Rails, mit Faktor > 5 Reserve zur Schaltschwelle (≈ 0,2 Vss [A]).
  - Auch ein gealtertes Exemplar mit −4 dB [Q-BT] (0,7 Vss) wird sicher erkannt.
  - Schmitt-Trigger (LVC1G14) bleibt verworfen: Die Hysterese von ≈ 0,6–1 V [A] würde bei −4 dB nicht mehr sicher überschritten und bringt bei Sinus keinen Jittervorteil.
- **SMA-Puffer:**
  - Schnelle OPV-Stufe, nicht-invertierend, G = 2, Serien-R 49,9 Ω (Rückwärtsterminierung). Am SMA liegt damit wieder **+7 ±2 dBm an 50 Ω** an, also der OCXO-Pegel 1:1.
  - Versorgung `V12_RF` aus V12 über Ferrit + 100 µF/100 nF. Mittenvorspannung 6 V, Ein- und Ausgang AC-gekoppelt.
  - Anforderungen: GBW ≥ 200 MHz, Ausgang ≥ ±40 mA, Klirr ≤ −40 dBc bei 10 MHz und 2,8 Vss.
  - Kandidaten: AD8055, OPA691, THS4031 oder gleichwertig (JLC-Verfügbarkeit O9).
  - Die Rückwirkung SMA → OCXO beträgt > 40 dB und erfüllt die Lastvorgabe.
  - **Lage (C-8, Rev. C.6): Puffer am Quellpin.** U206 mit Bias (R223/R227/R228/C226), Entkopplung (C227/C228 an V8),
    Rückkopplung (R224/R225/C224), Serien-R R226 und C225 sitzt im Streifen links neben dem MV89A-Gehäuse (x 101,3–109,3,
    y 64–81), C223 auf Höhe des RF-Pins: RF-Pin → C223 6,2 mm, hochohmiger Abgriff `RF_TAP_BUF` ≈ 5,7 mm (vorher ≈ 81 mm).
    Der niederohmige, rückwärtsterminierte Ausgang `RF_SMA` läuft als 50-Ω-CPWG zum SMA (3e). V8 kommt von U7 (LM317, C24/C26)
    hinten links (≈ 25 mm), lokal 100 nF + 10 µF.
- Entfallen: C35, R81, R82, Sternteiler, Rechteckoption und ACT244-Hälfte für 10 MHz (N6). J2 bleibt als DNP-Footprint.

### 3b) USB-C PD (N4: nur 12 V)

- **Bausteine:** USB-C, nur Power, ≥ 3 A. CH224A (ESSOP-10) mit CFG1 = 24 kΩ → 12 V ([CH224] Tab. 5-1, bestätigt). VHV und VBUS (Pin 1/8) direkt an VBUS mit 1 µF, CC1/CC2 direkt, CFG2/CFG3, DP/DM und PG offen ([CH224] §4, §6.1.1). Alternative HUSB238.
  - Der CH224A prüft den Strom des 12-V-PDO **nicht** (nur lesbar über I²C-Register 0x50, [CH224] §5.2.3) → ein 12-V-PDO < 3 A wird angenommen (F-23: Hinweis „12-V-PDO ≥ 3 A“ bleibt Pflicht).
- **Schutzkette:** VBUS → TVS SMBJ15A → **eFuse** TPS259470A (aktive Strombegrenzung, Auto-Retry, OVLO; R_ON 28 mΩ typ./45 mΩ max.) → `V12` (kein Shunt, N12). Werte nach [TPS] (Rechnung mit Quellen in `usbpd.tsx`):

| Größe | Formel [TPS] | Bauteile | Ergebnis (typ., Bereich inkl. 1 % R) |
|---|---|---|---|
| UVLO | §7.3.2 Gl. 1, V_UVLO 1,20 V (R) / 1,09 V (F) | R263 33k / R264 4k3 | ein 10,41 V (10,08–10,80), aus 9,46 V (9,17–9,85) |
| OVLO | §7.3.3 Gl. 2, V_OV 1,20 / 1,09 V | R265 100k + R266 4k7 / R267 10k | aus 13,76 V (13,32–14,29), wieder ein 12,50 V (12,12–13,04) |
| ILIM | §7.3.5.3 Gl. 7: R_ILM = 3334/I_LIM, Tol. −11/+9 % (Tab. 6.5) | **R268 1,0k (C17513)** – bisher 2,4k = nur 1,39 A! | 3,33 A (2,93–3,66 A); 2 × I_LIM Schnellabschaltung |
| dVdt | §7.3.5.1 Gl. 4: C [pF] = 2000/SR [V/ms]; I_dVdt 0,81/2,21/3,82 µA | C265 3,3 nF | 0,606 V/ms → 0–12 V in 19,8 ms (11,5–54 ms) |
| ITIMER | §7.3.5.3 Gl. 8: t = ΔV·C/I (1,51 V, 1,8 µA) | C264 10 nF | 8,4 ms (5,1–14,5 ms) |
| FLT/AUXOFF | Tab. 5-1 (470x): Open-Drain-Ausgänge | – (R271 entfällt) | offen |

  - **MV89A-Zuschaltung (C-PWR-4, AP-27 F-28/F-29, Rechnung in `usbpd.tsx`):** Q280 AO4407C (SOIC-8) schaltet V12 → `OCXO_SW`
    (C34/C220 liegen dahinter). Gate: R280 100k + C280 4,7 µF nach Source, R281 68k über Q281 AO3400A nach GND (V_GS ≈ −7 V),
    C281 47 nF Gate–Drain → Miller-Rampe 1,6–3,4 V/ms (0 → 12 V in 3,7–7,2 ms), D281 1N4148W entlädt C280 bei V12-Einbruch.
    Freigabe `OCXO_EN` (Gate Q281) = R282 100k an V12 / R283 43k / C282 10 µF (≤ 3,79 V, an OVLO ≤ 4,6 V, AUXOFF-ROC 5 V) ∧ U261 AUXOFF
    (Open-Drain, low bis „Inrush fertig“, [TPS] §7.3.10/Tab. 7-4) ∧ D280 BAT54W nach V12 (Rücksetzen bei jedem V12-Einbruch,
    auch bei Überstrom-/TSD-Retry, bei dem AUXOFF high bleibt). Zeitablauf: eFuse-Rampe 11,5–54 ms → AUXOFF high → Q281 nach
    34–189 ms → Q280-Gate 33–87 ms (|V_GS(th)| 1,3–2,3 V [AO]) → Rampe 3,7–7,2 ms. Ohne AUXOFF (Retry) beginnt der MV89A-Strom
    frühestens ≈ 11 ms nach Ende der langsamsten Rampe (ungünstig: Gate-Rest 0,6 V, |V_GS(th)| 1,3 V; aus 0 V 26 ms).
    5-V-Quelle: eFuse aus, V12 = 0, MV89A stromlos.
  - **Teil-Einbruch (F-35):** Kurzer VBUS-Einbruch unter UVLO oder kurze OVLO-Spitze → AUXOFF low, Q281 aus, Q280 bleibt über C280
    (0,47 s) an, solange V12 > ≈ 6 V. Der nächste eFuse-Anlauf läuft dann einmal mit MV89A (Altzustand F-28) → höchstens TSD →
    Retry 110 ms → V12 fällt ganz → saubere Sequenz. Selbstheilend; Inbetriebnahmetest M2a (03 §3).
  - **Einschaltvorgang eFuse** (≈ 220 µF an 12 V, C15 = 10 nF, 162 µF an 8 V, ≈ 155 µF an 4–5 V; Heizung 0,265 A, Logik + Puffer 0,19 A;
    MV89A abgetrennt): Spitze **0,50–0,93 A**, 3,3–7,2 W, 48–119 mJ.
  - **Thermik U261 (F-28 erledigt):** Mit [TPS] Abb. 6-36 (Zeit bis T_SD 154 °C, Z_th = 129 K/P, Überlagerung) ΔT_j ≈ **48–73 K**
    (Reserve ≥ 56 K, bei 35 °C ≥ 46 K) – unter dem Datenblattfall Abb. 6-42 (≈ 120 K). Vorher mit MV89A an V12 114–245 K.
  - **Zuschaltereignis:** I_eFuse ≤ **2,46 A** (schnelle Ecke, mit C281-DC-Bias ≈ 2,5 A; typ. 2,27 A) < I_LIM min 2,93 A, kein
    ITIMER-Ablauf, U261 ≈ 0,27 W für ≤ 7 ms; Q280 21–71 mJ, P_Spitze 5–24 W (MV89A ohmsch … Konstantstrom).
  - **Q280 gegen Datenblatt [AO] (F-36 erledigt):** SOA Abb. 9 bei 12 V: 10 ms ≈ 3,4 A (≈ 41 W), 1 ms ≈ 8,8 A; Abb. 10/11:
    Z_th(5 / 7,2 / 10 ms) ≈ 2,4 / 2,8 / 3,2 K/W (C-6, F-42). Rechteck-Ersatz 24 W × 7,2 ms (> 2 × Energie): ΔT_j ≤ 24 W · 2,8 K/W ≈ 67 K
    → T_j ≤ 117 °C bei T_A 50 °C; SOA bei 50 °C (× 0,8) ≈ 31 W ≥ 24 W; realistisch (abfallende Leistung) ≈ 20–35 K. R_DS(on) bei −6,8 V typ. 11 mΩ, warm ≤ 16 mΩ. V_GS(th) −1,3/−1,8/−2,3 V.
    Inbetriebnahme: V12, OCXO_SW, I_IN am Oszilloskop, T_case U261/Q280 (M1/M2a).
    Netzteil mit hoher Quellimpedanz kann beim Zuschalten unter UVLO fallen → Hiccup ≈ 0,3–0,5 s (F-38d, Diagnosehinweis).
  - Dauerbetrieb ≈ 2,0 A: Verlust ≤ 0,18 W (R_ON max.). IN/OUT-Längspads mit Kupfer und Vias anbinden (Wärmepfad, [TPS] §8.4.1).
  - Quellen: [CH224] `docs/datasheets/WCH_CH224_datasheet_V2.0.pdf`, [TPS] `docs/datasheets/TI_TPS25947_datasheet.pdf` (SLVSFC9C),
    [AO] `docs/datasheets/AOS_AO4407C_datasheet.pdf` (Rev. 1.0, Nov. 2019).
  - Kandidaten TPS2596x/TPS25947 o. ä. (O9). Kein Verpolschutz (N2). C21 (seit AP-27 F-02 100 µF) bleibt hinter der eFuse.
- **Leistungsbudget @12 V:**

| Verbraucher | Kaltstart-Spitze | Stationär 25 °C | Stationär 15 °C |
|---|---|---|---|
| MV89A [DS] | < 1,50 A | < 0,35 A | ≈ 0,41 A [A, ∝ 80 °C − T_amb] |
| Heizung Kammer (0,265 A max; Betrieb siehe 3d) | 0,265 A | ≈ 0,10 A | ≈ 0,19 A |
| V8 linear: Nano 25, NEO + Aktivantenne 70, Logik 15, REF/DAC/OPA 5, LEDs 8, PPS-Treiber 5 mA | 0,13 A | 0,13 A | 0,13 A |
| SMA-Puffer an V12_RF | 0,03 A | 0,03 A | 0,03 A |
| **Summe** | **≈ 1,93 A (23 W)** | **≈ 0,61 A (7,3 W)** | **≈ 0,76 A (9,1 W)** |

- **Netzteilanforderung (N12, ersetzt N4/N9): USB-C PD 12 V / 3 A** (12-V-PDO ≥ 3 A, 36-W-Klasse; Gehäuseaufdruck „USB-C PD 12 V / 3 A“).
  - Kaltstart ≈ 1,93 A (Tabelle). eFuse-Anlauf ohne MV89A ≤ 0,93 A; MV89A-Zuschaltung (Q280) danach ≤ 2,46 A inkl. Ladestrom
    C34/C220 (Zeitbereich, F-22/F-28) < 3-A-PDO (Reserve ≥ 0,54 A) < eFuse-ILIM min. 2,93 A (typ. 3,33 A).
  - **Keine Heizsperre, keine Strommessung** (Rev. B: Q_INH an D4, Shunt + INA180A2 an A6, Firmware-Freigabe). Mit 3 A ist
    beides unnötig; HTR_GATE wird wie in V4.2 nur vom Regler getrieben, D4/A6 bleiben frei.
- **Ohne 12 V:**
  - eFuse bleibt aus.
  - Rote LED: aus VBUS über 4,7k, ein AO3400 schließt sie kurz, sobald V12 anliegt.
  - Grüne LED: an V12 über 4,7k.
  - `V12_OK` (Teiler 100k/68k) geht an Nano D2.

### 3c) Panel-Anschlüsse

- **Nano-Pins:**
  - Belegt: D0/D1 (USB-Serial), D5 (T1), D7/D9/D12 (DAC), D8 (ICP1), D10 (TIC), D13 (Lock), A0–A3.
  - A4/A5 = I²C (qErr): 5-V-Seite an J_I2C (J205, Pull-ups R252/R253 4k7 nach VCC_LOGIC), über Pegelwandler Q250/Q251
    (BSS138, Gate an `NEO_3V3`, R250/R251 10k nach `NEO_3V3`) an J6 SDA/SCL des NEO (3,3 V). Entscheidung C-5: J_I2C bleibt als
    5-V-Erweiterung, das NEO braucht kein Kabel mehr (AP-27 F-11 erledigt).
  - 3V3 (A1.17) bleibt frei wie V4.2 (C-6, AP-27 F-40). Referenz des Pegelwandlers ist `NEO_3V3` aus U250 XC6206P332MR
    (C5446, VIN = `VCC_NEO`, C251/C252 1 µF): Modul und Referenz schalten gemeinsam, keine Rückspeisung ins Modul, wenn nur
    der Nano per USB läuft (dann `VCC_NEO` = `NEO_3V3` = 0), unabhängig vom 3V3-Stift der Nano-Klone (CH340).
  - **Frei:** D3, D4, D6, D11, A6, A7 (D4/A6 nach N12 wieder frei).
  - Neu vergeben: D2 = `V12_OK`.
- **Front:**
  - **Bauform (C-9, AP-27 F-53):** J202 (10 MHz) und J203 (1PPS) sind **Winkel-SMA-Platinenbuchsen** BWSMA-KWE-Z001 (C496551,
    THT, 50 Ω, Handbestückung) an der Frontkante, Steckgesicht in −y durch die Frontplatte. Stiftmitte y 4,2 (vordere Pads 0,55 mm
    von der Kante), J202 x 165 (Ende der `RF_SMA`-CPWG), J203 x 149 (neben R241–R244), Achse ≈ 3,2 mm über der Bestückseite [A].
    Lage zentral in `hardware/tscircuit/lib/panel_io.json` (liest auch `enclosure/params.py`). Frontplatte: Bohrung Ø 7,4, außen
    Senkung Ø 13 × 1,4 mm (Restwand 1,6), damit das 8-mm-Gewinde [A] Scheibe + Mutter trägt (Überstand 3,4 mm); innen optional
    Kontermutter in der 3-mm-Lücke Körper ↔ Panel. Körpermaße/Gewindelänge TBD-VERIFY am Muster (Datenblatt nicht abrufbar).
  - SMA 10 MHz (Sinus über den Puffer).
  - **SMA 1PPS:** `PPS` (3,3 V) → 74ACT244 1A1–1A4 parallel (TTL-Schwelle, ±24 mA), je 200 Ω → Quellimpedanz 50 Ω → 2,5 V an 50 Ω. 100 Ω Serie im Abzweig. Die zweite Hälfte bleibt unbenutzt (Eingänge auf GND).
  - J_LED (2×4) mit Kabel zu 5-mm-LED-Haltern:
    - PWR grün/rot (3b)
    - PPS: AO3400 low-side aus `PPS`, 1,5k von VCC_LOGIC
    - LOCK: D13, R83 1k5
- **Rückseite:**
  - USB-C PD.
  - Nano-USB über Panel-Einbaukabel. Masseschleife PC ↔ SMA beachten (O6).
  - GPS-SMA: NEO-Modul ELT0068 liegend auf J6 (2×6), SMA am Modul zeigt nach hinten und geht **direkt** durch die Rückwand
    (Achse x ≈ 174,7 mm, ≈ 15,8 mm über der Platinenoberseite [M]; kein Pigtail; Gewinde ragt nur ≈ 3,3 mm aus der 3-mm-Wand, ohne Mutter). Rückfall bei zu kurzem Gewinde: Wand lokal auf 1,5 mm senken oder Pigtail
    SMA-Stecker → Schott-SMA.
  - J5 (LM35 außen).
- **Durchführung:** Die Außenwand ist nur noch einwandig (3d). Board-SMA/USB-C an der Kante plus kurze Hülse. Mit Pigtails bei größerem Wandabstand (O7).
  `enclosure/check_enclosure.py` (G-5 „Panel-Steckverbinder“, C-9) vergleicht J202/J203/J260/J6 im gebauten `circuit.json` mit
  `panel_io.json` und `PANEL_IO` (± 0,3 mm), prüft Footprint/LCSC der Winkel-SMA und das Vorhandensein der Kabelstecker J204/J5/A1.

### 3d) Thermisches Konzept (neu, N3/N5)

**Problem Rev. A:** Der MV89A gibt stationär ≈ 4,2 W ab [DS], dazu kommen ≈ 1,8 W Elektronik. In einem gedämmten Gesamtinnenraum mit R_th ≈ 6,5 K/W stiege die Innenluft um ≈ 39 K, also auf 74 °C bei 35 °C Umgebung. Die Regelung wäre wirkungslos, PETG und MV89A-Variante A würden überschritten.

**Neu: Trennung in zwei thermische Räume.**
1. **Zone O (MV89A) – belüftet, ungedämmt.**
   - Der Doppelofen ist laut [DS] „not sensitive for rapid changes of ambient temperature“, Stabilität bis ±5·10⁻¹¹ über den Bereich. Er braucht keine Dämmung.
   - Das Außengehäuse bekommt in Zone O unten Zuluftschlitze und im Deckel über dem MV89A Abluftschlitze (Kaminwirkung), jeweils ≥ 2 × 40 × 8 mm.
   - Eine Trennrippe vom Deckel bis knapp über die Platine trennt Zone O von Zone H/D.
   - Abschätzung [A]: Lufterwärmung ≤ 8 K, MV89A-Umgebung ≤ 35 + 8 = **43 °C**. Das liegt in Variante A (≤ 55 °C, Reserve 12 K) und B (≤ 60 °C, Reserve 17 K).
   - Die Gehäuseoberfläche des MV89A wird auf 60–70 °C geschätzt [A, M]. Abstand zu PETG-Wänden ≥ 15 mm, damit die Wand ≤ 60 °C bleibt (Messung in der V&V; Rückfall: Alu-Strahlungsblech an der Wand).
   - **GNSS-Modul neben dem MV89A (C-6, AP-27 F-39):** ELT0068 nur 0…+50 °C (CR621-Batterie, TCXO). Spalt Modul ↔ MV89A-Gehäuse 5,45 mm (MV89A −5 mm in x), Modul im Zuluftstrom der rechten Seitenwand. **Option Strahlungsschirm:** Alublech 0,5–1 mm senkrecht in der Spaltmitte (x 163,2, y 66–88,5), oben in einem Schlitz aus zwei Deckelrippen (Rippen erst ≥ 10 mm über der MV89A-Oberkante, kein PETG am MV89A), **unten (C-8, AP-27 F-48) mit zwei Laschen 5 mm in Platinenschlitzen 1,4 × 5,4 mm bei y 70 und 84,5** (Blechkante 0,5 mm über der Platine, Kupfer-Keepout 0,5 mm) → Pendeln ≤ ±0,45 mm statt ±4,2 mm, Luft je Seite ≥ 1,75 mm; nicht auf Modul-GND klemmen (Schlitze potentialfrei). Abnahme M3: NEO-Schirmblech und Batterie ≤ 45 °C bei 35 °C Raum, Deckel zu, nach 2 h; sonst Schirm einsetzen bzw. Rückfall Pigtail/Schott-SMA mit Modul in Zone P/D.
2. **Zone H (Regelkern) – gedämmte Doppelwandkammer** (R6.2 gilt jetzt nur für diese Kammer, Nutzerbestätigung O14).
   - Inhalt: REF5040, DAC8531, Teiler/RV2 (hintere rechte Ecke seit C-7), OPA1641-Heizregler, U4, 74HC390, 74HC4046, TIC (D7, R86, C43, R87), FB6/FB7 + Abblockung. Auf der Rückseite das Heizarray.
   - P_int ≈ 0,1 W (OPA 22 mW, HC390/4046 ≈ 30 mW, REF/DAC ≈ 10 mW, Rest).
   - **Nano, GPS, Regler und Squarer liegen außerhalb** (Zone D/P/O).
   - Kammer: zwei gedruckte Hauben (oben/unten) klemmen die Platine. Wand 2 + **5** + 2 mm, Alu-Tape im Spalt.
   - **Innenmaße 70 × 62 mm**, Höhe oben 22 mm, unten 12 mm. Außen-Footprint 88 × 80 mm. Höhe Haube oben 31 mm, unten 21 mm.
   - **Platinen-Wärmebrücke:** An der Kammergrenze fräst die Platine Schlitze (2 mm) entlang der Wandmitte, nur 4 Stege bleiben. Kein Kupfer-Pour kreuzt die Grenze. GND geht als eine Brücke von 3 mm Breite durch, Signale als ≤ 0,3-mm-Leiter (Ausnahme V12-Heizung 1,0 mm).
     Ergebnis: Leitwert ≈ 0,02 W/K (R ≈ 50 K/W). Ohne Schlitze und mit durchgehendem Pour wären es ≈ 1 W/K, die Kammer wäre wirkungslos.
   - **Schlitze ↔ Klemmlöcher (C-9, AP-27 F-57b):** Die 4 Kammerklemmlöcher (NPTH Ø 3,4) liegen auf den Ecken der Wandmittellinie
     (x 10,5/89,5, y 28,5/99,5), also genau dort, wo die Schlitze (2 mm, Wandmitte, Phase D) um die Ecke laufen. Festlegung: Die
     Schlitze laufen als L **durch** die Löcher (Loch Ø 3,4 bleibt als Erweiterung der Fräskontur), keine Eckstege. Die
     M3-Schraube läuft ohnehin frei im Luftspalt; die Klemmkraft geht über die Außenschale (Platine x 6–8 bzw. y 24–26/102–104,
     außerhalb des Schlitzes) und die Innenschale (Insel) – nicht über den Lochrand. Kein Verschieben der Löcher nötig. Beim
     Einführen der Schlitze: Löcher als Teil des `pcb_cutout` modellieren und `params.py`/`check_enclosure.py` (Bohrbild) im selben
     Schritt nachziehen (jeder neue Ausschnitt muss in `params.py` stehen, sonst G-5 ROT – gewollt).
   - **Stege (C-9, F-55):** Lage nach den Leitungsaustritten, nicht pauschal Seitenmitte (`CH_WEB_RELIEF` in `params.py` dann
     mitziehen): rechte Wand y ≈ 90 (F_ADJUST, OCXO_REF5V, Bezugs-GND), rechte Wand y ≈ 45 (CLK10M), dazu Versorgung/Nano-Signale
     vorn. Je Steg: Signale ≤ 0,3 mm, GND-Brücke 3 mm zwischen Takt und Analog.

**Rechnung Zone H**
- R'' = innen 0,105 + PETG 0,010 + Spalt 5 mm mit Folie 0,166 + PETG 0,010 + außen 0,100 = 0,391 K·m²/W.
- A_innen = 2·0,070·0,062 + 2·(0,070 + 0,062)·0,036 = 0,0182 m² → R_Wand = 21,5 K/W.
- Parallel zur Platinenbrücke (50 K/W): **R_th ≈ 15 K/W**.
- Kammerumgebung T_u = Raumtemperatur + 5 K [A, Zone D still, Nano/Regler ≈ 0,8 W] → **20…40 °C** bei N5 = 15…35 °C.

| Kriterium | Formel | Ergebnis (T_set = 51 °C, R_th = 15 K/W, P_h,max = 3,15 W) |
|---|---|---|
| N3a: Innen ohne Heizung ≤ T_set − 5 K | 40 + 0,1·15 = 41,5 °C ≤ 46 °C | ✓ Reserve 4,5 K |
| Regelreserve warm (P_h > 0,3 W) | (51 − 40)/15 − 0,1 = 0,63 W | ✓ |
| Regelreserve kalt (P_h ≤ 80 %) | (51 − 20)/15 − 0,1 = 1,97 W = 63 % | ✓ |
| zulässiges R_th-Fenster | kalt: R ≥ (51 − 20)/(0,8·3,15 + 0,1) = 11,8 K/W; warm: R ≤ (51 − 40)/(0,3 + 0,1) = 27,5 K/W | 15 K/W liegt im Fenster 11,8–27,5 K/W, −20 %/+80 % Toleranz |
| Wand ≤ 60 °C | Kammerwand ≤ T_set = 51 °C; Außenhaut Zone O siehe oben | ✓ (Zone O [M]) |

- **Sollwert: 51 °C bleibt** (R16/R17/R18 unverändert, minimaler Eingriff). Rev. A hatte 60 °C empfohlen, das entfällt.
- Bei Raumtemperatur 35 °C hat die Regelung Reserve; bei 15 °C sind 63 % Heizleistung nötig.
- Ist R_th nach Messung < 12 K/W, wird Option O5 gezogen (5 × 68 Ω je Strang → 3,8 W) oder Dämmung ergänzt.
- Firmware: `tempCoeff`/`tempRef` neu ermitteln. Keine Heizungssperre (N12): Die Heizung regelt ab Power-On wie in V4.2.

### 3e) Platine, Platzierung, Gehäusemaße

**Board 185 × 110 mm, 2 Lagen, 1,6 mm.** Ursprung vorne links, x nach rechts, y nach hinten.

| Zone | Lage (x / y in mm) | Inhalt |
|---|---|---|
| H – Kammer | Footprint x 6–94 / y 24–104, innen x 15–85 / y 33–95 | wie 3d; Heizarray unten zentriert (≈ 45 × 40) |
| D – Module | x 4–95 / y 2–21 (vor der Kammer) | Nano liegend, USB zur linken Kante → Panel-Kabel nach hinten; J8, J10, J_I2C, R84/R85/R83 |
| Trennung | x 95–101 | frei von Bauteilen (Trennrippe) |
| O – MV89A | Gehäuse x 109,5–160,5 / y 34,5–85,5, Mitte (135/60) (C-6/F-39: −5 mm in x; Trennrippe x 99 → 10,5 mm) | Pinlage N13 (C-7): RF/Uref/Uin-Reihe hinten (RF links), GND/Us vorne (Us rechts). Hinten links am RF-Pin: R91-Abschluss, Squarer (R221, C221, U203, R222, C222). Links neben dem Gehäuse (x 101,3–109,3 / y 64–81, C-8): SMA-Puffer komplett (C223, U206, R223–R228, C224–C228, TP222). Hinten rechts am Uin-Pin: L1/C32/TP1. Vorne rechts am Us-Pin: R80, FB5/FB220, C33/C34/C220, TP220/TP221, Q280 mit Gate-Netz (R280, C280, C281, D281, R281). U14 unter dem Gehäuse |
| IO – Front | x 101–185 / y 0–28 | Winkel-SMA 10 MHz J202 (165/4,2) und 1PPS J203 (149/4,2) an der Frontkante (C-9, `lib/panel_io.json`), 74ACT244, J_LED, J5 |
| P – Power | x 101–185 / y 90–110 | USB-C J260 (Rückkante, x 175,45 seit C-6), TVS D260 (C-8/F-49: senkrecht rechts neben J260 bei 182,6/97,6, Fanout-Streifen y 98–102,4 vor der Padreihe frei), eFuse, CH224A, C21, U7 (TO-252 + ≥ 300 mm² Cu), U8, U9, J7, OCXO_EN-Glied (R282, R283, C282, D280, Q281) an U261. C-7: R80/FB5/C34 und Q280 nach vorn an den Us-Pin (Zone O/IO) |
| N – NEO (C-5) | J6-Mitte (175,9/73,9); Modul liegend x 166,0–185,0 / y 70,6–106,6, Unterkante ≈ 11 mm über der Platine | J6 2×6, Pegelwandler Q250/Q251/R250–R253/C250 und LDO U250/C251/C252 unter dem Modul; darunter nur flache SMD (≤ 3,5 mm, H4-Schraubenkopf 3 mm). Modul 0…+50 °C: Spalt zum MV89A-Gehäuse **5,45 mm** nominal (C-6/F-39, vorher ≈ 0,15–0,45 mm; ≥ 4,5 mm auch bei −0,8 mm Modulversatz), optional Alu-Strahlungsschirm im Spalt (3d); rechts begrenzt die Deckelsäule x ≥ 186 (≥ 1 mm). SMA-Ende mit 2 × M2-Abstandsbolzen 11 mm an den Modullöchern (167,95/104,63), (182,95/104,63), Platine NPTH Ø 3,0 (F-44, Lage TBD-VERIFY am Modul). Temperatur am Modul in M3 (≤ 45 °C bei 35 °C Raum) |

- **Montagelöcher (M3, Ø 3,2 mm, Pad):** Ecken (4/4), (181/4), (4/106), H4 (181,3/86,2) (C-6: vorher 181/106; C-8/F-50: 181/87 → 181,3/86,2 und R253 → 166,5/85, M3-Scheibe Ø 7 + 0,5 mm frei); MV89A-Halter (103/60), (167/60) (C-6, NPTH Ø 3,2, vorher 108/60 und 172/60); NEO-Modul 2 × M2 (NPTH Ø 3,0, s. Zone N); Kammerklemmung (10,5/28,5), (89,5/28,5), (10,5/99,5), (89,5/99,5) – **seit C-8 (F-46) als NPTH Ø 3,4 auf der Platine** mit Keepout r 3,7 beidseitig (`lib/mechanics.ts`); Schirmschlitze 2 × 1,4 × 5,4 bei x 163,2. `enclosure/check_enclosure.py` gleicht alle Löcher/Schlitze aus dem gebauten `circuit.json` gegen `params.py` ab (± 0,3 mm); seit C-9 auch die Panel-Steckverbinder (J202, J203, J260, J6) gegen `lib/panel_io.json`. Das `circuit.json` kommt von einem festen Pfad (`dist/index/circuit.json`) und muss jünger sein als alle tscircuit-Quellen (sonst ROT „neu bauen“, F-57a).
- **HF/Analog:**
  - RF-Pin → R91 → Abgriffe ≤ 10 mm (C-7: R91 6,8 mm, R221 8,1 mm, C223 8,2 mm, U203 12,5 mm Luftlinie Pin–Pad).
  - **Puffer am Quellpin, 50-Ω-Leitung zum SMA** (C-8, ersetzt „Puffer → SMA ≤ 30 mm“): Der hochohmige Abgriff (`RF_TAP_BUF`) bleibt ≤ 10 mm (≈ 5,7 mm), die Pufferstufe sitzt am RF-Pin. `RF_SMA` (nach R226 49,9 Ω, rückwärtsterminiert) als **CPWG 50 Ω ± 10 %** mit GND auf der Gegenlage. **C-9 (AP-27 F-56): Leiter 1,2 mm, Spalt 0,3 mm** (vorher 1,2/0,2 mm: 50,4 Ω nur für Kupferdicke → 0, mit 35 µm 42–47 Ω). Rechenweg (JLC 2 Lagen 1,6 mm, Dielektrikum h ≈ 1,51 mm, εr ≈ 4,5, Cu t = 35 µm; konforme Abbildung nach Wadell/Gupta):
    - k = a/b mit a = w/2, b = w/2 + s; k₁ = tanh(πa/2h)/tanh(πb/2h); k′ = √(1 − k²).
    - ε_eff = (1 + εr·q)/(1 + q), q = K(k′)/K(k)·K(k₁)/K(k₁′); Z₀ = 60π/√ε_eff · 1/(K(k)/K(k′) + K(k₁)/K(k₁′)).
    - Dickenkorrektur Δ = 1,25·t/π·(1 + ln(4πw/t)) = 0,098 mm → w + Δ, s − Δ (Δ/2 … Δ als Bandbreite).
    - Ergebnis 1,2/0,3 mm: t → 0 55,3 Ω (ε_eff 2,85); t = 35 µm **49,1…52,3 Ω, nominal 50,8 Ω**; Spalt ±0,05 mm 48,0/53,1 Ω; εr 4,3/4,7 51,7/49,9 Ω; h 1,45/1,55 mm 50,5/50,9 Ω; alle Ecken zusammen 45,3–55,6 Ω (= 50 Ω ± 10 %). Vor der Bestellung im JLC-Impedanzrechner gegenprüfen.
    - Via-Zaun beidseitig ≤ 5 mm. Korridor: C225 (108,5/69,7) oben im Streifen nach vorn bis y 36, Via, Unterseite entlang y 36 unter der Gehäusevorderkante bis x 165, nach vorn zum THT-Signalstift des Winkel-SMA J202 (165/4,2, C-9); ≈ 120 mm, 1 Via. Bei 10 MHz elektrisch kurz (λ/10 in FR4 ≈ 1,4 m), die Länge ist unkritisch; die CPWG schirmt.
  - `CLK10M` geht über die Kammergrenze zu U12.
  - `EFC` von L1/C32 zu Uin ≤ 30 mm mit GND-Guard (C-7: L1/C32 direkt am Uin-Pin, ≈ 8 mm). `F_ADJUST` (RV2/R102 in der Kammer → L1, ≈ 82 mm) und `OCXO_REF5V` (Uref → JP220, ≈ 53 mm) mit GND-Guard führen.
  - **Masseführung MV89A (C-9, AP-27 F-55), Layout-Vorgabe Phase D:**

    | Regel | Vorgabe |
    |---|---|
    | Sternpunkt | MV89A-GND-Pin (114,7/39,7). EFC-Bezug = Potential dieses Pins |
    | Bezugsbahn | eigene Bahn (Netz GND, ≥ 0,5 mm, Pour-Abstand ≥ 0,3 mm, nur an den Enden angebunden) vom GND-Pin zu **C32.2** (EFC-Filtermasse) und zur **Kammer-GND-Brücke** (Bezug von R104/Teiler, REF5040, DAC8531). Kein Laststrom darauf |
    | Us-Rückstrom | getrennt: GND-Pin → Oberseite y ≈ 36–38 → GND von C33/C220/C34 (vorn rechts) → zusammen mit der V12-Zuleitung (Q280 ← U261) zur Quelle (Hin-/Rückleiter übereinander). Nie über Bezugsbahn oder Kammerbrücke; nicht quer unter EFC/Teiler |
    | Korridor hinten y 84–93 | **CLK10M** (U203 → U12 (82/42)) Oberseite: ab U203 nach −x auf y ≈ 84,5, in der Trennzone x ≈ 99,5 nach vorn, Eintritt Kammer rechts bei y ≈ 45. **F_ADJUST** (L1.1 → Via) und **OCXO_REF5V** (Uref-THT-Pin) Unterseite y ≈ 91,5–93 nach −x, Eintritt Kammer rechts bei y ≈ 90 (Lanes ≈ 7 mm getrennt, keine Kreuzung) |
    | Mindestabstände | CLK10M ↔ F_ADJUST/OCXO_REF5V/EFC ≥ 3 mm Kante–Kante mit GND-Fläche bzw. Guard-Bahn (≥ 0,5 mm, Vias ≤ 5 mm) dazwischen; keine Parallelführung auf der Gegenlage; Kreuzungen nur rechtwinklig. F_ADJUST/OCXO_REF5V/EFC je beidseitig GND-Guard, ≥ 1 mm zu anderen Signalen. CLK10M ↔ `RF_SMA`-CPWG ≥ 3 mm (Trennzone x ≈ 99,5 ↔ Strecke x ≈ 108,5) |
    | Bauteile | keine Verschiebung nötig (Lanes frei: Oberseite y 84–85,5 zwischen RF-Pinreihe und R91/R221/C221; Unterseite y 91–94 nur Oberseitenbauteile darüber) |
    | Messung M3 | DC-Versatz GND-Pin ↔ R104.2 über den Warm-up (Soll < 50 µV ≈ 5·10⁻¹² bei 1·10⁻⁷/V) |
  - Us-Pfad: C33 ≤ 10 mm am Us-Pin (C-7: 7,0 mm), V12 → Q280 vorn rechts ≥ 1,5 mm (z. B. Unterseite unter dem MV89A).
  - GND-Pour beidseitig je Zone mit Via-Stitching, Heizstrom-Rückleitung nicht unter EFC/V_REF.
- **Bestückung:** Oberseite nur SMD (JLC Economic), Rückseite nur das Heizarray (63 Teile, von Hand). THT-Teile von Hand oder durch SMD-Varianten ersetzt (O12):
  - MV89A, Steckleisten, SMA, USB-C-Laschen
  - Elkos als SMD-Varianten
- **Außengehäuse (einwandig, PETG 3 mm):**
  - Innen 201 × 126 × 77 mm (Board + 8 mm seitlich; unten 25 mm für Haube und Distanz; oben 50 mm für MV89A 38 mm + Luft).
  - **Außen ≈ 207 × 132 × 83 mm**, in Unterteil und Deckel geteilt. Passt auf das 250 × 250-mm-Bett (Z ≤ 250 mm).
  - Kammerhauben 88 × 80 × 31 / 21 mm.
  - Abstandshalter aus Metall.

---

## 4. Vorgaben tscircuit

- **Struktur:** `hardware/tscircuit/index.tsx` bindet je Sheet einen Subcircuit ein (`<group name=… subcircuit>`):
  - `sheets/power.tsx`
  - `sheets/usbpd.tsx` (USB-C, CH224A, eFuse, PWR-LED-Logik)
  - `sheets/ocxo.tsx` (MV89A, R80/FB5, R91, Squarer, Puffer)
  - `sheets/dac.tsx`
  - `sheets/controller.tsx`
  - `sheets/heater.tsx`
  - `sheets/panel_io.tsx` (ACT244, SMAs, J_LED, J_I2C)
- MV89A-Konstanten (Pinkoordinaten nach N13, Bohrung) zentral in `lib/mv89a_params.ts`. Flag `variant: "v42" | "v5"` für das Rekonstruktions-Diff.
- **Netznamen:** `[A-Z][A-Z0-9_]*` laut Tabelle Abschnitt 2. Globale Netze: GND, V12, V8, VCC_LOGIC, VCC_NEO, V_REF, VBUS, V12_RF.
  Präfixe `HTR_`, `TIC_`, `DAC_`, `PD_`, `RF_`. Die V4.2-Referenzen bleiben gleich, neue Teile ab 200 (U201 CH224A, U202 eFuse, U203/U204 LVC, U205 ACT244, U206 Puffer, J201 USB-C (Q_INH entfällt seit Rev. C), J202/J203 SMA, J204 LED, J205 I2C).
- **Footprints:**
  - Standard: 0805/1206/2512, soic16, sot23, sot223, sot23-5, Pinreihen; SOIC-8 in v5 eigener IPC-Footprint `lib/footprints/soic8_ipc.tsx` (F-37).
  - DAC8531: vssop8/msop8 prüfen.
  - JLC-Import: USB-C, SMA, CH224A, eFuse, TO-252, 3224W (Rotation gegen CPL prüfen).
  - **Eigen:** `lib/footprints/mv89a.tsx` (5 PTH, Umriss 51 × 51, Pinlage N13 fest) und das Heizarray auf `layer="bottom"`.
  - Kammergrenze: Fräsung als Board-Cutouts (Slots), Keepout für Kupfer-Pour.
- **Routing:**
  - Autorouter nur für Digital/Low-Speed und Versorgung < 100 mA.
  - Manuell (`<trace>`/pcbPath):
    - OCXO_RF/RF_SMA (CPWG)
    - CLK10M/5M/1M
    - F_ADJUST/EFC/DAC_OUT/V_REF (Guard)
    - TIC
    - V12/VCC_OCXO (≥ 1,5 mm für 1,9 A)
    - VBUS (≥ 2 mm)
    - Heizstränge ≥ 0,5 mm
    - alle Leiter über die Kammergrenze (Breiten wie 3d)
  - DRC mit JLC-2-Lagen-Regeln.

---

## 5. Offene Punkte und Entscheidungen

| # | Punkt | Vorschlag / Wer |
|---|---|---|
| O1 | PD-Mindeststrom: N4 (≥ 1,5 A) reicht nicht | **Geschlossen (N12):** USB-C PD 12 V / 3 A, Heizsperre und Strommessung entfallen. Nachweis Einschaltvorgang (Spitze, eFuse-SOA F-21) bei M1/M2 |
| O2 | ~~BLOCKER: MV89A-Drehsinn, Uref-Lage, Zentrierung~~ **Pinlage geschlossen (N13, C-7, Rev. C.5):** Nutzer hat die Pinlage festgelegt und `docs/review/mv89a_pinlage_freigabe.png` freigegeben (RF/Uref/Uin hinten, GND/Us vorne, zentriert). | Rest (kein Blocker fürs Layout): Bodenauflage/Abstandsnoppen (U14), Gehäuse-GND, Gewicht, Stiftmaß am Bauteil messen |
| O3 | EFC-Steilheit/Polarität/Sweet-Spot/R_in | Messung → Hub 1,0 vs. 0,5 V, R103/R104 |
| O4 | Temperaturvariante des Exemplars (Marking MV89x–**?**…) | Nutzer liest Typenschild; konservativ A (0…+55 °C) |
| O5 | Heizleistung, falls gemessenes R_th < 12 K/W | 5 × 68 Ω je Strang (3,8 W) |
| O6 | Galvanische Trennung SMA, Masseschleife Nano-USB | DNP-Übertrager-Footprint im SMA-Pfad |
| O7 | Durchführungen (SMA, USB-C, GPS, LEDs) | mit R6/CAD |
| O8 | C32 Klasse-II-Keramik (mikrofonisch) | **C-8:** X5R 0805 → X7R 50 V 1206 (C29823). C0G ≥ 1 µF / SMD-Folie bei JLC nicht verfügbar → C0G-Option (≈ 0,66 µF + Serien-R) erst nach Messung Uin-R_in (O3); Rest: Mikrofonie in M3 prüfen (Klopftest, Phase gegen GPS) |
| O9 | Teileauswahl/LCSC: CH224A, eFuse, Puffer-OPV, ACT244, LVC1GU04/1G04, SMA, USB-C | Hauptagent (Pcbparts) |
| O10 | Wandtemperatur Zone O und Kaminwirkung (Annahme ≤ 8 K) | Messung V&V; Rückfall Alu-Strahlungsblech |
| O11 | T_u der Kammer (Annahme Raum + 5 K) | Messung; R_th-Fenster 11,8–27,5 K/W gibt Reserve |
| O12 | THT vs. JLC Economic | Handbestückungsliste |
| O13 | **Geschlossen (C-5, Rev. C.3):** gnss.store ELT0068 „NEO-M8N InCase PIN“, Belegung aus [ELT] `docs/datasheets/Eltehs_ELT0068_NEO-M8N.pdf` (Versorgung 4,5–5,5 V, < 45 mA, 0…+50 °C, 36 × 19 mm). J6 = 2×6-Buchse (C541855), Pinnummern und Skizze in `lib/footprints/neo_elt0068.tsx`, Spiegelprobe M2b. Historisch: J6 (1×5: VCC_NEO 5 V, GND, TX, RX, PPS). Pegel: PPS 3,3 V → ACT244 (V_IH 2,0 V) und Q240 ok; Nano D8 (V_IH 0,6·VCC = 3,0 V) und 74HC4046 SIG_IN (selbstvorgespannt, DC-gekoppelt nominal 3,5 V) knapp, wie V4.2. NEO_RX nur von J7 (extern, 3,3-V-UART nötig, NEO nicht 5-V-tolerant). I²C wird genutzt (Firmware `Wire`, qErr per UBX TIM-TP, `apply_qErr = true`): Nano-Pull-ups 5 V gegen 3,3-V-DDC = F-11 → gelöst mit Pegelwandler Q250/Q251 (3,3-V-Referenz seit C-6/F-40 = `NEO_3V3` aus eigenem LDO U250 an `VCC_NEO`, da das Modul kein 3,3 V an der Leiste führt; vorher Nano-3V3) | Erledigt: 2×6-Footprint J6, Pegelwandler, Hüllkörper „neo“ (enclosure/params.py). Rest: Modultemperatur neben dem MV89A messen (M3, ≤ 45 °C), Gewindelänge der Modul-SMA und Lage der M2-Modullöcher am realen Modul prüfen (C-6: Modul mit 2 × M2-Bolzen am SMA-Ende befestigt, F-44); SEL-Brücke auf UART/I²C (M2b, F-41) |
| O14 | **Änderung R6.2:** Doppelwand nur noch um den Regelkern, MV89A belüftet außerhalb | Nutzer bestätigt; R6/CAD-Agent übernimmt die Maße aus 3d/3e |

---

## 6. Änderungshistorie

| Rev. | Datum | Änderung |
|---|---|---|
| A | 2026-12-05 | Erstfassung: Analyse V4.2, Netztabelle, MV89A nach Annahmen/[Q-BT] (36 × 27 mm [A]), Sternteiler + Squarer, PD-Budget ≈ 1,0 A, Sollwert 60 °C, Board 125 × 100 mm, Gesamtgehäuse doppelwandig |
| B | 2026-12-05 | **[DS] Morion MV89 Rev. 1/2012 eingearbeitet:** 51 × 51 × 38 mm, Pinquadrat 40,6 mm (Koordinatentabelle, Drehsinn als BLOCKER), Us 12 V ±5 %, < 350 mA stationär / < 1,5 A Spitze, Uin 0–5 V > ±2,5·10⁻⁷, Uref 5 V, Sinus +7 ±2 dBm an 50 Ω ±5 %, Temperaturvarianten A–D. **RF:** Sternteiler ersetzt durch 49,9-Ω-Abschluss + hochohmige Abgriffe + SMA-Puffer (G = 2, +7 dBm am SMA), Squarer-Pegel neu (1,12–1,78 Vss), Rechteckoption entfernt (N6). **Power:** Spitze ≈ 1,93 A → PD ≥ 2,5 A (empf. 3 A), eFuse-ILIM 2,5 A, R80 → 10 mΩ, Heizungssperre D4 (`HTR_INH`). **Thermik:** neues Zwei-Zonen-Konzept (MV89A belüftet, Regelkern in gedämmter Kammer 70 × 62 × 34 mm, R_th ≈ 15 K/W, Platinenschlitze), **Sollwert zurück auf 51 °C**, Auslegung für 15–35 °C (N5). **Maße:** Board 185 × 110 mm, Außengehäuse ≈ 207 × 132 × 83 mm. **Korrekturen AP-02:** `VC` in beiden IPC-Listen, 189 Bauteile, RV2 PCBWay gespiegelt (JLC gilt), C32 im Original unten |
| C | 2026-12-06 | **N12 (ersetzt N9): Netzteil USB-C PD 12 V / 3 A.** Heizsperre (Q260/R260/R261, `HTR_INH`, `NANO_5V`) und Strommessung (R269, U262 INA180A2, R270, C270, C271, `I12_SENSE`) entfallen; eFuse-Ausgang direkt `V12`; Nano D4/A6/+5V wie V4.2 frei. eFuse: ILIM 2,5 → ≈ 3,1 A (R268 3k → 2,4k), Soft-Start 30–60 → ≈ 10–20 ms (C265 10 nF → 3,3 nF, F-21: Startenergie Worst Case ≈ 0,24 J statt 0,54 J), Spitze am Rampenende ≤ 2,53 A. O1 geschlossen |
| C.1 | 2026-12-06 | **C-PWR-3, Datenblätter CH224A/TPS25947:** CH224A-Beschaltung bestätigt (CFG1 24k = 12 V, VHV/VBUS an VBUS); TPS25947: ILIM-Formel 3334/R → R268 2,4k → **1,0k** (bisher nur 1,39 A); dVdt-Formel 2000 pF·V/ms → 3,3 nF = 19,8 ms typ.; R271 entfällt (Pin 4 ist beim 470A ein Ausgang); Footprints ESSOP-10/QFN-10 nach Land Pattern; F-21 präzisiert (Messung MV89A-I(U)); O13 Modul ELT0068 |
| C.2 | 2026-12-06 | **C-PWR-4, AP-27 F-28/F-29/F-34:** MV89A wird über High-Side-P-FET Q280 AO4407C (C469397) erst nach dem eFuse-Anlauf zugeschaltet (neues Netz `OCXO_SW` vor R80, TP220 dorthin). Miller-Rampe 3,7–7,2 ms (C281 47 nF, R281 68k, C280 4,7 µF, R280 100k, D281), Treiber Q281 AO3400A, Freigabe `OCXO_EN` = RC 100k/47k/10 µF ∧ U261 AUXOFF ∧ D280 BAT54W (Rücksetzen bei V12-Einbruch). eFuse-Anlauf jetzt ≤ 0,93 A, ΔT_j 48–73 K (vorher 114–245 K); Zuschaltspitze ≤ 2,46 A. AO3401A aus dem Prüfervorschlag verworfen (R_DS(on)/Us-Budget, SOA im SOT-23, V_GS(th) min 0,5 V). Mermaid ergänzt (Q280), ILIM im Diagramm 3,33 A |
| C.3 | 2026-12-06 | **C-5, AP-27 F-11/F-35–F-38, O13:** J6 → 2×6-Buchse für ELT0068 (C541855), Modul liegend rechts neben dem MV89A, SMA direkt durch die Rückwand; I²C-Pegelwandler 2 × BSS138 (C7420339) mit Nano-3V3 als Referenz (`NEO_SDA/SCL`, `NANO_3V3`), J_I2C bleibt 5-V-Erweiterung mit 4k7. Q280 AO4407C gegen Datenblatt belegt (SOA, R_DS(on) ≤ 16 mΩ warm, V_GS(th) −1,3…−2,3 V; F-36), Teil-Einbruch dokumentiert + Test M2a (F-35), R283 47k → 43k (C17695, OCXO_EN ≤ 3,79 V / 4,6 V an OVLO; F-38c), C15 = 10 nF, Zitat Note 3 unter Abb. 7-10 (F-38a/e). SOIC-8 Q280/U5/U16 mit IPC-Land-Pattern (F-37). O13 geschlossen |
| C.4 | 2026-12-06 | **C-6, AP-27 F-39–F-45:** MV89A samt Halterlöchern, U14/R90/C46/C47, TP1, Abschluss-/Squarer-Reihe (R91, R221, C221, U203, R222, C222) und C223 um 5 mm nach −x (Mitte 135/60, Gehäuse x 109,5–160,5; Spalt zum NEO 5,45 mm, Trennrippe 10,5 mm; F-39), Option Alu-Strahlungsschirm im Deckelschlitz, M3-Abnahme NEO ≤ 45 °C. Eigene 3,3-V-Referenz `NEO_3V3` = U250 XC6206P332MR (C5446) + C251/C252 1 µF aus `VCC_NEO`, Nano-3V3 wieder frei (F-40). SEL-Brücke in M2b (F-41). Z_th AO4407C 2,4/2,8/3,2 K/W → ΔT_j ≈ 67 K, T_j ≤ 117 °C (F-42). Gehäuse: USB-C auf J260-Lage, `zone_p` geteilt (F-43). NEO-Modul am SMA-Ende mit 2 × M2-Bolzen 11 mm (NPTH Ø 3,0), dafür J260 → x 175,45, D260 quer (176,3/100,5), H4 → (181/87) (F-44). Doku-Reste (F-45) |
| C.5 | 2026-12-06 | **C-7, N13 – MV89A-Pinlage festgelegt (O2 Pinlage geschlossen):** Nutzer bestätigt Draufsicht Bestückseite mit RF/Uref/Uin an der Rückkante (RF links), GND/Us an der Front (Us rechts), Quadrat 40,6 mm zentriert, Freigabebild `docs/review/mv89a_pinlage_freigabe.png`. Gegenüber Rev. C.4 um 180° gedreht. `lib/mv89a_params.ts`: feste Tabelle statt Drehsinn-Schalter, [A]/[M] für Pin- und Uref-Lage entfernt, `MV89A_VERIFIED` bleibt false (Bodenauflage, Gehäuse-GND, Gewicht, Stiftmaß offen). Netzliste unverändert. Nahbeschaltung vorläufig umplatziert (Feinlayout Phase D): RF-Kette (R91, R221, C221, U203, R222, C222, C223) hinten links am RF-Pin; L1/C32/TP1 hinten rechts am Uin-Pin (EFC ≈ 8 mm); Teiler JP220/R103/RV2/R104 und R102 bleiben in der Kammer (hintere rechte Ecke, Thermik 3d); Us-Versorgung (R80, FB5, FB220, C33, C34, C220, TP220, TP221) und Q280 mit R280/C280/C281/D281/R281 vorn rechts am Us-Pin (C33 7,0 mm). Mermaid-Beschriftung angepasst |
| C.6 | 2026-12-06 | **C-8, AP-27 F-46–F-52, O8:** SMA-Puffer U206 samt Bias/Entkopplung/Rückkopplung an den MV89A-RF-Pin (Streifen links neben dem Gehäuse, `RF_TAP_BUF` 81 → ≈ 5,7 mm), Regel 3e „Puffer → SMA ≤ 30 mm“ ersetzt durch „Puffer am Quellpin, 50-Ω-CPWG (1,2/0,2 mm) zum SMA“ (≈ 120 mm). Kammerklemmlöcher als NPTH Ø 3,4 + Keepout auf der Platine (F-46) und Abgleich Platine ↔ `params.py` in `check_enclosure.py`. Netzteil-Aufdruck an der USB-C-Buchse aus `PANEL_IO` (F-47). Alu-Schirm unten in 2 Platinenschlitzen geführt, Pendeln ≤ ±0,45 mm (F-48). D260 senkrecht rechts neben J260 (F-49). H4 → (181,3/86,2), R253 → (166,5/85) (F-50). BOM-Abgleich `tools/bom_check.py`, CSV +6 Typen, Zählung 67 = 38/13/16 (F-52). C32 X7R 1206 (O8). Netzliste unverändert |

| C.7 | 2026-12-06 | **C-9, AP-27 F-53–F-58:** J202/J203 → **Winkel-SMA** BWSMA-KWE-Z001 (C496551, THT/Hand) an der Frontkante, J202 (165/4,2), J203 (151 → 149/4,2); Lage in `lib/panel_io.json`, aus der Platine (`lib/mechanics.ts`) und Gehäuse (`params.py`: `PANEL_IO`-x, Hüllkörper) gemeinsam lesen; Frontplatte mit Senkung Ø 13 × 1,4 für Scheibe + Mutter, Kontermutter innen; `check_enclosure.py` prüft Panel-Steckverbinder ↔ JSON und Gewindeüberstand, `circuit.json` fester Pfad + Aktualitätsprüfung (F-53/F-57a). `bom_check.py` zählt Typen je Zeile (68 = 39/13/16, F-54). CPWG 1,2/0,2 → **1,2/0,3 mm** (50,8 Ω mit 35 µm, ±10 %, Rechenweg 3e, F-56). Masseführung MV89A: Sternpunkt GND-Pin, Bezugsbahn zu C32/Kammer, Us-Rückstrom getrennt, Korridor CLK10M ↔ F_ADJUST/OCXO_REF5V ≥ 3 mm + Guard (3e, F-55). J260-Schirmlaschen alle vier mit eigenem Port auf GND (F-58). Kammerschlitze laufen durch die Klemmlöcher (3d, F-57b); `.pyc` aus dem Repo (F-57c). Netzliste: nur J260.9/J260.10 neu auf GND (add_part) |

> Nachtrag Phase B (Integration): Heizstränge haben 6 Widerstände je Strang → Netze `HTR_S{1..9}_{A..F}` (54). Offener Punkt O15: C17 steht in der Original-BOM als „22uF NPO“ – in 0805 als C0G unrealistisch, vermutlich 22 nF NPO; vor der BOM-Optimierung (AP-30) klären.
