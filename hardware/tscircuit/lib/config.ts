/**
 * Projektweite Konfiguration (AP-04).
 *
 * variant "v42" = 1:1-Rekonstruktion V4.2 (Meilenstein M1, Diff gegen IPC-356)
 * variant "v5"  = Zieldesign (docs/02_system_architecture.md)
 * Umschalten beim Bauen: npm run build:v42  (→ tsci build --inject-props '{"variant":"v42"}')
 */
export type Variant = "v42" | "v5"

export interface SheetProps {
  variant: Variant
}

/** Boardmaße in mm. v42: Edge_Cuts V4.2 [V4.2]; v5: N1 125 × 100 mm (ARCH 3e), Platzhalter bis AP-40. */
export const BOARD_SIZE: Record<Variant, { width: number; height: number }> = {
  v42: { width: 100.354, height: 80 },
  v5: { width: 125, height: 100 },
}

/**
 * Globale Schienen (ARCH 4, Netznamen-Konvention: [A-Z][A-Z0-9_]*).
 * Verwendung in Sheets: connections={{ pin1: net.V12 }} bzw. "net.V12".
 */
export const GLOBAL_NETS = ["GND", "V12", "V8", "VCC_LOGIC", "VCC_NEO", "V_REF", "VBUS"] as const
export type GlobalNet = (typeof GLOBAL_NETS)[number]
export const net = Object.fromEntries(GLOBAL_NETS.map((n) => [n, `net.${n}`])) as Record<GlobalNet, string>

/** Netzname gegen die Konvention prüfen (für eigene Tests/Lint). */
export const isValidNetName = (name: string) => /^[A-Z][A-Z0-9_]*$/.test(name)

/**
 * Umrechnung KiCad-.pos/IPC-356-Koordinaten V4.2 → tscircuit (nur Variante v42 sinnvoll).
 * V4.2 Edge_Cuts: X 59,5…159,854, Y 84,9…164,9 (KiCad, Y nach unten) [V4.2].
 * .pos-PosY und IPC-Y tragen bereits das umgekehrte Vorzeichen (Y nach oben), Mitte also (109,677 / −124,9).
 * tscircuit: Ursprung Boardmitte, +Y nach oben.
 * Rotation: beide CCW in Grad; Unterseiten-Rotation und Footprint-Nulllagen je Bauteil prüfen (RK10).
 */
export const V42_ORIGIN_POS = { x: 59.5 + 100.354 / 2, y: -(84.9 + 80 / 2) } as const
export const fromKicadPos = (x: number, y: number) => ({
  pcbX: Math.round((x - V42_ORIGIN_POS.x) * 1e4) / 1e4,
  pcbY: Math.round((y - V42_ORIGIN_POS.y) * 1e4) / 1e4,
})
