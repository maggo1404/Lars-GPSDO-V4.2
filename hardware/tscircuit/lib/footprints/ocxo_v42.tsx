/**
 * Eigene Footprints Sheet OCXO, nur Variante v42 (AP-13, Rekonstruktions-Diff).
 * In v5 ersetzt der MV89A-Footprint (AP-20) U10/U11.
 *
 * Kein Footprinter-String passt (unregelmäßiges 5-Pin-THT-Raster) → eigene Geometrie, ausschließlich aus der
 * IPC-356 (JLCPCB_production/netlist.ipc, Sätze 317, Einheit 0,0001 in):
 *  - Pad-Lagen exakt aus den Pinkoordinaten (hardware/reference/v4_2_netlist_jlc.json), relativ zur
 *    Bauteilposition aus v4_2_parts.json und in das unrotierte Bauteil-KS zurückgedreht:
 *    lokal = R(−rot) · (Pin − Bauteil), Y nach oben (IPC/.pos-Vorzeichen = tscircuit).
 *      U10 OC5SC25:   Pos (152,502 | −110,592), rot 180°
 *      U11 NV47M1008: Pos (129,189 | −123,519), rot  90°
 *  - Bohrung/Pad: U10 D0433 X0709 (Pin 1 X0709 Y0669 rechteckig) → 1,1 mm / Ø 1,8 mm, Pin 1 1,8 × 1,7 mm;
 *    U11 D0433 X0787 (Pin 1 X0787 Y0787 quadratisch) → 1,1 mm / Ø 2,0 mm, Pin 1 2,0 × 2,0 mm.
 *    Pin-1-Rechteck: Bauteilrotation 180° (U10) tauscht die Achsen nicht; U11 quadratisch.
 *  - FB5: KiCad L_1806_4516Metric_Pad1.45x1.90mm_HandSolder (Footprinter kennt 1806 nicht),
 *    Padabstand 4,3992 mm aus der IPC, Padmaß aus dem KiCad-Namen.
 */
import { Fragment } from "react"

type PadDef = { pin: number; x: number; y: number }

const ThtPads = ({ pads, drill, pad, pin1W, pin1H }: {
  pads: PadDef[]; drill: number; pad: number; pin1W: number; pin1H: number
}) => (
  <>
    {pads.map((p) => (
      <Fragment key={p.pin}>
        {p.pin === 1 ? (
          <platedhole portHints={["pin1"]} shape="circular_hole_with_rect_pad" pcbX={p.x} pcbY={p.y}
            holeDiameter={drill} rectPadWidth={pin1W} rectPadHeight={pin1H} />
        ) : (
          <platedhole portHints={[`pin${p.pin}`]} shape="circle" pcbX={p.x} pcbY={p.y}
            holeDiameter={drill} outerDiameter={pad} />
        )}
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
    <ThtPads pads={OC5SC25_PADS} drill={1.1} pad={1.8} pin1W={1.8} pin1H={1.7} />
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
    <ThtPads pads={NV47M1008_PADS} drill={1.1} pad={2.0} pin1W={2.0} pin1H={2.0} />
  </footprint>
)

/** FB5 L_1806_4516Metric_Pad1.45x1.90mm_HandSolder. */
export const L1806HandFootprint = () => (
  <footprint>
    <smtpad portHints={["pin1"]} shape="rect" pcbX={-2.1996} pcbY={0} width={1.45} height={1.9} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={2.1996} pcbY={0} width={1.45} height={1.9} />
  </footprint>
)
