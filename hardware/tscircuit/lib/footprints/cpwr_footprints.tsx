/**
 * Eigene Footprints Paket C-PWR (AP-23, nur Variante v5).
 *
 * Quelle der Padgeometrie: EasyEDA-Footprints der gewählten LCSC-Teile, abgefragt über pcbparts.dev
 * (jlc_get_pinout(footprint=true), Stand 2026-12-05). EasyEDA zählt y nach UNTEN, tscircuit nach OBEN →
 * alle y-Werte hier gespiegelt (y_tsc = −y_easyeda). Datenblätter waren über den Proxy nicht abrufbar →
 * Geometrie vor der Bestellung gegen die Hersteller-Zeichnung prüfen (TBD-VERIFY, siehe Bericht C-PWR).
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
 *   pin7 = Schirm 13 (2 Langlöcher), pin8 = Schirm 14 (2 Langlöcher).
 * Lage im eigenen Rahmen: Pads hinten (+y), Steckeröffnung nach −y → insertionDirection "from_bottom".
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
  { port: "pin7", x: -4.3, y: 1.675, ow: 1.0, oh: 1.7, hh: 1.3 },
  { port: "pin8", x: 4.3, y: -2.525, ow: 0.8, oh: 1.5, hh: 1.1 },
  { port: "pin8", x: -4.3, y: -2.525, ow: 0.8, oh: 1.5, hh: 1.1 },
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
 * ESSOP-10 (4,9 × 3,9 mm, Raster 1,0 mm, Thermal-Pad) für CH224A, LCSC C42459160
 * (EasyEDA „ESSOP-10_L4.9-W3.9-P1.0-LS6.0-TL-EP“). Pin 1 unten links, 1–5 unten nach rechts, 6–10 oben nach links,
 * pin11 = Thermal-Pad (GND).
 */
export const Essop10Footprint = () => (
  <footprint>
    {[1, 2, 3, 4, 5].map((n) => (
      <Fragment key={`b${n}`}>
        <smtpad portHints={[`pin${n}`]} shape="rect" pcbX={-3 + n} pcbY={-3} width={0.6} height={1.5} />
      </Fragment>
    ))}
    {[6, 7, 8, 9, 10].map((n) => (
      <Fragment key={`t${n}`}>
        <smtpad portHints={[`pin${n}`]} shape="rect" pcbX={8 - n} pcbY={3} width={0.6} height={1.5} />
      </Fragment>
    ))}
    <smtpad portHints={["pin11"]} shape="rect" pcbX={0} pcbY={0} width={3.3} height={2.1} />
    <silkscreentext text="1" pcbX={-2.9} pcbY={-4.3} fontSize={0.8} />
  </footprint>
)

/**
 * QFN-10 2 × 2 mm (TI RPW) für TPS259470A, LCSC C3662799 (EasyEDA „VQFN-10_L2.0-W2.0-P0.45-TL“).
 * Eckpads im Original als Polygon (L-Form) – hier als 0,6 × 0,6-Rechteck angenähert (TBD-VERIFY gegen TI-Land-Pattern).
 * pin5 = IN, pin6 = OUT als Längspads 0,3 × 2,4 mm.
 */
const QFN10 = [
  { n: 1, x: -0.915, y: 0.9, w: 0.6, h: 0.6 },
  { n: 2, x: -0.905, y: 0.225, w: 0.6, h: 0.25 },
  { n: 3, x: -0.905, y: -0.225, w: 0.6, h: 0.25 },
  { n: 4, x: -0.905, y: -0.9, w: 0.6, h: 0.6 },
  { n: 5, x: -0.235, y: 0, w: 0.3, h: 2.4 },
  { n: 6, x: 0.265, y: 0, w: 0.3, h: 2.4 },
  { n: 7, x: 0.915, y: -0.9, w: 0.6, h: 0.6 },
  { n: 8, x: 0.905, y: -0.225, w: 0.6, h: 0.25 },
  { n: 9, x: 0.905, y: 0.225, w: 0.6, h: 0.25 },
  { n: 10, x: 0.915, y: 0.9, w: 0.6, h: 0.6 },
] as const
export const Qfn10Rpw2x2Footprint = () => (
  <footprint>
    {QFN10.map((p) => (
      <Fragment key={p.n}>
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
