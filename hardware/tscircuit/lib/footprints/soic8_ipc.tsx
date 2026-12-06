/**
 * SOIC-8 (3,9 mm Körper, Raster 1,27 mm) mit IPC-7351-Land-Pattern – AP-27 F-37 (Paket C-5).
 *
 * Der tscircuit-Standard „soic8“ (footprinter 0.0.451) setzt Pads 1,0 × 0,6 mm bei x = ±2,15 mm → Außenkante 2,65 mm,
 * die Anschlussspitzen eines SOIC-8 liegen bei ±2,9…3,1 mm (E = 5,8…6,2 mm) → kein Zehen-Meniskus.
 * Hier: IPC-7351B SOIC127P600X175-8N (Nominal): Pads 1,55 × 0,6 mm, Padmitte x = ±2,7 mm (Außenkante ±3,475 mm),
 * Raster 1,27 mm. Vergleich EasyEDA C469397 (AO4407C): 0,63 × 1,865 mm bei ±2,68 mm – gleiche Mitte.
 * Pinlage wie „soic8“ (geprüft in AP-27 Re-Test 4): Pin 1–4 links von oben nach unten, 5–8 rechts von unten nach oben
 * (gegen den Uhrzeigersinn, Draufsicht). Pin 1 mit Silk-Punkt markiert.
 * Netzneutral: nur Padgeometrie, gleiche Portnamen pin1…pin8. Verwendet in v5 für Q280, U5, U16 (v42 unverändert).
 */
import { Fragment } from "react"

const PITCH = 1.27
const PAD_X = 2.7
const PAD_L = 1.55
const PAD_W = 0.6

export const soic8PadPos = (pin: number) =>
  pin <= 4 ? { x: -PAD_X, y: (1.5 - (pin - 1)) * PITCH } : { x: PAD_X, y: (pin - 5 - 1.5) * PITCH }

export const Soic8IpcFootprint = () => (
  <footprint>
    {Array.from({ length: 8 }, (_, i) => i + 1).map((pin) => {
      const p = soic8PadPos(pin)
      return (
        <Fragment key={pin}>
          <smtpad portHints={[`pin${pin}`]} shape="rect" pcbX={p.x} pcbY={p.y} width={PAD_L} height={PAD_W} />
        </Fragment>
      )
    })}
    {/* Körperumriss 3,9 × 4,9 mm (nur oben/unten als Silk, zwischen den Padreihen) und Pin-1-Punkt */}
    <silkscreenline x1={-1.95} y1={2.55} x2={1.95} y2={2.55} strokeWidth={0.12} />
    <silkscreenline x1={-1.95} y1={-2.55} x2={1.95} y2={-2.55} strokeWidth={0.12} />
    <silkscreencircle pcbX={-PAD_X} pcbY={2.75 + 0.35} radius={0.2} />
    <courtyardrect pcbX={0} pcbY={0} width={2 * (PAD_X + PAD_L / 2) + 0.5} height={5.4} />
  </footprint>
)
