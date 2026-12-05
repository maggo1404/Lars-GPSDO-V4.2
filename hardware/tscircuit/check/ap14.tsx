/**
 * AP-14 Prüf-Einstieg: nur Sheet HEATER, Variante v42, Board wie index.tsx.
 *   npx tsci build check/ap14.tsx --disable-parts-engine
 * routeRemaining={false}: reine Konnektivitätsprüfung (Routing folgt in Phase D).
 */
import { BOARD_SIZE } from "../lib/config"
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
      <HeaterSheet variant="v42" />
    </board>
  )
}
