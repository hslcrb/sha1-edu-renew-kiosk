"""Extrude the school's supplied horizontal lockup in the campus coordinate system.

Usage: python3 hanbom_sign.py hanbomgo.svg sign.json
Dependencies: numpy, svgpathtools, shapely, mapbox-earcut.
The output is a dictionary of triangle arrays in glTF (+Y up) world metres.
"""
import argparse
import json
from pathlib import Path
from xml.etree import ElementTree

import mapbox_earcut
import numpy as np
from shapely import affinity
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient
from svgpathtools import Line, parse_path


def trace(contour):
    """Sample the curved SVG segments, preserving the endpoints of every line."""
    points = []
    for segment in contour:
        count = 1 if isinstance(segment, Line) else 12
        for i in range(count):
            p = segment.point(i / count)
            points.append((p.real, p.imag))
    return Polygon(points).simplify(.085, preserve_topology=True)


def read_logo(path):
    root = ElementTree.parse(path).getroot()
    if list(map(float, root.attrib['viewBox'].split())) != [0, 0, 1979, 539]:
        raise ValueError("Expected the original hanbomgo.svg lockup")
    crest, lettering = Polygon(), Polygon()
    # The SVG's compound paths mix Korean and English glyphs with the crest.
    # Select complete contours, including the small 1980 inside the shield.
    # The only <rect> in this artwork belongs to the omitted English line.
    for element in root.findall(".//{*}path"):
        for curve in parse_path(element.attrib["d"]).continuous_subpaths():
            if curve.start.real > 500 and curve.start.imag > 350:
                continue
            outline = trace(curve)
            if outline.bounds[2] < 500:
                crest = crest.symmetric_difference(outline)
            elif outline.bounds[3] < 350:
                lettering = lettering.symmetric_difference(outline)
            else:
                raise ValueError("Contour crosses the English baseline")
    return crest, lettering


def fit(shape, x0, y0, x1, y1):
    """Map vector coordinates to the measured bounds of the two original meshes."""
    left, top, right, bottom = shape.bounds
    sx = (x1 - x0) / (right - left)
    sy = (y1 - y0) / (bottom - top)
    return affinity.affine_transform(shape, [sx, 0, 0, -sy, x0 - left * sx, y1 + top * sy])


def polygons(shape):
    return [shape] if shape.geom_type == "Polygon" else shape.geoms


def triangles(path):
    crest, lettering = read_logo(path)
    crest = fit(crest, 25.05, 19.88, 26.29, 21.48)
    lettering = fit(lettering, 27.16412067, 20.13204068, 35.87588072, 21.36730015)
    shield = Polygon(max(polygons(crest), key=lambda p: p.area).exterior)
    result = {"HanbomInk": [], "HanbomIvory": [], "HanbomEdge": []}

    def surface(shape, z, material, back=None):
        for poly in polygons(shape):
            poly = orient(poly, sign=1.)
            rings = [np.asarray(r.coords)[:-1] for r in [poly.exterior, *poly.interiors]]
            ends = np.cumsum([len(r) for r in rings], dtype=np.uint32)
            xy = np.vstack(rings)
            indices = mapbox_earcut.triangulate_float64(xy, ends).reshape(-1, 3)
            front = np.column_stack((xy, np.full(len(xy), z)))
            if material:
                result[material].extend(front[indices].tolist())
            if back is None:
                continue
            rear = front.copy()
            rear[:, 2] = back
            walls = result["HanbomEdge"]
            walls.extend(rear[indices[:, ::-1]].tolist())
            start = 0
            for end in ends:
                for i in range(start, end):
                    j = start if i + 1 == end else i + 1
                    walls.extend([[front[i], rear[i], front[j]], [front[j], rear[i], rear[j]]])
                start = int(end)

    # Partition the front into touching ink and ivory surfaces so that no
    # coplanar backing bleeds through the thin blossom or the year.
    surface(crest, .534, "HanbomInk")
    surface(shield.difference(crest), .534, "HanbomIvory")
    surface(shield, .534, None, .35)
    surface(lettering, .527, "HanbomInk", .353)
    return {name: np.asarray(faces).round(7).tolist() for name, faces in result.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("logo", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    data = triangles(args.logo)
    args.output.write_text(json.dumps(data, separators=(",", ":")), encoding="utf8")
    print({key: len(value) for key, value in data.items()})
