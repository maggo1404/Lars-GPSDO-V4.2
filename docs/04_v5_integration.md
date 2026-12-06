# V5-Integration – verbindliche Festlegungen für Phase C (Hauptagent, 2026-12-05)

Grundlage: 00_requirements (N1–N12), 02_system_architecture Rev. C, AP-15-Bericht, production/jlcpcb/parts_selection.md.
Bei Widerspruch gilt dieses Dokument für Phase C; Architektur wird nachgezogen.

## Nano-Pinbelegung V5
| Pin | Funktion | Netz | Quelle |
|---|---|---|---|
| D2 | 12-V-PD vorhanden (Teiler 100k/68k) | `V12_OK` | Arch. |
| D13 | Lock-LED (wie V4.2, R83 → 1k5) | `LOCK_DRV` | = |
| A4/A5 | I²C qErr (J_I2C) | `I2C_SDA/SCL` | Arch. |
| D3, D4, D6, D11, A6, A7, +5V | frei (Reserve; D4/A6/+5V nach N12 wieder wie V4.2 unbeschaltet) | – | N12 |
PPS-LED wird hardwareseitig vom PPS-Signal getrieben (Arch.).

## Strommessung und Heizsperre (N9) – entfallen (N12, 2026-12-06)
- Netzteil **USB-C PD 12 V / 3 A** (N12). Kaltstart ≈ 1,93 A + Soft-Start-Ladestrom ≤ 0,6 A → ≤ 2,53 A < 3 A (Arch. Rev. C 3b).
- Entfallen: Shunt R269, INA180A2 U262, R270/C270/C271, Q260 (Q_INH), R260/R261, Netze `I12_SENSE`, `HTR_INH`, `NANO_5V`,
  Firmware-Logik (I_REL/I_LOCK, Befehle v/y/z, EEPROM 980–985). eFuse-Ausgang = `V12`.
- eFuse U261: ILIM 3,33 A typ. (2,93–3,66 A, R268 1,0k nach TPS25947 Gl. 7), Soft-Start 19,8 ms typ. (11,5–54 ms, C265 3,3 nF), Rechnung in `sheets/usbpd.tsx` (F-21, C-PWR-3).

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
| C-PWR (AP-23 + N12; Heizsperre/N9 entfallen) | sheets/power.tsx, sheets/usbpd.tsx, sheets/heater.tsx |
| C-IO (AP-24) | sheets/panel_io.tsx, sheets/controller.tsx |
| C-FW (AP-25) | firmware/ (Kopie von gpsdo_V4_2.ino → firmware/gpsdo_v5/gpsdo_v5.ino) |
Gemeinsame Dateien (index.tsx, lib/config.ts, hardware/intended_changes.json) pflegt der Hauptagent; Wünsche in den Bericht.
Neue globale Netze: `V12_OK`, `PPS` (bereits Controller), `OCXO_REF5V`, `EFC`, `RF_TAP_BUF`, `V12_RF`, `VBUS`.

## Abnahme Phase C
- v42-Build unverändert: Netzlisten-Diff gegen JLC-IPC weiterhin 0 (Regression).
- v5: jede Abweichung gegenüber V4.2 steht in intended_changes.json (VV-01), `tsci check netlist` 0 Fehler.
