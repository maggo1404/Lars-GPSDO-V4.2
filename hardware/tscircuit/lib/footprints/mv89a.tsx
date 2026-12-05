/**
 * Footprint MORION MV89A (AP-20, Variante v5) – 5 THT-Stifte, Gehäuse 51 × 51 mm.
 *
 * Alle Maße aus lib/mv89a_params.ts (einzige Quelle):
 *  - Pinquadrat 40,6 mm, Stift Ø 1 mm [DS]; Bohrung 1,3 mm, Pad 2,3 mm [ARCH 3a].
 *  - Pinlage/Drehsinn über MV89A_ORIENTATION ("as_drawn" | "mirrored") – BLOCKER O2, TBD-VERIFY am Bauteil.
 *  - Uref-Lage (Kantenmitte Uin–RF) nur geschätzt [A]/[M].
 *  - Courtyard und Silkscreen-Umriss 51 × 51 mm, zentriert (Ursprung = Gehäusemitte, Front = −y).
 *  - Optionales Langloch (MV89A_SLOT_EXTRA > 0) → pill-Bohrung (G85-Slot in Excellon, s. README).
 * Pinnummern: pin1..pin5 = MV89A_PIN_ORDER (US, GND, RF, UIN, UREF) [A] frei gewählt, Datenblatt nummeriert nicht.
 * Pin 1 (Us) hat ein quadratisches Pad als Markierung.
 */
import { Fragment } from "react"
import {
  MV89A_DRILL,
  MV89A_OUTLINE,
  MV89A_PAD,
  MV89A_PIN_ORDER,
  MV89A_PINS,
  MV89A_SLOT_EXTRA,
  mv89aPinPos,
  MV89A_ORIENTATION,
  type Mv89aOrientation,
} from "../mv89a_params"

/** pinLabels für <chip> passend zu MV89A_PIN_ORDER. */
export const MV89A_PIN_LABELS = Object.fromEntries(
  MV89A_PIN_ORDER.map((k, i) => [`pin${i + 1}`, k]),
) as { pin1: "US"; pin2: "GND"; pin3: "RF"; pin4: "UIN"; pin5: "UREF" }

export const Mv89aFootprint = ({ orientation = MV89A_ORIENTATION }: { orientation?: Mv89aOrientation }) => {
  const pos = mv89aPinPos(orientation)
  return (
    <footprint>
      {MV89A_PIN_ORDER.map((k, i) => {
        const p = pos[k]
        const port = [`pin${i + 1}`]
        // Textlage: Pins der Frontreihe (y < 0) Beschriftung nach innen (+y), hintere Reihe nach innen (−y)
        const ty = p.y < 0 ? p.y + 2.6 : p.y - 2.6
        return (
          <Fragment key={k}>
            {MV89A_SLOT_EXTRA > 0 ? (
              <platedhole portHints={port} shape="pill" pcbX={p.x} pcbY={p.y}
                holeWidth={MV89A_DRILL + MV89A_SLOT_EXTRA} holeHeight={MV89A_DRILL}
                outerWidth={MV89A_PAD + MV89A_SLOT_EXTRA} outerHeight={MV89A_PAD} />
            ) : i === 0 ? (
              <platedhole portHints={port} shape="circular_hole_with_rect_pad" pcbX={p.x} pcbY={p.y}
                holeDiameter={MV89A_DRILL} rectPadWidth={MV89A_PAD} rectPadHeight={MV89A_PAD} />
            ) : (
              <platedhole portHints={port} shape="circle" pcbX={p.x} pcbY={p.y}
                holeDiameter={MV89A_DRILL} outerDiameter={MV89A_PAD} />
            )}
            <silkscreentext text={MV89A_PINS[k].label} pcbX={p.x} pcbY={ty} fontSize={1.2} />
          </Fragment>
        )
      })}
      <silkscreenrect pcbX={0} pcbY={0} width={MV89A_OUTLINE.width} height={MV89A_OUTLINE.height} />
      <silkscreentext text="MV89A" pcbX={0} pcbY={0} fontSize={2} />
      <courtyardrect pcbX={0} pcbY={0} width={MV89A_OUTLINE.width} height={MV89A_OUTLINE.height} />
    </footprint>
  )
}
