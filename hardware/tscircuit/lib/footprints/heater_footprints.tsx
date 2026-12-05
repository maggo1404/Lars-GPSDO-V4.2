/**
 * Eigene Footprints für das Sheet HEATER (AP-14).
 * Maße nach den KiCad-Footprints der V4.2 (Namen aus v4_2_parts.json).
 */

/** KiCad „TestPoint_Loop_D1.80mm_Drill1.0mm_Beaded“: eine Durchkontaktierung, Bohrung 1,0 mm, Pad Ø 1,8 mm. */
export const TestPointLoopFootprint = () => (
  <footprint>
    <platedhole portHints={["pin1"]} shape="circle" pcbX={0} pcbY={0} holeDiameter={1.0} outerDiameter={1.8} />
  </footprint>
)

/** KiCad „MountingHole_3.2mm_M3_DIN965_Pad_TopBottom“: M3, Bohrung 3,2 mm durchkontaktiert, Ring Ø 5,6 mm oben/unten. */
export const MountingHoleM3Footprint = () => (
  <footprint>
    <platedhole portHints={["pin1"]} shape="circle" pcbX={0} pcbY={0} holeDiameter={3.2} outerDiameter={5.6} />
  </footprint>
)
