# GPSDO V4.2 → V5 – tscircuit-Projekt (AP-04)

Versionen (gepinnt in `package.json`): **tscircuit 0.0.3313**, **@tscircuit/cli 0.1.2497** (`tsci`),
intern @tscircuit/core 0.0.2499, @tscircuit/footprinter 0.0.451, circuit-json-to-gerber 0.0.123.
Node ≥ 20 (getestet mit Node 22.23.5, npm 10.9.9). Stand 2026-12-06 (C-9).

```
index.tsx                 Top-Level: <board>, bindet je Sheet eine <group> ein, Variante v42|v5
sheets/*.tsx              power, usbpd, controller, dac, ocxo, heater, panel_io (Stubs aus AP-04)
lib/config.ts             Variant, Boardmaße, globale Netze, fromKicadPos() für V4.2-Koordinaten
lib/mv89a_params.ts       alle MV89A-Daten (Arch. Rev. B), jeder Wert mit [DS]/[Q-BT]/[A]/[M]/[ARCH]
lib/mechanics.ts          Gehäuse-Bohrungen/Schlitze auf der Platine (Spiegel von enclosure/params.py, C-8), Panel-Lagen (C-9)
lib/panel_io.json         gemeinsame Quelle Panel-Steckverbinder J202/J203/J260/J6 (+ Winkel-SMA-Maße), liest auch params.py
lib/footprints/           eigene Footprints (folgt in AP-10…AP-20)
examples/features.tsx     getestetes Minimalbeispiel: Footprints, Unterseite, MV89A, pcbPath, Vias, Pour
examples/anchor_cutout.tsx  getestet: Ursprung vorne links, Frässchlitz (cutout), keepout
scripts/circuit_to_netlist.mjs   Circuit-JSON → Netzliste im Schema von tools/ipc356_to_json.py
scripts/extract_fab.mjs   holt bom.csv / pick_and_place.csv aus dem Gerber-ZIP
```

## Bauen und exportieren

```bash
cd hardware/tscircuit
npm ci                       # bzw. npm install
npm run build                # v5  → dist/index/circuit.json   (= npx tsci build index.tsx --disable-parts-engine)
npm run build:v42            # V4.2-Rekonstruktion (--inject-props '{"variant":"v42"}'), gleiche Ausgabedatei
npm run typecheck            # tsc --noEmit
npm run export:gerbers       # dist/fab/gerbers.zip  (Gerber + Excellon + bom.csv + pick_and_place.csv)
npm run export:bom           # dist/fab/bom.csv
npm run export:pnp           # dist/fab/pick_and_place.csv
npm run export:netlist       # dist/netlist.json (Schema wie ipc356_to_json.py) + dist/netlist_readable.txt
npm run export:kicad         # dist/kicad/gpsdo.kicad_pcb (Footprints, Leiterbahnen, Vias, Zonen)
npm run export:dsn           # dist/gpsdo.dsn (Specctra, z. B. für Freerouting/KiCad)
npm run export:svg           # dist/pcb.svg
npm run export:all           # BOM, PnP, Netzliste, SVG
npm run build:examples       # baut examples/features.tsx und examples/anchor_cutout.tsx
```

Hinweise:
- Die `export:*`-Skripte lesen das **gebaute** `dist/index/circuit.json` (vorher `npm run build`), damit Export und
  Build dasselbe Routing haben. `tsci export` akzeptiert auch `.tsx`, evaluiert dann aber neu.
- `tsci export -o` interpretiert relative Pfade **relativ zur Eingabedatei** und legt keine Ordner an → Skripte nutzen
  `"$PWD/dist/…"` und `mkdir -p`.
- `tsci build` beendet sich mit Code 1, sobald DRC-/Routing-Fehler im Circuit-JSON stehen (Liste in
  `dist/<name>/errors.json`). `--ignore-errors` unterdrückt das.
- `--disable-parts-engine`: Die Teilesuche (JLC-Bestellnummern) braucht `jlcsearch.tscircuit.com`, das in dieser
  Umgebung gesperrt ist. LCSC-Nummern werden daher explizit gesetzt (siehe unten). Mit Parts-Engine läuft der Build
  trotzdem durch, gibt aber Warnungen aus.
- Netzliste aus dem Circuit-JSON: `node scripts/circuit_to_netlist.mjs dist/index/circuit.json -o out.json`
  (Schema `{source, format, summary, nets:{NAME:{name, kind, pin_count, pins:[{ref,pin,x_mm,y_mm,side,type}]}}, components}`
  wie `tools/ipc356_to_json.py`) oder `--simple` → `{ "nets": { "NAME": ["R1.1", …] } }`.
  Grundlage ist die logische Verbindung (source_trace/source_net), nicht das Kupfer. Koordinaten im tscircuit-System
  (Board-Koordinaten, hier Ursprung vorne links, +y hinten). Gegen IPC-356 also topologisch vergleichen. Unbenannte Netze heißen `Net-(REF-PadN)`.

## Koordinaten und Varianten

- Einheit mm, Rotation CCW in Grad. tscircuit-Default: Ursprung = Boardmitte, +Y oben.
- **Dieses Projekt** setzt `boardAnchorAlignment="bottom_left"` und `boardAnchorPosition={{x:0,y:0}}` (index.tsx). Damit gilt
  wie in der Architektur (3e): **Ursprung vorne links, +x rechts, +y nach hinten** (getestet: Bauteil bei `pcbX=5, pcbY=5`
  landet 5/5 mm von der Ecke, Gerber-Edge_Cuts 0…W/0…H, PnP-Koordinaten ebenso).
- Jede Sheet-Gruppe hat `pcbX={0} pcbY={0}`. Damit sind die `pcbX/pcbY` der Bauteile **absolute Boardkoordinaten**
  (eine Gruppe mit `pcbX={5}` verschiebt alle Kinder um 5 mm).
- V4.2-Positionen aus `GPSDO V4_2-top/bottom.pos` oder IPC-356: `fromKicadPos(PosX, PosY)` aus `lib/config.ts`
  liefert `{pcbX, pcbY}` (V4.2: Vorderkante PosY −164,9 → 0, linke Kante PosX 59,5 → 0).
- Boardmaße: v42 100,354 × 80 mm, v5 185 × 110 mm (Arch. Rev. B).

## Bauteile mit festem Footprint und Seite

```tsx
<resistor name="R80" resistance="0.1" footprint="2512" pcbX={-20} pcbY={15} pcbRotation={90} />
<capacitor name="C34" capacitance="10uF" footprint="1206" pcbX={-10} pcbY={15} />
<chip name="U5" footprint="soic8" pcbX={0} pcbY={15}
      pinLabels={{ pin2: "IN_N", pin3: "IN_P", pin4: "VN", pin6: "OUT", pin7: "VP" }} />
<transistor name="Q1" type="mosfet" footprint="sot23" pcbX={-30} pcbY={5} />
<resistor name="R1001" resistance="68" footprint="2512" pcbX={-30} pcbY={-15} layer="bottom" />
<resistor name="R1" resistance="10k" footprint="0805" supplierPartNumbers={{ jlcpcb: ["C17414"] }} />
```

- `layer="bottom"` funktioniert für Standard- und eigene Footprints. Die Pads werden gespiegelt, in BOM/PnP steht
  `bottom`, im KiCad-Export `B.Cu`.
- `supplierPartNumbers={{ jlcpcb: ["C…"] }}` erzeugt in `bom.csv` die Spalte `JLCPCB Part #`.
- Getestete Footprinter-Strings (`@tscircuit/footprinter` 0.0.451):
  `0805`, `1206`, `1210`, `2512`, `soic8`, `soic16`, `vssop8` (0,65 mm Raster), `msop8`, `tssop8`, `sot23`, `sot23_5` (= `sot25`),
  `sot223`, `sot363`, `to252`, `sma`, `smb`, `pinrow5`, `pinrow15_p2.54`, `dip30_w15.24mm` (Nano-Raster 15,24 mm).
  `soic8` nur noch in v42 (v5: `lib/footprints/soic8_ipc.tsx`).
  **Nicht vorhanden:** `sot353`/SC-70-5 (LVC1G), `essop10` (CH224K), Trimmer `3224w`, USB-C-Buchse (`usbcmidmount` ist eine
  andere Bauform), SMA-Buchse → eigener Footprint, `tsci import` oder KiCad-Konvertierung.
  Alle Namen: `node -e 'console.log(require("@tscircuit/footprinter").getFootprintNames().join(" "))'`.

## Eigene Footprints (z. B. MV89A)

Ein Footprint ist eine Funktion mit `<footprint>` und Pads (`portHints` = Pinnummer). Beispiel aus
`examples/features.tsx`, parametriert aus `lib/mv89a_params.ts` (5 PTH auf dem 40,6-mm-Quadrat, Pinlage fest nach N13 in
`MV89A_PIN_POS`; der frühere Drehsinn-Schalter entfällt seit C-7):

```tsx
import { Fragment } from "react"
const Mv89aFootprint = () => (
  <footprint>
    {MV89A_PIN_ORDER.map((k, i) => (
      <Fragment key={k}>
        <platedhole portHints={[`pin${i + 1}`]} shape="circle" pcbX={MV89A_PIN_POS[k].x} pcbY={MV89A_PIN_POS[k].y}
          holeDiameter={MV89A_DRILL} outerDiameter={MV89A_PAD} />
        <silkscreentext text={MV89A_PINS[k].label} pcbX={MV89A_PIN_POS[k].x} pcbY={MV89A_PIN_POS[k].y + 2.5} fontSize={1.2} />
      </Fragment>
    ))}
    <silkscreenrect pcbX={0} pcbY={0} width={MV89A_BODY.length} height={MV89A_BODY.width} />
  </footprint>
)
<chip name="U10" footprint={<Mv89aFootprint />} pcbX={0} pcbY={-12}
      pinLabels={{ pin1: "US", pin2: "GND", pin3: "RF", pin4: "UIN", pin5: "UREF" }} />
```

- Elemente: `<smtpad shape="rect" …>` (auch `noSolderPaste`, `solderMaskMargin`), `<platedhole shape="circle|oval|pill|…">`,
  `<hole>` (NPTH), `<silkscreenrect|line|path|text>`, `<courtyardrect>`.
- Pill-Bohrungen (Langloch, `shape="pill"`, im Beispiel bei `MV89A_SLOT_EXTRA > 0`) erscheinen in der Excellon-Datei als
  G85-Slots (geprüft).
- Bei `.map()` den `key` an ein `<Fragment>` hängen. Direkt an `<platedhole>`/`<silkscreentext>` meldet `tsc` einen Typfehler.
- **KiCad → tscircuit:** `npx tsci convert foo.kicad_mod -o lib/footprints/Foo.tsx` funktioniert offline (getestet; Y wird
  gespiegelt). Quelle z. B. KiCad-Bibliothek oder die Pcbparts-Funktion `cse_get_kicad`.
- **JLC/EasyEDA-Import** `npx tsci import C970725 --jlcpcb` braucht `jlcsearch.tscircuit.com`/`easyeda.com`. Beide sind in
  dieser Umgebung per Proxy gesperrt (403), also **nicht getestet**.
- Eigene Footprints haben in `bom.csv` eine leere Footprint-Spalte.

- **Datenblattstand eigene Footprints (C-PWR-3):** `cpwr_footprints.tsx` – ESSOP-10 (CH224A) und QFN-10 RPW (TPS25947,
  L-förmige Eckpads aus zwei `smtpad` mit demselben Port) sind nach `docs/datasheets/` korrigiert. USB-C-Buchse,
  SMD-Elko und das ESSOP-EPAD-Maß sind weiter TBD-VERIFY.

## GNSS-Modul (J6, O13 – geschlossen mit C-5)

Verwendet wird das gnss.store ELT0068 „NEO-M8N InCase PIN“ (NEO-M8N, 36 × 19 mm, SMA am Modul, 3,3-V-LDO, 5-V-Versorgung
4,5–5,5 V/< 45 mA, 0…+50 °C; Datenblatt `docs/datasheets/Eltehs_ELT0068_NEO-M8N.pdf`). In v5 ist J6 eine **2×6-Buchsenleiste**
(C541855) mit eigenem Footprint `lib/footprints/neo_elt0068.tsx` – dort stehen Pinnummern, ASCII-Skizze und Spiegelprobe.
Modul liegend, Bauteilseite oben, SMA zur Rückwand; J6-Mitte (175,9/73,9), Modul x 166,0–185,0 / y 70,6–106,6.

| J6 | Modul | Netz | | J6 | Modul | Netz |
|---|---|---|---|---|---|---|
| 1 | RX/SPI MOSI | `NEO_RX` (nur J7, 3,3 V) | | 2 | +5V | `VCC_NEO` |
| 3 | TX/SPI MISO | `NEO_TX` (J7) | | 4 | SCL/SPI CLK | `NEO_SCL` |
| 5 | EXTINT1 | offen | | 6 | SDA/SPI CS | `NEO_SDA` |
| 7 | USB D+ | offen | | 8 | USB D− | offen |
| 9 | EXTINT0 | offen | | 10 | TIMEPULSE | `PPS` |
| 11 | TIMEPULSE2 | offen | | 12 | GND | `GND` |

I²C (AP-27 F-11): Pegelwandler Q250/Q251 BSS138 (C7420339) zwischen `NEO_SDA/SCL` (3,3 V, R250/R251 10k nach `NEO_3V3` =
U250 XC6206P332MR-G (C5446) aus `VCC_NEO`, C251/C252 1 µF – C-6/AP-27 F-40; Nano-3V3 A1.17 wieder frei; vorher `NANO_3V3` =
Nano-Pin 3V3, A1.17) und `I2C_SDA/SCL` (5 V, Nano A4/A5, J205, R252/R253 4k7 nach `VCC_LOGIC`). J205 bleibt 5-V-Erweiterung.
v42 behält die 1×5-Buchse (Regression unverändert).

C-6 (AP-27 F-39/F-41/F-44): MV89A (U200) samt Halterlöchern (NPTH Ø 3,2 bei 103/60, 167/60), U14/R90/C46/C47, TP1 und der
Abschluss-/Squarer-Reihe um 5 mm nach −x (`MV89A_PLACEMENT_V5`, Mitte 135/60) → Spalt MV89A ↔ Modul 5,45 mm. Das Modul wird
am SMA-Ende mit 2 × M2-Abstandsbolzen 11 mm an seinen Eckbohrungen gehalten (`ELT0068_MOUNT_HOLES`, NPTH Ø 3,0 bei
167,95/104,63 und 182,95/104,63, Lage aus dem Foto, TBD-VERIFY); dafür J260 → x 175,45, D260 → (176,3/100,5) quer,
H4 → (181/87). SEL-Lötbrücke des Moduls muss auf UART/I²C stehen (M2b). `<hole>` ohne Ref erscheinen nicht in der Netzliste.

## MV89A-Pinlage (C-7, N13)

Pinlage vom Nutzer festgelegt (N13, `docs/review/mv89a_pinlage_freigabe.png`): Draufsicht Bestückseite, Rückkante (+y)
RF links / Uref Mitte / Uin rechts, Front (−y) GND links / Us rechts, Quadrat 40,6 mm zentriert. Absolut (Mitte 135/60):
RF (114,7/80,3), Uref (135/80,3), Uin (155,3/80,3), GND (114,7/39,7), Us (155,3/39,7). `MV89A_PIN_POS` ist eine feste
Tabelle (vorher `as_drawn`, jetzt 180° gedreht); Pinnummern pin1..pin5 = US, GND, RF, UIN, UREF unverändert, Netzliste bitgleich.
Nahbeschaltung vorläufig (Phase D): RF-Kette R91/R221/C221/U203/R222/C222/C223 hinten links, L1/C32/TP1 hinten rechts am Uin,
Teiler JP220/R103/RV2/R104 + R102 an der hinteren rechten Kammerecke (bleibt in Zone H), Us-Versorgung R80/FB5/FB220/C33/C34/
C220/TP220/TP221 und Q280 + R280/C280/C281/D281/R281 vorn rechts am Us-Pin. `MV89A_VERIFIED` bleibt false (Bodenauflage,
Gehäuse-GND, Gewicht, Stiftmaß).

## Mechanik, RF-Puffer, BOM (C-8, AP-27 F-46–F-52)

- `lib/mechanics.ts` spiegelt `enclosure/params.py`: Kammerklemmlöcher (NPTH Ø 3,4 bei (10,5/28,5), (89,5/28,5), (10,5/99,5),
  (89,5/99,5), `<keepout shape="circle">` r 3,7 beidseitig, heater.tsx), H4 (181,3/86,2), Schirmschlitze (`<cutout>` 1,4 × 5,4
  bei x 163,2 / y 70 und 84,5 + Keepout, controller.tsx). Abgleich: `python enclosure/check_enclosure.py` (G-5 „Bohrbild
  Platine“) liest seit C-9 nur `dist/index/circuit.json` (oder `GPSDO_CIRCUIT_JSON`) und verlangt, dass es jünger als alle
  Quellen (`index.tsx`, `check/ap27.tsx`, `sheets/`, `lib/`) ist → nach jeder Änderung `npm run build`.
- Ein `<keepout>` über Pads/Courtyards eines Bauteils meldet tscircuit als `pcb_placement_error` („Copper … overlaps a PCB keepout“,
  getestet an H4) und zählt dann zu den Platzierungsfehlern → Keepouts nur auf freien Flächen (Scheibenfreiraum an H4 nur
  nachgemessen, nicht als Keepout).
- SMA-Puffer U206 am MV89A-RF-Pin (ocxo.tsx, Streifen x 101,3–109,3 / y 64–81), `RF_SMA` als CPWG 50 Ω zum J202
  (Layout-Vorgabe Phase D, Korridor im Kommentar; C-9/F-56: 1,2/0,3 mm, Rechenweg Arch. 3e). D260 senkrecht rechts neben J260 (usbpd.tsx).
- BOM: `python3 -I tools/bom_check.py dist/index/circuit.json --csv ../../production/jlcpcb/parts_selection.csv --md ../../production/jlcpcb/parts_selection.md`
  (alle `supplierPartNumbers.jlcpcb` des Builds ↔ CSV, Typenzählung in der md).

## Front-SMA, Panel-Abgleich, BOM-Zählung (C-9, AP-27 F-53–F-58)

- **Winkel-SMA** J202/J203: `lib/footprints/panel_io_sma.tsx` `SmaRightAngleFootprint` (BWSMA-KWE-Z001, C496551; Pads nach
  EasyEDA, 4 × GND Ø 1,6/2,2 auf ±2,55, Signal Ø 1,3/2,0), Steckgesicht −y. Lage aus `lib/panel_io.json` über
  `PANEL_POS` (`lib/mechanics.ts`): J202 (165/4,2), J203 (149/4,2), J260 (175,45/105,5, 180°). JSON-Import funktioniert mit
  `tsci build` (getestet, `resolveJsonModule`). Körper/Gewinde [A] in `panel_io.json` → `params.py` (Hüllkörper, Senkung,
  Gewindeprüfung). Lage ändern = nur JSON ändern, dann `npm run build` + `python enclosure/build.py` + `check_enclosure.py`.
- **J260 (F-58):** vier Schirm-Langlöcher mit eigenen Ports pin7/pin9 (SH13A/B) und pin8/pin10 (SH14A/B), alle GND. Zwei Pads mit
  demselben `portHints` erzeugen in tscircuit ein netzloses `pinN_internal_1` (bleibt nur bei U8/U9 v42, F-06).
- **Layout-Vorgaben MV89A-Masse (F-55):** Tabelle in Arch. 3e und Kommentar in `sheets/ocxo.tsx`.
- **BOM (F-54):** `bom_check.py` zählt einen LCSC-Typ als JLC-bestückt, wenn eine CSV-Zeile `assembly = jlc` hat (68 = 39/13/16).

## SOIC-8 (AP-27 F-37)

`soic8` aus dem footprinter hat zu kurze Pads (1,0 × 0,6 mm bei ±2,15 mm). In v5 nutzen Q280, U5 und U16
`lib/footprints/soic8_ipc.tsx` (IPC-7351 SOIC127P600X175-8N: 1,55 × 0,6 mm bei ±2,7 mm, Pinlage wie `soic8`). v42 unverändert.

## Leiterbahnen manuell vorgeben

```tsx
<trace name="T_V12" from=".U10 > .US" to=".R80 > .pin1" pcbPathRelativeTo=".U10 > .US" thickness="1mm"
  pcbPath={[
    { x: -25, y: 20.3 },
    { x: -25, y: 20.3, via: true, fromLayer: "top", toLayer: "bottom" },
    { x: -25, y: 20.3 },               // Workaround: Wire-Punkt direkt nach jedem Via (s. Einschränkungen)
    { x: -25, y: 22.5 },
    { x: -25, y: 22.5, via: true, fromLayer: "bottom", toLayer: "top" },
    { x: -25, y: 22.5 },
    { x: -20, y: 22.5 },
  ]} />
<trace from=".R1001 > .pin1" to=".R1002 > .pin1" thickness="0.5mm" />   // autorouted, aber 0,5 mm breit
```

- `pcbPath`-Punkte gelten im **lokalen Koordinatensystem des Anker-Bauteils** (Startport bzw. `pcbPathRelativeTo`),
  **einschließlich dessen Rotation**, nicht in Boardkoordinaten. Am einfachsten verankert man an einem unrotierten Bauteil
  und rechnet `lokal = global − Bauteilposition`. Strings im Pfad (`".U5 > .pin3"`) sind globale Portpositionen.
- Vom letzten Pfadpunkt läuft die Bahn **gerade** zum Zielport. Der letzte Punkt muss also passend liegen.
- `thickness` gilt auch für autoroutete Bahnen. Netzweit geht `<net name="V12" nominalTraceWidth="1mm" />` (Prop vorhanden,
  nicht separat getestet).
- Vias: Board-Default `pcbStyle={{ viaHoleDiameter: "0.3mm", viaPadDiameter: "0.6mm" }}`. Ohne diese Angabe setzt tscircuit
  **0,2-mm-Bohrungen**, und die sind für JLC-2-Lagen-Standard zu klein.
- GND-Flächen: `<copperpour layer="top" connectsTo="net.GND" />` und das Gleiche mit `bottom`. Optionen: `clearance`, `padMargin`,
  `traceMargin`, `useThermalReliefs`, `crosshatch`, `outline`. Für Via-Stitching am Board `enableViaStitching`, `viaStitchPitch`
  (nicht getestet).
- Frässchlitze (Kammergrenze): `<cutout shape="rect|circle|polygon" …/>` landet in `Edge_Cuts.gbr` (getestet).
- Sperrflächen für den Autorouter: **`<keepout shape="rect" … layers={["top","bottom"]} />`** (getestet; Default nur `top`).
  `<pcbkeepout>` steht zwar in der Props-Doku, ist in core 0.0.2499 aber **nicht registriert** (Build-Abbruch).
- Weitere vorhandene Hilfen (nicht getestet): `<autoroutingphase>` mit `pcbTracePaths`/`region`, `pcbTeardrops`, `maxLength`,
  `<net minTraceClearance>`.

## Einschränkungen (getestet mit tscircuit 0.0.3313)

1. **Subcircuits routen nur intern.** Gleichnamige `net.X` in zwei `<group subcircuit>` werden zwar als ein Netz erkannt,
   aber nicht zwischen den Subcircuits geroutet (`pcb_port_not_connected_error`). Auch `exposeNets` hilft nicht.
   Explizite `<trace>` auf Board-Ebene zwischen Subcircuit-Ports funktionieren. → Sheets sind hier **einfache `<group>`**
   (kein `subcircuit`). Dann routet das Board alles gemeinsam (getestet).
2. **Mehrere leere `<group>` ohne `pcbX/pcbY`** lassen den Build abstürzen (`component.componentId`, Pack-Layout).
   Mit `pcbX={0} pcbY={0}` läuft er. Eine einzelne leere Gruppe geht auch ohne.
3. **Kupferfläche ignoriert Bahnsegmente nach einem Via in `pcbPath`.** Der Pour wurde über diese Segmente gelegt
   (Kurzschluss in den Gerbern, DRC meldet `accidental copper contact`). Workaround: direkt nach jedem Via-Punkt einen
   Wire-Punkt an derselben Koordinate einfügen (getestet: dann 0 Überlappungen). Bei autorouteten Bahnen trat das nicht auf.
4. **Kein Hersteller-DRC lokal.** `fabricatorPreset="jlcpcb_economy"` erzeugt nur einen `pcb_stackup`. Die Fabricator-DRC
   braucht eine Platform-Engine, die die CLI nicht mitliefert. Eingebaute DRC: Überlappung, Pad/Bahn-Abstand (Default
   0,1 mm), Board-Rand (0,2 mm), offene Verbindungen. Toleranzen sind über `minTraceToPadEdgeClearance`,
   `minViaHoleDiameter` usw. am Board einstellbar. JLC-Regeln deshalb zusätzlich per KiCad-DRC auf dem `kicad_pcb`-Export
   prüfen.
5. **Export-Formate:** Gerber (F/B Cu, Mask, Paste, Silk, Fab, Edge_Cuts), Excellon PTH + NPTH (Slots als G85),
   `bom.csv`, `pick_and_place.csv` (beide **nur im Gerber-ZIP**, kein eigenes `-f bom/pnp`), readable-netlist, kicad_pcb/
   kicad_sch/kicad_zip, specctra-dsn, STEP/GLB, SVG/PNG. **Kein** IPC-356-Export.
6. **Pick&Place:** Spalten `Designator,Mid X,Mid Y,Layer,Rotation`, Koordinaten im Board-Koordinatensystem (hier: Ursprung vorne links; ohne boardAnchor: Boardmitte). THT-Teile stehen
   mit drin. Die Rotation wird gegen JLC nur geprüft, wenn Lieferantendaten zum Pin-1-Ort vorliegen. Sonst kommt die
   Warnung „rotation … is unverified“. Unterseiten-Rotation und Nullage je Footprint deshalb vor der Bestellung in der
   JLC-Vorschau prüfen (RK10).
7. **Footprinter-Lücken:** SOT-353, ESSOP-10, 3224W, USB-C-Power-Buchse und SMA fehlen (siehe oben). `tsci import` ist
   hier offline.
8. **Autorouter:** Er läuft lokal (kein Netz nötig) und hält `thickness` ein. Auf dem kleinen Testboard lief er in < 5 s.
   Bei Platzierungsfehlern wird er übersprungen (`Autorouting was skipped because … placement errors`). An einer
   Board-Dichte wie V4.2/V5 ist er **nicht getestet**. Impedanzkontrolle (CPWG 50 Ω) und Guard-Ringe gibt es nicht
   automatisch; solche Bahnen sind manuell als `pcbPath` und Pour-Geometrie zu zeichnen.
9. Netznamen im `kicad_pcb`-Export: unbenannte Netze heißen dort nach der Trace (z. B. `.U10 > .US to .R80 > .pin1`).
   Für den Netzlisten-Diff deshalb `scripts/circuit_to_netlist.mjs` verwenden.
10. **Autorouter und Ausschnitte:** Der Router hält zu `<cutout>` nur ≈ 0,199 mm Abstand, die DRC verlangt 0,2 mm → Fehler.
    `minBoardEdgeClearance` am Board verschärft nur die Prüfung, nicht den Router. Abhilfe: `<keepout>` mit Rand um jeden
    Schlitz (getestet).
11. **Pour verbindet nur auf derselben Lage:** Ein SMD-Pad oben an einem Netz, das nur einen Bottom-Pour hat, wird nicht
    per Via angebunden (`pcb_port_not_connected_error`). Mit Top-Pour oder ≥ 2 Pins am Netz funktioniert es. GND-Vias an
    SMD-Pads ggf. manuell per `pcbPath` mit Via setzen (`<via connectsTo>` existiert, nicht getestet).
12. `<platedhole connectsTo="net.GND">` ohne Bauteil (z. B. Montageloch H1) erscheint nicht in der Netzliste des Skripts,
    da es keinen Ref-Designator hat. Für den IPC-Diff H1 als `<chip name="H1" footprint={…}>` anlegen.
