/**
 * AP-11 Prüf-Einstieg: nur Sheet CONTROLLER, Variante v42, Board wie index.tsx.
 * Bauen: npx tsci build check/ap11.tsx --disable-parts-engine
 * routeRemaining={false}: reine Konnektivitätsprüfung (Routing folgt in Phase D).
 */
import { BOARD_SIZE } from "../lib/config"
import { ControllerSheet } from "../sheets/controller"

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
      <ControllerSheet variant="v42" />
    </board>
  )
}
