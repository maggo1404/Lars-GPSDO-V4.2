/**
 * C-PWR (Phase C) Regressions-Einstieg: Gesamtboard Variante v42, routeRemaining={false}.
 *   npx tsci build check/cpwr_v42.tsx --disable-parts-engine --ignore-errors
 * Netzliste: node scripts/circuit_to_netlist.mjs dist/check/cpwr_v42/circuit.json -o …
 */
import { BOARD_SIZE } from "../lib/config"
import { PowerSheet } from "../sheets/power"
import { ControllerSheet } from "../sheets/controller"
import { DacSheet } from "../sheets/dac"
import { OcxoSheet } from "../sheets/ocxo"
import { HeaterSheet } from "../sheets/heater"

export default () => {
  const { width, height } = BOARD_SIZE.v42
  return (
    <board
      width={`${width}mm`}
      height={`${height}mm`}
      boardAnchorAlignment="bottom_left"
      boardAnchorPosition={{ x: 0, y: 0 }}
      layers={2}
      thickness="1.6mm"
      pcbStyle={{ viaHoleDiameter: "0.3mm", viaPadDiameter: "0.6mm" }}
      minTraceWidth="0.15mm"
      routeRemaining={false}
    >
      <PowerSheet variant="v42" />
      <ControllerSheet variant="v42" />
      <DacSheet variant="v42" />
      <OcxoSheet variant="v42" />
      <HeaterSheet variant="v42" />
    </board>
  )
}
