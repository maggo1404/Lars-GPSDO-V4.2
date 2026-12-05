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

/**
 * Boardmaße in mm. v42: Edge_Cuts V4.2 [V4.2]; v5: 185 × 110 mm, 2 Lagen, 1,6 mm (ARCH Rev. B, 3e).
 * Koordinatensystem beider Varianten: Ursprung vorne links (Board-Ecke unten links in der Draufsicht),
 * +x nach rechts, +y nach hinten – umgesetzt mit boardAnchorAlignment="bottom_left" in index.tsx.
 */
export const BOARD_SIZE: Record<Variant, { width: number; height: number }> = {
  v42: { width: 100.354, height: 80 },
  v5: { width: 185, height: 110 },
}

/**
 * Globale Schienen (ARCH 4, Netznamen-Konvention: [A-Z][A-Z0-9_]*).
 * Verwendung in Sheets: connections={{ pin1: net.V12 }} bzw. "net.V12".
 */
export const GLOBAL_NETS = [
  "GND", "V12", "V8", "V8_ADJ", "VCC_LOGIC", "VCC_NEO", "V_REF", "VBUS",
  "V5_OCXO", "CLK10M", "F_ADJUST", "DAC_DIN", "DAC_SCLK", "DAC_SYNC", "PCB_TEMP",
  "V12_OK", "HTR_INH", "I12_SENSE", "PPS", "OCXO_REF5V", "EFC", "RF_TAP_BUF", "EFC_DIV_TOP",
  "RF_SMA", "LED_PWR_G_A", "LED_PWR_R_A", "LED_PWR_R_K", "LED_LOCK_A", "I2C_SDA", "I2C_SCL",
  "NANO_5V", // +5V-Pin des Nano (A1.27, V4.2 Einpin-Netz +5C) → Pull-up der Heizsperre (heater.tsx, C-PWR)
] as const
export type GlobalNet = (typeof GLOBAL_NETS)[number]
export const net = Object.fromEntries(GLOBAL_NETS.map((n) => [n, `net.${n}`])) as Record<GlobalNet, string>

/** Netzname gegen die Konvention prüfen (für eigene Tests/Lint). */
export const isValidNetName = (name: string) => /^[A-Z][A-Z0-9_]*$/.test(name)

/**
 * Umrechnung KiCad-.pos/IPC-356-Koordinaten V4.2 → tscircuit-Boardkoordinaten (Ursprung vorne links).
 * V4.2 Edge_Cuts: X 59,5…159,854, Y 84,9…164,9 (KiCad, Y nach unten) [V4.2].
 * .pos-PosY und IPC-Y tragen bereits das umgekehrte Vorzeichen (Y nach oben); die Vorderkante (KiCad Y 164,9)
 * liegt also bei PosY −164,9 → pcbY 0.
 * Rotation: beide CCW in Grad. UNTERSEITE (layer="bottom"): tscircuit vertauscht Pin 1/2 gegenüber KiCad →
 * pcbRotation = .pos-Rotation + 180° (empirisch in AP-10 und AP-13 nachgemessen), siehe botRot().
 * Dioden: tscircuit-<diode> hat pin1 = Anode, KiCad/IPC Pad 1 = Kathode → als <chip> mit pinLabels K/A abbilden.
 */
export const V42_ORIGIN_POS = { x: 59.5, y: -164.9 } as const
export const fromKicadPos = (x: number, y: number) => ({
  pcbX: Math.round((x - V42_ORIGIN_POS.x) * 1e4) / 1e4,
  pcbY: Math.round((y - V42_ORIGIN_POS.y) * 1e4) / 1e4,
})

/** Unterseiten-Rotation: KiCad-.pos-Rotation → tscircuit pcbRotation (siehe Kommentar oben). */
export const botRot = (posRot: number) => (((posRot + 180) % 360) + 360) % 360
