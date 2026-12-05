/**
 * Sheet POWER – V12 → V8 → VCC_LOGIC/VCC_NEO (U7, U8, U9)
 * Stub aus AP-04; Inhalt folgt in AP-10.
 *
 * Konventionen (docs/02_system_architecture.md, Abschnitt 4):
 *  - Ref-Designatoren V4.2 unverändert, neue Teile ab 200 (U201, J201, …).
 *  - Netze: globale Schienen über net.* (lib/config.ts), lokale Netze mit Block-Präfix.
 *  - Bauteile mit festem footprint="…" und pcbX/pcbY/pcbRotation/layer platzieren.
 */
import type { SheetProps } from "../lib/config"

export const PowerSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="POWER" pcbX={0} pcbY={0}>
    {/* AP-10: Bauteile für Variante ${variant} */}
  </group>
)
