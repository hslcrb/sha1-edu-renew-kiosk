"""Pack all 14 exterior venues from hslcrb/thehanbom for the school camera.

Run from the kiosk root with Python/NumPy and a Node 22+ checkout (npm ci):
  python3 scripts/blender/suwon-landmarks.py ../thehanbom
The model uses the original school datum, in metres. OpenStreetMap-derived
footprints © OpenStreetMap contributors (ODbL), see the upstream documentation.
"""
import json
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np

# Use the same DEM grading, origin, angle and individual tower offsets as main.js.
SITES = """
import fs from 'node:fs'
import {school,local,palace,stadium,gate} from './places.js'
import {flattenLakes} from './water.js'
import {elevation} from './city.js'
import {gwonseon} from './gwonseon.js'
import {station} from './station.js'
import {hwaseoStop} from './hwaseo-stop.js'
import {hwaseo} from './hwaseo.js'
import {starfield} from './starfield.js'
import {cityHall} from './cityhall.js'
import {fortressVenues} from './fortress.js'
const data=fs.readFileSync('public/heights.bin')
const h=elevation(flattenLakes(new Int16Array(data.buffer,data.byteOffset,data.byteLength/2)))
const base=h(school.x,school.z)
const venues={tapdong:school,gwonseon,station,'hwaseo-stop':hwaseoStop,hwaseo,
 starfield,cityhall:cityHall,paldal:gate,stadium,palace}
for(const {site,file} of fortressVenues)venues[file]=site
const result={}
for(const [file,{x,z,angle}] of Object.entries(venues)){
 const [a,b]=local(x,z)
 const y=h(x,z)-base
 const towers={}
 if(file==='hwaseo'){
  const buf=fs.readFileSync('public/hwaseo.glb')
  const gltf=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)))
  for(const {name,extras} of gltf.nodes)towers[name]=h(extras.x,extras.z)-base-y
 }
 result[file]={offset:[a,y,b],yaw:angle-school.angle,towers}
}
console.log(JSON.stringify(result))
"""

# Representative linear albedos for baked photo/procedural materials.
TINT = {'basalt':(.09,.11,.14), 'granite':(.34,.35,.38), 'roof':(.14,.18,.21),
        'stone':(.48,.46,.43), 'slate':(.15,.18,.21), 'pavers':(.24,.23,.24),
        'blind':(.32,.33,.35), 'brick':(.36,.11,.06), 'leaf':(.03,.14,.05),
        'timber':(.30,.14,.05)}
GLOW = {'Amber':(.72,.35,.10), 'Pearl':(.22,.36,.55)}


def read_site(path, pose):
    raw = path.read_bytes()
    length, = struct.unpack_from('<I', raw, 12)
    doc = json.loads(raw[20:20+length])

    def read(index):
        attr = doc['accessors'][index]
        view = doc['bufferViews'][attr['bufferView']]
        dtype = {5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[attr['componentType']]
        dim = {'VEC3':3, 'SCALAR':1}[attr['type']]
        start = length + 28 + view.get('byteOffset', 0) + attr.get('byteOffset', 0)
        return np.frombuffer(raw, dtype, attr['count']*dim, start).reshape(-1, dim)

    assert all('children' not in node and 'matrix' not in node for node in doc['nodes'])
    for node in doc['nodes']:
        x, y, z, w = node.get('rotation', [0,0,0,1])
        cross = np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
        rotation = np.eye(3) + 2 * (w*cross + cross@cross)
        for part in doc['meshes'][node['mesh']]['primitives']:
            pos = read(part['attributes']['POSITION']) * node.get('scale', [1,1,1])
            pos = pos @ rotation.T + node.get('translation', [0,0,0])
            pos[:,1] += pose['towers'].get(node['name'], 0)
            triangles = pos[read(part['indices']).reshape(-1, 3)]
            material = doc['materials'][part['material']]
            name = material['name'].lower()
            glass = any(word in name for word in ('glass','glaze','window','balconies','living rooms','pane'))
            fallback = (.04,.095,.14) if glass else TINT.get(name, (.35,.36,.38))
            color = material.get('pbrMetallicRoughness', {}).get('baseColorFactor', fallback)[:3]
            yield triangles, np.rint(np.array(color)*255), glass


def geometry(src, site, pose):
    layers = {'Stone':[], 'Amber':[], 'Pearl':[]}
    distance = np.linalg.norm(pose['offset'])
    # Preserve the four Tapdong street facades in full. Remove sub-pixel
    # decorations progressively on the district offices and across town.
    cutoff = 0 if site == 'tapdong' else .85 if site == 'gwonseon' else min(7., (distance/1350)**2)
    for faces, color, glass in read_site(src / 'public' / (site+'.glb'), pose):
        if cutoff:
            normal = np.cross(faces[:,1]-faces[:,0], faces[:,2]-faces[:,0])
            faces = faces[np.linalg.norm(normal, axis=1) >= 2*cutoff]
        if not len(faces):
            continue
        selected = np.zeros(len(faces), dtype=int)
        if glass and distance < 500:
            # Choose a room, not a triangle, so the two halves have identical light.
            x,y,z = ((faces.min(1)+faces.max(1)) * .5).T
            pattern = (np.floor(x/3.7)*3 + np.floor(y/4.2)*7 + np.floor(z/4)*13) % 17
            selected[pattern < 4] = 1
            selected[pattern == 4] = 2
        for i, layer in enumerate(layers.values()):
            points = faces[selected == i].reshape(-1, 3)
            if len(points):
                layer.append(np.column_stack((points, np.broadcast_to(color, points.shape))))
    return {k: np.vstack(v) for k,v in layers.items() if v}


def build(src):
    poses = json.loads(subprocess.check_output(['node','--input-type=module','-e',SITES], cwd=src))
    revision = subprocess.check_output(['git','rev-parse','HEAD'], cwd=src, text=True).strip()
    data = bytearray()
    meta = dict(version='2.0', generator='suwon-landmarks.py',
                copyright='OpenStreetMap contributors, ODbL 1.0',
                extras=dict(source='https://github.com/hslcrb/thehanbom/tree/'+revision))
    doc = dict(asset=meta, scene=0, nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[],
               extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])

    def accessor(values, kind, component, **opts):
        index = len(doc['accessors'])
        view = dict(buffer=0, byteOffset=len(data), byteLength=values.nbytes,
                    target=34963 if kind == 'SCALAR' else 34962)
        if kind == 'VEC3':
            view['byteStride'] = 8
        doc['bufferViews'].append(view)
        doc['accessors'].append(dict(bufferView=index, componentType=component,
                                     type=kind, count=len(values), **opts))
        data.extend(values.tobytes())
        data.extend(bytes(-len(data)%4))
        return index

    materials = ('Stone','Amber','Pearl')
    for name in materials:
        doc['materials'].append(dict(name='Suwon'+name, doubleSided=True,
            emissiveFactor=GLOW.get(name, (0,0,0)),
            pbrMetallicRoughness=dict(metallicFactor=.08, roughnessFactor=.67)))
    for site, pose in poses.items():
        layers = geometry(src, site, pose)
        points = np.vstack(list(layers.values()))[:,:3]
        center = (points.min(0) + points.max(0)) * .5
        step = np.ptp(points, axis=0).max() / 65532
        angle = pose['yaw']
        c, s = np.cos(angle), np.sin(angle)
        offset = np.array(pose['offset']) + np.array([[c,0,s],[0,1,0],[-s,0,c]]) @ center
        doc['nodes'].append(dict(name=site, mesh=len(doc['meshes']), translation=offset.tolist(),
            scale=[step]*3, rotation=[0,np.sin(angle/2),0,np.cos(angle/2)]))
        primitives = []
        doc['meshes'].append(dict(name=site, primitives=primitives))
        before = len(data)
        for name, rows in layers.items():
            packed = np.zeros((len(rows), 6), dtype='<i2')
            packed[:,:3] = np.rint((rows[:,:3]-center)/step)
            packed[:,3:] = rows[:,3:]
            vertices, indices = np.unique(packed, axis=0, return_inverse=True)
            assert len(vertices) < 65535
            xyz = vertices[:,:4].copy()
            xyz[:,3] = 0
            colors = np.full((len(vertices),4),255,dtype=np.uint8)
            colors[:,:3] = vertices[:,3:]
            position = accessor(xyz,'VEC3',5122,min=xyz[:,:3].min(0).tolist(),max=xyz[:,:3].max(0).tolist())
            rgb = accessor(colors,'VEC4',5121,normalized=True)
            idx = accessor(indices.ravel().astype('<u2'),'SCALAR',5123)
            primitives.append(dict(attributes=dict(POSITION=position,COLOR_0=rgb),
                                   material=materials.index(name),indices=idx))
        print(site, len(points)//3, len(data)-before, flush=True)
    doc['scenes'] = [dict(name='Suwon',nodes=list(range(len(doc['nodes']))))]
    doc['buffers'] = [dict(byteLength=len(data))]
    header = json.dumps(doc,separators=(',',':')).encode()
    header += b' ' * (-len(header)%4)
    return (struct.pack('<4sIII4s',b'glTF',2,len(header)+len(data)+28,len(header),b'JSON')
            + header + struct.pack('<I4s',len(data),b'BIN\x00') + data)


if __name__ == '__main__':
    model = build(Path(sys.argv[1]))
    Path('site/assets/winter/suwon-landmarks.glb').write_bytes(model)
    print(len(model), 'bytes')
