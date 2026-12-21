"""Author the Kestrel, Marlin, Breaker and Osprey view models, in metres, with Blender 5.

From the project root run
    blender -b --factory-startup --python-exit-code 1 -P tools/kestrel_asset.py

+Y is the bore axis, the optic is centred on the origin. glTF uses -Z forward.
All generated surface maps, labels and colours are included in the GLB.
"""

import math
import random
import struct
import tempfile
import zlib
from contextlib import contextmanager
from math import cos, sin, tau
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
rng = random.Random(707)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
X, Y, Z = [Vector(a) for a in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]
ORIGIN = Vector((0, 0, 0))


def image(name, pixels):
    """Pack a small deterministic non-interlaced PNG. No external art files."""
    h, w, channels = pixels.shape

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data))
        )

    header = struct.pack(">IIBBBBB", w, h, 8, {3: 2, 4: 6}[channels], 0, 0, 0)
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp) / (name + ".png")
        scanlines = b"".join(b"\0" + row.tobytes() for row in pixels)
        path.write_bytes(
            b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(scanlines, 9))
            + chunk(b"IEND", b"")
        )
        img = bpy.data.images.load(str(path))
        img.pack()
        return img


def surface(name, cloth=False):
    rand = np.random.default_rng(771 if cloth else 59)
    n = 256
    y, x = np.mgrid[:n, :n]
    g = (np.sin((x + y * 2) * tau / 128) + np.cos((x * 3 - y) * tau / 256)) * 3
    g += np.sin((y + x * 4) * tau / 64) * 2
    g += rand.normal(0, 6, (n, n)) + rand.normal(0, 3, (1, n))
    if cloth:
        g += 7 * np.cos((x - y) * tau / 4) + 5 * np.cos((x + y) * tau / 4)
    else:
        # Irregular, tapered scuffs and salt deposits in the damaged coating.
        for _ in range(140):
            sx, sy = rand.integers(0, n, 2)
            angle = rand.normal(-0.25, 0.57)
            length = int(3 + 42 * rand.random() ** 3)
            for d in range(length):
                i = round(sy + d * sin(angle)) % n
                j = round(sx + d * cos(angle)) % n
                g[i, j] += rand.uniform(6, 50)
                g[(i + 1) % n, j] -= rand.uniform(6, 39)
    grey = np.clip(229 + g, 140, 255).astype(np.uint8)
    return image(name, np.repeat(grey[:, :, None], 3, axis=2))


# Compact engraved industrial capitals. A separate texture keeps small markings
# legible on the reflex sight without adding hundreds of microscopic triangles.
font = {
    "A": "0e11111f111111",
    "B": "1e11111e11111e",
    "C": "0f10101010100f",
    "D": "1e11111111111e",
    "E": "1f10101e10101f",
    "F": "1f10101e101010",
    "G": "0f10101311110f",
    "H": "1111111f111111",
    "I": "0e04040404040e",
    "J": "0702020212120c",
    "K": "11121418141211",
    "L": "1010101010101f",
    "M": "111b1515111111",
    "N": "11191915131311",
    "O": "0e11111111110e",
    "P": "1e11111e101010",
    "Q": "0e11111115120d",
    "R": "1e11111e141211",
    "S": "0f10100e01011e",
    "T": "1f040404040404",
    "U": "1111111111110e",
    "V": "11111111110a04",
    "W": "1111111515150a",
    "X": "11110a040a1111",
    "Y": "11110a04040404",
    "Z": "1f01020408101f",
    "0": "0e11131519110e",
    "1": "040c040404040e",
    "2": "1e01010e10101f",
    "3": "1e01010601011e",
    "4": "1212121f020202",
    "5": "1f10101e01011e",
    "6": "0e10101e11110e",
    "7": "1f010102040808",
    "8": "0e11110e11110e",
    "9": "0e11110f01010e",
    "-": "0000001f000000",
    ".": "00000000000c0c",
    "+": "0004041f040400",
    "/": "00010204081000",
    ":": "000c0c000c0c00",
    " ": "00000000000000",
}


def stencils():
    label = np.zeros((512, 512, 4), np.uint8)
    uv = {}

    def rect(x, y, w, h, colour):
        label[y : y + h, x : x + w] = (*colour, 255)

    bone, amber, cyan = (223, 228, 209), (255, 134, 52), (142, 247, 228)

    def print_at(txt, x, y, scale=3, colour=bone):
        for i, letter in enumerate(txt):
            for j, row in enumerate(bytes.fromhex(font[letter])):
                for k in range(5):
                    if row & (16 >> k):
                        rect(
                            x + (i * 6 + k) * scale, y + j * scale, scale, scale, colour
                        )

    for i, txt in enumerate(
        [
            "KESTREL",
            "M4",
            "RESCUE 07",
            "SALTLINE",
            "HX-3",
            "K-0719",
            "R",
            "SAFE",
            "30",
            "20",
            "10",
            "07",
            "T-12",
            "S7",
            "MR 07",
            "WS-17",
            "S-7",
            "MARLIN",
            "9",
            "BREAKER",
            "8",
            "OSPREY",
            "12",
        ]
    ):
        x, y = 4 + i % 3 * 170, 4 + i // 3 * 31
        print_at(txt, x, y)
        uv[txt] = (x, y, (len(txt) * 6 - 1) * 3, 21)

    # The three slashes are the rescue unit emblem. Use the same insignia on
    # the electronic sight shroud, stock, and life-suit glove.
    for i in range(3):
        for j in range(48):
            rect(6 + i * 21 + (47 - j) * 2 // 5, 391 + j, 13, 1, bone)
    uv["badge"] = (5, 391, 75, 48)
    for i in range(24):
        for j in range(17):
            rect(4 + i * 6 + (16 - j) // 4, 455 + j, 3, 1, amber)
    uv["warning"] = (4, 455, 146, 17)
    # A dive computer showing the time and a receiver waveform.
    rect(295, 382, 210, 121, (12, 28, 32))
    print_at("SAR 07", 304, 390, 2, cyan)
    print_at("CH 16", 438, 390, 2, amber)
    rect(303, 409, 192, 2, (52, 113, 123))
    print_at("02:13", 305, 418, 6, cyan)
    rect(484, 420, 4, 38, amber)
    for i in range(60):
        height = int(4 + abs(sin(i * 0.8) * sin(i * 0.21)) * 16)
        rect(306 + i * 3, 482 - height // 2, 2, height, cyan if i <= 43 else amber)
    uv["computer"] = (295, 382, 210, 121)

    # Raised backlit buttons, compass and calibration marks.
    print_at("+", 187, 388, 7, cyan)
    print_at("-", 230, 388, 7, amber)
    uv["plus"], uv["minus"] = (187, 388, 35, 49), (230, 388, 35, 49)
    return image("Kestrel-Transfers", label), uv


transfers, labels = stencils()


def finish(name, metallic, rough, img=None, base=(1, 1, 1, 1), ink=False):
    mat = bpy.data.materials.new(name)
    mat.use_backface_culling = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    shader = nodes.get("Principled BSDF")
    s = shader.inputs
    s["Base Color"].default_value = base
    s["Metallic"].default_value = metallic
    s["Roughness"].default_value = rough
    if img:
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = img
        tex.location = (-820, 400)
        if ink:
            link(tex.outputs["Alpha"], s["Alpha"])
            link(tex.outputs["Color"], s["Base Color"])
            link(tex.outputs["Color"], s["Emission Color"])
            s["Emission Strength"].default_value = 0.54
        else:
            vertex = nodes.new("ShaderNodeVertexColor")
            vertex.layer_name = "Paint"
            vertex.location = (-820, 130)
            mix = nodes.new("ShaderNodeMixRGB")
            mix.blend_type = "MULTIPLY"
            mix.inputs[0].default_value = 1
            mix.location = (-530, 260)
            link(tex.outputs["Color"], mix.inputs[1])
            link(vertex.outputs["Color"], mix.inputs[2])
            link(mix.outputs[0], s["Base Color"])
    return mat


def steel_glaze(mat):
    # Satin finish of the machined frame. The same small packed texture drives
    # the roughness of the dried droplets and exposed-metal flecks. The plane
    # of the support hand and sight hood catches a broken sunset highlight.
    rand = np.random.default_rng(714)
    n = 256
    y, x = np.mgrid[:n, :n]
    flow = np.sin(tau * (x + y * 2) / 256) * np.cos(tau * (x * 6 - y) / 256)
    flow += np.sin(tau * y / 64) * np.sin(tau * (x + 2 * y) / 128) * 0.55
    flow += np.sin(tau * x / 32) * np.cos(tau * (x - 2 * y) / 64) * 0.2
    flow += rand.normal(0, 0.16, (n, n)) + rand.normal(0, 0.11, (1, n))
    film = np.zeros((n, n))
    for _ in range(290):
        a, b = rand.integers(9, 247, 2)
        r = 0.8 + rand.random() ** 3 * 3.8
        distance = np.hypot(
            x[b - 8 : b + 8, a - 8 : a + 8] - a, y[b - 8 : b + 8, a - 8 : a + 8] - b
        )
        film[b - 8 : b + 8, a - 8 : a + 8] += np.clip(
            (r - distance) * 1.8, 0, 1
        ) * rand.uniform(0.25, 1)
    rough = np.clip(101 + 28 * flow - 73 * film, 31, 175)
    metalness = np.clip(129 + 18 * flow + 43 * film, 78, 209)
    mask = np.stack((np.full_like(rough, 255), rough, metalness), 2).astype(np.uint8)
    src = image("SaltSpray", mask)
    src.colorspace_settings.name = "Non-Color"
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = src
    tex.location = (-820, -240)
    split = mat.node_tree.nodes.new("ShaderNodeSeparateColor")
    split.location = (-530, -150)
    inputs = mat.node_tree.nodes.get("Principled BSDF").inputs
    wire = mat.node_tree.links.new
    wire(tex.outputs["Color"], split.inputs["Color"])
    wire(split.outputs["Green"], inputs["Roughness"])
    wire(split.outputs["Blue"], inputs["Metallic"])


metal = finish("Anodized", 0.53, 0.39, surface("SaltMist"))
steel_glaze(metal)
cloth = finish("DrySuit", 0.09, 0.69, surface("Aramid", True))
accent = finish("Accent", 0.25, 0.34, base=(1.0, 0.157, 0.023, 1.0))
decal = finish("Markings", 0.06, 0.52, transfers, ink=True)
# sRGB workshop palette. Bright edges simulate the exposed surface underneath
# the darker sealant. Hue and value are independent of scene lighting.
black, void, rubber, gun = 0x262D32, 0x0D1016, 0x353C40, 0x4B565F
slate, alloy, steel, edge = 0x596A75, 0x71808A, 0x8B9CA7, 0xA7B3B7
brass, tangerine, shell, chalk = 0xCCA96F, 0xF95A20, 0xCB4120, 0xD6DAC3
ice, blue, amber = 0x69D6D2, 0x234759, 0xE68839
WHITE = 0xFFFFFF


def color(c, gain=1.0):
    return tuple(min(1, ((c >> j) & 255) * gain / 255) for j in (16, 8, 0)) + (1.0,)


def tint(c, gain):
    return sum(min(255, round(((c >> j) & 255) * gain)) << j for j in (16, 8, 0))


def unit(v):
    return Vector(v).normalized()


def perpendicular(n, reference=Z):
    return unit(n.cross(reference if abs(n.dot(reference)) < 0.97 else X))


class Piece:
    def __init__(self, name, pivot=ORIGIN):
        self.name = name
        self.pivot = Vector(pivot)
        self.positions = []
        self.lookup = {}
        self.faces = []
        self.materials = []
        self.indices = []
        self.uv = []
        self.normals = []
        self.colors = []

    def point(self, v):
        key = tuple(round(t, 7) for t in v)
        if key not in self.lookup:
            self.lookup[key] = len(self.positions)
            self.positions.append(v - self.pivot)
        return self.lookup[key]

    def polygon(self, vertices, c, finish, norms, uv):
        a = vertices[1] - vertices[0]
        b = vertices[2] - vertices[0]
        normal = a.cross(b).normalized()
        if normal.length_squared < 0.001:
            return
        self.faces.append([self.point(v) for v in vertices])
        self.normals.extend(norms or [normal] * len(vertices))
        if finish not in self.materials:
            self.materials.append(finish)
        self.indices.append(self.materials.index(finish))
        self.colors.extend([color(c)] * len(vertices))
        if uv is None:
            # Box projection. Match the physical scale of distress detail on
            # disconnected parts, and share the maps between all eight meshes.
            face = max(range(3), key=lambda i: abs(normal[i]))
            i, j = (face + 1) % 3, (face + 2) % 3
            scale = 8 if finish == cloth else 5
            uv = [(v[i] * scale, v[j] * scale) for v in vertices]
        self.uv.extend(uv)

    def commit(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.positions, [], self.faces)
        for m in self.materials:
            mesh.materials.append(m)
        mesh.polygons.foreach_set("material_index", self.indices)
        mesh.polygons.foreach_set("use_smooth", [True] * len(self.faces))
        mesh.uv_layers.new(name="Wear").data.foreach_set(
            "uv", np.array(self.uv, dtype=np.float32).ravel()
        )
        mesh.color_attributes.new(
            name="Paint", type="BYTE_COLOR", domain="CORNER"
        ).data.foreach_set(
            "color_srgb", np.array(self.colors, dtype=np.float32).ravel()
        )
        mesh.update()
        assert not mesh.validate(), f"Invalid mesh {self.name}"
        mesh.normals_split_custom_set(self.normals)
        ob = bpy.data.objects.new(self.name, mesh)
        scene.collection.objects.link(ob)
        ob.location = self.pivot
        mesh.calc_loop_triangles()
        print(self.name, len(mesh.loop_triangles), "triangles")
        return ob


transform = Matrix.Identity(4)
basis = Matrix.Identity(3)
current = None
default = metal


@contextmanager
def assembly(name, pivot=ORIGIN, material=metal):
    global current, default
    prev, prior = current, default
    current = Piece(name, pivot)
    default = material
    yield
    current.commit()
    current, default = prev, prior


@contextmanager
def at(pos, rot=(0, 0, 0)):
    global transform, basis
    old, previous = transform, basis
    local = rot if isinstance(rot, Matrix) else Euler(rot).to_matrix()
    transform = transform @ Matrix.Translation(Vector(pos)) @ local.to_4x4()
    basis = transform.to_3x3()
    yield
    transform, basis = old, previous


def polygon(points, col, mat=None, normals=None, uv=None):
    pts = [transform @ Vector(p) for p in points]
    norms = [basis @ n for n in normals] if normals else None
    current.polygon(pts, col, mat or default, norms, uv)


def mark(name, center, width, height, right=X, top=Z):
    x, y, w, h = labels[name]
    x0, x1, y0, y1 = x / 512, (x + w) / 512, 1 - (y + h) / 512, 1 - y / 512
    o = Vector(center)
    u, v = unit(right) * width / 2, unit(top) * height / 2
    polygon(
        (o - u - v, o + u - v, o + u + v, o - u + v),
        WHITE,
        decal,
        uv=[(x0, y0), (x1, y0), (x1, y1), (x0, y1)],
    )


def offset(poly, amount):
    result = []
    for i, p in enumerate(poly):
        u, v = unit(p - poly[i - 1]), unit(poly[(i + 1) % len(poly)] - p)
        t = (u + v) * (amount / max(0.08, 1 + u.dot(v)))
        result.append(p + Vector((-t.y, t.x)))
    return result


def slab(center, profile, depth, col, bevel=0, mat=None, across=X, up=Z):
    """Extrude an arbitrary convex or concave plate with a worn edge."""
    center, u, v = Vector(center), unit(across), unit(up)
    n = u.cross(v)
    p = list(map(Vector, profile))
    if sum(a.x * b.y - a.y * b.x for a, b in zip(p, p[1:] + p[:1])) < 0:
        p.reverse()
    half = depth / 2
    b = min(bevel, depth * 0.42)
    q = offset(p, b) if b else p

    def ring(poly, z):
        return [center + u * a + v * d + n * z for a, d in poly]

    front, back = ring(q, half), ring(q, -half)
    polygon(front, col, mat)
    polygon(back[::-1], col, mat)
    lip = ring(p, half - b) if b else front
    heel = ring(p, -half + b) if b else back
    for i in range(len(p)):
        j = (i + 1) % len(p)
        polygon((heel[i], heel[j], lip[j], lip[i]), col, mat)
        if b:
            edgecolor = WHITE if mat == accent else tint(col, rng.uniform(1.14, 1.42))
            polygon((back[i], back[j], heel[j], heel[i]), edgecolor, mat)
            polygon((lip[i], lip[j], front[j], front[i]), edgecolor, mat)


def box(center, dims, col, bevel=0, mat=None, chamfer=0):
    a, d, b = (v / 2 for v in dims)
    if chamfer:
        t = min(chamfer, a * 0.9, b * 0.9)
        path = [
            (-a + t, -b),
            (a - t, -b),
            (a, -b + t),
            (a, b - t),
            (a - t, b),
            (-a + t, b),
            (-a, b - t),
            (-a, -b + t),
        ]
    else:
        path = [(-a, -b), (a, -b), (a, b), (-a, b)]
    slab(center, path, d * 2, col, bevel, mat)


def lathe(o, axis, rings, segments=12, mat=None, smooth=True, cap=True, twist=0):
    """Turned surfaces. Rings contain distance, radius and outgoing strip colour."""
    p, n = Vector(o), unit(axis)
    a = perpendicular(n)
    b = n.cross(a)
    radii = [
        a * cos(tau * i / segments + twist) + b * sin(tau * i / segments + twist)
        for i in range(segments)
    ]
    vertices = [[p + n * d + v * r for v in radii] for d, r, _ in rings]
    if cap:
        polygon(vertices[0][::-1], rings[0][2], mat)
        polygon(vertices[-1], rings[-1][2], mat)
    for (d, r, c), (d1, r1, _), prev, cur in zip(
        rings, rings[1:], vertices, vertices[1:]
    ):
        for i in range(segments):
            j = (i + 1) % segments
            normals = None
            if smooth and d1 != d:
                n0, n1 = [
                    unit(radial * (d1 - d) - n * (r1 - r))
                    for radial in (radii[i], radii[j])
                ]
                normals = (n0, n1, n1, n0)
            polygon((prev[i], prev[j], cur[j], cur[i]), c, mat, normals)


def cylinder(o, axis, length, radius, col, segments=12, bevel=0, mat=None, smooth=True):
    h, r = length / 2, radius
    b = min(bevel, h * 0.7, r * 0.75)
    if b:
        rim = WHITE if mat == accent else tint(col, 1.27)
        rings = [(-h, r - b, col), (-h + b, r, col), (h - b, r, rim), (h, r - b, col)]
    else:
        rings = [(-h, r, col), (h, r, col)]
    lathe(o, axis, rings, segments, mat, smooth)


def screw(o, n, r=0.007, col=alloy, detail=True):
    p = Vector(o)
    cylinder(p, n, r * 0.48, r, black, 8, smooth=False)
    cylinder(p + n * (r * 0.33), n, r * 0.27, r * 0.8, col, 8, smooth=False)
    if detail:
        cylinder(p + n * (r * 0.51), n, r * 0.20, r * 0.395, void, 6, smooth=False)


def sweep(stations, sides=10, ref=Y, mat=None, rumple=0, smooth=True, power=1.0):
    """Connected elliptical rings for a padded sleeve, wire or curled finger.

    Each station is (center xyz, radii across and along, outgoing strip colour).
    """
    points = [Vector(s[0]) for s in stations]
    rings, norms = [], []
    for i, (p, rx, ry, _) in enumerate(stations):
        t = unit(points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)])
        u = unit(ref - t * ref.dot(t))
        v = t.cross(u)
        ring = []
        normals = []
        for j in range(sides):
            a = tau * j / sides
            d = 1 + rng.uniform(-rumple, rumple)
            cs = math.copysign(abs(cos(a)) ** power, cos(a))
            sn = math.copysign(abs(sin(a)) ** power, sin(a))
            ring.append(points[i] + d * (u * rx * cs + v * ry * sn))
            normals.append(unit(u * cs / rx + v * sn / ry))
        rings.append(ring)
        norms.append(normals)
    polygon(rings[0][::-1], stations[0][-1], mat)
    polygon(rings[-1], stations[-1][-1], mat)
    for k in range(len(rings) - 1):
        for i in range(sides):
            j = (i + 1) % sides
            path = (rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i])
            ns = (norms[k][i], norms[k][j], norms[k + 1][j], norms[k + 1][i])
            polygon(path, stations[k][-1], mat, ns if smooth else None)


def loop(o, polygon2d, thick, front, back, col, bevel, mat=None, face=None):
    """A chamfered open profile extruded along the bore. No face over the aperture."""
    p = list(map(Vector, polygon2d))
    center = Vector(o)
    rings = [
        (offset(p, bevel), front, tint(col, 1.33)),
        (p, front + bevel, col),
        (p, back - bevel, tint(col, 1.18)),
        (offset(p, bevel), back, col),
        (offset(p, thick - bevel), back, tint(col, 1.16)),
        (offset(p, thick), back - bevel, black),
        (offset(p, thick), front + bevel, tint(col, 1.28)),
        (offset(p, thick - bevel), front, face or col),
    ]
    coords = [[center + Vector((x, t, z)) for x, z in ring] for ring, t, c in rings]
    for k, (_, _, c) in enumerate(rings):
        a, b = coords[k], coords[(k + 1) % len(coords)]
        for i in range(len(p)):
            j = (i + 1) % len(p)
            polygon((a[i], b[i], b[j], a[j]), c, mat)


def built_in_optic():
    # A protective, swept trapezoidal hood around the open emitter. The sloped
    # shoulders and relief cuts ensure a distinctive silhouette from the eye.
    profile = [
        (-0.060, -0.045),
        (0.060, -0.045),
        (0.066, -0.034),
        (0.063, 0.026),
        (0.053, 0.044),
        (0.038, 0.056),
        (0.022, 0.059),
        (-0.022, 0.059),
        (-0.038, 0.056),
        (-0.053, 0.044),
        (-0.063, 0.026),
        (-0.066, -0.034),
    ]
    # A narrow opening behind a separate impact shield. The HUD supplies the dot.
    loop(ORIGIN, profile, 0.009, -0.039, 0.037, slate, 0.0017, face=alloy)
    loop(
        (0, 0.014, 0),
        offset(list(map(Vector, profile)), 0.0088),
        0.0045,
        -0.012,
        0.014,
        black,
        0.0008,
        face=gun,
    )
    loop(
        (0, 0.022, 0),
        offset(list(map(Vector, profile)), 0.0127),
        0.0015,
        -0.002,
        0.002,
        blue,
        0.0003,
        face=0x70ADBA,
    )
    # Outer impact ridges taper into the back lip. An enamel index bracket
    # stays readable at the lower field of view in handheld and sighted poses.
    for y in (-0.021, 0.023):
        loop(
            (0, y, 0),
            offset(list(map(Vector, profile)), -0.0024),
            0.0028,
            -0.003,
            0.003,
            gun,
            0.0008,
        )
    box((0, 0, 0.0596), (0.036, 0.031, 0.003), black, 0.0006)
    mark("S-7", (0, 0, 0.0614), 0.025, 0.010, X, Y)
    for sign in (-1, 1):
        with at((sign * 0.059, -0.004, 0.034), (0, sign * 0.506, 0)):
            for j in (-1, 0, 1):
                box((0, 0.008 * j, 0), (0.014, 0.004, 0.003), rubber, 0.0005)
    box((0, -0.040, 0.054), (0.028, 0.0025, 0.003), black, 0.0005)
    box((0, -0.0416, 0.054), (0.018, 0.001, 0.0019), WHITE, mat=accent)
    # Machined feet, torx fasteners, and a clamp latch.
    box((0, -0.008, -0.064), (0.128, 0.167, 0.023), black, 0.002, None, 0.004)
    box((0, -0.006, -0.052), (0.121, 0.151, 0.016), slate, 0.002)
    box((0, -0.014, -0.044), (0.120, 0.116, 0.027), gun, 0.002, None, 0.005)
    box((0, -0.012, -0.039), (0.117, 0.087, 0.023), black, 0.0015, None, 0.003)
    box((0, -0.013, -0.029), (0.069, 0.051, 0.008), gun, 0.001)
    box((0, -0.012, -0.0248), (0.054, 0.034, 0.002), rubber, 0.0007)
    for i in range(3):
        box((0, -0.021 + i * 0.008, -0.0237), (0.041, 0.003, 0.001), slate)
    for sign in (-1, 1):
        # Flared side armor tapers toward the front.
        slab(
            (0.061 * sign, 0, 0),
            [
                (-0.069, -0.061),
                (0.061, -0.061),
                (0.067, -0.041),
                (0.039, -0.022),
                (0.033, 0.006),
                (-0.029, 0.006),
                (-0.049, -0.032),
                (-0.069, -0.038),
            ],
            0.011,
            gun,
            0.0015,
            across=Y,
            up=Z,
        )
        for t in (-0.053, 0.047):
            screw((0.067 * sign, t, -0.048), X * sign, 0.008)
        box((0.066 * sign, -0.002, -0.068), (0.011, 0.09, 0.015), black, 0.001)
    # Knurled compensation turret. Its white index is visible in ADS.
    lathe(
        (0.061, -0.005, -0.011),
        X,
        [
            (0, 0.027, black),
            (0.009, 0.027, gun),
            (0.011, 0.024, void),
            (0.014, 0.024, alloy),
            (0.015, 0.026, slate),
            (0.030, 0.026, steel),
            (0.032, 0.024, black),
        ],
        16,
    )
    for i in range(14):
        with at((0.083, -0.005, -0.011), (i * tau / 14, 0, 0)):
            box((0, -0.026, 0), (0.013, 0.0025, 0.0031), gun if i else chalk)
    cylinder((0.094, -0.005, -0.011), X, 0.0015, 0.018, rubber, 14)
    screw((0.095, -0.005, -0.011), X, 0.009, steel)
    mark("R", (0.096, -0.005, 0.002), 0.006, 0.0075, Y, Z)
    # Flat battery cap and vertically recessed lever, left side.
    cylinder((-0.071, -0.002, -0.014), X, 0.021, 0.025, gun, 16, 0.002)
    cylinder((-0.083, -0.002, -0.014), X, 0.004, 0.021, slate, 12, 0.001)
    cylinder((-0.086, -0.002, -0.014), X, 0.002, 0.014, black, 12)
    with at((-0.087, -0.002, -0.014), (0.53, 0, 0)):
        box((0, 0, 0), (0.003, 0.024, 0.004), alloy, 0.0006)
    mark("HX-3", (-0.067, 0.007, -0.045), 0.037, 0.009, -Y, Z)
    # Rear control pad is intentionally visible to the player.
    box((0, -0.076, -0.044), (0.111, 0.014, 0.033), black, 0.0015, None, 0.006)
    for i, key in [(-1, "plus"), (1, "minus")]:
        x = 0.037 * i
        box((x, -0.084, -0.044), (0.026, 0.008, 0.021), gun, 0.001, None, 0.002)
        box((x, -0.088, -0.044), (0.022, 0.002, 0.017), rubber, 0.0006)
        mark(key, (x, -0.0895, -0.044), 0.014, 0.019)
    box((0, -0.083, -0.044), (0.041, 0.003, 0.019), void, 0.001)
    mark("badge", (-0.011, -0.085, -0.044), 0.012, 0.008)
    mark("S7", (0.008, -0.085, -0.044), 0.014, 0.008)
    box((0, -0.086, -0.056), (0.047, 0.003, 0.0023), WHITE, mat=accent)
    for i in (-1, 1):
        for z in (-0.028, 0.016):
            screw((i * 0.059, -0.039, z), -Y, 0.0036, edge)
    for sign in (-1, 1):
        screw((sign * 0.050, -0.091, -0.069), -Y, 0.004, alloy, False)
        box((sign * 0.047, -0.025, -0.029), (0.012, 0.018, 0.004), gun, 0.0008)
        # Pair of calibrated pads on the clamp visible through the outer hood.
        box((sign * 0.047, -0.028, -0.0268), (0.007, 0.004, 0.001), amber)
    # Registration stripes on the lower hood.
    for sign in (-1, 1):
        box((sign * 0.060, -0.0396, -0.011), (0.006, 0.001, 0.0021), chalk)
        box((sign * 0.060, -0.0396, -0.016), (0.006, 0.001, 0.0021), WHITE, mat=accent)
    box((0, 0.069, -0.045), (0.085, 0.046, 0.028), rubber, 0.003, None, 0.007)
    mark("SALTLINE", (0, 0.069, -0.0307), 0.061, 0.011, X, Y)


def action():
    # Continuous lower chassis, interrupted by a skeletonized trigger cage.
    slab(
        (0, 0, 0),
        [
            (-0.218, -0.155),
            (-0.206, -0.107),
            (-0.161, -0.086),
            (-0.051, -0.082),
            (0.098, -0.092),
            (0.127, -0.117),
            (0.123, -0.139),
            (0.104, -0.194),
            (-0.004, -0.187),
            (-0.013, -0.166),
            (-0.077, -0.167),
            (-0.09, -0.195),
            (-0.135, -0.185),
            (-0.153, -0.165),
            (-0.192, -0.169),
        ],
        0.076,
        slate,
        0.003,
        across=Y,
        up=Z,
    )
    box((0, -0.046, -0.111), (0.09, 0.334, 0.077), gun, 0.003, None, 0.014)
    box((0, -0.208, -0.123), (0.084, 0.027, 0.084), black, 0.003, None, 0.015)
    box((0, -0.165, -0.095), (0.093, 0.072, 0.047), slate, 0.002, None, 0.01)
    # Breech plate and ambidextrous charging levers fill the near-camera area.
    box((0, -0.212, -0.134), (0.089, 0.023, 0.046), rubber, 0.002, None, 0.008)
    cylinder((0, -0.223, -0.132), Y, 0.014, 0.024, slate, 14, 0.002)
    cylinder((0, -0.232, -0.132), Y, 0.009, 0.019, gun, 10)
    for sign in (-1, 1):
        box(
            (sign * 0.041, -0.18, -0.091),
            (0.045, 0.039, 0.012),
            black,
            0.002,
            None,
            0.004,
        )
        with at((sign * 0.063, -0.18, -0.093), (0, 0, -0.21 * sign)):
            box((0, 0, 0), (0.025, 0.051, 0.025), slate, 0.002, None, 0.004)
            for j in range(5):
                box(
                    (sign * 0.012, -0.015 + 0.007 * j, 0), (0.004, 0.003, 0.018), rubber
                )
            box((0, -0.003, 0.0125), (0.015, 0.025, 0.002), rubber, 0.0005)
            for j in range(3):
                box((0, -0.011 + 0.008 * j, 0.0137), (0.013, 0.002, 0.001), steel)
            screw((0, 0.013, 0.013), Z, 0.005)
        box(
            (sign * 0.044, -0.145, -0.129),
            (0.022, 0.043, 0.041),
            gun,
            0.002,
            None,
            0.004,
        )
        screw((sign * 0.056, -0.145, -0.13), X * sign, 0.011)
        # Bolt guides and stamped reinforcing strips.
        box((sign * 0.046, -0.037, -0.116), (0.003, 0.149, 0.038), black, 0.001)
        box((sign * 0.048, -0.037, -0.101), (0.004, 0.153, 0.004), alloy, 0.0007)
        box((sign * 0.048, -0.037, -0.133), (0.004, 0.151, 0.003), alloy, 0.0005)
        box((sign * 0.044, 0.08, -0.111), (0.009, 0.068, 0.055), slate, 0.002)
        for j in range(4):
            with at((sign * 0.05, 0.058 + j * 0.012, -0.113), (0.35, 0, 0)):
                box((0, 0, 0), (0.005, 0.007, 0.026), gun, 0.001)
        # Mag well skirt. The contrasting service numbers remain visible in inspection.
        slab(
            (sign * 0.039, 0, 0),
            [(-0.011, -0.143), (0.112, -0.143), (0.102, -0.188), (0.001, -0.186)],
            0.009,
            slate,
            0.0016,
            across=Y,
            up=Z,
        )
        box((sign * 0.044, 0.051, -0.176), (0.003, 0.095, 0.004), WHITE, mat=accent)
        box((sign * 0.043, 0.052, -0.188), (0.009, 0.11, 0.009), rubber, 0.0015)
        for y, z, r in [
            (-0.188, -0.139, 0.007),
            (-0.106, -0.155, 0.008),
            (-0.031, -0.151, 0.005),
            (0.108, -0.142, 0.006),
        ]:
            screw((sign * 0.044, y, z), X * sign, r)
        # Paddle release and a two-piece indexed selector.
        with at((sign * 0.044, -0.105, -0.157), (0.31, 0, 0)):
            cylinder((0, 0, 0), X, 0.009, 0.0125, gun, 12, 0.001)
            box((sign * 0.005, -0.014, 0), (0.009, 0.033, 0.011), black, 0.0015)
            box((sign * 0.010, -0.02, 0), (0.002, 0.012, 0.003), WHITE, mat=accent)
        box((sign * 0.041, -0.010, -0.153), (0.015, 0.017, 0.014), gun, 0.001)
        for i in (-1, 0, 1):
            box((sign * 0.049, -0.010 + i * 0.004, -0.153), (0.003, 0.002, 0.01), black)
        mark("SAFE", (sign * 0.046, -0.101, -0.141), 0.019, 0.005, Y * sign, Z)
    mark("SALTLINE", (0, -0.226, -0.151), 0.036, 0.006)
    box((0, -0.198, -0.073), (0.047, 0.028, 0.004), black, 0.0006)
    mark("MR 07", (0, -0.198, -0.0706), 0.032, 0.009, X, Y)
    box((0, -0.210, -0.071), (0.034, 0.003, 0.001), WHITE, mat=accent)
    # Pistol grip, flared palm swell and rubber base.
    with at((0, -0.112, -0.175), (-0.308, 0, 0)):
        box((0, 0, -0.072), (0.063, 0.078, 0.159), rubber, 0.003, None, 0.011)
        box((0, -0.029, -0.064), (0.054, 0.026, 0.133), gun, 0.003, None, 0.008)
        box((0, 0, -0.15), (0.069, 0.088, 0.018), black, 0.003)
        box((0, 0, -0.16), (0.057, 0.071, 0.006), slate, 0.001)
        for side in (-1, 1):
            box((0.032 * side, 0, -0.081), (0.006, 0.048, 0.114), black, 0.0015)
            for i in range(9):
                with at((0.036 * side, 0, -0.121 + i * 0.010), (0.21, 0, 0)):
                    box((0, 0, 0), (0.003, 0.043, 0.0035), gun)
            screw((0.035 * side, 0, -0.132), side * X, 0.006)
    slab(
        (0, 0, 0),
        [
            (-0.094, -0.214),
            (-0.025, -0.215),
            (-0.009, -0.209),
            (-0.008, -0.173),
            (0.002, -0.175),
            (0.002, -0.213),
            (-0.021, -0.226),
            (-0.091, -0.224),
        ],
        0.026,
        gun,
        0.0016,
        across=Y,
        up=Z,
    )
    sweep(
        [
            ((0, -0.048, -0.163), 0.009, 0.008, gun),
            ((0, -0.053, -0.187), 0.008, 0.006, alloy),
            ((0, -0.062, -0.200), 0.008, 0.005, alloy),
            ((0, -0.071, -0.204), 0.008, 0.003, gun),
        ],
        8,
        X,
    )
    # Embossed serial in the partial shadow above the trigger.
    mark("K-0719", (-0.046, -0.082, -0.088), 0.047, 0.007, -Y, Z)


def carrier():
    with assembly("Bolt", (0.046, -0.053, -0.119)):
        for i in (-1, 1):
            box((0.048 * i, -0.035, -0.117), (0.005, 0.105, 0.022), alloy, 0.001)
            box((i * 0.051, -0.053, -0.116), (0.004, 0.034, 0.015), slate, 0.001)
            box((0.053 * i, -0.053, -0.116), (0.008, 0.026, 0.011), black, 0.001)
            box((i * 0.057, -0.053, -0.116), (0.002, 0.018, 0.003), steel)


def handguard():
    # Nested octagonal sleeve with ventilated lateral shields.
    cylinder((0, 0.294, -0.119), Y, 0.388, 0.048, black, 12, 0.0015, smooth=False)
    box((0, 0.297, -0.119), (0.094, 0.363, 0.098), gun, 0.002, None, 0.020)
    for side in (-1, 1):
        for up in (-1, 1):
            with at(
                (side * 0.040, 0.292, -0.119 + up * 0.034), (0, side * up * 0.785, 0)
            ):
                box((0, 0, 0), (0.032, 0.354, 0.009), slate, 0.0016)
                for j in range(7):
                    box(
                        (0, -0.133 + j * 0.044, up * 0.005),
                        (0.014, 0.032, 0.003),
                        black,
                        0.0006,
                    )
        box(
            (side * 0.053, 0.292, -0.119),
            (0.014, 0.357, 0.045),
            slate,
            0.002,
            None,
            0.006,
        )
        # Interior shadow and steel lip of each vent.
        for i in range(7):
            y = 0.154 + i * 0.045
            box((side * 0.060, y, -0.119), (0.003, 0.035, 0.017), rubber, 0.0005)
            box((side * 0.062, y, -0.120), (0.002, 0.030, 0.012), void)
            box((side * 0.063, y, -0.126), (0.001, 0.029, 0.0014), alloy)
        for y in (0.124, 0.460):
            screw((side * 0.057, y, -0.119), X * side, 0.008)
        for y in (0.130, 0.456):
            cylinder(
                (side * 0.044, y, -0.080), unit((side, 0, 1)), 0.009, 0.006, steel, 8
            )
    for y, w, c in [
        (0.115, 0.017, gun),
        (0.128, 0.006, alloy),
        (0.461, 0.012, gun),
        (0.482, 0.009, black),
    ]:
        cylinder((0, y, -0.119), Y, w, 0.063, c, 12, 0.001, smooth=False)
    for y in (0.137, 0.471):
        cylinder((0, y, -0.119), Y, 0.005, 0.061, WHITE, 12, mat=accent, smooth=False)
    # Upper rail, integrated recoil lugs with visible worn flats and fasteners.
    box((0, 0.135, -0.076), (0.055, 0.634, 0.019), black, 0.0018, None, 0.006)
    for j in range(42):
        y = -0.176 + j * 0.015
        if -0.095 < y < 0.082:
            continue
        slab(
            (0, y, -0.065),
            [
                (-0.026, -0.006),
                (0.026, -0.006),
                (0.033, 0),
                (0.030, 0.005),
                (-0.030, 0.005),
                (-0.033, 0),
            ],
            0.010,
            gun if j % 4 else slate,
            0.0007,
        )
        if j % 5 == 1:
            box((-0.024, y, -0.0598), (0.007, 0.004, 0.0004), edge)
    # Lower dovetail attachment rail.
    box((0, 0.274, -0.171), (0.047, 0.304, 0.013), gun, 0.0015)
    for j in range(20):
        box((0, 0.139 + j * 0.0145, -0.179), (0.052, 0.009, 0.006), rubber, 0.0008)
    box((0, 0.332, -0.182), (0.055, 0.049, 0.009), WHITE, 0.001, accent)
    # Front bump sight, kept out of the center of the sight picture.
    box((0, 0.448, -0.053), (0.045, 0.029, 0.018), black, 0.0016, None, 0.005)
    for j in (-1, 1):
        with at((0.021 * j, 0.448, -0.034), (0, 0.31 * j, 0)):
            box((0, 0, 0), (0.006, 0.020, 0.031), gun, 0.001)
    cylinder((0, 0.448, -0.036), Z, 0.020, 0.0045, slate, 8)
    cylinder((0, 0.448, -0.025), Z, 0.004, 0.0035, WHITE, 8, mat=accent)
    # Ribbed gas block, exposed barrel and castellated flash hider.
    lathe(
        (0, 0, -0.119),
        Y,
        [
            (0.475, 0.037, gun),
            (0.494, 0.037, black),
            (0.499, 0.030, slate),
            (0.505, 0.030, black),
            (0.505, 0.024, gun),
            (0.551, 0.024, steel),
            (0.553, 0.023, black),
            (0.570, 0.023, slate),
            (0.572, 0.031, gun),
            (0.582, 0.031, alloy),
            (0.585, 0.034, gun),
            (0.644, 0.034, steel),
            (0.650, 0.031, black),
            (0.650, 0.024, void),
            (0.646, 0.022, void),
        ],
        16,
    )
    for j in range(10):
        with at((0, 0.617, -0.119), (0, j * tau / 10, 0)):
            box((0, 0, 0.033), (0.011, 0.038, 0.003), void, 0.0006)
            box((0.006, 0, 0.033), (0.002, 0.035, 0.003), alloy)
    cylinder((0, 0.651, -0.119), Y, 0.002, 0.020, void, 16)
    cylinder((0, 0.565, -0.119), Y, 0.004, 0.028, WHITE, 12, mat=accent)


def illuminator():
    with at((0.068, 0.286, -0.096)):
        box((0, 0, 0), (0.048, 0.137, 0.068), gun, 0.003, None, 0.008)
        box((0.018, 0.009, 0.019), (0.052, 0.127, 0.049), 0x99866C, 0.003, None, 0.007)
        for side in (-1, 1):
            box(
                (0.019, 0.008, 0.020 * side + 0.019),
                (0.054, 0.102, 0.007),
                black,
                0.001,
            )
        for i in range(5):
            box(
                (0.045, -0.024 + i * 0.018, 0.016),
                (0.004, 0.008, 0.031),
                0xAF9770,
                0.001,
            )
        cylinder((0.017, 0.084, 0.019), Y, 0.046, 0.023, black, 12, 0.002)
        cylinder((0.017, 0.107, 0.019), Y, 0.003, 0.018, steel, 12)
        cylinder((0.017, 0.110, 0.019), Y, 0.004, 0.014, blue, 12)
        cylinder((0.017, -0.060, 0.019), Y, 0.018, 0.023, gun, 12, 0.0015)
        cylinder((0.017, -0.070, 0.019), Y, 0.004, 0.018, rubber, 12)
        cylinder((0.017, -0.073, 0.019), Y, 0.004, 0.008, WHITE, 12, mat=accent)
        box((0.018, 0.005, 0.047), (0.040, 0.068, 0.008), rubber, 0.0015)
        mark("warning", (0.018, 0.005, 0.0513), 0.032, 0.006, X, Y)
        mark("T-12", (0.018, -0.008, 0.0513), 0.024, 0.009, X, Y)
        for i in (-1, 1):
            screw((0.004, i * 0.045, 0.044), Z, 0.006)
        sweep(
            [
                ((0.005, -0.064, 0.007), 0.004, 0.004, black),
                ((0.002, -0.091, 0.015), 0.004, 0.004, black),
                ((-0.017, -0.113, 0.012), 0.004, 0.004, black),
                ((-0.039, -0.110, 0.005), 0.004, 0.004, black),
            ],
            7,
            Z,
        )


def magazine():
    with assembly("Magazine", (0, 0.052, -0.227)):
        # A curved polymer magazine, thick feed collar and two inset witness strips.
        shape = [
            (-0.003, -0.161),
            (0.098, -0.161),
            (0.106, -0.244),
            (0.128, -0.337),
            (0.015, -0.357),
            (0.003, -0.294),
            (-0.002, -0.252),
        ]
        slab((0, 0, 0), shape, 0.064, gun, 0.003, across=Y, up=Z)
        box((0, 0.050, -0.20), (0.066, 0.110, 0.016), rubber, 0.002, None, 0.004)
        # Raised feed lips frame a dark steel insert at the top of the magazine.
        box((0, 0.049, -0.161), (0.056, 0.093, 0.008), black, 0.0015, None, 0.002)
        for side in (-1, 1):
            box((side * 0.024, 0.033, -0.155), (0.008, 0.062, 0.011), alloy, 0.0015)
            box((side * 0.018, 0.033, -0.151), (0.010, 0.058, 0.004), gun, 0.0008)
        cylinder((-0.004, 0.051, -0.157), Y, 0.071, 0.009, brass, 10, 0.001)
        cylinder((-0.004, 0.018, -0.157), Y, 0.003, 0.010, alloy, 10)
        cylinder((-0.004, 0.088, -0.157), Y, 0.013, 0.006, 0xBB7052, 10, 0.002)
        for sign in (-1, 1):
            with at((sign * 0.033, 0.060, -0.269), (0.139, 0, 0)):
                box((0, 0, 0), (0.006, 0.089, 0.120), black, 0.001)
                for k in range(3):
                    box(
                        (sign * 0.003, -0.029 + k * 0.028, 0),
                        (0.007, 0.020, 0.113),
                        slate,
                        0.001,
                    )
                for k in range(4):
                    box(
                        (sign * 0.005, -0.004, 0.039 - k * 0.026),
                        (0.006, 0.085, 0.005),
                        rubber,
                        0.0008,
                    )
                box((sign * 0.007, 0.021, 0.002), (0.004, 0.019, 0.090), void, 0.0007)
                for i in range(5):
                    box(
                        (sign * 0.009, 0.020, 0.030 - i * 0.014),
                        (0.002, 0.012, 0.007),
                        brass if i < 3 else black,
                    )
                for i, amount in enumerate(("10", "20", "30")):
                    mark(
                        amount,
                        (sign * 0.013, -0.023, 0.028 - i * 0.027),
                        0.013,
                        0.008,
                        sign * Y,
                        Z,
                    )
        with at((0, 0.072, -0.344), (0.169, 0, 0)):
            box((0, 0, 0.008), (0.083, 0.112, 0.021), black, 0.003, None, 0.007)
            box((0, 0, 0.016), (0.086, 0.116, 0.012), WHITE, 0.002, accent, 0.004)
            box((0, 0, -0.008), (0.094, 0.126, 0.022), rubber, 0.003, None, 0.006)
            box((0, 0, -0.018), (0.077, 0.106, 0.009), black, 0.002)
            for i in range(4):
                box((0, -0.034 + i * 0.021, -0.023), (0.061, 0.007, 0.003), gun)
            for side in (-1, 1):
                mark("07", (0.048 * side, 0, -0.008), 0.018, 0.012, Y * side, Z)


def stock():
    with assembly("Stock", (0, -0.211, -0.122)):
        lathe(
            (0, 0, -0.125),
            Y,
            [
                (-0.491, 0.034, rubber),
                (-0.296, 0.034, slate),
                (-0.272, 0.034, steel),
                (-0.265, 0.036, black),
                (-0.265, 0.042, gun),
                (-0.246, 0.042, steel),
                (-0.244, 0.041, gun),
                (-0.241, 0.039, rubber),
                (-0.241, 0.032, gun),
                (-0.209, 0.032, gun),
            ],
            12,
        )
        # Cheek riser and hollow stock frame.
        box((0, -0.417, -0.133), (0.084, 0.212, 0.084), slate, 0.004, None, 0.011)
        box((0, -0.425, -0.098), (0.089, 0.177, 0.039), rubber, 0.003, None, 0.009)
        box((0, -0.408, -0.081), (0.061, 0.136, 0.012), gun, 0.002)
        box((0, -0.312, -0.13), (0.092, 0.021, 0.089), gun, 0.003, None, 0.013)
        for i in (-1, 1):
            slab(
                (i * 0.026, 0, 0),
                [
                    (-0.308, -0.168),
                    (-0.477, -0.241),
                    (-0.494, -0.241),
                    (-0.496, -0.269),
                    (-0.476, -0.267),
                    (-0.298, -0.187),
                ],
                0.026,
                slate,
                0.0026,
                across=Y,
                up=Z,
            )
            box((i * 0.040, -0.421, -0.139), (0.008, 0.152, 0.043), gun, 0.002)
            box((i * 0.045, -0.411, -0.139), (0.003, 0.083, 0.030), black, 0.001)
            mark("RESCUE 07", (i * 0.047, -0.411, -0.139), 0.071, 0.012, i * Y, Z)
            for y in (-0.464, -0.352):
                screw((i * 0.044, y, -0.139), X * i, 0.007)
            with at((i * 0.040, -0.392, -0.215), (0.402, 0, 0)):
                box((0, 0, 0), (0.004, 0.156, 0.011), black, 0.001)
                box((i * 0.002, 0, 0), (0.004, 0.087, 0.003), WHITE, mat=accent)
        box((0, -0.508, -0.180), (0.091, 0.061, 0.187), gun, 0.004, None, 0.009)
        box((0, -0.545, -0.179), (0.089, 0.023, 0.186), black, 0.003, None, 0.013)
        box((0, -0.510, -0.236), (0.093, 0.064, 0.023), WHITE, 0.0015, accent, 0.004)
        for j in range(11):
            box((0, -0.555, -0.101 - j * 0.015), (0.071, 0.009, 0.006), rubber)
        for j in range(3):
            box((0, -0.495 + j * 0.019, -0.077), (0.079, 0.008, 0.005), slate)
        for side in (-1, 1):
            mark("badge", (side * 0.046, -0.507, -0.205), 0.029, 0.017, Y * side, Z)


def attachments():
    with assembly("Grip", (0, 0.180, -0.171)):
        # An angled hand stop behind the support hand, clear of reload travel.
        box((0, 0.179, -0.183), (0.067, 0.100, 0.021), black, 0.002, None, 0.004)
        slab(
            (0, 0, 0),
            [
                (0.136, -0.184),
                (0.224, -0.184),
                (0.221, -0.200),
                (0.195, -0.222),
                (0.175, -0.257),
                (0.132, -0.273),
                (0.129, -0.261),
                (0.143, -0.231),
            ],
            0.047,
            rubber,
            0.003,
            across=Y,
            up=Z,
        )
        for side in (-1, 1):
            screw((side * 0.033, 0.151, -0.184), X * side, 0.006)
            for j in range(5):
                with at(
                    (side * 0.024, 0.160 + j * 0.003, -0.247 + 0.011 * j), (0.21, 0, 0)
                ):
                    box((0, 0, 0), (0.004, 0.024 + j * 0.002, 0.004), gun)
        with at((0, 0.155, -0.262), (0.35, 0, 0)):
            box((0, 0, 0), (0.053, 0.049, 0.009), slate, 0.002)
            box((0, 0, -0.005), (0.044, 0.043, 0.005), black)
    with assembly("Suppressor", (0, 0.633, -0.119)):
        lathe(
            (0, 0, -0.119),
            Y,
            [
                (0.532, 0.028, slate),
                (0.541, 0.038, gun),
                (0.552, 0.038, black),
                (0.556, 0.042, rubber),
                (0.571, 0.042, steel),
                (0.573, 0.040, black),
                (0.585, 0.040, gun),
                (0.588, 0.043, slate),
                (0.797, 0.043, alloy),
                (0.803, 0.043, black),
                (0.815, 0.043, gun),
                (0.820, 0.040, black),
                (0.820, 0.029, gun),
                (0.823, 0.021, black),
                (0.823, 0.015, void),
                (0.818, 0.014, void),
            ],
            16,
        )
        cylinder((0, 0.579, -0.119), Y, 0.005, 0.042, WHITE, 16, mat=accent)
        cylinder((0, 0.704, -0.119), Y, 0.091, 0.0435, black, 14)
        for j in range(12):
            with at((0, 0.698, -0.119), (0, tau * j / 12, 0)):
                box((0, 0, 0.043), (0.011, 0.062, 0.004), gun, 0.001)
                box((0, -0.135, 0.042), (0.006, 0.014, 0.003), slate)
                box((0, 0.109, 0.043), (0.006, 0.011, 0.0025), rubber)
        for side in (-1, 1):
            mark("WS-17", (side * 0.0433, 0.619, -0.119), 0.037, 0.009, side * Y, Z)


def muzzle():
    ob = bpy.data.objects.new("Muzzle", None)
    scene.collection.objects.link(ob)
    ob.location = (0, 0.655, -0.119)
    ob.empty_display_type = "SPHERE"
    ob.empty_display_size = 0.012


def button_box():
    # A sealed computer and its strap sit on the radius, just above the cuff.
    cylinder((0, -0.064, 0), Y, 0.066, 0.069, black, 14, 0.002)
    for y in (-0.095, -0.034):
        cylinder((0, y, 0), Y, 0.006, 0.070, gun, 14)
    for i in (-1, 1):
        box((i * 0.058, -0.063, 0.041), (0.017, 0.052, 0.019), rubber, 0.002)
        for j in range(4):
            box((0.065 * i, -0.081 + j * 0.012, 0.045), (0.009, 0.004, 0.014), slate)
    box((0, -0.066, 0.062), (0.116, 0.077, 0.025), black, 0.004, None, 0.006)
    box((0, -0.066, 0.075), (0.114, 0.078, 0.013), slate, 0.003, None, 0.004)
    box((0, -0.066, 0.080), (0.104, 0.068, 0.009), black, 0.002)
    box((0, -0.066, 0.085), (0.093, 0.053, 0.002), blue)
    for side in (-1, 1):
        box((side * 0.050, -0.066, 0.085), (0.006, 0.040, 0.006), gun, 0.001)
        for i in (-1, 0, 1):
            box(
                (side * 0.050, -0.066 + i * 0.008, 0.088), (0.004, 0.003, 0.001), rubber
            )
    mark("computer", (0, -0.066, 0.0863), 0.090, 0.052, X, Y)
    for i in (-1, 1):
        for j in (-1, 1):
            screw((i * 0.049, -0.066 + j * 0.031, 0.083), Z, 0.0035, steel, False)
        box((i * 0.051, -0.065, 0.089), (0.004, 0.019, 0.001), tangerine)
    for i in (-1, 0, 1):
        box(
            (i * 0.021, -0.105, 0.067),
            (0.015, 0.007, 0.008),
            tangerine if i == 1 else gun,
            0.001,
        )


def suit(wrist, elbow, watch=False):
    # Canted forearm frame. A tight neoprene liner gives way to a heavier,
    # creased rescue suit with an interrupted reflective band.
    y = unit(Vector(wrist) - Vector(elbow))
    x = unit(y.cross(Z))
    z = x.cross(y)
    frame = Matrix((x, y, z)).transposed() @ Matrix.Rotation(
        0.33 if watch else -0.24, 3, "Y"
    )
    with at(wrist, frame):
        profile = [
            (-0.574, 0.102, shell),
            (-0.485, 0.100, tangerine),
            (-0.447, 0.099, shell),
            (-0.428, 0.106, tangerine),
            (-0.397, 0.097, 0xF25729),
            (-0.381, 0.100, shell),
            (-0.351, 0.093, tangerine),
            (-0.327, 0.091, 0xAF3116),
            (-0.312, 0.099, shell),
            (-0.299, 0.095, tangerine),
            (-0.272, 0.089, shell),
            (-0.250, 0.087, 0xE74718),
            (-0.243, 0.092, tangerine),
            (-0.234, 0.088, 0x993220),
            (-0.212, 0.086, shell),
            (-0.198, 0.091, tangerine),
            (-0.186, 0.082, shell),
            (-0.177, 0.087, tangerine),
            (-0.162, 0.085, shell),
            (-0.144, 0.077, tangerine),
            (-0.134, 0.080, shell),
            (-0.122, 0.072, 0xA0321C),
            (-0.114, 0.073, tangerine),
            (-0.106, 0.070, rubber),
        ]
        stations = [
            ((sin(d * 35) * 0.005, d, cos(d * 29) * 0.003), r * 0.98, r * 0.92, c)
            for d, r, c in profile
        ]
        sweep(stations, 13, X, rumple=0.069)
        # High visibility and binding tape. Slightly raised to catch rim light.
        for y0, r, tone, width in [
            (-0.314, 0.101, black, 0.011),
            (-0.290, 0.097, 0xC93D1A, 0.028),
            (-0.265, 0.098, chalk, 0.030),
            (-0.241, 0.095, 0xF07935, 0.016),
            (-0.229, 0.094, black, 0.008),
            (-0.148, 0.085, 0xA7321B, 0.009),
            (-0.121, 0.079, chalk, 0.011),
            (-0.106, 0.078, rubber, 0.013),
        ]:
            cylinder((0, y0, 0), Y, width, r, tone, 14)
        # Pressed seams follow the upper arm instead of cutting across the folds.
        for sign in (-1, 1):
            seam = []
            for d, r, c in profile[7:]:
                seam.append(((sign * r * 0.62, d, r * 0.72), 0.003, 0.003, 0x9E321F))
            sweep(seam, 5, X)
        sweep(
            [
                ((0, -0.134, 0), 0.073, 0.065, rubber),
                ((0, -0.112, 0), 0.071, 0.065, black),
                ((0, -0.094, 0), 0.069, 0.060, gun),
                ((0, -0.054, 0), 0.064, 0.054, black),
                ((0, -0.029, 0), 0.063, 0.051, gun),
                ((0, -0.014, 0), 0.061, 0.049, rubber),
                ((0, 0.011, 0), 0.060, 0.049, gun),
                ((0, 0.028, 0), 0.056, 0.043, rubber),
            ],
            14,
            X,
            rumple=0.02,
        )
        for i in range(3):
            cylinder(
                (0, -0.012 + i * 0.010, 0), Y, 0.006, 0.061 - i * 0.0017, rubber, 14
            )
        if watch:
            button_box()
        else:
            cylinder((0, -0.071, 0), Y, 0.057, 0.069, rubber, 12, 0.002)
            box((0, -0.069, 0.068), (0.077, 0.042, 0.011), gun, 0.002)
            box((0, -0.069, 0.075), (0.063, 0.034, 0.004), black, 0.001)
            mark("badge", (0, -0.069, 0.0774), 0.031, 0.020, X, Y)
            box((0, -0.038, 0.063), (0.059, 0.009, 0.012), tangerine, 0.001)


def support_hand():
    with assembly("LeftArm", (-0.067, 0.277, -0.174), cloth):
        suit((-0.124, 0.202, -0.173), (-0.486, -0.147, -0.332), True)
        sweep(
            [
                ((-0.154, 0.178, -0.183), 0.044, 0.045, rubber),
                ((-0.130, 0.203, -0.174), 0.052, 0.046, 0x42494D),
                ((-0.105, 0.230, -0.173), 0.061, 0.046, gun),
                ((-0.081, 0.260, -0.177), 0.066, 0.044, rubber),
                ((-0.054, 0.275, -0.198), 0.061, 0.041, gun),
                ((-0.033, 0.279, -0.209), 0.057, 0.032, black),
                ((-0.010, 0.280, -0.210), 0.048, 0.025, rubber),
            ],
            12,
            Y,
            rumple=0.019,
            power=0.82,
        )
        # Stitched channels on the outer seam of the support glove.
        for i in (-1, 1):
            with at(
                (-0.132 + i * 0.012, 0.208 - i * 0.018, -0.139), (0.48, -0.34, -0.48)
            ):
                for k in range(5):
                    box((0, k * 0.007, 0), (0.0018, 0.004, 0.0015), slate)
        # Reinforced thumb web, bent proximal joint, tapered padded fingertip.
        sweep(
            [
                ((-0.118, 0.212, -0.163), 0.036, 0.028, rubber),
                ((-0.108, 0.236, -0.133), 0.036, 0.029, rubber),
                ((-0.091, 0.254, -0.112), 0.030, 0.027, gun),
                ((-0.083, 0.273, -0.100), 0.026, 0.023, rubber),
                ((-0.079, 0.283, -0.096), 0.026, 0.022, black),
                ((-0.076, 0.292, -0.093), 0.026, 0.022, gun),
                ((-0.068, 0.313, -0.088), 0.025, 0.021, gun),
                ((-0.064, 0.328, -0.083), 0.021, 0.018, 0x41454A),
                ((-0.061, 0.338, -0.082), 0.012, 0.012, rubber),
                ((-0.060, 0.341, -0.082), 0.006, 0.006, black),
            ],
            10,
            X,
            power=0.84,
        )
        # Rubber thumb cap, folded leather under the binding and contrast stitches.
        with at((-0.088, 0.301, -0.078), (0.22, -0.38, -0.33)):
            box((0, 0, 0), (0.028, 0.044, 0.009), rubber, 0.002, None, 0.003)
            for j in (-1, 0, 1):
                box((0, 0.011 * j, 0.005), (0.022, 0.005, 0.003), slate)
            box((0.011, 0.018, 0.005), (0.007, 0.004, 0.003), tangerine)
        # Reinforced gusset under the proximal thumb joint and binding stitch.
        with at((-0.107, 0.258, -0.109), (0.72, -0.63, -0.17)):
            box((0, 0, 0), (0.041, 0.043, 0.011), rubber, 0.0018, None, 0.004)
            for j in range(3):
                box((0, -0.013 + j * 0.012, 0.006), (0.033, 0.007, 0.004), gun, 0.001)
            for j in range(5):
                box((-0.018, -0.014 + j * 0.007, 0.006), (0.0015, 0.004, 0.002), alloy)
        sweep(
            [
                ((-0.135, 0.214, -0.155), 0.003, 0.003, gun),
                ((-0.126, 0.227, -0.136), 0.003, 0.003, rubber),
                ((-0.117, 0.244, -0.121), 0.003, 0.003, black),
                ((-0.108, 0.259, -0.105), 0.003, 0.003, rubber),
                ((-0.100, 0.278, -0.096), 0.003, 0.003, slate),
            ],
            6,
            X,
        )
        sweep(
            [
                ((-0.137, 0.209, -0.139), 0.003, 0.003, black),
                ((-0.125, 0.231, -0.114), 0.003, 0.003, gun),
                ((-0.104, 0.259, -0.096), 0.003, 0.003, black),
                ((-0.096, 0.275, -0.082), 0.003, 0.003, black),
            ],
            6,
            X,
        )
        with at((-0.130, 0.228, -0.125), (0.38, -0.40, -0.46)):
            box((0, 0, 0), (0.053, 0.059, 0.016), black, 0.002, None, 0.004)
            box((0, 0, 0.009), (0.046, 0.046, 0.008), rubber, 0.002)
            box((0, 0.021, 0.014), (0.044, 0.005, 0.003), tangerine)
            mark("badge", (0, -0.004, 0.0133), 0.029, 0.018, X, Y)
            for j in (-1, 1):
                box((j * 0.022, 0, 0.012), (0.003, 0.032, 0.004), gun)
        # Four fingers curl under the rail in alternating sections of suede,
        # stitched gusset and rubber. The little finger has the shortest arc.
        for i in range(4):
            f = i / 3
            y, r = 0.236 + 0.029 * i, 0.016 + 0.001 * f
            tip = 0.053 + 0.009 * f
            sweep(
                [
                    ((-0.056, y, -0.202), r, r * 1.19, rubber),
                    ((-0.034, y, -0.215), r * 1.04, r * 1.17, gun),
                    ((-0.009, y, -0.217), r, r * 1.1, slate),
                    ((0.004, y, -0.216), r * 0.95, r, black),
                    ((0.012, y, -0.214), r, r * 1.11, rubber),
                    ((0.037, y, -0.203), r, r * 1.04, gun),
                    ((tip - 0.005, y, -0.185), r, r, black),
                    ((tip, y, -0.168), r * 0.96, r, gun),
                    ((tip + 0.005, y, -0.150 - f * 0.017), r * 0.90, r * 0.89, rubber),
                    ((tip + 0.005, y, -0.141 - f * 0.017), r * 0.50, r * 0.52, black),
                ],
                9,
                Y,
                power=0.85,
            )
            with at((-0.033, y, -0.231), (-0.11, -0.32, -0.10)):
                box((0, 0, 0), (0.028, 0.022, 0.009), black, 0.002, None, 0.003)
                box((0, 0, -0.005), (0.018, 0.017, 0.004), gun, 0.001)
            sweep(
                [
                    ((-0.074, y - 0.009, -0.208), 0.002, 0.002, rubber),
                    ((-0.030, y - 0.014, -0.229), 0.002, 0.002, black),
                    ((0.009, y - 0.014, -0.230), 0.002, 0.002, gun),
                ],
                5,
                Y,
            )


def trigger_hand():
    with assembly("RightArm", (0.037, -0.122, -0.215), cloth):
        suit((0.081, -0.188, -0.212), (0.455, -0.502, -0.444))
        sweep(
            [
                ((0.099, -0.212, -0.229), 0.047, 0.040, rubber),
                ((0.079, -0.178, -0.202), 0.050, 0.044, gun),
                ((0.064, -0.152, -0.207), 0.054, 0.041, rubber),
                ((0.056, -0.125, -0.224), 0.061, 0.038, gun),
                ((0.047, -0.096, -0.235), 0.056, 0.029, rubber),
                ((0.037, -0.078, -0.240), 0.046, 0.026, black),
            ],
            12,
            Z,
            rumple=0.015,
            power=0.82,
        )
        # Lower palm joins all three padded knuckles on the front of the grip.
        sweep(
            [
                ((0.048, -0.175, -0.243), 0.020, 0.018, rubber),
                ((0.048, -0.149, -0.255), 0.036, 0.029, gun),
                ((0.051, -0.120, -0.261), 0.049, 0.031, gun),
                ((0.052, -0.103, -0.256), 0.045, 0.028, rubber),
                ((0.052, -0.092, -0.249), 0.035, 0.020, black),
            ],
            10,
            Z,
            rumple=0.022,
            power=0.85,
        )
        # Backhand pad and the thumb wrapping around the heel of the grip.
        with at((0.096, -0.147, -0.204), (-0.16, 0.93, -0.23)):
            box((0, 0, 0), (0.071, 0.061, 0.019), rubber, 0.003, None, 0.005)
            for j in range(4):
                box((-0.024 + j * 0.016, 0, 0.012), (0.012, 0.050, 0.008), gun, 0.002)
        sweep(
            [
                ((0.066, -0.184, -0.195), 0.029, 0.028, rubber),
                ((0.027, -0.189, -0.178), 0.028, 0.028, gun),
                ((-0.010, -0.186, -0.184), 0.025, 0.023, black),
                ((-0.031, -0.171, -0.183), 0.023, 0.022, rubber),
                ((-0.046, -0.142, -0.179), 0.022, 0.022, gun),
                ((-0.050, -0.131, -0.179), 0.020, 0.021, black),
                ((-0.048, -0.114, -0.179), 0.019, 0.018, rubber),
                ((-0.044, -0.099, -0.180), 0.013, 0.014, black),
            ],
            9,
            Z,
            power=0.82,
        )
        # Index alongside the guard. Three narrower fingers grasp the grip.
        sweep(
            [
                ((0.065, -0.118, -0.198), 0.023, 0.024, rubber),
                ((0.068, -0.090, -0.189), 0.021, 0.021, gun),
                ((0.054, -0.067, -0.185), 0.019, 0.019, rubber),
                ((0.041, -0.059, -0.185), 0.017, 0.018, black),
                ((0.025, -0.054, -0.186), 0.018, 0.017, slate),
                ((0.009, -0.051, -0.188), 0.017, 0.017, gun),
                ((-0.004, -0.047, -0.190), 0.013, 0.014, rubber),
                ((-0.009, -0.047, -0.191), 0.008, 0.009, black),
            ],
            9,
            Z,
            power=0.85,
        )
        for i in range(3):
            z, y = -0.226 - 0.030 * i, -0.079 - 0.013 * i
            sweep(
                [
                    ((0.052, y - 0.057, z + 0.013), 0.007, 0.007, black),
                    ((0.055, y - 0.051, z + 0.012), 0.012, 0.013, rubber),
                    ((0.059, y - 0.041, z + 0.009), 0.016, 0.021, rubber),
                    ((0.061, y - 0.021, z), 0.017, 0.021, gun),
                    ((0.049, y - 0.002, z - 0.002), 0.017, 0.018, slate),
                    ((0.029, y + 0.008, z - 0.002), 0.016, 0.016, black),
                    ((0.012, y + 0.009, z), 0.017, 0.017, gun),
                    ((-0.014, y + 0.008, z), 0.017, 0.017, rubber),
                    ((-0.036, y, z + 0.002), 0.016, 0.016, black),
                    ((-0.045, y - 0.019, z + 0.005), 0.015, 0.015, gun),
                    ((-0.045, y - 0.036, z + 0.005), 0.013, 0.012, rubber),
                    ((-0.045, y - 0.042, z + 0.006), 0.011, 0.010, rubber),
                    ((-0.044, y - 0.047, z + 0.006), 0.008, 0.007, rubber),
                    ((-0.043, y - 0.049, z + 0.006), 0.004, 0.003, black),
                ],
                9,
                Z,
                power=0.83,
            )
            with at((0.076, y - 0.022, z), (-0.19, 0.31, -0.07)):
                box((0, 0, 0), (0.009, 0.027, 0.021), black, 0.001)
                box((0.005, 0, 0), (0.004, 0.020, 0.016), gun)
            with at((-0.060, y - 0.021, z + 0.005), (-0.11, 0.12, -0.15)):
                box((0, 0, 0), (0.003, 0.018, 0.022), black, 0.0006, None, 0.001)
                for j in range(3):
                    box((-0.002, -0.005 + j * 0.005, 0), (0.002, 0.0023, 0.014), gun)


def identity(name, code):
    for sign in (-1, 1):
        mark(
            name,
            (sign * 0.044, 0.050 - 0.013 * sign, -0.161),
            0.064,
            0.011,
            Y * sign,
            Z,
        )
        mark(
            code,
            (sign * 0.044, 0.050 + 0.034 * sign, -0.161),
            0.018,
            0.011,
            Y * sign,
            Z,
        )


def bezel(radius, depth, y, col, width=0.009, face=None):
    profile = [
        (radius * cos(tau * i / 28), radius * sin(tau * i / 28)) for i in range(28)
    ]
    loop(ORIGIN, profile, width, y, y + depth, col, 0.0014, face=face)


def vented_body(end, shade, stripe, ports):
    # The player grips the casing at y=.28. The length, pitch of the ports,
    # trim colour and terminal collar vary with the type of receiver.
    length = end - 0.104
    mid = end - 0.5 * length
    box((0, mid, -0.119), (0.103, length, 0.097), shade, 0.003, None, 0.023)
    cylinder((0, end, -0.119), Y, 0.024, 0.049, black, 12, 0.002, smooth=False)
    cylinder(
        (0, end + 0.011, -0.119), Y, 0.011, 0.048, stripe, 12, 0.0015, smooth=False
    )
    for side in [-1, 1]:
        for i in range(ports):
            y = 0.14 + i * (length - 0.052) / ports
            with at((side * 0.052, y, -0.115), (-0.33, 0, 0)):
                box((0, 0, 0), (0.005, 0.018, 0.031), black, 0.001, None, 0.003)
                box((side * 0.003, 0, 0), (0.002, 0.014, 0.025), void)
                box((side * 0.004, 0, -0.014), (0.001, 0.016, 0.0015), steel)
        box((side * 0.049, mid, -0.143), (0.013, length - 0.032, 0.01), gun, 0.001)
        box((side * 0.056, mid, -0.141), (0.001, length - 0.042, 0.002), stripe)
        for y in (0.125, end - 0.025):
            screw((side * 0.054, y, -0.113), side * X, 0.006)
    box((0, mid, -0.07), (0.047, length, 0.012), black, 0.001)
    for j in range(int(length / 0.018)):
        box((0, 0.114 + j * 0.018, -0.062), (0.052, 0.011, 0.009), gun, 0.001)


def marlin():
    with assembly("MarlinFront"):
        identity("MARLIN", "9")
        vented_body(0.327, blue, ice, 6)
        # Compact ceramic nose and three vent slots.
        lathe(
            (0, 0, -0.119),
            Y,
            [
                (0.33, 0.029, steel),
                (0.353, 0.029, gun),
                (0.359, 0.035, blue),
                (0.399, 0.035, blue),
                (0.402, 0.035, ice),
                (0.411, 0.035, black),
                (0.417, 0.033, slate),
                (0.42, 0.032, void),
            ],
            16,
        )
        for j in range(8):
            with at((0, 0, -0.119), (0, tau * j / 8, 0)):
                box((0, 0.381, 0.0345), (0.009, 0.025, 0.003), void, 0.001)
        # Broad open sight with a thin cyan edge. Keep the aperture clear.
        box((0, -0.025, -0.051), (0.108, 0.125, 0.038), blue, 0.004, None, 0.015)
        edge_profile = [
            (-0.069, -0.039),
            (0.069, -0.039),
            (0.076, -0.024),
            (0.072, 0.027),
            (0.06, 0.04),
            (-0.06, 0.04),
            (-0.072, 0.027),
            (-0.076, -0.024),
        ]
        loop(ORIGIN, edge_profile, 0.01, -0.049, -0.013, slate, 0.0014, face=blue)
        loop(
            ORIGIN,
            [(0.96 * x, 0.96 * z) for x, z in edge_profile],
            0.004,
            -0.051,
            -0.047,
            ice,
            0.0005,
        )
        box((0, -0.085, -0.049), (0.083, 0.014, 0.021), gun, 0.002)
        mark("MARLIN", (0, -0.0922, -0.048), 0.045, 0.009)
        for side in [-1, 1]:
            cylinder((side * 0.055, -0.003, -0.048), X, 0.025, 0.017, gun, 12, 0.002)
            screw((side * 0.068, -0.003, -0.048), side * X, 0.008)
            box((side * 0.036, -0.0925, -0.05), (0.005, 0.001, 0.006), ice)
            for j in range(4):
                box(
                    (side * 0.034, -0.109 - j * 0.013, -0.066),
                    (0.013, 0.005, 0.005),
                    blue,
                )
    with assembly("MarlinMagazine", (0, 0.052, -0.207)):
        box((0, 0.052, -0.202), (0.068, 0.088, 0.05), blue, 0.003, None, 0.006)
        with at((0, 0.052, -0.205), (0.10, 0, 0)):
            box((0, 0, -0.104), (0.05, 0.064, 0.218), gun, 0.002, None, 0.007)
            for side in [-1, 1]:
                for y in (-0.016, 0, 0.016):
                    box((0.025 * side, y, -0.105), (0.003, 0.008, 0.153), black, 0.001)
                mark("MARLIN", (side * 0.026, 0, -0.19), 0.043, 0.009, side * Y, Z)
            box((0, 0, -0.199), (0.056, 0.07, 0.006), ice, 0.001)
            box((0, 0, -0.217), (0.065, 0.082, 0.029), blue, 0.003, None, 0.006)


def breaker():
    with assembly("BreakerFront"):
        identity("BREAKER", "8")
        cylinder((0, 0.4, -0.098), Y, 0.598, 0.032, gun, 16, 0.002)
        cylinder((0, 0.332, -0.148), Y, 0.475, 0.029, black, 16, 0.001)
        # Ribbed safety orange forearm and shell tube.
        box((0, 0.282, -0.137), (0.094, 0.31, 0.084), 0xBB4C1F, 0.004, None, 0.022)
        for j in range(15):
            box(
                (0, 0.148 + 0.019 * j, -0.138),
                (0.101, 0.009, 0.089),
                rubber,
                0.0015,
                None,
                0.019,
            )
        for y, r, length, col in [
            (0.45, 0.037, 0.016, gun),
            (0.50, 0.034, 0.027, slate),
            (0.605, 0.035, 0.027, gun),
            (0.664, 0.036, 0.058, black),
            (0.692, 0.037, 0.006, tangerine),
            (0.7005, 0.0365, 0.012, gun),
            (0.709, 0.031, 0.005, void),
        ]:
            cylinder((0, y, -0.098), Y, length, r, col, 16, 0.001)
        cylinder((0, 0.569, -0.148), Y, 0.009, 0.032, slate, 16, 0.001)
        box((0, 0.51, -0.12), (0.052, 0.034, 0.091), slate, 0.003)
        for side in (-1, 1):
            screw((side * 0.027, 0.51, -0.121), side * X, 0.009)
            # Spare shells on a parallel saddle, brass rims towards the player.
            for i in range(3):
                y = 0.14 + i * 0.057
                x = side * 0.062
                cylinder((x, y, -0.106), Z, 0.075, 0.018, 0xA33B29, 12, 0.001)
                cylinder((x, y, -0.067), Z, 0.014, 0.019, brass, 12, 0.001)
                cylinder((x, y, -0.06), Z, 0.003, 0.007, steel, 12, 0.0005)
                box((x, y, -0.122), (0.046, 0.045, 0.022), gun, 0.0015, None, 0.01)
        # Open rear notch, bright fibre bead.
        box((0, -0.011, -0.055), (0.11, 0.082, 0.041), gun, 0.003, None, 0.011)
        for side in [-1, 1]:
            with at((side * 0.042, -0.018, -0.027), (0, 0.24 * side, 0)):
                box((0, 0, 0.007), (0.028, 0.056, 0.063), black, 0.0025, None, 0.006)
                box((0, -0.0285, 0.016), (0.009, 0.002, 0.024), chalk, 0.0008)
            screw((side * 0.056, -0.021, -0.056), side * X, 0.01)
        mark("BREAKER", (0, -0.0524, -0.05), 0.052, 0.009)
        box((0, 0.619, -0.042), (0.021, 0.04, 0.052), gun, 0.002)
        cylinder((0, 0.619, -0.014), Y, 0.044, 0.006, WHITE, 12, 0.001, accent)
    with assembly("BreakerMagazine", (0, 0.052, -0.207)):
        box((0, 0.052, -0.211), (0.067, 0.089, 0.063), black, 0.003, None, 0.009)
        cylinder((0, 0.052, -0.29), Y, 0.106, 0.087, black, 24, 0.004)
        for i in range(20):
            with at((0, 0.052, -0.29), (0, i * tau / 20, 0)):
                box((0, 0, 0.086), (0.012, 0.098, 0.009), gun, 0.001)
        for side in (-1, 1):
            for depth, r, col in [
                (0.054, 0.083, slate),
                (0.057, 0.072, black),
                (0.06, 0.066, gun),
                (0.063, 0.037, slate),
                (0.066, 0.029, tangerine),
            ]:
                cylinder((0, 0.052 + side * depth, -0.29), Y, 0.006, r, col, 20, 0.001)
            screw((0, 0.052 + side * 0.07, -0.29), side * Y, 0.016)


def osprey():
    with assembly("OspreyFront"):
        identity("OSPREY", "12")
        vented_body(0.531, 0x635D4B, brass, 12)
        cylinder((0, 0.65, -0.119), Y, 0.219, 0.023, alloy, 16, 0.0015)
        cylinder((0, 0.722, -0.119), Y, 0.138, 0.034, black, 16, 0.002)
        for j in range(6):
            cylinder((0, 0.669 + 0.02 * j, -0.119), Y, 0.011, 0.036, gun, 16, 0.001)
        # Magnified tube with multiple raised bands and directional index marks.
        box((0, -0.001, -0.068), (0.082, 0.271, 0.03), gun, 0.003)
        for y in (-0.073, 0.078):
            box((0, y, -0.056), (0.11, 0.042, 0.038), 0x756A52, 0.0025, None, 0.01)
            for side in (-1, 1):
                screw((side * 0.056, y, -0.056), side * X, 0.01)
        bezel(0.055, 0.272, -0.129, gun)
        for y in (-0.101, 0.054):
            bezel(0.061, 0.044, y, 0x736954)
        bezel(0.062, 0.057, -0.158, black)
        bezel(0.064, 0.012, -0.161, slate)
        bezel(0.061, 0.006, -0.166, black, 0.012)
        bezel(0.057, 0.005, -0.17, brass, 0.004)
        bezel(0.068, 0.087, 0.114, 0x5E584B)
        bezel(0.071, 0.023, 0.19, gun)
        for j in range(30):
            with at((0, 0, 0), (0, tau * j / 30, 0)):
                box((0, -0.128, 0.062), (0.006, 0.035, 0.004), slate, 0.0007)
                box(
                    (0, -0.161, 0.058), (0.002, 0.002, 0.003 if j % 5 else 0.006), chalk
                )
        for axis in (Z, X, -X):
            cylinder(axis * 0.063, axis, 0.033, 0.031, black, 16, 0.002)
            cylinder(axis * 0.084, axis, 0.024, 0.034, slate, 20, 0.002)
            cylinder(axis * 0.095, axis, 0.006, 0.031, black, 20, 0.001)
            screw(axis * 0.098, axis, 0.011)
        mark("OSPREY", (0, -0.1375, -0.067), 0.045, 0.008)
    with assembly("OspreyMagazine", (0, 0.052, -0.207)):
        box((0, 0.052, -0.248), (0.071, 0.107, 0.13), 0x827256, 0.003, None, 0.008)
        for side in [-1, 1]:
            for j in range(5):
                box(
                    (side * 0.036, 0.015 + j * 0.018, -0.248),
                    (0.006, 0.011, 0.081),
                    0x4D4B40,
                    0.001,
                )
        box((0, 0.052, -0.31), (0.079, 0.113, 0.016), rubber, 0.002)


def export():
    with assembly("Receiver"):
        action()
    with assembly("KestrelFront"):
        identity("KESTREL", "M4")
        handguard()
        illuminator()
        built_in_optic()
    marlin()
    breaker()
    osprey()
    carrier()
    magazine()
    stock()
    attachments()
    support_hand()
    trigger_hand()
    muzzle()
    path = ROOT / "assets" / "kestrel.glb"
    result = bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        export_animations=False,
        export_vertex_color="ACTIVE",
        export_image_format="AUTO",
        export_copyright="Saltline - original rescue equipment",
    )
    if "FINISHED" not in result:
        raise RuntimeError(f"Failed to export {path.name}")
    print(f"Written {path.name} ({path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    export()
