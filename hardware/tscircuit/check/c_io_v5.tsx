/**
 * Phase C, Paket C-IO (AP-24) Prüf-Einstieg: Sheets CONTROLLER + PANEL_IO, Variante v5, Board wie index.tsx (v5).
 *   npx tsci build check/c_io_v5.tsx --disable-parts-engine --ignore-errors
 * routeRemaining={false}: reine Konnektivitäts-/Lageprüfung (Routing folgt in Phase D).
 * Sheetübergreifende Netze (V12_OK, HTR_INH, I12_SENSE, RF_SMA, LED_PWR_*, V8, CLK10M …) haben hier nur die
 * Pins dieser beiden Sheets; vollständig erst im Gesamtbuild index.tsx.
 */
import { BOARD_SIZE } from "../lib/config"
import { ControllerSheet } from "../sheets/controller"
import { PanelIoSheet } from "../sheets/panel_io"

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
      <ControllerSheet variant="v5" />
      <PanelIoSheet variant="v5" />
    </board>
  )
}
