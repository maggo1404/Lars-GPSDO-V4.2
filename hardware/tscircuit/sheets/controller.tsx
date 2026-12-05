/**
 * Sheet CONTROLLER – Nano, 74HC390, 74HC4046, NEO, TIC, Temperatur
 * Stub aus AP-04; Inhalt folgt in AP-11.
 *
 * Konventionen (docs/02_system_architecture.md, Abschnitt 4):
 *  - Ref-Designatoren V4.2 unverändert, neue Teile ab 200 (U201, J201, …).
 *  - Netze: globale Schienen über net.* (lib/config.ts), lokale Netze mit Block-Präfix.
 *  - Bauteile mit festem footprint="…" und pcbX/pcbY/pcbRotation/layer platzieren.
 */
import type { SheetProps } from "../lib/config"

export const CONTROLLER_Sheet = ({ variant }: SheetProps) => (
  <group name="CONTROLLER">
    {/* AP-11: Bauteile für Variante ${variant} */}
  </group>
)
