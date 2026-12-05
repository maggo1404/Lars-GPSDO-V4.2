/**
 * AP-10 Einstiegsdatei: nur Sheet POWER, Variante v42, Board wie index.tsx.
 * Bauen: npx tsci build check/ap10.tsx --disable-parts-engine   (→ dist/check/ap10/circuit.json)
 * routeRemaining={false}: reine Konnektivitätsprüfung (Routing folgt in Phase D).
 */
import { BOARD_SIZE } from "../lib/config"
import { PowerSheet } from "../sheets/power"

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
    </board>
  )
}
