/**
 * AP-12 Einzelprüfung: nur Sheet DAC auf dem V4.2-Board (Variante v42), Board wie index.tsx.
 * Bauen: npx tsci build check/ap12.tsx --disable-parts-engine [--ignore-errors]
 */
import { BOARD_SIZE } from "../lib/config"
import { DacSheet } from "../sheets/dac"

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
    >
      <DacSheet variant="v42" />
    </board>
  )
}
