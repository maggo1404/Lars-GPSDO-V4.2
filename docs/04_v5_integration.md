# V5-Integration – verbindliche Festlegungen für Phase C (Hauptagent, 2026-12-05)

Grundlage: 00_requirements (N1–N11), 02_system_architecture Rev. B, AP-15-Bericht, production/jlcpcb/parts_selection.md.
Bei Widerspruch gilt dieses Dokument für Phase C; Architektur wird nachgezogen.

## Nano-Pinbelegung V5
| Pin | Funktion | Netz | Quelle |
|---|---|---|---|
| D2 | 12-V-PD vorhanden (Teiler 100k/68k) | `V12_OK` | Arch. |
| D4 | Heizsperre, aktiv high → Q_INH zieht `HTR_GATE` auf GND | `HTR_INH` | Arch./N9 |
| **A6** | **Strom 12-V-Pfad (Shunt + INA180A2, G = 50)** | `I12_SENSE` | **N9 neu** |
| D13 | Lock-LED (wie V4.2, R83 → 1k5) | `LOCK_DRV` | = |
| A4/A5 | I²C qErr (J_I2C) | `I2C_SDA/SCL` | Arch. |
| D3, D6, D11, A7 | frei (Reserve) | – | |
PPS-LED wird hardwareseitig vom PPS-Signal getrieben (Arch.).

## Strommessung (N9)
- Shunt 10 mΩ (2512 oder 1206, ≥ 0,5 W) im 12-V-Pfad hinter der eFuse, vor dem Abzweig zu MV89A **und** Heizung
  (gemessen wird der Gesamtstrom; Firmware zieht Heizungsanteil nicht ab – Heizung ist während der Sperre aus).
- INA180A2 (G = 50, SOT-23-5): 1,8 A → 0,9 V; gleiche interne 1,1-V-ADC-Referenz wie die TIC (kein Referenzwechsel) → ~2,1 mA/LSB. RC 1k/100 nF am Ausgang.
- Firmware: Heizung gesperrt nach Power-On; Freigabe, wenn I12 < I_REL (Default 0,65 A, EEPROM-konfigurierbar) für ≥ 30 s,
  Wiedersperre bei > I_LOCK (Default 1,80 A) für 1 s; Timeout-Freigabe nach 20 min mit Warnmeldung. Hysterese.
- Falls die gewählte eFuse einen IMON-Pin hat, darf er alternativ genutzt werden (dann INA180 entfällt) – nur mit Datenblattbeleg.

## Teile (aus AP-30a, sofern nicht anders vermerkt)
- PD-Trigger: **CH224A** (C42459160) statt CH224K (nicht lieferbar) – Pinbelegung/CFG aus Datenblatt, 12-V-Einstellung belegen.
- RF-Puffer: OPA690 o. ä. **aus V8 versorgen** (OPA690 max. 12 V).
- C17: **22 µF X5R/X7R** bleibt (R20 10M × C17 = 220 s Integrator, Heater.png) – O15 damit geschlossen; „NPO“ war Tippfehler.
- D8/D9: Bestückungsvarianten; in V5 nur **D8 BZX84C7V5 (SOT-23)**, D9 entfällt (intended change).
- FB4/FB5: JLC-Ersatz laut parts_selection.

## Agentenschnitt Phase C (Dateieigentum)
| Paket | Dateien (nur v5-Zweig ändern, v42 muss bitgleich bleiben!) |
|---|---|
| C-RF (AP-20/22) | sheets/ocxo.tsx, sheets/dac.tsx, lib/footprints/mv89a.tsx, lib/mv89a_params.ts |
| C-PWR (AP-23 + N9 + Heizsperre) | sheets/power.tsx, sheets/usbpd.tsx, sheets/heater.tsx |
| C-IO (AP-24) | sheets/panel_io.tsx, sheets/controller.tsx |
| C-FW (AP-25) | firmware/ (Kopie von gpsdo_V4_2.ino → firmware/gpsdo_v5/gpsdo_v5.ino) |
Gemeinsame Dateien (index.tsx, lib/config.ts, hardware/intended_changes.json) pflegt der Hauptagent; Wünsche in den Bericht.
Neue globale Netze: `V12_OK`, `HTR_INH`, `I12_SENSE`, `PPS` (bereits Controller), `OCXO_REF5V`, `EFC`, `RF_TAP_BUF`, `V12_RF`, `VBUS`.

## Abnahme Phase C
- v42-Build unverändert: Netzlisten-Diff gegen JLC-IPC weiterhin 0 (Regression).
- v5: jede Abweichung gegenüber V4.2 steht in intended_changes.json (VV-01), `tsci check netlist` 0 Fehler.
