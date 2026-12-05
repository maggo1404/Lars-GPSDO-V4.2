/**
 * Paket C-RF (AP-20/AP-22) Prüf-Einstieg: nur Sheets OCXO + DAC, Variante v5, routeRemaining={false}.
 *   npx tsci build check/c_rf_v5.tsx --disable-parts-engine --ignore-errors   → dist/check/c_rf_v5/circuit.json
 * Sheetübergreifende Netze (V12, V8, VCC_LOGIC, CLK10M, DAC_*, RF_SMA …) haben hier nur die Pins dieser Sheets.
 */
import { BOARD_SIZE } from "../lib/config"
import { DacSheet } from "../sheets/dac"
import { OcxoSheet } from "../sheets/ocxo"

export default () => {
  const { width, height } = BOARD_SIZE.v5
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
      <DacSheet variant="v5" />
      <OcxoSheet variant="v5" />
    </board>
  )
}
