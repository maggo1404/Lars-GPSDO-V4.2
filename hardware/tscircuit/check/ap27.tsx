/**
 * AP-27 Prüf-Einstieg (unabhängiger Prüfer, M2 Schaltplan V5): Gesamtboard wie index.tsx,
 * Variante per Prop (Default v5), routeRemaining={false} – reine Konnektivitätsprüfung ohne Autorouting.
 *   npx tsci build check/ap27.tsx --disable-parts-engine --ignore-errors
 *   npx tsci build check/ap27.tsx --disable-parts-engine --ignore-errors --inject-props '{"variant":"v42"}'
 * Board-Props identisch zu index.tsx (außer routeRemaining); Sheets werden unverändert eingebunden.
 */
import { BOARD_SIZE, type Variant } from "../lib/config"
import { PowerSheet } from "../sheets/power"
import { UsbPdSheet } from "../sheets/usbpd"
import { ControllerSheet } from "../sheets/controller"
import { DacSheet } from "../sheets/dac"
import { OcxoSheet } from "../sheets/ocxo"
import { HeaterSheet } from "../sheets/heater"
import { PanelIoSheet } from "../sheets/panel_io"

export default ({ variant = "v5" }: { variant?: Variant }) => {
  const { width, height } = BOARD_SIZE[variant]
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
      <PowerSheet variant={variant} />
      {variant === "v5" && <UsbPdSheet variant={variant} />}
      <ControllerSheet variant={variant} />
      <DacSheet variant={variant} />
      <OcxoSheet variant={variant} />
      <HeaterSheet variant={variant} />
      {variant === "v5" && <PanelIoSheet variant={variant} />}
    </board>
  )
}
