"""Prepare the Blender campus from hslcrb/thehanbom for the New Year's night shot.

Fetch the *binary* public/campus.glb from the revision below, then run
    python3 scripts/blender/hanbom.py path/to/public/campus.glb
from the repository root. Dependencies are listed in hanbom_sign.py.
Reuse the Blender export directly, replacing the front sign with the school
artwork while preserving its original placement, dimensions and extrusion.
Coordinates are metres in glTF convention (+Y up, school field towards +Z).
"""
import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
from hanbom_sign import triangles as logo_triangles

COMMIT = "353b7679811dfee6699b493932501705386cb3a6"
SOURCE = f"https://github.com/hslcrb/thehanbom/blob/{COMMIT}/public/campus.glb"
DIGEST = "0377d31f86d4c3b084ee1f393ee7acf8180435a011fc9eef5a4c5f7da140106d"
TARGET = Path("site/assets/winter/hanbom.glb")
LOGO = Path("assets/brand/hanbomgo.svg")
# Linear values of the supplied #a62052 ink, porcelain and red lacquer sides.
LOGO_COLORS = {
    "HanbomInk": [.381326, .014444, .084376],
    "HanbomIvory": [.98, .97, .94],
    "HanbomEdge": [.21, .008, .042],
}


# Original small cladding textures are copied verbatim. Approximate the surface
# colour of the large road, pavement and brick photos well below the dolly path.
CLADDING = {"Panel": "Silver", "StairClad": "Stair", "Siding": "Long", "Rose": "Long",
            "Grass": "Turf", "Pavers": "Pavement", "GymBlocks": "GymGlass",
            "SportBlue": "CourtTiles", "SportKey": "CourtTiles",
            "SportEdge": "CourtTiles", "SportRust": "CourtTiles",
            "Fabric": "Canopy", "Liner": "Canopy", "Board": "Deck"}
TINT = {"Brick": [.39, .14, .07], "Stone": [.49, .48, .43], "Road": [.19, .19, .17],
        "ThresholdFilm": [.045, .090, .12], "TrolleyPad": [.025, .06, .23]}
METALS = {"Stainless", "Frame", "Zinc", "Satin", "Metal", "Copper", "GateSteel",
          "ThresholdSteel", "ThresholdChrome", "ThresholdBronze", "TrolleyGalvanized"}
# Linear emission for MeshStandardMaterial. Keep the midnight sky's reflection
# cool in unlit panes, reserving warm light for a handful of occupied rooms.
LIGHTS = {
    "HanbomInk": [.81, .031, .147], "HanbomIvory": [.68, .61, .57],
    "NorthLettering": [.91, .8, .67], "Clock": [.42, .33, .21],
    "Amber": [.88, .47, .17], "Honey": [.33, .14, .047],
    "Ice": [.14, .26, .45], "NightGlass": [.009, .021, .047],
}


def groups(obj, material, corners):
    """Yield a batch key and triangle selection, keeping both halves of each pane together."""
    if material in ("Glass", "Curtain", "LabPane", "LabFilm"):
        x, y, z = ((corners.min(axis=1) + corners.max(axis=1)) * .5).T
        # Main hall section and floor spacings come from the campus profile.
        level = np.floor((y - 1.8) / 3.64)
        bay = np.floor(x / 4.63 + 8)
        bay += np.where(np.abs(z) > 1, np.floor(z / 4.63), 0)
        pattern = (bay * 17 + level * 31 + level * bay * 3) % 11
        for label, mask in (("Honey", pattern < 2), ("Amber", pattern == 2),
                            ("Ice", pattern == 3), ("NightGlass", pattern > 3)):
            if mask.any():
                yield label, mask
        return
    if obj == "North lettering":
        name = "NorthLettering"
    elif obj.startswith("Cylinder") and material == "Ivory":
        name = "Clock"
    elif material == "ThresholdDiffuser":
        name = "Amber"
    elif material in METALS:
        name = "Metalwork"
    else:
        name = CLADDING.get(material, "Campus")
    yield name, slice(None)


def transform(xyz, node):
    """Apply Blender's exported local TRS for detached details such as the sign."""
    xyz = xyz * np.array(node.get("scale", [1, 1, 1]))
    # The scene takes place at midnight. Both hands point straight up.
    if "rotation" in node and node["name"] != "HourHand":
        q = np.array(node["rotation"])
        x, y, z, w = q / np.linalg.norm(q)
        skew = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
        xyz = xyz @ (np.eye(3) + 2 * (w * skew + skew @ skew)).T
    return (xyz + node.get("translation", [0, 0, 0])).astype("<f4")


def extract(raw):
    if hashlib.sha256(raw).hexdigest() != DIGEST:
        raise ValueError(f"Expected the Blender model at {SOURCE}")
    size, = struct.unpack_from("<I", raw, 12)
    source = json.loads(raw[20:20 + size])

    def view(index):
        record = source["bufferViews"][index]
        start = size + 28 + record.get("byteOffset", 0)
        return memoryview(raw)[start:start + record["byteLength"]]

    def read(index):
        record = source["accessors"][index]
        dtype = {5123: "<u2", 5125: "<u4", 5126: "<f4"}[record["componentType"]]
        return np.frombuffer(view(record["bufferView"]), dtype).reshape(record["count"], -1)

    batches, images = defaultdict(list), {}
    # The source plaque consists of 14 cylinder parts and an integrated
    # shield on the Hanbom mesh. The neighbouring clock is Cylinder.014+.
    omit = {"Sign", "Cylinder", *(f"Cylinder.{i:03d}" for i in range(1, 14))}
    removed = 0
    for node in source["nodes"]:
        if node["name"] in omit:
            continue
        for part in source["meshes"][node["mesh"]]["primitives"]:
            attr = part["attributes"]
            material = source["materials"][part["material"]]
            name = material["name"]
            pbr = material.get("pbrMetallicRoughness", {})
            position = transform(read(attr["POSITION"]), node)
            triangles = read(part["indices"]).reshape(-1, 3)
            if node["name"] == "Hanbom" and name in {"Metal", "Red", "White", "Pole"}:
                pts = position[triangles]
                on_plaque = ((pts.min(axis=1) > [25.049, 19.879, .349]).all(axis=1) &
                             (pts.max(axis=1) < [26.291, 21.481, .535]).all(axis=1))
                removed += int(on_plaque.sum())
                triangles = triangles[~on_plaque]
            tint = TINT.get(name, pbr.get("baseColorFactor", [1, 1, 1])[:3])
            rgb = np.broadcast_to(np.array(tint, dtype="<f4"), position.shape)
            if "COLOR_0" in attr:
                rgb = rgb * read(attr["COLOR_0"])
            columns = [position, rgb]
            if name in CLADDING:
                tex = source["textures"][pbr["baseColorTexture"]["index"]]
                img = source["images"][tex["source"]]
                images[CLADDING[name]] = (img["mimeType"], view(img["bufferView"]))
                columns.append(read(attr["TEXCOORD_0"]))
            vertices = np.column_stack(columns)
            for label, mask in groups(node["name"], name, position[triangles]):
                batches[label].append(vertices[triangles[mask].ravel()])
    if removed != 140:
        raise ValueError("Unexpected front shield geometry")
    for name, faces in logo_triangles(LOGO).items():
        xyz = np.asarray(faces, dtype="<f4").reshape(-1, 3)
        rgb = np.broadcast_to(np.asarray(LOGO_COLORS[name], dtype="<f4"), xyz.shape)
        batches[name].append(np.column_stack((xyz, rgb)))
    return batches, images


def sections(name, rows):
    """Keep each index under 65535. Separate the field from the roof for culling."""
    if name not in ("Campus", "Metalwork"):
        yield name, rows
        return
    triangles = rows.reshape(-1, 3, rows.shape[1])
    x, y, z = triangles[:, :, :3].mean(axis=1).T
    zones = (("Roof", (z <= 1) & (y >= 15)),
             ("Hall", (z <= 1) & (y < 15)),
             ("Court", (z > 1) & (z <= 28)),
             ("Field", (z > 28) & (x < 20)),
             ("East", (z > 28) & (x >= 20)))
    for suffix, subset in zones:
        yield name + suffix, triangles[subset].reshape(-1, rows.shape[1])


def package(batches, images):
    asset = {"version": "2.0", "generator": "scripts/blender/hanbom.py",
             "extras": {"source": SOURCE, "sha256": DIGEST, "logo": LOGO.as_posix(),
                        "logo_sha256": hashlib.sha256(LOGO.read_bytes()).hexdigest()}}
    doc = dict(asset=asset, scene=0, nodes=[], meshes=[], accessors=[], bufferViews=[],
               materials=[], textures=[], images=[])
    data = bytearray()

    def append_view(payload):
        doc["bufferViews"].append(dict(buffer=0, byteOffset=len(data), byteLength=len(payload)))
        data.extend(payload)
        data.extend(b"\x00" * (-len(data) % 4))
        return len(doc["bufferViews"]) - 1

    def accessor(values, kind, **extra):
        component = {"|u1": 5121, "<u2": 5123, "<u4": 5125, "<f4": 5126}[values.dtype.str]
        doc["accessors"].append(dict(bufferView=append_view(values.tobytes()), type=kind,
                                     componentType=component, count=len(values), **extra))
        return len(doc["accessors"]) - 1

    def mesh(label, rows, material_index, textured):
        # Keep every original triangle. Flat normals are reconstructed in the
        # shader, allowing vertices shared by adjacent faces to be welded.
        keys = rows.view(np.dtype((np.void, rows.strides[0]))).ravel()
        _, first, inverse = np.unique(keys, return_index=True, return_inverse=True)
        vertices = rows[first]
        assert len(first) < 65536
        indices = inverse.ravel().astype("<u2")
        xyz = vertices[:, :3]
        rgba = np.full((len(first), 4), 255, np.uint8)
        rgba[:, :3] = np.rint(vertices[:, 3:6].clip(0, 1) * 255)
        attrs = dict(POSITION=accessor(xyz, "VEC3", min=xyz.min(0).tolist(), max=xyz.max(0).tolist()),
                     COLOR_0=accessor(rgba, "VEC4", normalized=True))
        if textured:
            attrs["TEXCOORD_0"] = accessor(vertices[:, 6:], "VEC2")
        primitive = dict(attributes=attrs, indices=accessor(indices, "SCALAR"), material=material_index)
        doc["nodes"].append(dict(name=label, mesh=len(doc["meshes"])))
        doc["meshes"].append(dict(name=label, primitives=[primitive]))
        print(f"{label:15} {len(first):6} verts, {len(indices) // 3:6} triangles")

    for num, (name, parts) in enumerate(batches.items()):
        pbr = dict(roughnessFactor=.72, metallicFactor=0)
        if name == "Metalwork":
            pbr.update(roughnessFactor=.36, metallicFactor=.28)
        if name in ("Amber", "Honey", "Ice", "NightGlass"):
            pbr.update(roughnessFactor=.19, metallicFactor=.35)
        if name in images:
            mime, image = images[name]
            pbr["baseColorTexture"] = dict(index=len(doc["textures"]))
            doc["textures"].append(dict(source=len(doc["images"])))
            doc["images"].append(dict(name="Hanbom-" + name, mimeType=mime, bufferView=append_view(image)))
        material = dict(name=name, pbrMetallicRoughness=pbr, doubleSided=True)
        if name in LIGHTS:
            material["emissiveFactor"] = LIGHTS[name]
        doc["materials"].append(material)
        for label, rows in sections(name, np.concatenate(parts)):
            mesh(label, rows, num, name in images)

    doc["scenes"] = [dict(name="Hanbom", nodes=list(range(len(doc["nodes"]))))]
    doc["buffers"] = [dict(byteLength=len(data))]
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    return (struct.pack("<4sIII4s", b"glTF", 2, len(header) + len(data) + 28, len(header), b"JSON")
            + header + struct.pack("<I4s", len(data), b"BIN\x00") + data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("campus", type=Path)
    args = parser.parse_args()
    model = package(*extract(args.campus.read_bytes()))
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_bytes(model)
    print(f"{TARGET}  {len(model):,} bytes")
