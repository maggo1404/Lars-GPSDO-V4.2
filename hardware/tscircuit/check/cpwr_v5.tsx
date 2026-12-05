/**
 * C-PWR (Phase C, AP-23 + N9 + Heizsperre) Prüf-Einstieg: Variante v5, nur die Sheets des Pakets
 * (POWER, USBPD, HEATER), routeRemaining={false}. Board-Props wie index.tsx.
 *   npx tsci build check/cpwr_v5.tsx --disable-parts-engine --ignore-errors
 *   npx tsci check netlist check/cpwr_v5.tsx · npx tsci check schematic-placement check/cpwr_v5.tsx
 * Sheet-übergreifende Netze (V12_OK, I12_SENSE, HTR_INH, NANO_5V, LED_PWR_*, V8, VCC_*) enden hier offen;
 * ihre Gegenstellen liegen in controller.tsx / panel_io.tsx / dac.tsx / ocxo.tsx.
 */
import { BOARD_SIZE } from "../lib/config"
import { PowerSheet } from "../sheets/power"
import { UsbPdSheet } from "../sheets/usbpd"
import { HeaterSheet } from "../sheets/heater"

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
      <PowerSheet variant="v5" />
      <UsbPdSheet variant="v5" />
      <HeaterSheet variant="v5" />
    </board>
  )
}
