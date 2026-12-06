/**
 * Eigene Footprints Paket C-PWR (AP-23, nur Variante v5).
 *
 * Quelle der Padgeometrie: ursprünglich EasyEDA-Footprints der LCSC-Teile (pcbparts.dev jlc_get_pinout(footprint=true),
 * Stand 2026-12-05; EasyEDA zählt y nach UNTEN, tscircuit nach OBEN → y gespiegelt). Seit Paket C-PWR-3 sind ESSOP-10
 * (CH224A) und QFN-10 RPW (TPS25947) gegen die Herstellerdatenblätter korrigiert:
 *   [CH224] docs/datasheets/WCH_CH224_datasheet_V2.0.pdf §9.1, [TPS] docs/datasheets/TI_TPS25947_datasheet.pdf S. 72/73
 *   (RPW0010A Package Outline / Example Board Layout, 4225183/A).
 * USB-C-Buchse und SMD-Elko: weiterhin ohne Herstellerzeichnung (TBD-VERIFY).
 *
 * Footprinter-Lücken (README „Einschränkungen“ 7): ESSOP-10, QFN-10 2×2 mit Längspads, USB-C-6P, SMD-Elko.
 * `<connector standard="usb_c" />` erzeugt in tscircuit 0.0.3313 weder Pads noch Ports (getestet) und passt
 * ohnehin nicht zur 6-Pin-Power-Buchse C30167331 → eigener Footprint.
 */
import { Fragment } from "react"

/**
 * USB-C-Buchse 6P, nur Power: SHOU HAN TYPE-C 6P WTL10.0 108, LCSC C30167331
 * (EasyEDA „USB-C-SMD_YPE-C-6PWTL-10-0108“).
 * Portnummern hier (EasyEDA-Name in Klammern):
 *   pin1 = A5 CC1, pin2 = B5 CC2, pin3 = A9 VBUS, pin4 = B9 VBUS, pin5 = A12 GND, pin6 = B12 GND,
 *   pin7/pin9 = Schirm 13 (Langloch rechts/links), pin8/pin10 = Schirm 14 (Langloch rechts/links).
 *   C-9 (AP-27 F-58, wie F-06): Vorher trugen je zwei Langlöcher denselben portHint pin7 bzw. pin8 – tscircuit legt das
 *   zweite Pad dann als `pin7_internal_1`/`pin8_internal_1` OHNE Netz an (DRC/Router binden es nicht an). Jetzt hat jedes
 *   Schirmpad einen eigenen Port; das Sheet legt alle vier auf GND.
 * Lage im eigenen Rahmen: Pads hinten (+y), Steckeröffnung nach −y → insertionDirection "from_bottom".
 * pcbparts.dev jlc_get_part (2026-12-06): SHOU HAN, 6P, SMD rechtwinklig, 20 V / 3 A, −30…+80 °C, 35 k Lager, extended.
 * Kein Herstellerdatenblatt im Repo → Padgeometrie weiter TBD-VERIFY (EasyEDA-Stand).
 */
const USBC_SMD = [
  { port: "pin1", x: 0.55 },
  { port: "pin2", x: -0.55 },
  { port: "pin3", x: -1.65 },
  { port: "pin4", x: 1.65 },
  { port: "pin5", x: -2.75 },
  { port: "pin6", x: 2.75 },
] as const
const USBC_SHELL = [
  { port: "pin7", x: 4.3, y: 1.675, ow: 1.0, oh: 1.7, hh: 1.3 },
  { port: "pin9", x: -4.3, y: 1.675, ow: 1.0, oh: 1.7, hh: 1.3 },
  { port: "pin8", x: 4.3, y: -2.525, ow: 0.8, oh: 1.5, hh: 1.1 },
  { port: "pin10", x: -4.3, y: -2.525, ow: 0.8, oh: 1.5, hh: 1.1 },
] as const
export const UsbC6pFootprint = () => (
  <footprint insertionDirection="from_bottom">
    {USBC_SMD.map((p) => (
      <Fragment key={p.port}>
        <smtpad portHints={[p.port]} shape="rect" pcbX={p.x} pcbY={2.525} width={0.8} height={1.18} />
      </Fragment>
    ))}
    {USBC_SHELL.map((h, i) => (
      <Fragment key={`sh${i}`}>
        <platedhole portHints={[h.port]} shape="pill" pcbX={h.x} pcbY={h.y}
          holeWidth={0.55} holeHeight={h.hh} outerWidth={h.ow} outerHeight={h.oh} />
      </Fragment>
    ))}
    <silkscreenrect pcbX={0} pcbY={-0.6} width={8.94} height={7.3} />
  </footprint>
)

/**
 * ESSOP-10 für CH224A, LCSC C42459160. Maße [CH224] §9.1: Körper 5,0 × 3,9 mm, Spannweite über Pins 6,0 mm,
 * Raster 1,00 mm, Pinbreite 0,43 mm, Fußlänge 0,5 mm, Toleranz ±0,2 mm (Raster nominal). Ein Land Pattern gibt WCH
 * nicht an → IPC-7351-nah abgeleitet: Fuß liegt bei |y| 2,5…3,0 mm → Pad 0,6 × 1,4 mm, |y| 2,1…3,5 mm (Mitte ±2,8;
 * Ferse +0,4, Spitze +0,5 mm). Bisher (EasyEDA) Mitte ±3,0 / Länge 1,5 – Pad stand 0,75 mm über die Pinspitze hinaus.
 * Pinfolge (Draufsicht, gegen den Uhrzeigersinn, [CH224] §3): Pin 1 unten links, 1–5 unten nach rechts,
 * 6–10 oben nach links; pin11 = EPAD (Pin 0, GND).
 * EPAD: in [CH224] §9.1 nur gestrichelt, ohne Maß (Abschätzung aus der Zeichnung ≈ 3,1 × 2,0 mm) → EasyEDA-Wert
 * 3,3 × 2,1 mm beibehalten (TBD-VERIFY: Maß am Bauteil/bei WCH erfragen; Abstand EPAD–Signalpad 1,05 mm).
 */
export const Essop10Footprint = () => (
  <footprint>
    {[1, 2, 3, 4, 5].map((n) => (
      <Fragment key={`b${n}`}>
        <smtpad portHints={[`pin${n}`]} shape="rect" pcbX={-3 + n} pcbY={-2.8} width={0.6} height={1.4} />
      </Fragment>
    ))}
    {[6, 7, 8, 9, 10].map((n) => (
      <Fragment key={`t${n}`}>
        <smtpad portHints={[`pin${n}`]} shape="rect" pcbX={8 - n} pcbY={2.8} width={0.6} height={1.4} />
      </Fragment>
    ))}
    <smtpad portHints={["pin11"]} shape="rect" pcbX={0} pcbY={0} width={3.3} height={2.1} />
    <silkscreentext text="1" pcbX={-2.9} pcbY={-4.1} fontSize={0.8} />
  </footprint>
)

/**
 * QFN-10 2 × 2 mm, TI RPW0010A (VQFN-HR) für TPS259470A, LCSC C3662799. Geometrie = [TPS] S. 73 „Example Board Layout“
 * (Draufsicht, alle Werte Referenzmaße, Mitte = Gehäusemitte):
 *   pin5 IN / pin6 OUT: Längspads 0,3 × 2,4 mm bei x = ∓0,25 mm (2X (0,3), 2X (0,25), 2X (2,4)).
 *   pin2/3 (links) und pin8/9 (rechts): 0,6 × 0,25 mm, Mitte x = ±0,9 (1,8/2), y = ±0,225.
 *   Eckpads 1/4/7/10: L-Form aus zwei Rechtecken – waagerecht 0,6 × 0,3 mm, Mitte (±0,9; ±0,70) (0,225 + 0,475),
 *   senkrecht 0,25 × 0,65 mm, Mitte (±0,725; ±0,875) (1,45/2; Oberkante ±1,2). Beide Teile tragen denselben Port.
 *   Lötstopp: NSMD bevorzugt, 0,05 mm Rand.
 * Pin 1 oben links, 1–4 links nach unten, 5/6 Mitte, 7–10 rechts nach oben ([TPS] Abb. 5-1).
 * Bisher (EasyEDA): Eckpads als 0,6 × 0,6-Quadrat bei (±0,915; ±0,9), Längspads bei −0,235/+0,265 (0,015 mm versetzt).
 */
const QFN10_RECTS: { n: number; x: number; y: number; w: number; h: number }[] = [
  { n: 2, x: -0.9, y: 0.225, w: 0.6, h: 0.25 },
  { n: 3, x: -0.9, y: -0.225, w: 0.6, h: 0.25 },
  { n: 5, x: -0.25, y: 0, w: 0.3, h: 2.4 },
  { n: 6, x: 0.25, y: 0, w: 0.3, h: 2.4 },
  { n: 8, x: 0.9, y: -0.225, w: 0.6, h: 0.25 },
  { n: 9, x: 0.9, y: 0.225, w: 0.6, h: 0.25 },
]
const QFN10_CORNERS = [
  { n: 1, sx: -1, sy: 1 },
  { n: 4, sx: -1, sy: -1 },
  { n: 7, sx: 1, sy: -1 },
  { n: 10, sx: 1, sy: 1 },
]
for (const c of QFN10_CORNERS) {
  QFN10_RECTS.push({ n: c.n, x: 0.9 * c.sx, y: 0.7 * c.sy, w: 0.6, h: 0.3 })
  QFN10_RECTS.push({ n: c.n, x: 0.725 * c.sx, y: 0.875 * c.sy, w: 0.25, h: 0.65 })
}
export const Qfn10Rpw2x2Footprint = () => (
  <footprint>
    {QFN10_RECTS.map((p, i) => (
      <Fragment key={`q${i}`}>
        <smtpad portHints={[`pin${p.n}`]} shape="rect" pcbX={p.x} pcbY={p.y} width={p.w} height={p.h} />
      </Fragment>
    ))}
    <silkscreentext text="1" pcbX={-1.6} pcbY={1.4} fontSize={0.6} />
  </footprint>
)

/**
 * SMD-Elko Ø 6,3 mm (Höhe 7,7 mm), KNSCHA RVE/RV, LCSC C2836437 (100 µF/35 V) und C7471878 (330 µF/25 V)
 * (EasyEDA „CAP-SMD_BD6.3-L6.6-W6.6-LS7.6“, Padbreite 1,7 bzw. 1,2 mm). pin1 = Pluspol (TBD-VERIFY: EasyEDA-Pad 1).
 */
export const ElkoSmdD63Footprint = ({ padWidth = 1.7 }: { padWidth?: number }) => (
  <footprint>
    <smtpad portHints={["pin1"]} shape="rect" pcbX={-2.67} pcbY={0} width={3.5} height={padWidth} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={2.67} pcbY={0} width={3.5} height={padWidth} />
    <silkscreenrect pcbX={0} pcbY={0} width={6.6} height={6.6} />
    <silkscreentext text="+" pcbX={-4.9} pcbY={1.5} fontSize={1} />
  </footprint>
)
