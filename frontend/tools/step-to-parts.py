"""Converts a large STEP assembly into triangle meshes, one entry per part instance, for the robot model builds.

Used by tools/build-inhouse-assets.mjs for the in-house robot (robo_main.STEP, ~470 MB). That file is too big for
occt-import-js (the WebAssembly build used for the Jackal runs out of its 4 GB of memory and returns no triangles),
so this uses OpenCascade's native build instead, through the `cadquery-ocp` Python package:

    python -m pip install cadquery-ocp
    python tools/step-to-parts.py <input.step> <output-prefix>

Writes <output-prefix>.json (one record per part instance: assembly path, triangle count, offsets) and
<output-prefix>.bin (all vertex positions as float32 x, y, z in metres, then all triangle indices as uint32, per part).
Positions are in the assembly's frame (each instance's placement applied); axes as in the CAD file.
"""

import json
import struct
import sys
import time
from array import array

from OCP.BRep import BRep_Tool
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.IFSelect import IFSelect_RetDone
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TCollection import TCollection_ExtendedString
from OCP.TDataStd import TDataStd_Name
from OCP.TDF import TDF_Label
from OCP.collections import Sequence_TDF_Label as TDF_LabelSequence
from OCP.TDocStd import TDocStd_Document
from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED
from OCP.TopExp import TopExp_Explorer
from OCP.TopLoc import TopLoc_Location
from OCP.TopoDS import TopoDS
from OCP.XCAFDoc import XCAFDoc_DocumentTool

# Mesh quality: max distance from the true surface (mm, the file's unit) and max angle between facets (radians).
# The build simplifies further, so this only needs to be fine enough for small details like the wheel treads.
LINEAR_DEFLECTION_MM = 0.8
ANGULAR_DEFLECTION = 0.5
MM_TO_M = 0.001


def label_name(label):
    attribute = TDataStd_Name()
    if label.FindAttribute(TDataStd_Name.GetID_s(), attribute):
        return attribute.Get().ToExtString()
    return ''


def main(source, prefix):
    started = time.time()
    doc = TDocStd_Document(TCollection_ExtendedString('robot'))
    reader = STEPCAFControl_Reader()
    reader.SetNameMode(True)
    if reader.ReadFile(source) != IFSelect_RetDone:
        sys.exit(f'Could not read {source}')
    reader.Transfer(doc)
    shapes = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
    print(f'Read the STEP file in {time.time() - started:.0f} s', flush=True)

    meshed = set()
    records = []
    positions = array('f')
    indices = array('I')

    def mesh_once(label, shape):
        key = label.Tag(), label.Father().Tag()
        if key not in meshed:
            BRepMesh_IncrementalMesh(shape, LINEAR_DEFLECTION_MM, False, ANGULAR_DEFLECTION, True)
            meshed.add(key)

    def add_part(label, location, path):
        shape = shapes.GetShape_s(label)
        mesh_once(label, shape)
        first_vertex = len(positions) // 3
        first_index = len(indices)
        explorer = TopExp_Explorer(shape, TopAbs_FACE)
        while explorer.More():
            face = TopoDS.Face(explorer.Current())
            face_location = TopLoc_Location()
            triangulation = BRep_Tool.Triangulation_s(face, face_location)
            if triangulation is not None:
                transform = location.Multiplied(face_location).Transformation()
                base = len(positions) // 3 - first_vertex
                for i in range(1, triangulation.NbNodes() + 1):
                    point = triangulation.Node(i).Transformed(transform)
                    positions.extend((point.X() * MM_TO_M, point.Y() * MM_TO_M, point.Z() * MM_TO_M))
                reversed_face = face.Orientation() == TopAbs_REVERSED
                for i in range(1, triangulation.NbTriangles() + 1):
                    a, b, c = triangulation.Triangle(i).Get()
                    if reversed_face:
                        b, c = c, b
                    indices.extend((base + a - 1, base + b - 1, base + c - 1))
            explorer.Next()
        vertex_count = len(positions) // 3 - first_vertex
        if vertex_count:
            records.append({
                'path': path,
                'firstVertex': first_vertex,
                'vertexCount': vertex_count,
                'firstIndex': first_index,
                'indexCount': len(indices) - first_index,
            })

    def walk(label, location, path):
        if shapes.IsAssembly_s(label):
            components = TDF_LabelSequence()
            shapes.GetComponents_s(label, components, False)
            for i in range(1, components.Length() + 1):
                component = components.Value(i)
                referred = TDF_Label()
                shapes.GetReferredShape_s(component, referred)
                placed = location.Multiplied(shapes.GetLocation_s(component))
                walk(referred, placed, path + [label_name(referred) or label_name(component)])
        else:
            add_part(label, location, path)

    roots = TDF_LabelSequence()
    shapes.GetFreeShapes(roots)
    for i in range(1, roots.Length() + 1):
        root = roots.Value(i)
        walk(root, TopLoc_Location(), [label_name(root)])
        print(f'{len(records)} parts, {len(indices) // 3} triangles, {time.time() - started:.0f} s', flush=True)

    with open(prefix + '.bin', 'wb') as out:
        positions.tofile(out)
        indices.tofile(out)
    with open(prefix + '.json', 'w', encoding='utf-8') as out:
        json.dump({
            'source': source,
            'vertexCount': len(positions) // 3,
            'indexCount': len(indices),
            'parts': records,
        }, out, ensure_ascii=False)
    print(f'Wrote {prefix}.json/.bin: {len(records)} parts, {len(indices) // 3} triangles in {time.time() - started:.0f} s')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
