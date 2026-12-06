/**
 * J6 – 2×6-Buchsenleiste 2,54 mm für das GNSS-Modul gnss.store ELT0068 „NEO-M8N InCase PIN“ (Paket C-5, O13).
 *
 * Quellen:
 *  [ELT]  docs/datasheets/Eltehs_ELT0068_NEO-M8N.pdf (1 Seite; Zeichnung Draufsicht + Belegungsbild, Foto).
 *         Draufsicht: Bestückseite mit NEO-Modul oben, 2×6-Lochreihe am linken Modulende, SMA rechts.
 *         Belegungsbild direkt darunter in derselben Lage, Zeilen von oben nach unten,
 *         „äußere Spalte (Platinenkante) | innere Spalte“:
 *           RX/SPI MOSI | +5V ; TX/SPI MISO | SCL/SPI CLK ; EXTINT1 | SDA/SPI CS ;
 *           USB D(+) | USB D(−) ; EXTINT0 | TIMEPULSE ; TIMEPULSE(2) | GND.
 *         Maße aus der Zeichnung (Pixelmaß, ±0,5 mm [M]): Modul 36 × 19 mm; äußere Lochspalte 2,0 mm, innere 4,5 mm
 *         von der linken Modulkante; Lochfeld in Querrichtung ≈ mittig (≈ 0,5 mm zur unteren Kante versetzt);
 *         SMA-Achse ≈ 0,7 mm über der Modulmitte, SMA-Gewinde endet ≈ 11,7 mm hinter der rechten Modulkante,
 *         Sechskant ≈ 3,5–4,3 mm hinter der Kante.
 *  [JLC]  Buchsenleiste XFCN PM254V-12-12-H85 (LCSC C541855, 2×6, 8,5 mm Isolierhöhe), EasyEDA-Footprint
 *         „HDR-TH_12P-P2.54-V-F-R2-C6-S2.54“ (pcbparts jlc_get_pinout): Pad 1,7 mm, Bohrung 1,1 mm, Pad 1 eckig;
 *         Pad n bei x = −6,35 + 2,54·⌊(n−1)/2⌋, ungerade Pins in der einen, gerade in der anderen Reihe.
 *
 * Einbaulage (Entscheidung C-5): Modul LIEGEND, Bauteilseite (NEO, SMA) oben, Stiftleiste des Moduls zeigt nach unten in
 * J6. Die Draufsicht [ELT] wird um 90° gegen den Uhrzeigersinn gedreht → SMA zeigt nach +y (Rückwand), äußere
 * Lochspalte liegt vorn (−y), Zeile 1 (RX/+5V) links (−x). J6 wird mit pcbRotation 0 gesetzt (lokal = Board).
 *
 * Pinnummern (IDC-Zählweise wie der JLC-Footprint): ungerade = vordere Reihe (äußere Modulspalte),
 * gerade = hintere Reihe (innere Modulspalte), Pin 1/2 links. Draufsicht auf die Platine, +y = hinten:
 *
 *            Rückwand (+y)          SMA ──► durch die Rückwand
 *      ┌────────────────────────── … Modul 19 × 36 mm liegt hier, Richtung +y ──────┐
 *      │  2 +5V   4 SCL   6 SDA   8 D−    10 TP    12 GND     ← hintere Reihe (y +1,27) │
 *      │  1 RX    3 TX    5 EXT1  7 D+     9 EXT0  11 TP2     ← vordere Reihe (y −1,27) │
 *      └── Modulvorderkante 3,3 mm vor der vorderen Reihe ────────────────────────────┘
 *        x: −6,35  −3,81  −1,27  +1,27  +3,81  +6,35   (Pin 1 = eckiges Pad, links vorn)
 *            Front (−y)
 *
 * SEL-Lötbrücke (AP-27 F-41, Beschriftung „SEL“ neben der Stiftleiste): wählt UART/I²C (DDC) oder SPI an denselben Stiften
 * (RX/MOSI, TX/MISO, SCL/CLK, SDA/CS). Diese Platine braucht UART (J7) + I²C (qErr, 0x42) → SEL auf UART/I²C prüfen (M2b).
 * Befestigung (C-6/F-44): SMA-Ende mit 2 × M2-Abstandsbolzen 11 mm an den Modul-Eckbohrungen, s. ELT0068_MOUNT_HOLES.
 *
 * Spiegelprobe vor dem ersten Stecken (Pflicht, Inbetriebnahme): Durchgang Modul-SMA-Gehäuse ↔ Modulstift an
 * Position „hinten rechts“ (= J6.12 GND). Bei gespiegelter Zeichnung läge GND vorn rechts (J6.11) oder hinten links (J6.2).
 */
import { Fragment } from "react"

const PITCH = 2.54
const HOLE = 1.1
const PAD = 1.7

/** Lokale Padposition (Footprint-Mitte = Ursprung, +y = hinten) */
export const elt0068PinPos = (pin: number) => ({
  x: -2.5 * PITCH + PITCH * Math.floor((pin - 1) / 2),
  y: pin % 2 === 1 ? -PITCH / 2 : PITCH / 2,
})

/** Modulumriss relativ zur J6-Mitte [ELT, M]: x −9,95…+9,05 (Lochfeld 0,45 mm zur Zeile-6-Seite versetzt; Prüfer-Pixelmessung AP-27 Re-Test 5: 0,74 mm und Breite 18,2 mm – Zeichnung nicht maßhaltig, ±0,5 mm), y −3,27…+32,73 */
const ELT0068_OUTLINE_X0 = -9.95
const ELT0068_OUTLINE_X1 = 9.05
const ELT0068_OUTLINE_Y1 = 32.73
export const ELT0068_OUTLINE = { x0: ELT0068_OUTLINE_X0, x1: ELT0068_OUTLINE_X1, y0: -3.27, y1: ELT0068_OUTLINE_Y1 }

/**
 * Befestigungslöcher des Moduls am SMA-Ende (AP-27 F-44, C-6) relativ zur J6-Mitte: zwei Eckbohrungen im Modul
 * (Foto Unterseite [ELT], in der Zeichnung nicht dargestellt), Mitte je ≈ 2,0 mm von der SMA-Kante und von der Längskante [M].
 * Abstandsbolzen M2 × 11 mm Innen/Innen (Modulunterseite = Platinenoberseite + 8,5 mm Buchse J6 + 2,5 mm Stiftleisten-
 * Kunststoff), rund Ø 4 oder SW 4; M2 × 4 von unten und oben. Platine: NPTH Ø 3,0 (Toleranz ±0,4 mm, Zeichnung ±0,5).
 * TBD-VERIFY: Lochlage/Ø am realen Modul messen.
 */
export const ELT0068_MOUNT_HOLES = [
  { x: ELT0068_OUTLINE_X0 + 2.0, y: ELT0068_OUTLINE_Y1 - 2.0 },
  { x: ELT0068_OUTLINE_X1 - 2.0, y: ELT0068_OUTLINE_Y1 - 2.0 },
] as const
export const ELT0068_MOUNT_HOLE_D = 3.0
export const ELT0068_STANDOFF_H = 11.0

export const Elt0068SocketFootprint = () => (
  <footprint>
    {Array.from({ length: 12 }, (_, i) => i + 1).map((pin) => {
      const p = elt0068PinPos(pin)
      return (
        <Fragment key={pin}>
          {pin === 1 ? (
            <platedhole portHints={["pin1"]} shape="circular_hole_with_rect_pad" pcbX={p.x} pcbY={p.y}
              holeDiameter={HOLE} rectPadWidth={PAD} rectPadHeight={PAD} />
          ) : (
            <platedhole portHints={[`pin${pin}`]} shape="circle" pcbX={p.x} pcbY={p.y}
              holeDiameter={HOLE} outerDiameter={PAD} />
          )}
        </Fragment>
      )
    })}
    {/* Buchsenleiste */}
    <silkscreenrect pcbX={0} pcbY={0} width={6 * PITCH + 0.3} height={2 * PITCH + 0.3} />
    <silkscreentext text="1" pcbX={-6.35} pcbY={-2.9} fontSize={0.9} />
    {/* Modulumriss (linke, vordere Kante; rechte Kante liegt an der Boardkante) und Richtung der SMA */}
    <silkscreenline x1={ELT0068_OUTLINE.x0} y1={ELT0068_OUTLINE.y0} x2={ELT0068_OUTLINE.x1} y2={ELT0068_OUTLINE.y0} strokeWidth={0.15} />
    <silkscreenline x1={ELT0068_OUTLINE.x0} y1={ELT0068_OUTLINE.y0} x2={ELT0068_OUTLINE.x0} y2={ELT0068_OUTLINE.y1} strokeWidth={0.15} />
    <silkscreentext text="ELT0068 NEO, SMA ^ hinten" pcbX={0} pcbY={4.2} fontSize={1} />
    <courtyardrect pcbX={0} pcbY={0} width={6 * PITCH + 0.6} height={2 * PITCH + 0.6} />
  </footprint>
)
