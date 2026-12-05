"""
GPSDO V5 Gehäuse – Build: STEP/STL nach enclosure/out/, Vorschau-PNG nach enclosure/preview/.

    python enclosure/build.py            # alles
    python enclosure/build.py --no-preview

Ausgaben
    out/<teil>.step        Board-Koordinaten (Einbaulage, für Kollisionsprüfung AP-42/AP-51)
    out/<teil>.stl         Druckorientierung, auf z = 0 (direkt in den Slicer)
    out/assembly.step      alle Teile in Einbaulage
    preview/<teil>.png     Isometrie je Teil (Einbaulage)
    preview/assembly.png   Explosionsdarstellung
"""
from __future__ import annotations

import os
import sys
import argparse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import numpy as np  # noqa: E402
import cadquery as cq  # noqa: E402

import enclosure as E  # noqa: E402

OUT = os.path.join(HERE, "out")
PREV = os.path.join(HERE, "preview")

COLORS = {
    "unterteil": "#8fa3b8", "deckel": "#a9bccf", "frontplatte": "#d9a35f", "rueckplatte": "#d9a35f",
    "kammer_oben_aussen": "#c8655a", "kammer_oben_innen": "#e2b04a",
    "kammer_unten_aussen": "#c8655a", "kammer_unten_innen": "#e2b04a",
}
# Explosionsversatz für assembly.png (x, y, z)
EXPLODE = {
    "unterteil": (0, 0, 0), "deckel": (0, 0, 70), "frontplatte": (0, -60, 0), "rueckplatte": (0, 60, 0),
    "kammer_oben_aussen": (0, 0, 45), "kammer_oben_innen": (0, 0, 22),
    "kammer_unten_aussen": (0, 0, -45), "kammer_unten_innen": (0, 0, -22),
}
# Blickrichtung (elev, azim) je Teil; Panels von außen, Bodenschale von unten
VIEWS = {"frontplatte": (12, -90), "rueckplatte": (12, 90),
         "kammer_unten_aussen": (-35, -58), "kammer_unten_innen": (-35, -58)}


def tight_bbox(shape):
    from OCP.Bnd import Bnd_Box
    from OCP.BRepBndLib import BRepBndLib
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape.wrapped, b, False, False)
    x0, y0, z0, x1, y1, z1 = b.Get()
    return x1 - x0, y1 - y0, z1 - z0


def tess(shape: cq.Shape, tol=0.2):
    verts, tris = shape.tessellate(tol, 0.3)
    v = np.array([(p.x, p.y, p.z) for p in verts])
    t = np.array(tris, dtype=int)
    return v, t


def render(items, path, title, elev=28, azim=-58, size=(8, 6)):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection

    fig = plt.figure(figsize=size, dpi=90)
    ax = fig.add_subplot(111, projection="3d")
    light = np.array([0.4, -0.6, 0.7])
    light /= np.linalg.norm(light)
    allv = []
    for shape, color, offset in items:
        v, t = tess(shape)
        v = v + np.array(offset)
        tri = v[t]
        n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        shade = 0.45 + 0.55 * np.abs(n @ light)
        base = np.array(matplotlib.colors.to_rgb(color))
        fc = np.clip(base[None, :] * shade[:, None], 0, 1)
        pc = Poly3DCollection(tri, facecolors=fc, edgecolors="none", linewidths=0)
        ax.add_collection3d(pc)
        allv.append(v)
    allv = np.vstack(allv)
    mn, mx = allv.min(0), allv.max(0)
    ctr, rng = (mn + mx) / 2, (mx - mn).max() / 2
    ax.set_xlim(ctr[0] - rng, ctr[0] + rng)
    ax.set_ylim(ctr[1] - rng, ctr[1] + rng)
    ax.set_zlim(ctr[2] - rng, ctr[2] + rng)
    ax.set_box_aspect((1, 1, 1))
    ax.view_init(elev=elev, azim=azim)
    ax.set_axis_off()
    ax.set_title(title, fontsize=10)
    fig.tight_layout()
    fig.savefig(path, dpi=90)
    plt.close(fig)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-preview", action="store_true")
    args = ap.parse_args(argv)

    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREV, exist_ok=True)
    parts = E.build_all()

    asm = cq.Assembly(name="gpsdo_v5_gehaeuse")
    for name, shape in parts.items():
        if not shape.isValid():
            raise SystemExit(f"FEHLER: {name} ist kein gültiger Festkörper")
        cq.exporters.export(cq.Workplane().add(shape), os.path.join(OUT, f"{name}.step"))
        pshape = E.to_print(name, shape)
        cq.exporters.export(cq.Workplane().add(pshape), os.path.join(OUT, f"{name}.stl"),
                            tolerance=0.05, angularTolerance=0.1)
        asm.add(shape, name=name, color=cq.Color(COLORS[name]))
        bx, by, bz = tight_bbox(pshape)
        print(f"  {name:22s} Druck-BBox {bx:6.1f} × {by:6.1f} × {bz:6.1f} mm")
    asm.export(os.path.join(OUT, "assembly.step"))
    print(f"STEP/STL → {OUT}")

    if not args.no_preview:
        for name, shape in parts.items():
            view = VIEWS.get(name, (28, -58))
            render([(shape, COLORS[name], (0, 0, 0))], os.path.join(PREV, f"{name}.png"),
                   f"{name} (Einbaulage, Board-Koordinaten)", elev=view[0], azim=view[1])
        render([(s, COLORS[n], EXPLODE[n]) for n, s in parts.items()]
               + [(E.box(0, 0, 0, 185, 110, 1.6), "#3c7a3c", (0, 0, 0)),
                  (E.box(*E.P.ENVELOPES["mv89a"]), "#555555", (0, 0, 0))],
               os.path.join(PREV, "assembly.png"), "GPSDO V5 Gehäuse – Explosionsdarstellung",
               size=(10, 8))
        print(f"Vorschau → {PREV}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
