/**
 * SOT-223-3 mit Lasche an Pin 2 (KiCad „SOT-223-3_TabPin2“, V4.2: U8/U9 AMS1117-5.0) – AP-10.
 * Padmaße vom tscircuit-Footprinter "sot223" übernommen; dort ist die Lasche ein eigener Pin 4.
 * Hier tragen Pad 2 und Lasche beide portHints pin2 → 3 Pins wie in der Original-IPC (U8.2/U9.2).
 * Lage wie KiCad (Nulllage): Pins 1…3 links (x −3,15) von oben nach unten, Lasche rechts.
 */
export const PowerSot223TabPin2 = () => (
  <footprint>
    <smtpad portHints={["pin1"]} shape="rect" pcbX={-3.15} pcbY={2.3} width={2} height={1.5} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={-3.15} pcbY={0} width={2} height={1.5} />
    <smtpad portHints={["pin3"]} shape="rect" pcbX={-3.15} pcbY={-2.3} width={2} height={1.5} />
    <smtpad portHints={["pin2"]} shape="rect" pcbX={3.15} pcbY={0} width={2} height={3.8} />
    <silkscreentext text="1" pcbX={-4.6} pcbY={2.3} fontSize={0.8} />
  </footprint>
)
