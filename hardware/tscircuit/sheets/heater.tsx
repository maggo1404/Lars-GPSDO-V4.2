/**
 * Sheet HEATER – LM45, OPA1641, 9× AO3400 + 54× 68 Ω 2512 (Unterseite)
 * Stub aus AP-04; Inhalt folgt in AP-14.
 *
 * Konventionen (docs/02_system_architecture.md, Abschnitt 4):
 *  - Ref-Designatoren V4.2 unverändert, neue Teile ab 200 (U201, J201, …).
 *  - Netze: globale Schienen über net.* (lib/config.ts), lokale Netze mit Block-Präfix.
 *  - Bauteile mit festem footprint="…" und pcbX/pcbY/pcbRotation/layer platzieren.
 */
import type { SheetProps } from "../lib/config"

export const HeaterSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="HEATER" pcbX={0} pcbY={0}>
    {/* AP-14: Bauteile für Variante ${variant} */}
  </group>
)
