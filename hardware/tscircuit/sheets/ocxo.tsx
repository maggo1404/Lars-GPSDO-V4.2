/**
 * Sheet OCXO – v42: OC5SC25-Platzhalter (nur für Rekonstruktions-Diff); v5: MV89A (lib/mv89a_params.ts)
 * Stub aus AP-04; Inhalt folgt in AP-13 (v42) bzw. AP-20/AP-21 (v5).
 *
 * Konventionen (docs/02_system_architecture.md, Abschnitt 4):
 *  - Ref-Designatoren V4.2 unverändert, neue Teile ab 200 (U201, J201, …).
 *  - Netze: globale Schienen über net.* (lib/config.ts), lokale Netze mit Block-Präfix.
 *  - Bauteile mit festem footprint="…" und pcbX/pcbY/pcbRotation/layer platzieren.
 */
import type { SheetProps } from "../lib/config"

export const OcxoSheet = ({ variant }: SheetProps) => (
  // pcbX/pcbY = 0: Kinder-Koordinaten sind absolute Boardkoordinaten (mm, Ursprung vorne links, +y nach hinten).
  // Ohne Position stürzt tscircuit bei mehreren leeren Gruppen ab (Pack-Layout-Bug, s. README).
  <group name="OCXO" pcbX={0} pcbY={0}>
    {/* AP-13/AP-20: Bauteile für Variante ${variant} */}
  </group>
)
