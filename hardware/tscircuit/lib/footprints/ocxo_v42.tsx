/**
 * Eigene Footprints Sheet OCXO, nur Variante v42 (AP-13, Rekonstruktions-Diff).
 * In v5 ersetzt der MV89A-Footprint (AP-20) U10/U11.
 *
 * Pad-Lagen U10/U11 exakt aus den IPC-356-Pinkoordinaten (hardware/reference/v4_2_netlist_jlc.json),
 * relativ zur Bauteilposition aus v4_2_parts.json und in das unrotierte Bauteil-KS zurückgedreht:
 *   lokal = R(−rot) · (Pin − Bauteil), Y nach oben (IPC/.pos-Vorzeichen = tscircuit).
 *   U10 OC5SC25:      Pos (152,502 | −110,592), rot 180°
 *   U11 NV47M1008:    Pos (129,189 | −123,519), rot  90°
 * Bohrung/Pad-Ø der OCXO-Pins sind aus der IPC nicht ablesbar → 1,0/1,8 mm angenommen (für Diff irrelevant).
 */
import { Fragment } from "react"

type PadDef = { pin: number; x: number; y: number }

const ThtPads = ({ pads, drill, pad }: { pads: PadDef[]; drill: number; pad: number }) => (
  <>
    {pads.map((p) => (
      <Fragment key={p.pin}>
        <platedhole portHints={[`pin${p.pin}`]} shape="circle" pcbX={p.x} pcbY={p.y}
          holeDiameter={drill} outerDiameter={pad} />
      </Fragment>
    ))}
  </>
)

/** U10 CTI OC5SC25: 1 Uref, 2 Us, 3 RF, 4 GND, 5 Uin (Raster 9,525/19,05 mm). */
export const OC5SC25_PADS: PadDef[] = [
  { pin: 1, x: 0, y: 0 },
  { pin: 2, x: 0, y: -19.05 },
  { pin: 3, x: 19.05, y: -19.05 },
  { pin: 4, x: 19.05, y: -9.525 },
  { pin: 5, x: 19.05, y: 0 },
]
export const Oc5sc25Footprint = () => (
  <footprint>
    <ThtPads pads={OC5SC25_PADS} drill={1.0} pad={1.8} />
    <silkscreentext text="OC5SC25" pcbX={9.525} pcbY={-9.525} fontSize={1} />
  </footprint>
)

/** U11 Bliley NV47M1008: 1 VC, 2 Vref, 3 VCC, 4 RF, 5 GND. */
export const NV47M1008_PADS: PadDef[] = [
  { pin: 1, x: 3.8088, y: -3.9349 },
  { pin: 2, x: 3.8342, y: -12.8453 },
  { pin: 3, x: 3.8342, y: -21.7353 },
  { pin: 4, x: 29.2342, y: -21.7353 },
  { pin: 5, x: 29.2342, y: -3.9553 },
]
export const Nv47m1008Footprint = () => (
  <footprint>
    <ThtPads pads={NV47M1008_PADS} drill={1.0} pad={1.8} />
    <silkscreentext text="NV47M1008" pcbX={16.5} pcbY={-12.8} fontSize={1} />
  </footprint>
)

/** FB5 L_1806_4516Metric_Pad1.45x1.90mm_HandSolder (Footprinter kennt 1806 nicht). Padabstand aus IPC 4,3992 mm. */
export const L1806HandFootprint = () => (
  <footprint>
    <smtpad portHints={["pin1"]} shape="rect" pcbX={-2.1996} pcbY={0} width={1.45} height={1.9} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={2.1996} pcbY={0} width={1.45} height={1.9} />
  </footprint>
)

/** TP1 TestPoint_Loop_D1.80mm_Drill1.0mm_Beaded. */
export const TestPointLoopFootprint = () => (
  <footprint>
    <platedhole portHints={["pin1"]} shape="circle" pcbX={0} pcbY={0} holeDiameter={1.0} outerDiameter={1.8} />
  </footprint>
)
