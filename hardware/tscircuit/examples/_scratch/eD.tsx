export default () => (
  <board width="40mm" height="30mm">
    <group name="G1" pcbX={0} pcbY={0} />
    <group name="G2" pcbX={0} pcbY={0}><resistor name="R1" resistance="1k" footprint="0805" pcbX={-10} pcbY={5} /></group>
    <group name="G3" pcbX={0} pcbY={0}><resistor name="R2" resistance="1k" footprint="0805" pcbX={10} pcbY={-5} /></group>
    <group name="G4" pcbX={5} pcbY={0}><resistor name="R3" resistance="1k" footprint="0805" pcbX={0} pcbY={0} /></group>
    <group name="G5"><resistor name="R4" resistance="1k" footprint="0805" pcbX={-15} pcbY={-10} /></group>
  </board>
)
