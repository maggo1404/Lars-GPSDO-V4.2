# hardware/reference – Original-Netzliste GPSDO V4.2 (AP-02)

Erzeugt mit `tools/ipc356_to_json.py` (nur Python-Standardbibliothek), geprüft mit `tools/test_ipc356_to_json.py`.

## Dateien

| Datei | Quelle | Inhalt |
|---|---|---|
| `v4_2_netlist.json` | `GPSDO V4_2.GERBER.zip` → `PCBWay_netlist.ipc` (**Baseline**) | `summary`, `nets{name_raw:{name, kind, possibly_truncated, single_pin, pin_count, pins[{ref,pin,x_mm,y_mm,side,type}]}}`, `components{ref:{pin_count, mount, value, footprint, x, y, rot, side, pins{pin:{net,x_mm,y_mm,side,type}}}}` |
| `v4_2_netlist_jlc.json` | `JLCPCB_production.zip` → `JLCPCB_production/netlist.ipc` | gleiches Schema |
| `v4_2_parts.json` | `GPSDO V4_2-BOM.csv` + `GPSDO V4_2-top.pos` + `GPSDO V4_2-bottom.pos` (+ IPC-Abgleich) | je Ref: `value`, `footprint`, `side`, `x_mm`, `y_mm`, `rot_deg`, `pos_x_raw_mm`, `in_bom/in_pos/in_ipc`, `ipc_pin_count`, `ipc_mount` |

Reproduzieren (aus dem Repo-Root, liest direkt aus den Zips):

```sh
python3 -I tools/ipc356_to_json.py "GPSDO V4_2.GERBER.zip:PCBWay_netlist.ipc" -o hardware/reference/v4_2_netlist.json \
  --pos "GPSDO V4_2-top.pos" --pos "GPSDO V4_2-bottom.pos" --bom "GPSDO V4_2-BOM.csv" --parts-out hardware/reference/v4_2_parts.json
python3 -I tools/ipc356_to_json.py "JLCPCB_production.zip:JLCPCB_production/netlist.ipc" -o hardware/reference/v4_2_netlist_jlc.json \
  --pos "GPSDO V4_2-top.pos" --pos "GPSDO V4_2-bottom.pos" --bom "GPSDO V4_2-BOM.csv"
python3 tools/test_ipc356_to_json.py -v
```

## Konventionen

- Koordinaten in mm (IPC-Einheit 0,0001 in × 0,00254). Y mit KiCad-Vorzeichen (negativ), identisch zu `PosY` der `.pos`-Dateien.
  `.pos`-Bottom-X ist gespiegelt (`PosX` negativ); `v4_2_parts.json:x_mm` = Platinenkoordinate (= −PosX), Rohwert in `pos_x_raw_mm`.
- `side` je Pin: `top`/`bottom` = SMD-Pad-Lage (IPC `A01`/`A02`), `both` = durchkontaktiert (`A00`, Satz 317). `type`: `SMD` (327) / `THT` (317).
- Netznamen: Schlüssel = IPC-Rohname (letzte 14 Zeichen, `?` = Leerzeichen), `name` = mit Leerzeichen. `possibly_truncated` = Länge 14.
  Abgleich daher **topologisch** über Pin-Mengen.
- `kind`: `named` (Label, z. B. `+12V`, `VCC?LOGIC`, auch einpoliges `+5C`), `auto` (KiCad `Net-(…)`/`N-0000x`, ≥ 2 Pins),
  `unconnected` (auto-benanntes Einpin-Netz, KiCad `unconnected-(…)`, z. B. `CTED-(H3-PAD1)`, `D-(A1-D2-PAD5)`).
- Vias (`VIA`) werden ignoriert (nur gezählt). Mehrfache Pad-Sätze desselben Pins werden zusammengefasst:
  H1–H4 Pad 1 (THT + Ring oben + Ring unten, je 3 Sätze → 1 THT-Pin), U8/U9 Pin 2 (SOT-223-Lasche + Pin 2, je 2 Sätze).

## Zählwerte (beide IPC-Dateien identisch)

| Größe | Wert |
|---|---|
| Netze | **161** (27 named, 92 auto, 42 unconnected; 43 Einpin-Netze inkl. `+5C`) |
| Pins (eindeutig Ref.Pin) | **476** (391 SMD, 85 THT; 200 top, 191 bottom, 85 both) |
| Bauteil-Refs | **189** (164 SMD, 25 THT) – davon 54 × R22–R75 (68R, 2512, bottom), 9 × Q1–Q9 (AO3400A, bottom) |
| Pad-Sätze / Via-Sätze | 486 / 117 |
| größte Netze | `GND` 83 Pins, `+12V` 21 Pins |

**Abweichung zur Doku:** `docs/03_verification_plan.md` §0 nennt „161 Bauteil-Refs“. IPC, BOM und `.pos` enthalten übereinstimmend
**189 Refs** (161 ist die Netzzahl) → §0 sollte korrigiert werden; der Selbsttest prüft 189.

Abgleich BOM ↔ `.pos` ↔ IPC: alle 189 BOM-Refs sind in der IPC und umgekehrt; `.pos` enthält 185 Refs (95 top, 90 bottom),
es fehlen nur H1–H4 (Montagelöcher, kein Bestückteil). Pinzahl je Ref ist für alle Refs desselben Footprints gleich und
entspricht der erwarteten Padzahl (0805/1206/2512/SMB: 2, SOT-23/SOT-223-TabPin2/TO-252-2: 3, SOIC-8/VSSOP-8: 8, SOIC-16: 16,
Nano: 30, OC5SC25/NV47M1008: 5, MountingHole/TestPoint: 1).

## Unterschiede PCBWay-IPC ↔ JLC-IPC

- Netznamen-Menge identisch (161), 159 Netze mit identischer Pin-Menge.
- **Einzige topologische Differenz: RV2 (Bourns 3224W)** – in der JLC-Datei um 90° gedreht und die Enden 1/3 vertauscht:

  | Netz | PCBWay | JLC |
  |---|---|---|
  | `ET-(R103-PAD2)` | R103.2, **RV2.3** | R103.2, **RV2.1** |
  | `ET-(R104-PAD1)` | R104.1, **RV2.1** | R104.1, **RV2.3** |

  Schleifer RV2.2 = `F-ADJUST` in beiden. Elektrisch nur Drehsinn des Trimmers vertauscht. Die `.pos` (RV2 Rot −90°) und
  `docs/02_system_architecture.md` (R103.2–RV2.1, RV2.3–R104.1) entsprechen der **JLC-Variante**; die Baseline-Datei (PCBWay) weicht ab.
  RV2-Pad-Koordinaten unterscheiden sich entsprechend; alle anderen Pin-Koordinaten sind identisch.
- Sonst nur andere Satzreihenfolge (Vias von `NET-(J5-PIN_2)`, L1, C42, C1, R1, R2, C2, C3, H3).
- **Netz `VC`** ist in **beiden** Dateien vorhanden (C32.1, L1.2, TP1.1, U10.5, U11.1). Der Vermerk „`VC` (nur JLC-IPC)“ in
  `docs/02_system_architecture.md` §2 trifft nicht zu.

## Weitere Auffälligkeiten

- `C32` (4,7 µF, Netz `VC`) liegt laut `GPSDO V4_2-bottom.pos` auf der **Rückseite**, fehlt aber in der Bottom-Liste von
  `docs/03_verification_plan.md` §0 (muss ebenfalls nach oben wandern, R4.1).
- Die BOM-CSV ist doppelt gequotet (jede Zeile ist ein CSV-Feld, das eine CSV-Zeile enthält); `parse_bom` behandelt das.
  Zeile RV2 enthält ein Zusatzfeld `3224W-1-202E` (in `v4_2_parts.json` als `bom_extra`).
