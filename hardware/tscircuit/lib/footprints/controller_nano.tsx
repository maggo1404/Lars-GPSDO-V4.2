/**
 * Arduino Nano v3.x, gesteckt auf 2 × 15-pol. Buchsenleiste (Raster 2,54 mm, Reihenabstand 15,24 mm) – AP-11.
 *
 * Pinnummern wie KiCad-Footprint Arduino_Nano / Original-IPC (A1.1…A1.30): Pin 1…15 links von oben nach unten,
 * Pin 16…30 rechts von unten nach oben (DIP-Zählweise). Bohrung 1,0 mm, Pad 1,6 mm (IPC-356: D0394, X/Y 0630) [V4.2].
 * Eigener Footprint statt "dip30_w15.24mm": dessen Courtyard umfasst den ganzen Modulkörper, V4.2 setzt aber SMD-Teile
 * (R1, R84, R85) zwischen die Buchsenleisten unter das gesteckte Modul. Courtyard hier nur um die beiden Leisten.
 */
import { Fragment } from "react"

const PITCH = 2.54
const ROW_X = 15.24 / 2
const N = 15
const HOLE = 1.0
const PAD = 1.6

/** Lokale Padposition (Footprint-Mitte = Ursprung, +y oben) */
export const nanoPinPos = (pin: number) => {
  if (pin <= N) return { x: -ROW_X, y: ((N - 1) / 2 - (pin - 1)) * PITCH }
  return { x: ROW_X, y: (pin - N - 1 - (N - 1) / 2) * PITCH }
}

export const NanoSocketFootprint = () => (
  <footprint>
    {Array.from({ length: 2 * N }, (_, i) => i + 1).map((pin) => {
      const p = nanoPinPos(pin)
      return (
        <Fragment key={pin}>
          <platedhole portHints={[`pin${pin}`]} shape="circle" pcbX={p.x} pcbY={p.y}
            holeDiameter={HOLE} outerDiameter={PAD} />
        </Fragment>
      )
    })}
    {/* Pin-1-Markierung */}
    <silkscreentext text="1" pcbX={-ROW_X - 2} pcbY={nanoPinPos(1).y} fontSize={1} />
    <silkscreenrect pcbX={-ROW_X} pcbY={0} width={PITCH} height={N * PITCH} />
    <silkscreenrect pcbX={ROW_X} pcbY={0} width={PITCH} height={N * PITCH} />
    <courtyardrect pcbX={-ROW_X} pcbY={0} width={PITCH + 0.5} height={N * PITCH + 0.5} />
    <courtyardrect pcbX={ROW_X} pcbY={0} width={PITCH + 0.5} height={N * PITCH + 0.5} />
  </footprint>
)
