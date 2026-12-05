# Netzlisten-Diff (VV-01)

| | |
|---|---|
| Referenz | `hardware/reference/v4_2_netlist_jlc.json` |
| Ziel | `/tmp/claude-0/s/710293352107/scratchpad/cpwr/v5_full_netlist.json` |
| Änderungsliste | `/tmp/claude-0/s/710293352107/scratchpad/cpwr/combined_changes.json` (106 Einträge) |
| Optionen | – |
| Referenz | 161 Netze, 476 Pins, 189 Bauteile |
| Ziel | 205 Netze, 651 Pins, 243 Bauteile |

**Ergebnis: PASS** – 0 unerklärte Abweichungen, 0 fehlerhafte/nicht umgesetzte Änderungseinträge (Rohabweichungen ohne Änderungsliste: 99).

## Änderungsliste

| ID | Typ | Status | Grund | Meldung |
|---|---|---|---|---|
| CHG-IO-01 | remove_part | OK | Lock-LED-Stiftleiste J9 entfällt, Lock-LED über J204 J_LED (Arch. Rev. B §2/§3c, AP-24) | angewendet |
| CHG-IO-02 | add_part | OK | J_LED 2×4: Kabel zu Frontplatten-LEDs PWR gn/rt, PPS, LOCK (R5.4, Arch. §3c, AP-24) | angewendet |
| CHG-IO-03 | add_part | OK | J_I2C für qErr an Nano A4/A5 (Arch. §3c, AP-24) | angewendet |
| CHG-IO-04 | add_part | OK | SMA 10 MHz Sinus an RF_SMA (R5.3/N6, AP-24) | angewendet |
| CHG-IO-05 | add_part | OK | SMA 1PPS-Ausgang (R5.4, AP-24) | angewendet |
| CHG-IO-06 | add_part | OK | 74ACT244 1PPS-Treiber 4×∥ (Arch. §3c, AP-24) | angewendet |
| CHG-IO-07 | add_part | OK | 100 Ω Serie im PPS-Abzweig zum Treiber (Arch. §3c) | angewendet |
| CHG-IO-08 | add_part | OK | 200 Ω Treiberausgang 1 (4×200 Ω = 50 Ω, Arch. §3c) | angewendet |
| CHG-IO-09 | add_part | OK | 200 Ω Treiberausgang 2 | angewendet |
| CHG-IO-10 | add_part | OK | 200 Ω Treiberausgang 3 | angewendet |
| CHG-IO-11 | add_part | OK | 200 Ω Treiberausgang 4 | angewendet |
| CHG-IO-12 | add_part | OK | 100k Pulldown PPS_BUF (Treibereingang definiert ohne NEO, AP-24) | angewendet |
| CHG-IO-13 | add_part | OK | 100 nF Abblockung U205 | angewendet |
| CHG-IO-14 | add_part | OK | 10 µF Abblockung U205 | angewendet |
| CHG-IO-15 | add_part | OK | AO3400A PPS-LED low-side, hardwaregetrieben aus PPS (Arch. §3c) | angewendet |
| CHG-IO-16 | add_part | OK | 1k Gate-Serienwiderstand Q240 (entkoppelt PPS-Flanke, AP-24) | angewendet |
| CHG-IO-17 | add_part | OK | 100k Gate-Pulldown Q240 | angewendet |
| CHG-IO-18 | add_part | OK | 1k5 Vorwiderstand PPS-LED aus VCC_LOGIC (Arch. §3c) | angewendet |
| CHG-IO-19 | add_net | OK | Nano D2 = 12-V-PD vorhanden (04_v5_integration, Arch. §3b) | angewendet |
| CHG-IO-20 | add_net | OK | Nano D4 = Heizsperre (N9, 04_v5_integration) | angewendet |
| CHG-IO-21 | add_net | OK | Nano A6 = Strom 12-V-Pfad (N9, 04_v5_integration) | angewendet |
| CHG-IO-22 | add_net | OK | Nano A4 → J205 (qErr, Arch. §3c) | angewendet |
| CHG-IO-23 | add_net | OK | Nano A5 → J205 (qErr, Arch. §3c) | angewendet |
| CHG-RF-01 | remove_part | OK | CTI OC5SC25 entfällt, ersetzt durch MV89A U200 (N8, ARCH 3a, AP-20) | angewendet |
| CHG-RF-02 | remove_part | OK | Bliley NV47M1008 (Alternativ-Footprint) entfällt, MV89A U200 (N8, AP-20) | angewendet |
| CHG-RF-03 | remove_part | OK | Koppel-C 10MHZ entfällt, Squarer-Abgriff (ARCH 3a RF-Pfad, AP-20) | angewendet |
| CHG-RF-04 | remove_part | OK | Bias an VCC_OCXO entfällt (12-V-Gefahr am HC390, ARCH §2) | angewendet |
| CHG-RF-05 | remove_part | OK | Bias entfällt (ARCH §2/3a) | angewendet |
| CHG-RF-06 | add_part | OK | MORION MV89A (N8, ARCH 3a, AP-20); Us=VCC_OCXO, Uin=EFC, RF=OCXO_RF, Uref=OCXO_REF5V | angewendet |
| CHG-RF-07 | move_pin | OK | MV89A-Versorgung 12 V aus V12 (ARCH §2/3a), 5-V-OCXO-Pfad entfällt; R80 -> 10 mOhm Shunt | angewendet |
| CHG-RF-08 | add_part | OK | REFSEL-Lötbrücke 1-2 OCXO_REF5V (Default) / 2-3 V_REF (ARCH 3a, AP-22) | angewendet |
| CHG-RF-09 | add_net | OK | EFC-Hybrid: Teiler-Top über REFSEL JP220 an MV89A-Uref (Default) bzw. V_REF (ARCH 3a, AP-22) | angewendet |
| CHG-RF-10 | add_part | OK | FB5 als 2x C14709 parallel (K3, parts_selection) | angewendet |
| CHG-RF-11 | add_part | OK | 10 uF/50 V 1206 an VCC_OCXO (ARCH 3a Versorgung) | angewendet |
| CHG-RF-12 | add_part | OK | Messpunkt Shunt R80 V12-Seite (ARCH 3a) | angewendet |
| CHG-RF-13 | add_part | OK | Messpunkt Shunt R80 OCXO_FILT-Seite (ARCH 3a) | angewendet |
| CHG-RF-14 | add_part | OK | Squarer-Abgriff 100 Ohm (ARCH 3a) | angewendet |
| CHG-RF-15 | add_part | OK | Squarer-Koppel-C 100 nF (ARCH 3a) | angewendet |
| CHG-RF-16 | add_part | OK | Squarer Rf 1 MOhm (ARCH 3a) | angewendet |
| CHG-RF-17 | add_part | OK | Squarer SN74LVC2GU04 (K6) -> CLK10M (ARCH 3a) | angewendet |
| CHG-RF-18 | add_part | OK | Abblockung U203 (VCC_LOGIC) | angewendet |
| CHG-RF-19 | add_part | OK | SMA-Puffer OPA690, G=2, aus V8 (K11, 04_v5_integration) | angewendet |
| CHG-RF-20 | add_part | OK | Puffer-Eingangskoppel-C (ARCH 3a) | angewendet |
| CHG-RF-21 | add_part | OK | Puffer-Eingangsbias 4k7 (Eingangsimpedanz >= 2 kOhm) | angewendet |
| CHG-RF-22 | add_part | OK | Biasteiler V8/2 oben | angewendet |
| CHG-RF-23 | add_part | OK | Biasteiler V8/2 unten | angewendet |
| CHG-RF-24 | add_part | OK | Biasteiler-Abblockung | angewendet |
| CHG-RF-25 | add_part | OK | Puffer Rf 390 Ohm (G=2) | angewendet |
| CHG-RF-26 | add_part | OK | Puffer Rg 390 Ohm (G=2) | angewendet |
| CHG-RF-27 | add_part | OK | Rg AC-Masse (DC-Verstärkung 1) | angewendet |
| CHG-RF-28 | add_part | OK | Serien-R 49,9 Ohm Rückwärtsterminierung (ARCH 3a) | angewendet |
| CHG-RF-29 | add_part | OK | Ausgangskoppel-C -> RF_SMA | angewendet |
| CHG-RF-30 | add_part | OK | Abblockung U206 V8 100 nF | angewendet |
| CHG-RF-31 | add_part | OK | Abblockung U206 V8 10 uF | angewendet |
| CHG-RF-32 | add_part | OK | Testpunkt RF_SMA (SMA-Buchse setzt C-IO) | angewendet |
| CHG-PWR-01 | remove_part | OK | 12-V-Klemme entfällt, Versorgung über USB-C PD (R5.1, AP-23) | angewendet |
| CHG-PWR-02 | remove_part | OK | Eingangsferrit entfällt (ARCH 2, AP-23) | angewendet |
| CHG-PWR-03 | remove_part | OK | Kein Verpolschutz bei USB-C PD (N2) | angewendet |
| CHG-PWR-04 | remove_part | OK | U6/5-V-OCXO-Regler entfällt, MV89A 12 V (R2.1, ARCH 2) | angewendet |
| CHG-PWR-05 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-06 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-07 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-08 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-09 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-10 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-11 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-12 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-13 | remove_part | OK | 5-V-OCXO-Schiene/5-V-Counter entfällt (ARCH 2) | angewendet |
| CHG-PWR-14 | remove_part | OK | D8/D9 Bestückungsalternativen, nur D8 (04_v5_integration, K5) | angewendet |
| CHG-PWR-15 | move_pin | OK | D8 jetzt BZX84C7V5 SOT-23 (1=A, 2=NC, 3=K) statt 1206 (1=K, 2=A), D9 entfällt (04_v5_integration, K5): Pin 1 = Anode an HTR_SENSE | angewendet |
| CHG-PWR-15b | add_net | OK | D8 jetzt BZX84C7V5 SOT-23 (1=A, 2=NC, 3=K) statt 1206 (1=K, 2=A), D9 entfällt (04_v5_integration, K5): neuer Pin 3 = Kathode (SOT-23) | angewendet |
| CHG-PWR-15d | merge_nets | OK | D8 jetzt BZX84C7V5 SOT-23 (1=A, 2=NC, 3=K) statt 1206 (1=K, 2=A), D9 entfällt (04_v5_integration, K5): Kathode D8.3 an HTR_OUT | angewendet |
| CHG-PWR-15c | add_net | OK | D8 jetzt BZX84C7V5 SOT-23 (1=A, 2=NC, 3=K) statt 1206 (1=K, 2=A), D9 entfällt (04_v5_integration, K5): Pin 2 = NC | angewendet |
| CHG-PWR-16 | add_part | OK | USB-C Power (R5.1/R5.2, AP-23) | angewendet |
| CHG-PWR-17 | add_part | OK | CH224A PD-Trigger 12 V (N4) | angewendet |
| CHG-PWR-18 | add_part | OK | CH224A CFG1 24k (12 V) | angewendet |
| CHG-PWR-19 | add_part | OK | CH224A VHV-Abblockung | angewendet |
| CHG-PWR-20 | add_part | OK | TVS SMBJ15A an VBUS (ARCH 3b) | angewendet |
| CHG-PWR-21 | add_part | OK | VBUS-Puffer 10 µF | angewendet |
| CHG-PWR-22 | add_part | OK | VBUS-Abblockung 100 nF | angewendet |
| CHG-PWR-23 | add_part | OK | eFuse TPS259470A (ARCH 3b) | angewendet |
| CHG-PWR-24 | add_part | OK | eFuse UVLO-Teiler oben | angewendet |
| CHG-PWR-25 | add_part | OK | eFuse UVLO-Teiler unten | angewendet |
| CHG-PWR-26 | add_part | OK | eFuse OVLO-Teiler oben 1 | angewendet |
| CHG-PWR-27 | add_part | OK | eFuse OVLO-Teiler oben 2 | angewendet |
| CHG-PWR-28 | add_part | OK | eFuse OVLO-Teiler unten | angewendet |
| CHG-PWR-29 | add_part | OK | eFuse ILM 3k (2,5 A) | angewendet |
| CHG-PWR-30 | add_part | OK | eFuse ITIMER | angewendet |
| CHG-PWR-31 | add_part | OK | eFuse DVDT (Soft-Start) | angewendet |
| CHG-PWR-32 | add_part | OK | eFuse Pin 4 (FLT#/PGTH) Pull-down | angewendet |
| CHG-PWR-33 | add_part | OK | eFuse-Ausgangskondensator | angewendet |
| CHG-PWR-34 | add_part | OK | PWR-LED grün Vorwiderstand (ARCH 3b) | angewendet |
| CHG-PWR-35 | add_part | OK | PWR-LED rot Vorwiderstand aus VBUS (ARCH 3b) | angewendet |
| CHG-PWR-36 | add_part | OK | PWR-LED rot Kurzschluss-FET bei V12 (ARCH 3b) | angewendet |
| CHG-PWR-37 | add_part | OK | V12_OK-Teiler 100k (Nano D2) | angewendet |
| CHG-PWR-38 | add_part | OK | V12_OK-Teiler 68k | angewendet |
| CHG-PWR-39 | add_part | OK | 0-Ω-Brücke LED_PWR_R_K -> GND (Bicolor-LED gemeinsame Kathode, J204) | angewendet |
| CHG-PWR-40 | add_part | OK | Shunt 10 mOhm im 12-V-Pfad (N9) | angewendet |
| CHG-PWR-41 | add_part | OK | INA180A2 Strommessung G=50 (N9) | angewendet |
| CHG-PWR-42 | add_part | OK | INA180 Versorgungsabblockung | angewendet |
| CHG-PWR-43 | add_part | OK | RC-Filter I12_SENSE 1k | angewendet |
| CHG-PWR-44 | add_part | OK | RC-Filter I12_SENSE 100 nF | angewendet |
| CHG-PWR-45 | add_part | OK | Q_INH Heizsperre (N9, ARCH 3b) | angewendet |
| CHG-PWR-46 | add_part | OK | HTR_INH Pull-up nach NANO_5V (N9: Heizung startet gesperrt) | angewendet |
| CHG-PWR-47 | add_part | OK | HTR_INH Pull-down 1M (ohne Nano Heizung frei) | angewendet |
| CHG-PWR-48 | add_net | OK | Nano +5V (V4.2 Einpin-Netz +5C) speist HTR_INH-Pull-up (N9, C-PWR) | angewendet |

## Unerklärte Abweichungen

Keine.

## Namenshinweise (keine Abweichung, nur Info)

Topologisch gleiche Netze mit abweichendem Namen (IPC-Namen sind auf 14 Zeichen gekürzt):

- `+8V` ↔ `V8`
- `4046 VCC` ↔ `VCC_4046`
- `+12V` ↔ `V12`
- `1PPS` ↔ `PPS`
- `D8_K_NEU` ↔ `HTR_OUT`
- `VC` ↔ `EFC`
- `V-REF` ↔ `V_REF`
- `MISO` ↔ `DAC_DIN`
- `SS` ↔ `DAC_SYNC`
- `ONTROLLER/1MHZ` ↔ `CLK1M`
- `RESET` ↔ `NANO_RESET`
- `ONTROLLER/5MHZ` ↔ `CLK5M`
- `CONTROLLER/TIC` ↔ `TIC_PC3`
- `CLK` ↔ `DAC_SCLK`
- `10MHZ` ↔ `CLK10M`
- `F-ADJUST` ↔ `F_ADJUST`

## Unbeschaltete Pins (NC, keine Abweichung)

- `U8.pin2_internal_1`: NC im Ziel, in Referenz nicht aufgeführt
- `U9.pin2_internal_1`: NC im Ziel, in Referenz nicht aufgeführt

