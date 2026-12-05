/**
 * Minimalbeispiel für README-Behauptungen (AP-04). Baut mit:
 *   npx tsci build examples/features.tsx --disable-parts-engine
 * Koordinaten hier im tscircuit-Default (Ursprung Boardmitte, +Y oben), nicht wie im Projekt (vorne links).
 */
import { Fragment } from "react"
import { MV89A_PIN_ORDER, MV89A_PIN_POS, MV89A_PINS, MV89A_BODY, MV89A_DRILL, MV89A_PAD, MV89A_SLOT_EXTRA } from "../lib/mv89a_params"

// Eigener THT-Footprint, parametriert aus mv89a_params.ts (Langloch = pill-Bohrung)
const Mv89aFootprint = () => (
  <footprint>
    {MV89A_PIN_ORDER.map((k, i) => (
      <Fragment key={k}>
      {MV89A_SLOT_EXTRA > 0 ? (
        <platedhole portHints={[`pin${i + 1}`]} shape="pill" pcbX={MV89A_PIN_POS[k].x} pcbY={MV89A_PIN_POS[k].y}
          holeWidth={MV89A_DRILL + MV89A_SLOT_EXTRA} holeHeight={MV89A_DRILL}
          outerWidth={MV89A_PAD + MV89A_SLOT_EXTRA} outerHeight={MV89A_PAD} />
      ) : (
        <platedhole portHints={[`pin${i + 1}`]} shape="circle" pcbX={MV89A_PIN_POS[k].x} pcbY={MV89A_PIN_POS[k].y}
          holeDiameter={MV89A_DRILL} outerDiameter={MV89A_PAD} />
      )}
      <silkscreentext text={MV89A_PINS[k].label} pcbX={MV89A_PIN_POS[k].x} pcbY={MV89A_PIN_POS[k].y + 2.5} fontSize={1.2} />
      </Fragment>
    ))}
    <silkscreenrect pcbX={0} pcbY={0} width={MV89A_BODY.length} height={MV89A_BODY.width} />
  </footprint>
)

// Eigener SMD-Footprint: 2512 mit verlängerten Pads für Handlötung
const R2512Hand = () => (
  <footprint>
    <smtpad portHints={["pin1"]} shape="rect" pcbX={-3.4} pcbY={0} width={2.2} height={3.4} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={3.4} pcbY={0} width={2.2} height={3.4} />
    <silkscreenrect pcbX={0} pcbY={0} width={6.4} height={3.2} />
  </footprint>
)

export default () => (
  <board width="120mm" height="80mm" layers={2} fabricatorPreset="jlcpcb_economy" pcbStyle={{ viaHoleDiameter: "0.3mm", viaPadDiameter: "0.6mm" }} minTraceWidth="0.2mm">
    {/* Standard-Footprinter-Strings mit fester Position/Rotation */}
    <resistor name="R1" resistance="10k" footprint="0805" pcbX={-30} pcbY={15} />
    <resistor name="R80" resistance="0.1" footprint="2512" pcbX={-20} pcbY={15} pcbRotation={90} />
    <capacitor name="C34" capacitance="10uF" footprint="1206" pcbX={-10} pcbY={15} />
    <chip name="U5" footprint="soic8" pcbX={0} pcbY={15} pinLabels={{ pin1: "NC1", pin2: "IN_N", pin3: "IN_P", pin4: "VN", pin5: "NC5", pin6: "OUT", pin7: "VP", pin8: "NC8" }} />
    <chip name="U15" footprint="vssop8" pcbX={10} pcbY={15} />
    <chip name="U8" footprint="sot223" pcbX={20} pcbY={15} />
    <chip name="U7" footprint="to252" pcbX={30} pcbY={22} />
    <transistor name="Q1" type="mosfet" footprint="sot23" pcbX={-30} pcbY={5} />
    <chip name="U203" footprint="sot23_5" pcbX={-40} pcbY={0} />
    <chip name="A1" footprint="dip30_w15.24mm" pcbX={38} pcbY={-2} />

    {/* Unterseite: Standard- und eigener Footprint */}
    <resistor name="R1001" resistance="68" footprint="2512" pcbX={-30} pcbY={-15} layer="bottom" />
    <resistor name="R1002" resistance="68" footprint={<R2512Hand />} pcbX={-40} pcbY={-15} layer="bottom" pcbRotation={90} />

    {/* Eigener Footprint für den MV89A */}
    <chip name="U10" footprint={<Mv89aFootprint />} pcbX={0} pcbY={-12}
      pinLabels={{ pin1: "US", pin2: "GND", pin3: "RF", pin4: "UIN", pin5: "UREF" }} />

    {/* Befestigungsloch (unplattiert) und plattiertes Loch auf GND */}
    <hole pcbX={-55} pcbY={-36} diameter="3.2mm" />
    <platedhole name="H1" shape="circle" pcbX={55} pcbY={-36} holeDiameter="3.2mm" outerDiameter="6mm" connectsTo="net.GND" />

    {/* Manuelle Leiterbahn: feste Breite, Pfad mit Via auf die Unterseite */}
    {/* pcbPath-Punkte sind im lokalen Koordinatensystem des Anker-Bauteils (inkl. Rotation!),
        hier U10 bei (0,-12) ohne Rotation → lokal = global − (0,−12). */}
    <trace name="T_V12" from=".U10 > .US" to=".R80 > .pin1" pcbPathRelativeTo=".U10 > .US" thickness="1mm"
      pcbPath={[
        { x: -25, y: 20.3 },
        { x: -25, y: 20.3, via: true, fromLayer: "top", toLayer: "bottom" },
        { x: -25, y: 20.3 }, // Workaround: Wire-Punkt direkt nach Via, sonst ignoriert der Pour das Segment
        { x: -25, y: 22.5 },
        { x: -25, y: 22.5, via: true, fromLayer: "bottom", toLayer: "top" },
        { x: -25, y: 22.5 }, // Workaround (s. o.)
        { x: -20, y: 22.5 },
      ]} />
    {/* Autorouter-Netze */}
    <trace from=".R1 > .pin2" to=".U5 > .IN_N" />
    <trace from=".U5 > .OUT" to=".U15 > .pin1" />
    <trace from=".U10 > .GND" to="net.GND" />
    <trace from=".U10 > .RF" to=".A1 > .pin1" />
    <trace from=".R1001 > .pin1" to=".R1002 > .pin1" thickness="0.5mm" />
    <trace from=".C34 > .pin2" to="net.GND" />
    <trace from=".U5 > .VN" to="net.GND" />

    {/* GND-Pour auf beiden Lagen */}
    <copperpour layer="top" connectsTo="net.GND" />
    <copperpour layer="bottom" connectsTo="net.GND" />
  </board>
)
