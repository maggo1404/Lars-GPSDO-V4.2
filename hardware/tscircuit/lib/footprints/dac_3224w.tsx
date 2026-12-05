/**
 * Footprint Bourns 3224W (SMD-Trimmer, Einstellschraube oben) für RV2 – AP-12.
 *
 * Padlage aus der JLC-IPC (hardware/reference/v4_2_netlist_jlc.json, massgeblich; PCBWay-IPC hat RV2.1/RV2.3
 * vertauscht). Rückgerechnet aus RV2 @ (83,3374 / −133,1214), Rot −90° (.pos) und den IPC-Padkoordinaten:
 *   pin1 lokal (+1,2497 / +1,4503), pin3 (−1,2497 / +1,4503), pin2 = Schleifer (0 / −1,4503)
 * (lokal: Footprint-Nulllage, mm, +y oben). Mit pcbRotation={-90} ergeben sich exakt die IPC-Padorte.
 * Padgrösse 1,3 × 2,0 mm: nicht aus der IPC (die enthält keine Padmasse), Annahme nach KiCad-Footprint
 * „Potentiometer_Bourns_3224W_Vertical“ – vor Fertigung gegen Bourns-Datenblatt prüfen.
 * Bestückungsdruck = einfacher Rahmen um die Pads (kein Gehäusemass).
 */
export const DAC_3224W_PIN_POS = {
  pin1: { x: 1.2497, y: 1.4503 },
  pin2: { x: 0, y: -1.4503 },
  pin3: { x: -1.2497, y: 1.4503 },
} as const

export const Dac3224wFootprint = () => (
  <footprint>
    <smtpad portHints={["pin1"]} shape="rect" pcbX={DAC_3224W_PIN_POS.pin1.x} pcbY={DAC_3224W_PIN_POS.pin1.y} width={1.3} height={2.0} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={DAC_3224W_PIN_POS.pin2.x} pcbY={DAC_3224W_PIN_POS.pin2.y} width={1.3} height={2.0} />
    <smtpad portHints={["pin3"]} shape="rect" pcbX={DAC_3224W_PIN_POS.pin3.x} pcbY={DAC_3224W_PIN_POS.pin3.y} width={1.3} height={2.0} />
    <silkscreenrect pcbX={0} pcbY={0} width={4.6} height={5.6} />
    <silkscreentext text="1" pcbX={2.4} pcbY={2.8} fontSize={0.8} />
  </footprint>
)
