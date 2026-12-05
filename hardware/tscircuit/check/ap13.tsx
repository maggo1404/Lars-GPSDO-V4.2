/**
 * Prüf-Einstieg AP-13 (Sheet OCXO allein, Variante v42) – nur für Netzlisten-Diff/Checks, nicht Teil des Gesamtdesigns.
 *   npx tsci check netlist check/ap13.tsx && npx tsci check placement check/ap13.tsx
 *   npx tsci build check/ap13.tsx --disable-parts-engine
 * routeRemaining={false}: reine Konnektivitätsprüfung (Routing folgt in Phase D).
 */
import { BOARD_SIZE } from "../lib/config"
import { OcxoSheet } from "../sheets/ocxo"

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
      <OcxoSheet variant="v42" />
    </board>
  )
}
