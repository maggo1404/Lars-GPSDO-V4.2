/**
 * SMA-Buchse THT, senkrecht (BAT WIRELESS BWSMA-KE-Z001, LCSC C496549) – AP-24.
 *
 * Quelle Padgeometrie: EasyEDA-Footprint „SMA-TH_BWSMA-KE-Z001“ (pcbparts.dev jlc_get_pinout, footprint=true,
 * Quelle-Link https://item.szlcsc.com/508498.html), Stand 2026-12-05:
 *   Pad 1–4: Masse-Stifte auf dem 5,1-mm-Quadrat (±2,55 mm), Pad Ø 2,2 mm, Bohrung 1,5 mm
 *   Pad 5:   Mittelleiter (Signal) im Ursprung, Pad Ø 2,0 mm, Bohrung 1,35 mm
 * Footprint ist punktsymmetrisch → y-Spiegelung EasyEDA (y nach unten) ↔ tscircuit (y nach oben) ohne Wirkung.
 * Körper 6,35 × 6,35 mm (SMA-Standardflansch) als Silk/Courtyard.
 */
import { Fragment } from "react"

const GND_OFF = 2.55
const GND_PINS = [
  { pin: 1, x: -GND_OFF, y: -GND_OFF },
  { pin: 2, x: -GND_OFF, y: GND_OFF },
  { pin: 3, x: GND_OFF, y: GND_OFF },
  { pin: 4, x: GND_OFF, y: -GND_OFF },
]
const BODY = 6.35

export const SmaVerticalFootprint = () => (
  <footprint>
    {GND_PINS.map((p) => (
      <Fragment key={p.pin}>
        <platedhole portHints={[`pin${p.pin}`]} shape="circle" pcbX={p.x} pcbY={p.y}
          holeDiameter={1.5} outerDiameter={2.2} />
      </Fragment>
    ))}
    <platedhole portHints={["pin5"]} shape="circle" pcbX={0} pcbY={0} holeDiameter={1.35} outerDiameter={2.0} />
    <silkscreenrect pcbX={0} pcbY={0} width={BODY + 0.4} height={BODY + 0.4} />
    <courtyardrect pcbX={0} pcbY={0} width={BODY + 1} height={BODY + 1} />
  </footprint>
)
