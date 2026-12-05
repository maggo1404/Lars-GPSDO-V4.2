/**
 * Sheet DAC – DAC8531, REF5040, EFC-Teiler
 * Stub aus AP-04; Inhalt folgt in AP-12.
 *
 * Konventionen (docs/02_system_architecture.md, Abschnitt 4):
 *  - Ref-Designatoren V4.2 unverändert, neue Teile ab 200 (U201, J201, …).
 *  - Netze: globale Schienen über net.* (lib/config.ts), lokale Netze mit Block-Präfix.
 *  - Bauteile mit festem footprint="…" und pcbX/pcbY/pcbRotation/layer platzieren.
 */
import type { SheetProps } from "../lib/config"

export const DAC_Sheet = ({ variant }: SheetProps) => (
  <group name="DAC">
    {/* AP-12: Bauteile für Variante ${variant} */}
  </group>
)
