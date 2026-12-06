/**
 * SMA-Buchse THT, WINKEL (Right Angle) für die Frontkante – BAT WIRELESS BWSMA-KWE-Z001, LCSC C496551 (C-9, AP-27 F-53).
 * Ersetzt die senkrechte BWSMA-KE-Z001 (C496549, bis C-8): deren Steckgesicht zeigte nach oben, das Gehäuse führt die
 * Buchse aber waagerecht durch die Frontplatte.
 *
 * Padgeometrie [EasyEDA] „SMA-TH_BWSMA-KWE-Z001“ (pcbparts.dev jlc_get_pinout, footprint=true, Quelle-Link
 * https://item.szlcsc.com/508500.html), Stand 2026-12-06:
 *   Pad 1–4: Masse-Stifte auf dem 5,1-mm-Quadrat (±2,55 mm), Pad Ø 2,2 mm, Bohrung 1,6 mm
 *   Pad 5:   Mittelleiter (Signal) im Ursprung, Pad Ø 2,0 mm, Bohrung 1,3 mm
 * Footprint punktsymmetrisch → y-Spiegelung EasyEDA ↔ tscircuit ohne Wirkung. Pinnummern wie C496549 (1–4 GND, 5 SIG).
 *
 * Körper/Gewinde [A] (Herstellerzeichnung über den Proxy nicht abrufbar, TBD-VERIFY am Muster): 6,35-mm-Würfel mittig
 * über dem Stiftquadrat, Steckgesicht in −y (Nulllage), Achse ≈ 3,2 mm über der Bestückseite, Gewinde 1/4"-36 8 mm ab
 * Körperfront. Werte zentral in lib/panel_io.json (`sma_ra`), daraus auch Gehäuse-Hüllkörper und Gewindeprüfung.
 *
 * Einbau (lib/panel_io.json): Stiftmitte y 4,2 → vordere Pads 0,55 mm von der Platinenkante, Körperfront y ≈ 1,0,
 * Gewinde bis y ≈ −7,0 durch die Frontplatte (y −2 … −5, außen Senkung Ø 13 × 1,4 für Scheibe + Mutter, params.py).
 * Courtyard nur auf der Platine (Körper + Pads); das Gewinde ragt über die Platinenkante.
 */
import { Fragment } from "react"
import { SMA_RA } from "../mechanics"

const H = SMA_RA.pin_half
const GND_PINS = [
  { pin: 1, x: -H, y: H },
  { pin: 2, x: -H, y: -H },
  { pin: 3, x: H, y: -H },
  { pin: 4, x: H, y: H },
]
const B = SMA_RA.body
const PAD_EXT = H + SMA_RA.gnd_pad / 2 // 3,65 mm: Padaußenkante

export const SmaRightAngleFootprint = () => (
  <footprint>
    {GND_PINS.map((p) => (
      <Fragment key={p.pin}>
        <platedhole portHints={[`pin${p.pin}`]} shape="circle" pcbX={p.x} pcbY={p.y}
          holeDiameter={SMA_RA.gnd_hole} outerDiameter={SMA_RA.gnd_pad} />
      </Fragment>
    ))}
    <platedhole portHints={["pin5"]} shape="circle" pcbX={0} pcbY={0}
      holeDiameter={SMA_RA.sig_hole} outerDiameter={SMA_RA.sig_pad} />
    {/* Körperumriss; Steckgesicht (−y) als Doppellinie markiert */}
    <silkscreenrect pcbX={0} pcbY={0} width={B + 0.4} height={B + 0.4} />
    <silkscreenline x1={-B / 2 - 0.2} y1={-B / 2 - 0.6} x2={B / 2 + 0.2} y2={-B / 2 - 0.6} strokeWidth={0.15} />
    <courtyardrect pcbX={0} pcbY={0} width={2 * PAD_EXT + 0.5} height={2 * PAD_EXT + 0.5} />
  </footprint>
)
