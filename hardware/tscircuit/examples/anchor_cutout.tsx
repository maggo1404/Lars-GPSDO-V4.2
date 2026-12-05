/** Test: Boardursprung vorne links (boardAnchorAlignment) + Frässchlitz (cutout) + Pour-Keepout. */
export default () => (
  <board width="60mm" height="40mm" boardAnchorAlignment="bottom_left" boardAnchorPosition={{ x: 0, y: 0 }}>
    <resistor name="R1" resistance="1k" footprint="0805" pcbX={5} pcbY={5} />
    <resistor name="R2" resistance="1k" footprint="0805" pcbX={50} pcbY={30} />
    <trace from=".R1 > .pin2" to=".R2 > .pin1" />
    <cutout shape="rect" pcbX={30} pcbY={20} width={2} height={20} />
    {/* Keepout 1 mm um den Schlitz, damit der Autorouter Abstand hält */}
    <keepout shape="rect" pcbX={30} pcbY={20} width={4} height={22} />
    <copperpour layer="top" connectsTo="net.GND" />
    <trace from=".R1 > .pin1" to="net.GND" />
  </board>
)
