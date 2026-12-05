/**
 * GPSDO V4.2 → V5 – Top-Level (AP-04).
 *
 * Bauen:  npm run build        (v5, Circuit-JSON nach dist/index/circuit.json)
 *         npm run build:v42    (Rekonstruktion V4.2)
 *
 * Jedes Sheet ist eine eigene <group> (KEIN subcircuit): tscircuit routet Netze nur innerhalb
 * eines Subcircuits; gleichnamige net.* in verschiedenen Subcircuits blieben ungeroutet
 * (getestet, siehe README „Einschränkungen“).
 */
import { BOARD_SIZE, type Variant } from "./lib/config"
import { PowerSheet } from "./sheets/power"
import { UsbPdSheet } from "./sheets/usbpd"
import { ControllerSheet } from "./sheets/controller"
import { DacSheet } from "./sheets/dac"
import { OcxoSheet } from "./sheets/ocxo"
import { HeaterSheet } from "./sheets/heater"
import { PanelIoSheet } from "./sheets/panel_io"

export default ({ variant = "v5" }: { variant?: Variant }) => {
  const { width, height } = BOARD_SIZE[variant]
  return (
    <board
      width={`${width}mm`}
      height={`${height}mm`}
      // Ursprung vorne links, +y nach hinten (ARCH 3e); Bauteil-pcbX/pcbY sind damit Boardkoordinaten
      boardAnchorAlignment="bottom_left"
      boardAnchorPosition={{ x: 0, y: 0 }}
      layers={2}
      thickness="1.6mm"
      // JLC 2-Lagen: Via 0,3/0,6 mm statt tscircuit-Default 0,2-mm-Bohrung (s. README)
      pcbStyle={{ viaHoleDiameter: "0.3mm", viaPadDiameter: "0.6mm" }}
      minTraceWidth="0.15mm"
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
