"""Rebuild Rescue Seven, the lifeboat and the patrol launches with Blender 5, in the Saltline project root.

    blender -b --factory-startup -P tools/rescue_asset.py

Model coordinates are metres, +Y forward and Z up. glTF uses -Z forward.
The cockpit, door and hull are lofted from the same set of stations. Each
rotor gets its own local origin for the flight renderer. No external art.
"""

import itertools
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector as V

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'rescue.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)

X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
STEEL = 0x889495
POLISHED = 0xB6C0BC
PRIMER = 0x626C6B
SLATE = 0x3D505C
DUSK = 0x2D3D49
EDGE = 0x26343C
COAL = 0x19222A
TIRE = 0x161B22
VOID = 0x090C10
BLACK = 0x10171E
ORANGE = 0xFF641A
SIGNAL = 0xFF8234
RED = 0xDA301A
OXIDE = 0xA93B17
LEMON = 0xFFC845
WHITE = 0xFAF7E6
IVORY = 0xE5E5D5
GLASS = 0x365365
# Emitter texture palette indices. The fourth emitter lights the open doorway.
WHITE_LAMP, PORT, STARBOARD, AMBER = range(4)
BODY, WINDOW, LAMP = range(3)


def linear(rgb):
    return tuple((((rgb >> k) & 255) / 255) ** 2.2 for k in (16, 8, 0)) + (1,)


def image(name, values):
    h, w = values.shape[:2]
    art = bpy.data.images.new(name, width=w, height=h, alpha=False)
    art.pixels.foreach_set(np.ascontiguousarray(values, dtype=np.float32).ravel())
    art.pack()
    return art


def materials():
    def pbr(name, roughness, metal):
        m = bpy.data.materials.new(name)
        nt = m.node_tree
        p = nt.nodes['Principled BSDF']
        p.inputs['Roughness'].default_value = roughness
        p.inputs['Metallic'].default_value = metal
        return m, nt, p

    # Shared salt bloom, grime runoff and paint chips. Tiling with wrapped
    # coordinates keeps UV seams out of the middle of a fuselage panel.
    rng = np.random.default_rng(711)
    size = 192

    def noise(sx, sy):
        g = rng.normal(size=(size // sy, size // sx))

        def blend(a, step, axis):
            i = np.arange(size) / step
            x = i.astype(int)
            f = (i - x).reshape((-1, 1) if axis == 0 else (1, -1))
            return np.take(a, x, axis=axis) * (1 - f) + np.take(a, x + 1, axis=axis, mode='wrap') * f

        return blend(blend(g, sx, 1), sy, 0)

    v = 0.915 + 0.038 * noise(1, 1) + 0.036 * noise(8, 8) + 0.03 * noise(4, 32)
    for _ in range(96):
        x, y = rng.integers(0, size, 2)
        n = int(rng.uniform(2, 13))
        m = np.arange(n)
        v[(y + (m * rng.uniform(-0.42, 0.42)).astype(int)) % size, (x + m) % size] -= rng.uniform(
            0.08, 0.29
        )
    rgb = np.ones((size, size, 4))
    rgb[:, :, :3] = v.clip(0.4, 1)[:, :, None] ** 2.2

    coat, nt, p = pbr('Salt-bloom marine enamel', 0.41, 0.27)
    n = nt.nodes.new('ShaderNodeTexImage')
    n.image = image('Salt bloom', rgb)
    tint = nt.nodes.new('ShaderNodeVertexColor')
    tint.layer_name = 'Paint'
    mul = nt.nodes.new('ShaderNodeMixRGB')
    mul.blend_type = 'MULTIPLY'
    mul.inputs[0].default_value = 1
    nt.links.new(n.outputs['Color'], mul.inputs[1])
    nt.links.new(tint.outputs['Color'], mul.inputs[2])
    nt.links.new(mul.outputs[0], p.inputs['Base Color'])

    glass, nt, p = pbr('Smoke laminated windscreen', 0.105, 0.35)
    p.inputs['Base Color'].default_value = linear(GLASS)
    p.inputs['Alpha'].default_value = 0.37
    glass.surface_render_method = 'BLENDED'
    glass.use_backface_culling = True
    lights, nt, p = pbr('Seven navigation lights', 0.23, 0.0)
    a = np.array([linear(i) for i in (0xFFF2CC, 0xFF2605, 0x22FF9C, 0xFF8116)])
    n = nt.nodes.new('ShaderNodeTexImage')
    n.image = image('Navigation', np.tile(np.repeat(a, 16, axis=0), (16, 1, 1)))
    nt.links.new(n.outputs['Color'], p.inputs['Base Color'])
    nt.links.new(n.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 3.5
    return coat, glass, lights


MATERIALS = materials()


class Assembly:
    def __init__(self, name, pivot=(0, 0, 0)):
        self.name = name
        self.pivot = V(pivot)
        self.verts, self.faces, self.props = [], [], []
        self.shared = {}
        self.group = 0
        self.bounds = set()

    def section(self):
        self.group += 1
        return self.group

    def face(self, points, color, outward, group=0, mat=BODY):
        points = tuple(map(V, points))
        n = (points[1] - points[0]).cross(points[2] - points[0])
        if n.dot(V(outward)) < 0:
            points = points[::-1]
        ids = []
        for pt in points:
            key = (group, *pt)
            if key not in self.shared:
                self.shared[key] = len(self.verts)
                self.verts.append(pt - self.pivot)
            ids.append(self.shared[key])
        if len(set(ids)) != len(ids):
            raise ValueError(('Coincident vertices', points))
        # Adjacent window seals legitimately share their edges and trim.
        corners = tuple(sorted(ids))
        if corners in self.bounds:
            return
        self.bounds.add(corners)
        self.faces.append(ids)
        self.props.append((color, bool(group), mat))

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces, shade_flat=False)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = self.pivot
        for m in MATERIALS:
            mesh.materials.append(m)
        mesh.uv_layers.new(name='Sheet')
        tint = mesh.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='CORNER')
        uv = mesh.uv_layers['Sheet']
        for f, (color, smooth, mat) in zip(mesh.polygons, self.props):
            f.use_smooth = smooth
            f.material_index = mat
            rgba = linear(color) if mat == BODY else (1, 1, 1, 1)
            for loop in f.loop_indices:
                x, y, z = self.verts[mesh.loops[loop].vertex_index]
                uv.data[loop].uv = (
                    ((color + 0.5) / 4, 0.5)
                    if mat == LAMP
                    else ((y + x * 0.71) * 0.64, (z + x * 0.62) * 0.64)
                )
                tint.data[loop].color = rgba
        if mesh.validate():
            raise ValueError(f'Invalid mesh in {self.name}')
        print(self.name, 'faces', len(mesh.polygons), 'tris', sum(len(f) - 2 for f in self.faces))
        return obj


def quad(points, color, normal, group=0, mat=BODY):
    part.face(points, color, normal, group, mat)


def basis(axis):
    z = V(axis).normalized()
    x = z.cross(X if abs(z.x) < 0.85 else Y).normalized()
    return x, z.cross(x), z


def box(pos, size, color, axes=(X, Y, Z)):
    p = V(pos)
    u, v, w = [V(a) * (0.5 * d) for a, d in zip(axes, size)]
    for a, b, c in ((u, v, w), (v, w, u), (w, u, v)):
        for t in (-1, 1):
            q = p + c * t
            quad((q - a - b, q + a - b, q + a + b, q - a + b), color, c * t)


def blade(a, b, width, thick, color, normal=Z):
    line = V(b) - V(a)
    axis = line.normalized()
    side = V(normal).cross(axis).normalized()
    box((V(a) + V(b)) * 0.5, (line.length, width, thick), color, (axis, side, axis.cross(side)))


def turned(origin, axis, profile, colors, sides=12, caps=True, mat=BODY, smooth=True):
    # Profile is an ordered list of axial distance and radius pairs, allowing
    # inset rims and returns at the same cross section.
    u, v, w = basis(axis)
    vecs = [u * cos(tau * i / sides) + v * sin(tau * i / sides) for i in range(sides)]
    rings = [[V(origin) + w * t + q * r for q in vecs] for t, r in profile]
    g = part.section() if smooth else 0
    for j, (a, b) in enumerate(itertools.pairwise(rings)):
        t, r = profile[j]
        dt, dr = profile[j + 1][0] - t, profile[j + 1][1] - r
        color = colors[j] if isinstance(colors, (list, tuple)) else colors
        for i in range(sides):
            normal = (vecs[i - 1] + vecs[i]) * 0.5 * dt - w * dr
            quad((a[i - 1], a[i], b[i], b[i - 1]), color, normal, g, mat)
    if caps:
        c = colors if isinstance(colors, int) else colors[0]
        d = colors if isinstance(colors, int) else colors[-1]
        quad(rings[0], c, -w, 0, mat)
        quad(rings[-1], d, w, 0, mat)


def tube(a, b, r, color, sides=8, r2=None, caps=True, mat=BODY):
    axis = V(b) - V(a)
    turned(a, axis, [(0, r), (axis.length, r2 if r2 is not None else r)], color, sides, caps, mat)


def ball(pos, size, color, sides=10, rings=6, mat=BODY):
    p = V(pos)
    g = part.section()
    layers = []
    for j in range(rings):
        a = pi * ((j + 0.32) / (rings - 0.36) - 0.5)
        layers.append(
            [
                p
                + V(
                    (
                        cos(a) * sin(i * tau / sides) * size[0],
                        cos(a) * cos(i * tau / sides) * size[1],
                        sin(a) * size[2],
                    )
                )
                for i in range(sides)
            ]
        )
    for j, (low, high) in enumerate(itertools.pairwise(layers)):
        for i in range(sides):
            corner = (low[i - 1], low[i], high[i], high[i - 1])
            quad(corner, color, sum(corner, V()) / 4 - p, g, mat)
    quad(layers[0], color, -Z, g, mat)
    quad(layers[-1], color, Z, g, mat)


def line(points, radius, color, sides=5):
    pts = list(map(V, points))
    for a, b in itertools.pairwise(pts):
        gap = (b - a).normalized() * radius * 0.32
        tube(a - gap, b + gap, radius, color, sides, caps=False)


def prism(points, depth, color, edge=None):
    # A flat polygon with sidewalls. depth is a 3-vector.
    pts = list(map(V, points))
    shift = V(depth)
    other = [p + shift for p in pts]
    quad(pts, color, -shift)
    quad(other, color, shift)
    center = sum(pts, V()) / len(pts)
    for i in range(len(pts)):
        a, b = pts[i - 1], pts[i]
        quad((a, b, b + shift, a + shift), edge or color, (a + b) * 0.5 - center)


# A minimal stencilled alphabet cut into the airframe geometry. Face the
# lettering toward each side independently so port and starboard both read.
GLYPHS = {
    '0': [
        [
            (0.17, 0),
            (0.48, 0),
            (0.62, 0.14),
            (0.62, 0.86),
            (0.48, 1),
            (0.17, 1),
            (0.03, 0.86),
            (0.03, 0.14),
            (0.17, 0),
        ]
    ],
    '7': [[(0, 1), (0.62, 1), (0.62, 0.86), (0.14, 0)]],
    'R': [
        [(0.03, 0), (0.03, 1), (0.49, 1), (0.62, 0.89), (0.62, 0.62), (0.49, 0.49), (0.03, 0.49)],
        [(0.32, 0.49), (0.62, 0)],
    ],
    'E': [[(0.62, 0), (0.03, 0), (0.03, 1), (0.62, 1)], [(0.03, 0.50), (0.53, 0.50)]],
    'S': [
        [
            (0.61, 0.85),
            (0.49, 1),
            (0.15, 1),
            (0.03, 0.88),
            (0.03, 0.65),
            (0.16, 0.54),
            (0.5, 0.46),
            (0.62, 0.36),
            (0.62, 0.12),
            (0.48, 0),
            (0.16, 0),
            (0.03, 0.13),
        ]
    ],
    'C': [
        [
            (0.61, 0.84),
            (0.47, 1),
            (0.15, 1),
            (0.03, 0.87),
            (0.03, 0.13),
            (0.15, 0),
            (0.47, 0),
            (0.61, 0.16),
        ]
    ],
    'U': [[(0.03, 1), (0.03, 0.16), (0.17, 0), (0.48, 0), (0.62, 0.16), (0.62, 1)]],
    'A': [[(0.03, 0), (0.25, 1), (0.4, 1), (0.62, 0)], [(0.15, 0.35), (0.5, 0.35)]],
}


def stencil(label, center, right, up, height, color, weight=0.15, slant=0.0, project=None):
    right, up = V(right), V(up)
    n = right.cross(up)
    gap = 0.93
    offset = -(0.65 + (len(label) - 1) * gap) * 0.5

    def point(x, y):
        return V(center) + ((x + offset + slant * (y - 0.5)) * right + (y - 0.5) * up) * height

    for letter in label:
        for path in GLYPHS.get(letter, []):
            p = [point(*pt) for pt in path]
            v = [(b - a).normalized() for a, b in itertools.pairwise(p)]
            edges = []
            # Trim corners with a miter, to avoid rounded or overlapping glyphs.
            for j, pt in enumerate(p):
                t0 = v[j - 1] if j or p[-1] == p[0] else v[0]
                t1 = v[j] if j < len(v) else v[0] if p[-1] == p[0] else v[-1]
                q = (t0 + t1).normalized()
                m = n.cross(q).normalized() * (height * weight * 0.5 / max(0.4, q.dot(t0)))
                edges.append((pt - m, pt + m))
            for (a, b), (c, d) in itertools.pairwise(edges):
                if project is None:
                    quad((a, b, d, c), color, n)
                else:
                    # Wrap longer strokes around the tail boom.
                    count = int(max((c - a).length, (d - b).length) / 0.045) + 1
                    for j in range(count):
                        t = j / count
                        u = (j + 1) / count
                        quad(
                            [
                                project(p)
                                for p in (a.lerp(c, t), b.lerp(d, t), b.lerp(d, u), a.lerp(c, u))
                            ],
                            color,
                            n,
                        )
        offset += gap


def bars(center, right, up, height, color, project=None):
    r, u = V(right) * height, V(up) * height
    for j in (-1, 0, 1):
        p = V(center) + r * 0.38 * j
        pts = [
            p + r * i + u * k for i, k in ((-0.415, -0.5), (-0.145, -0.5), (0.415, 0.5), (0.145, 0.5))
        ]
        quad([project(q) for q in pts] if project else pts, color, r.cross(u))


# Station -> half beam, floor, crown. The rear contour joins the tail fairing.
STATIONS = {
    -3.22: (0.335, 0.016, 0.89),
    -3.02: (0.447, -0.166, 0.945),
    -2.56: (0.735, -0.489, 1.036),
    -2.12: (0.971, -0.777, 1.084),
    -1.72: (1.105, -0.944, 1.105),
    -1.35: (1.164, -1.020, 1.126),
    -1.09: (1.181, -1.034, 1.141),
    -0.89: (1.188, -1.040, 1.152),
    -0.29: (1.19, -1.042, 1.154),
    0.13: (1.19, -1.042, 1.155),
    0.68: (1.178, -1.036, 1.14),
    0.86: (1.162, -1.026, 1.132),
    1.03: (1.152, -1.015, 1.122),
    1.27: (1.135, -1.006, 1.108),
    1.75: (1.088, -0.977, 1.061),
    2.19: (1.014, -0.942, 0.961),
    2.54: (0.91, -0.891, 0.763),
    2.93: (0.768, -0.823, 0.492),
    3.22: (0.605, -0.721, 0.191),
    3.40: (0.465, -0.615, 0.05),
    3.54: (0.302, -0.512, -0.071),
    3.62: (0.125, -0.397, -0.165),
}
# Half profile from belly centerline to crown, proceeding up the side.
FRAME = [
    (0, 0),
    (0.53, 0.01),
    (0.78, 0.057),
    (0.928, 0.13),
    (0.983, 0.217),
    (1, 0.344),
    (1, 0.435),
    (1, 0.644),
    (0.983, 0.757),
    (0.944, 0.844),
    (0.818, 0.937),
    (0.59, 0.992),
    (0, 1),
]


def skin(y, i, s, off=0.0):
    """Map fractional station and frame indices onto the outer skin."""
    if y not in STATIONS:
        a = max(x for x in STATIONS if x < y)
        b = min(x for x in STATIONS if x > y)
        return skin(a, i, s, off).lerp(skin(b, i, s, off), (y - a) / (b - a))
    if i != int(i):
        return skin(y, int(i), s, off).lerp(skin(y, int(i + 1), s, off), i - int(i))
    w, lo, hi = STATIONS[y]
    x, z = FRAME[int(i)]
    return V((s * x * (w + off), y, lo + z * (hi - lo) + (2 * z - 1) * off))


def strip(side, a, b, i, j, color, off=0.005):
    pts = [skin(y, h, side, off) for y, h in ((a, i), (a, j), (b, j), (b, i))]
    h = (i + j) / 2
    if h != int(h):
        f = FRAME[int(h) + 1][1] - FRAME[int(h)][1]
        g = FRAME[int(h) + 1][0] - FRAME[int(h)][0]
        n = V((side * f, 0, -g))
    else:
        n = V((side * FRAME[int(h)][0], 0, 2 * FRAME[int(h)][1] - 1))
    quad(pts, color, n)


def bands(s, y0, y1, f0, f1, color, off=0.005):
    y = [y0] + [k for k in STATIONS if y0 < k < y1] + [y1]
    f = [f0] + [k for k in range(13) if f0 < k < f1] + [f1]
    for a, b in itertools.pairwise(y):
        for i, j in itertools.pairwise(f):
            strip(s, a, b, i, j, color, off)


def window_frame(s, a, b, i, j, thick=0.048, cap=COAL):
    for y in (a, b):
        bands(s, y - thick, y + thick, i, j, cap, 0.011)
    for h in (i, j):
        if h < 12:
            bands(s, a - thick, b + thick, h - 0.165, h + 0.165, cap, 0.013)
    for y in (a, b):
        bands(s, y - 0.009, y + 0.009, i, j, SLATE, 0.017)
    bands(s, a, b, i - 0.025, i + 0.025, STEEL, 0.022)


def cabin():
    stations = list(STATIONS)
    for s in (-1, 1):
        for surf in (BODY, WINDOW):
            g = part.section()
            for a, b in itertools.pairwise(stations):
                for i in range(12):
                    open_door = s > 0 and -1.09 <= a < 0.68 and 3 <= i < 9
                    cockpit = 1.03 <= a < 2.19 and 6 <= i < 9
                    skylight = 1.27 <= a < 2.19 and i == 10
                    windows = s < 0 and -1.09 <= a < 0.68 and 6 <= i < 9
                    windscreen = (2.19 <= a < 3.22 and 8 <= i) or (2.19 <= a < 2.93 and 6 <= i < 8)
                    chin = 1.75 <= a < 2.54 and 3 <= i < 5
                    if open_door or bool(cockpit or skylight or windows or windscreen or chin) != (
                        surf == WINDOW
                    ):
                        continue
                    color = DUSK if i < 3 or i >= 10 else SLATE
                    if i < 2:
                        color = EDGE
                    # Rescue orange lower nose, cowl and sweeping tail-root sash.
                    if a >= 1.03 and i in (4, 5):
                        color = ORANGE if i == 4 else SIGNAL
                    if a >= 3.22 and i >= 6:
                        color = ORANGE if i < 9 else DUSK
                    if -0.89 <= a < 1.03 and i in (9, 10):
                        color = ORANGE
                    if 0.68 <= a < 1.03 and 3 <= i < 9:
                        color = ORANGE
                    if -2.12 <= a < -1.72 and i >= 3:
                        color = ORANGE
                    if -1.09 <= a < 0.68 and 3 <= i < 6:
                        color = DUSK
                    if surf == WINDOW:
                        color = GLASS
                    pts = [skin(y, h, s) for y, h in ((a, i), (a, i + 1), (b, i + 1), (b, i))]
                    # On the right side the station vector crosses the
                    # frame vector outward, including over the curved nose.
                    n = (pts[3] - pts[0]).cross(pts[1] - pts[0]) * s
                    quad(pts, color, n, g, surf)
        for y, t in ((-3.22, -Y), (3.62, Y)):
            quad([skin(y, i, s) for i in range(13)], DUSK if y < 0 else ORANGE, t)

        window_frame(s, 1.03, 2.19, 6, 9)
        window_frame(s, 1.75, 2.54, 3, 5, thick=0.034)
        window_frame(s, 1.27, 2.19, 10, 11, thick=0.025)
        window_frame(s, 2.19, 3.22, 8, 12)
        window_frame(s, 2.19, 2.93, 6, 8, thick=0.035)
        # Center mullion, rubber seals and windscreen wipers.
        bands(s, 2.19, 3.22, 11.90, 12, COAL, 0.024)
        bands(s, 3.22, 3.41, 8.84, 9.21, COAL, 0.019)
        line(
            [skin(3.22, 10.5, s, 0.046), skin(2.93, 11.44, s, 0.048), skin(2.54, 11.40, s, 0.048)],
            0.013,
            BLACK,
        )
        line([skin(2.54, 10.8, s, 0.052), skin(2.54, 11.69, s, 0.052)], 0.019, COAL)
        # Cockpit and service hatch joints.
        for y in (-2.56, -1.35, 0.86, 2.19, 3.4):
            bands(s, y - 0.007, y + 0.007, 0.8, 7.93 if y != 2.19 else 2.8, COAL, 0.008)
        bands(s, -1.35, 1.03, 9.4, 9.48, BLACK, 0.012)
        bands(s, -1.35, 1.03, 9.48, 9.55, STEEL, 0.016)
        bands(s, -2.12, -2.055, 3, 10, WHITE, 0.011)
        bands(s, 0.68, 0.752, 3, 9, IVORY, 0.012)
        bands(s, 1.03, 3.22, 5.68, 5.83, IVORY, 0.010)
        bands(s, 3.22, 3.62, 5.68, 5.83, IVORY, 0.011)
        bands(s, 1.08, 1.64, 4.05, 4.38, DUSK, 0.014)
        for i in range(5):
            strip(s, 1.123 + i * 0.074, 1.144 + i * 0.074, 4.09, 4.31, PRIMER, 0.021)
        for h in (4.164, 4.34, 4.515):
            strip(s, 1.397, 1.636, h, h + 0.07, IVORY, 0.025)
        strip(s, 1.357, 1.659, 4.59, 4.72, LEMON, 0.024)
        # Yellow quick release panel.
        bands(s, 0.9, 0.966, 6.9, 7.45, LEMON, 0.026)
        bands(s, 0.916, 0.95, 6.993, 7.313, BLACK, 0.031)
        for y in (2.54, 2.716, 2.892):
            strip(s, y, y + 0.074, 5.09, 5.19, IVORY, 0.021)
        bands(s, 1.03, 1.75, 3.14, 3.23, COAL, 0.011)
        bands(s, 2.54, 3.22, 3.8, 4.0, ORANGE, 0.010)
        # Riveting along the service hatches.
        for y in (-1.38, 0.795, 1.0):
            for h in np.linspace(3.2, 8.8, 11):
                strip(s, y - 0.010, y + 0.010, h - 0.045, h + 0.045, STEEL, 0.019)
        for y in np.linspace(-1.29, 0.84, 20):
            strip(s, y - 0.011, y + 0.011, 9.06, 9.16, POLISHED, 0.018)
        # Door latches, foot hold and pitot probe.
        box(skin(1.186, 5.32, s, 0.024), (0.048, 0.20, 0.056), COAL)
        tube(skin(1.13, 5.35, s, 0.060), skin(1.26, 5.35, s, 0.060), 0.012, STEEL)
        for y in (1.87, 2.03):
            box(skin(y, 5.2, s, 0.005), (0.048, 0.062, 0.045), DUSK)
        line(
            [skin(3.18, 6.95, s), V((0.84 * s, 3.25, -0.065)), V((0.83 * s, 3.66, -0.08))], 0.015, PRIMER
        )
        tube((0.83 * s, 3.66, -0.08), (0.83 * s, 3.81, -0.08), 0.009, STEEL, 6)
        if s < 0:
            window_frame(s, -1.09, 0.68, 6, 9)
            bands(s, -0.312, -0.25, 6, 9, COAL, 0.008)
            window_frame(s, -1.09, 0.68, 3, 9, thick=0.02, cap=EDGE)
            box(skin(0.45, 5.26, s, 0.017), (0.05, 0.16, 0.042), BLACK)
            stencil('07', (-1.204, -0.298, -0.369), -Y, Z, 0.402, WHITE, 0.18, 0.04)
            bars((-1.20, -0.868, -0.356), -Y, Z, 0.18, ORANGE)
        else:
            window_frame(s, -1.09, 0.68, 3, 9, thick=0.055)
            # A recessed door well with rail, amber edge reflectors and
            # step lighting. The shutter slides underneath the aft panel.
            box((1.124, -0.202, 0.816), (0.175, 1.91, 0.083), COAL)
            box((1.185, -0.202, 0.844), (0.061, 1.92, 0.032), STEEL)
            for y in (-1.09, 0.68):
                box((1.092, y, 0.016), (0.109, 0.055, 1.49), EDGE)
                tube((1.11, y, -0.565), (1.11, y, 0.555), 0.021, LEMON, 7)
            for y in (-0.88, 0.47):
                box((1.217, y, 0.874), (0.021, 0.155, 0.042), IVORY)
            tube((1.073, -0.5, 0.737), (1.073, 0.15, 0.737), 0.021, AMBER, 6, mat=LAMP)
            box((1.058, -0.22, -0.742), (0.26, 1.85, 0.068), STEEL)

    # Cockpit floor, insulated bulkheads and ceiling exposed at the doorway.
    box((0, -0.028, -0.754), (2.19, 2.775, 0.085), EDGE)
    box((0, -1.294, 0.023), (2.14, 0.092, 1.596), COAL)
    box((0, -0.052, 0.846), (2.115, 2.58, 0.082), DUSK)
    for y in (-1.0, -0.242, 0.485):
        box((0, y, 0.78), (2.07, 0.049, 0.078), EDGE)
        box((0, y, -0.705), (2.035, 0.042, 0.013), PRIMER)
    for x in (-0.85, -0.29, 0.29, 0.85):
        box((x, -0.105, -0.7), (0.029, 2.00, 0.012), BLACK)
    # Cabin seating, webbing and a rescue pack. Amber glows pick up the
    # edge of the open bay without a lamp for each occupant.
    for idx, y in enumerate((-0.858, -0.275, 0.302)):
        box((-0.766, y, -0.025), (0.112, 0.514, 1.005), EDGE)
        box((-0.61, y, -0.35), (0.48, 0.53, 0.157), SLATE)
        box((-0.705, y, 0.32), (0.13, 0.38, 0.38), DUSK)
        for sign in (-1, 1):
            blade(
                (-0.67, y + sign * 0.12, 0.45),
                (-0.604, y - sign * 0.12, -0.27),
                0.057,
                0.029,
                ORANGE if idx == 1 else STEEL,
                X,
            )
            tube((-0.778, y + 0.18 * sign, -0.704), (-0.477, y + 0.18 * sign, -0.42), 0.024, PRIMER, 6)
        box((-0.55, y, -0.063), (0.03, 0.121, 0.085), LEMON)
    box((0.065, -1.105, -0.425), (0.563, 0.32, 0.485), OXIDE)
    box((0.064, -1.102, -0.205), (0.557, 0.337, 0.103), ORANGE)
    for x in (-0.1, 0.218):
        box((x, -1.11, -0.415), (0.04, 0.347, 0.518), COAL)
    # Windscreen instrument panel, control sticks and two helmeted pilots.
    box((0, 1.017, -0.285), (1.88, 0.105, 0.726), COAL)
    box((0, 1.693, -0.631), (1.61, 1.33, 0.111), DUSK)
    box((0, 2.404, -0.022), (1.594, 0.448, 0.215), BLACK)
    box((0, 2.45, 0.071), (1.579, 0.47, 0.108), DUSK)
    for s in (-1, 1):
        box((s * 0.558, 1.36, 0.065), (0.46, 0.198, 0.91), COAL)
        box((s * 0.558, 1.41, 0.43), (0.37, 0.212, 0.35), BLACK)
        ball((s * 0.54, 1.64, 0.081), (0.258, 0.192, 0.362), OXIDE)
        box((s * 0.543, 1.739, 0.121), (0.374, 0.235, 0.412), DUSK)
        ball((s * 0.545, 1.76, 0.488), (0.194, 0.201, 0.23), 0xA58E61)
        tube((s * 0.672, 1.717, 0.531), (s * 0.738, 1.717, 0.53), 0.091, PRIMER, 8)
        ball((s * 0.545, 1.849, 0.476), (0.181, 0.161, 0.131), BLACK)
        ball((s * 0.728, 1.727, 0.462), (0.06, 0.087, 0.103), EDGE, 8, 5)
        line([(s * 0.798, 1.746, 0.49), (s * 0.784, 1.86, 0.393), (s * 0.59, 1.969, 0.373)], 0.015, COAL)
        tube((s * 0.697, 1.707, 0.46), (s * 0.811, 1.707, 0.455), 0.054, ORANGE, 8)
        for u in (-1, 1):
            a = s * 0.54 + u * 0.188
            tube((a, 1.68, 0.217), (a, 1.845, -0.042), 0.088, ORANGE, 7, 0.065)
            tube((a, 1.845, -0.042), (a, 2.06, 0.056), 0.077, DUSK, 7, 0.052)
            tube((a, 2.035, -0.256), (a, 2.08, 0.062), 0.025, BLACK, 6)
            box((s * 0.54 + u * 0.111, 2.171, 0.068), (0.176, 0.027, 0.105), 0x33939A)
        # Chin window mullion and sill.
        tube((1.003 * s, 1.75, -0.11), (0.865 * s, 2.54, -0.12), 0.024, COAL, 6)


def bow_gear():
    # IR ball and stabilised white searchlight. Keep this local point in
    # sync with the spotlight origin in the runtime flight scene.
    for s in (-1, 1):
        lamp = s < 0
        center = V((s * 0.393, 2.718, -0.937))
        aiming = V((0, 0.8, -0.6))
        box((s * 0.393, 2.676, -0.727), (0.272, 0.301, 0.204), EDGE)
        ball(center, (0.237, 0.237, 0.237), SLATE if lamp else EDGE, 12, 8)
        for j in (-1, 1):
            arm = center + X * (j * 0.224)
            tube(arm, arm + Z * 0.278, 0.04, PRIMER, 6)
            tube(arm, arm + X * (j * 0.053), 0.062, BLACK, 8)
        turned(
            center,
            aiming,
            [(0.126, 0.152), (0.208, 0.17), (0.238, 0.17), (0.25, 0.133)],
            [EDGE, STEEL, COAL],
            16,
            False,
        )
        if lamp:
            tube(center + aiming * 0.241, center + aiming * 0.252, 0.133, WHITE_LAMP, 16, mat=LAMP)
        else:
            tube(center + aiming * 0.238, center + aiming * 0.252, 0.135, BLACK, 14)
            for dx, r in ((-0.057, 0.055), (0.057, 0.045)):
                off = center + X * dx
                tube(off + aiming * 0.25, off + aiming * 0.261, r, 0x437478, 10)
    # The matte forward radome is sighted just above the moving chin pod.
    turned(
        (0, 3.488, -0.282),
        Y,
        [(0, 0.19), (0.072, 0.184), (0.087, 0.182), (0.118, 0.146), (0.159, 0.061)],
        [EDGE, PRIMER, COAL, COAL],
        14,
    )
    # Swept cable cutters on the nose and upper center post.
    for z, y, d in ((1.023, 1.929, 1), (-0.738, 3.02, -1)):
        prism(
            [
                (-0.022, y - 0.22, z),
                (-0.022, y + 0.267, z + d * 0.385),
                (-0.022, y + 0.188, z + d * 0.138),
                (-0.022, y + 0.33, z + d * 0.014),
                (-0.022, y + 0.097, z + d * 0.027),
            ],
            (0.044, 0, 0),
            SLATE,
            STEEL,
        )
        blade((0, y - 0.124, z), (0, y + 0.265, z + d * 0.389), 0.028, 0.034, STEEL, X)
    for s in (-1, 1):
        tube((0.03 * s, 2.035, 1.256), (0.23 * s, 1.72, 1.018), 0.015, PRIMER, 5)


# Inflatable flotation equipment is packed into long watertight fairings.
def sponsons():
    seats = [
        (-2.16, 0.135, 0.92, -0.64),
        (-1.90, 0.58, 1.058, -0.742),
        (-1.62, 1, 1.142, -0.806),
        (-1.42, 1, 1.165, -0.819),
        (-1.32, 1, 1.165, -0.819),
        (0.92, 1, 1.165, -0.819),
        (1.001, 1, 1.165, -0.819),
        (1.19, 0.9, 1.14, -0.828),
        (1.4, 0.59, 1.095, -0.805),
        (1.58, 0.16, 0.945, -0.761),
    ]
    cross = [
        (-0.28, -0.101),
        (-0.147, -0.188),
        (0.142, -0.204),
        (0.222, -0.133),
        (0.222, 0.127),
        (0.151, 0.179),
        (-0.197, 0.137),
        (-0.258, 0.072),
    ]
    for s in (-1, 1):
        rings = []
        for y, f, x, z in seats:
            rings.append([V((s * (x + f * u), y, z + f * v)) for u, v in cross])
        g = part.section()
        for j, (a, b) in enumerate(itertools.pairwise(rings)):
            for i in range(len(cross)):
                u, v = cross[i]
                u0, v0 = cross[i - 1]
                n = V((s * (v - v0), 0, u0 - u))
                color = ORANGE if i > 2 else OXIDE
                if i == 6:
                    color = EDGE
                if i == 5:
                    color = SIGNAL
                if j in (3, 5):
                    color = IVORY
                if j in (0, 8):
                    color = RED
                quad((a[i - 1], a[i], b[i], b[i - 1]), color, n, g)
        quad(rings[0], OXIDE, -Y)
        quad(rings[-1], ORANGE, Y)
        # Contrast lettering and the triple stripe rescue insignia.
        stencil('RESCUE', (1.390 * s, -0.139, -0.816), Y * s, Z, 0.176, BLACK, 0.186, 0.035)
        bars((1.391 * s, -1.02, -0.816), Y * s, Z, 0.182, IVORY)
        bars((1.391 * s, 0.703, -0.816), Y * s, Z, 0.182, IVORY)
        for u in (-1.48, 0.999):
            box((1.377 * s, u, -0.844), (0.039, 0.041, 0.271), EDGE)
        # Passenger step under the open hatch.
        line(
            [
                (s * 1.153, -1.303, -0.93),
                (s * 1.496, -1.303, -1.133),
                (s * 1.497, 0.826, -1.133),
                (s * 1.184, 1.09, -0.946),
            ],
            0.032,
            COAL,
            7,
        )
        for y in (-1.10, -0.317, 0.588):
            tube((1.10 * s, y, -0.912), (1.491 * s, y, -1.133), 0.024, STEEL, 6)
        blade((1.48 * s, -0.823, -1.13), (1.48 * s, 0.52, -1.13), 0.122, 0.066, COAL)
        for u in range(8):
            y = -0.724 + 0.154 * u
            blade((1.425 * s, y, -1.09), (1.532 * s, y + 0.057, -1.09), 0.045, 0.013, LEMON)

    # Inspection panels and identifier seen on a low pass.
    for s in (-1, 1):
        box((0.476 * s, -0.661, -1.001), (0.36, 1.564, 0.066), DUSK)
        for y in (-0.99, -0.34):
            box((0.432 * s, y, -1.045), (0.362, 0.553, 0.023), EDGE)
            box((0.433 * s, y, -1.059), (0.32, 0.514, 0.01), DUSK)
    stencil('07', (0, -0.529, -1.069), -X, Y, 0.651, IVORY, 0.117)
    bars((0, 0.425, -1.067), -X, Y, 0.488, ORANGE)
    blade((0, -1.641, -0.882), (0, -1.878, -1.293), 0.037, 0.087, DUSK, X)


def winch():
    # Outboard powered winch with cable drum, swivel brake and clipped hook.
    box((1.068, 0.885, 0.795), (0.262, 0.315, 0.244), EDGE)
    tube((1.141, 0.859, 0.623), (1.887, 0.675, 0.94), 0.052, PRIMER)
    tube((1.035, 0.885, 0.996), (1.848, 0.628, 1.061), 0.057, STEEL)
    tube((1.134, 0.213, 0.997), (1.782, 0.629, 1.051), 0.039, DUSK)
    turned(
        (1.833, 0.404, 1.023),
        Y,
        [
            (0, 0.135),
            (0.026, 0.172),
            (0.122, 0.172),
            (0.14, 0.135),
            (0.345, 0.135),
            (0.363, 0.162),
            (0.442, 0.162),
            (0.464, 0.111),
        ],
        [PRIMER, PRIMER, COAL, ORANGE, COAL, SLATE, PRIMER],
        12,
    )
    for i in range(5):
        y = 0.546 + i * 0.042
        tube((1.833, y, 1.023), (1.833, y + 0.008, 1.023), 0.139, OXIDE, 10, caps=False)
    box((1.873, 0.623, 0.854), (0.22, 0.185, 0.153), DUSK)
    tube((1.898, 0.622, 0.824), (1.898, 0.622, 0.501), 0.014, PRIMER, 6)
    turned(
        (1.898, 0.622, 0.445),
        Z,
        [(-0.072, 0.036), (-0.031, 0.065), (0.03, 0.066), (0.092, 0.029)],
        [LEMON, ORANGE, LEMON],
        8,
    )
    hook = [
        (1.898, y, z)
        for y, z in (
            (0.622, 0.395),
            (0.622, 0.334),
            (0.569, 0.282),
            (0.565, 0.225),
            (0.627, 0.205),
            (0.693, 0.235),
            (0.674, 0.282),
        )
    ]
    line(hook, 0.016, POLISHED, 6)
    tube(hook[-1], hook[1], 0.008, RED, 6)
    # Safety lines and amber winch marker.
    line([(1.09, 0.272, 0.972), (1.48, 0.39, 1.17), (1.738, 0.541, 1.15)], 0.015, BLACK)
    tube((1.963, 0.791, 1.034), (2.013, 0.791, 1.034), 0.041, AMBER, 8, mat=LAMP)


def landing_gear():
    def wheel(center, r, width, sign, small=False):
        # Split sidewalls and raised tread, polished bearings, brake disc.
        c = V(center)
        axis = X * sign
        h = width * 0.5
        n = 12 if small else 16
        turned(
            c,
            axis,
            [
                (-h, r * 0.59),
                (-h * 0.96, r * 0.85),
                (-h * 0.71, r * 0.96),
                (-h * 0.51, r),
                (h * 0.51, r),
                (h * 0.71, r * 0.96),
                (h * 0.96, r * 0.85),
                (h, r * 0.59),
            ],
            [TIRE, TIRE, EDGE, TIRE, EDGE, TIRE, TIRE],
            n,
            False,
        )
        tube(c - axis * (h * 0.985), c + axis * (h * 0.985), r * 0.606, DUSK, n)
        turned(
            c,
            axis,
            [(h * 0.93, r * 0.625), (h * 1.02, r * 0.605), (h * 1.07, r * 0.441), (h * 0.997, r * 0.41)],
            [COAL, POLISHED, PRIMER],
            n,
            False,
        )
        tube(c + axis * (h * 0.936), c + axis * (h * 1.142), r * 0.262, STEEL, 10)
        if not small:
            for i in range(6):
                p = c + (Y * cos(i * pi / 3) + Z * sin(i * pi / 3)) * (r * 0.411)
                tube(p + axis * h, p + axis * (h * 1.095), r * 0.054, COAL, 5, caps=False)

    for s in (-1, 1):
        c = V((s * 1.21, -1.564, -1.385))
        wheel(c, 0.255, 0.17, s)
        mount = c - X * s * 0.141
        tube((0.72 * s, -1.963, -0.436), mount, 0.065, COAL)
        tube((0.754 * s, -1.05, -0.839), mount, 0.058, STEEL)
        tube(mount, c, 0.077, PRIMER)
        tube((1.172 * s, -1.46, -0.714), (1.124 * s, -1.513, -1.117), 0.08, EDGE)
        tube((1.124 * s, -1.513, -1.07), mount, 0.048, POLISHED)
        tube(mount, mount + V((s * 0.026, 0.015, 0.109)), 0.061, SLATE)
        # Emergency rear buoyancy bottle behind the wheel.
        tube((s * 1.005, -1.939, -0.52), (s * 1.165, -1.641, -0.68), 0.118, EDGE)
        box((s * 1.086, -1.657, -0.614), (0.324, 0.313, 0.21), COAL)
    for s in (-1, 1):
        wheel((s * 0.089, 2.063, -1.457), 0.183, 0.105, s, True)
    tube((-0.159, 2.063, -1.457), (0.159, 2.063, -1.457), 0.037, PRIMER)
    tube((0, 2.063, -1.457), (0, 2.181, -1.212), 0.053, STEEL)
    tube((0, 2.181, -1.212), (0, 2.101, -0.947), 0.043, POLISHED)
    tube((0, 2.131, -1.149), (0, 2.101, -0.714), 0.072, EDGE)
    for s in (-1, 1):
        tube((s * 0.173, 1.794, -0.804), (0, 2.173, -1.22), 0.028, PRIMER, 7)


def loft(stations, palette, sides=14, cap=True):
    """Taper an oval profile around a moving center along the airframe."""
    rings = []
    for x, y, z, w, h in stations:
        rings.append(
            [V((x + sin(tau * i / sides) * w, y, z + cos(tau * i / sides) * h)) for i in range(sides)]
        )
    group = part.section()
    for j, (a, b) in enumerate(itertools.pairwise(rings)):
        for i in range(sides):
            n = V((sin(tau * (i - 0.5) / sides), 0, cos(tau * (i - 0.5) / sides)))
            col = palette(j, n) if callable(palette) else palette
            quad((a[i - 1], a[i], b[i], b[i - 1]), col, n, group)
    if cap:
        quad(rings[0], COAL, -Y)
        quad(rings[-1], DUSK, Y)


def nacelles():
    # A centerline transmission fairing bridges the two elevated turboshafts.
    loft(
        [
            (0, -2.57, 0.839, 0.183, 0.215),
            (0, -1.95, 1.156, 0.321, 0.268),
            (0, -1, 1.296, 0.433, 0.289),
            (0, -0.289, 1.365, 0.492, 0.314),
            (0, 0.554, 1.306, 0.462, 0.355),
            (0, 1.161, 1.17, 0.377, 0.298),
            (0, 1.57, 0.97, 0.201, 0.071),
        ],
        DUSK,
        12,
    )
    for s in (-1, 1):
        x = 0.594 * s

        def panel_color(j, n):
            if n.z < -0.44:
                return DUSK
            if j in (2, 6):
                return IVORY
            if j == 7:
                return COAL
            if j in (0, 1):
                return PRIMER if j == 0 else EDGE
            return ORANGE if j < 5 else SLATE

        loft(
            [
                (x, -2.213, 1.201, 0.26, 0.276),
                (x, -1.963, 1.24, 0.334, 0.344),
                (x, -1.673, 1.257, 0.368, 0.357),
                (x, -1.591, 1.266, 0.381, 0.371),
                (x, -0.811, 1.286, 0.417, 0.405),
                (x, -0.562, 1.286, 0.42, 0.403),
                (x, 0.47, 1.279, 0.411, 0.387),
                (x, 0.556, 1.278, 0.403, 0.382),
                (x, 0.78, 1.276, 0.381, 0.363),
                (x, 0.954, 1.274, 0.336, 0.339),
            ],
            panel_color,
            16,
            False,
        )
        # Flared intake lips with inner wall, radial vanes and central cone.
        intake = V((x, 0.954, 1.274))
        turned(
            intake,
            Y,
            [(0, 0.336), (0.104, 0.342), (0.170, 0.308), (0.16, 0.264), (0.043, 0.247), (-0.09, 0.227)],
            [SLATE, STEEL, COAL, EDGE, BLACK],
            16,
            False,
        )
        tube(intake - Y * 0.095, intake - Y * 0.079, 0.235, VOID, 16)
        for i in range(12):
            ray = X * sin(i * pi / 6) + Z * cos(i * pi / 6)
            blade(
                intake - 0.015 * Y + ray * 0.07,
                intake - 0.071 * Y + ray * 0.228,
                0.031,
                0.016,
                PRIMER,
                Y,
            )
        turned(intake, Y, [(-0.105, 0.101), (0.033, 0.087), (0.135, 0.029)], [DUSK, STEEL], 10)
        # Turbo exhausts angle subtly outward, keeping intakes and exhausts
        # distinct from far away. Ash-darkened lip over brushed metal.
        aft = V((x, -2.115, 1.208))
        d = V((s * 0.216, -1, 0.078)).normalized()
        turned(
            aft,
            d,
            [
                (0, 0.244),
                (0.224, 0.268),
                (0.344, 0.254),
                (0.368, 0.243),
                (0.364, 0.216),
                (0.229, 0.198),
                (0.086, 0.183),
            ],
            [EDGE, PRIMER, STEEL, COAL, TIRE, BLACK],
            16,
            False,
        )
        tube(aft + d * 0.064, aft + d * 0.089, 0.193, VOID, 14)
        for u in (-1, 1):
            tube(
                (s * 0.82, -1.81, 1.14 + 0.051 * u),
                (s * 1.07, -1.148, 0.417 + 0.073 * u),
                0.021,
                PRIMER,
                6,
            )
        # Perforated louvre panel and hot-side warning streaks.
        box((s * 1.009, -0.072, 1.237), (0.026, 0.772, 0.279), COAL)
        for j in range(10):
            y = -0.398 + 0.071 * j
            blade((s * 1.028, y, 1.126), (s * 1.028, y + 0.054, 1.346), 0.024, 0.029, PRIMER, X)
        for y in (-1.48, -1.362, -1.244, -1.126):
            blade((s * 1.006, y, 1.142), (s * 1.006, y + 0.055, 1.35), 0.057, 0.026, OXIDE, X)
        box((s * 0.909, 0.856, 1.235), (0.037, 0.091, 0.11), LEMON)
        # Airframe service panel beside the winch and position lamp pods.
        p = V((s * 1.106, -1.595, 0.324))
        box(p, (0.045, 0.28, 0.216), EDGE)
        for i in range(4):
            box(p + X * (0.031 * s) + Z * (0.06 - 0.039 * i), (0.022, 0.22, 0.018), PRIMER)
        lamp_pos = V((s * 1.123, -1.6, 0.603))
        box(lamp_pos, (0.148, 0.204, 0.101), COAL)
        ball(lamp_pos + X * (s * 0.069), (0.046, 0.083, 0.038), PORT if s < 0 else STARBOARD, 8, 4, LAMP)


def tail():
    def scheme(i, n):
        if i in (5, 8):
            return IVORY
        if i in (6, 7):
            return ORANGE if n.z > -0.24 else OXIDE
        if n.z < -0.62:
            return EDGE
        return DUSK if i in (0, 1, 2) else SLATE

    sections = [
        (0, -7.957, 1.026, 0.102, 0.16),
        (0, -7.584, 0.949, 0.171, 0.222),
        (0, -7.31, 0.881, 0.216, 0.234),
        (0, -6.717, 0.831, 0.229, 0.25),
        (0, -6.134, 0.784, 0.257, 0.269),
        (0, -5.728, 0.724, 0.265, 0.293),
        (0, -5.63, 0.713, 0.267, 0.296),
        (0, -5.416, 0.691, 0.273, 0.31),
        (0, -5.202, 0.67, 0.281, 0.334),
        (0, -5.117, 0.662, 0.285, 0.336),
        (0, -4.847, 0.634, 0.291, 0.343),
        (0, -4.11, 0.576, 0.325, 0.374),
        (0, -3.268, 0.49, 0.381, 0.446),
        (0, -2.795, 0.412, 0.504, 0.566),
        (0, -2.528, 0.348, 0.592, 0.617),
    ]
    loft(sections, scheme)

    def conform(p):
        for a, b in itertools.pairwise(sections):
            if a[1] <= p.y <= b[1]:
                t = (p.y - a[1]) / (b[1] - a[1])
                z, w, h = (u + (v - u) * t for u, v in zip(a[2:], b[2:]))
                offset = w * max(0, 1 - ((p.z - z) / h) ** 2) ** 0.5 + 0.007
                return V((offset if p.x > 0 else -offset, p.y, p.z))
        raise ValueError('Outside tail profile')

    # Dorsal drive shaft conduit plus maintenance rings.
    line([(0, -2.46, 1.02), (0, -3.57, 0.999), (0, -6.05, 1.094), (0, -7.503, 1.21)], 0.061, EDGE, 7)
    for y, z, w, h in (
        (-3.42, 0.502, 0.391, 0.458),
        (-4.74, 0.623, 0.31, 0.362),
        (-6.072, 0.774, 0.27, 0.28),
    ):
        loft([(0, y - 0.021, z, w, h), (0, y + 0.021, z, w, h)], COAL, 14, False)

    # Swept vertical stabiliser with stepped leading edge and lower tail skid.
    def section(h, a, b, w, color):
        lo, hi = h
        ya, za = a
        yb, zb = b
        prism([(-w / 2, ya, lo), (-w / 2, za, lo), (-w / 2, zb, hi), (-w / 2, yb, hi)], (w, 0, 0), color)

    section((0.852, 1.854), (-7.874, -6.897), (-8.121, -7.40), 0.19, SLATE)
    section((1.854, 1.932), (-8.121, -7.40), (-8.136, -7.426), 0.19, IVORY)
    section((1.932, 2.281), (-8.136, -7.426), (-8.203, -7.59), 0.19, ORANGE)
    section((2.281, 2.31), (-8.203, -7.59), (-8.211, -7.606), 0.19, EDGE)
    section((0.241, 0.86), (-7.744, -7.427), (-7.788, -6.824), 0.129, DUSK)
    blade((0, -7.623, 0.317), (0, -7.947, 0.087), 0.048, 0.038, PRIMER, X)
    tube((0, -7.946, 0.089), (0, -8.163, 0.063), 0.024, COAL, 7)
    tube((0, -7.916, 2.308), (0, -7.916, 2.347), 0.074, BLACK, 8)
    ball((0, -7.916, 2.341), (0.065, 0.066, 0.057), PORT, 8, 4, LAMP)
    tube((-0.185, -7.677, 1.445), (0.316, -7.677, 1.445), 0.132, EDGE, 12)
    tube((-0.258, -7.677, 1.445), (-0.161, -7.677, 1.445), 0.074, STEEL, 10, 0.122)
    for s in (-1, 1):
        # A swept low horizontal stabiliser. Thickness tapers at outboard tip.
        p = (s * 2.03, -6.765, 0.637)
        q = (s * 1.73, -6.651, 0.643)
        prism(
            [(0, -6.453, 0.66), q, (s * 1.73, -6.183, 0.639), (0, -5.703, 0.66)],
            (0, 0, 0.073),
            SLATE,
            COAL,
        )
        prism([q, p, (s * 2.03, -6.34, 0.627), (s * 1.73, -6.183, 0.639)], (0, 0, 0.072), ORANGE, OXIDE)
        prism(
            [
                (2 * s, -6.786, 0.63),
                (2 * s, -6.34, 0.641),
                (2 * s, -6.59, 1.005),
                (2 * s, -6.794, 0.977),
            ],
            (0.037 * s, 0, 0),
            ORANGE,
            IVORY,
        )
        ball((s * 2.032, -6.396, 0.683), (0.054, 0.082, 0.039), PORT if s < 0 else STARBOARD, 8, 4, LAMP)
        stencil(
            '07', (s * 0.367, -3.949, 0.56), s * Y - Z * 0.074 * s, Z, 0.42, WHITE, 0.182, 0.036, conform
        )
        bars((s * 0.319, -4.536, 0.601), s * Y, Z, 0.181, ORANGE, conform)
        bars((s * 0.101, -7.69, 1.724), s * Y, Z, 0.18, IVORY)
        # Tube runs are anchored to the underside from the cabin to the tail.
        line(
            [
                (s * 0.19, -2.478, -0.297),
                (s * 0.128, -3.297, 0.054),
                (s * 0.077, -5.526, 0.387),
                (s * 0.066, -7.025, 0.615),
            ],
            0.018,
            BLACK,
        )
    # VHF whip with an orange tip for nearby crews.
    tube((0, -4.274, 0.224), (0, -4.729, -0.522), 0.018, COAL, 5, 0.009)
    tube((0, -4.728, -0.521), (0, -4.76, -0.577), 0.014, RED, 5)


def rotor_mast():
    turned(
        (0, 0, 1.527),
        Z,
        [
            (0, 0.406),
            (0.203, 0.409),
            (0.265, 0.318),
            (0.278, 0.195),
            (0.397, 0.195),
            (0.428, 0.381),
            (0.473, 0.381),
            (0.49, 0.126),
            (0.74, 0.126),
        ],
        [EDGE, SLATE, COAL, STEEL, BLACK, STEEL, DUSK, PRIMER],
        16,
    )
    for i in range(5):
        u = V((cos(tau * i / 5), sin(tau * i / 5), 0))
        v = Z.cross(u)
        tube(u * 0.315 + Z * 1.957, u * 0.429 + v * 0.132 + Z * 1.665, 0.026, PRIMER, 7)
    tube((0, -1.225, 1.533), (0, -1.225, 1.67), 0.067, COAL, 8)
    ball((0, -1.225, 1.673), (0.067, 0.067, 0.078), PORT, 8, 4, LAMP)


def main_rotor():
    center = part.pivot
    turned(
        center,
        Z,
        [(-0.136, 0.144), (-0.063, 0.271), (0.064, 0.287), (0.124, 0.212), (0.144, 0.128)],
        [PRIMER, EDGE, SLATE, STEEL],
        16,
    )
    for i in range(5):
        a = tau * (i + 0.34) / 5
        u = X * cos(a) + Y * sin(a)
        v = Z.cross(u)

        def at(r, lateral=0, h=0, u=u, v=v):
            return center + u * r + v * lateral + Z * h

        tube(at(0.204), at(0.818), 0.079, PRIMER, 8, 0.059)
        tube(at(0.399), at(0.48), 0.106, COAL, 8)
        tube(at(0.56), at(0.76), 0.096, EDGE, 8)
        tube(at(0.476, 0.1, -0.025), at(0.315, 0.1, -0.228), 0.019, POLISHED, 6)
        box(at(0.51, 0.06), (0.102, 0.235, 0.056), STEEL, (u, v, Z))
        tube(at(0.606, 0, -0.104), at(0.606, 0, 0.117), 0.036, STEEL, 7)
        tube(at(0.937, 0.08, -0.031), at(0.226, -0.699, -0.011), 0.018, COAL, 6)
        # Asymmetric aerodynamic section. The swept and drooped tips catch
        # the low-angle light regardless of the camera side.
        sections = [
            (0.716, 0.085, 0, 0),
            (0.98, 0.164, 0, 0.01),
            (1.041, 0.17, 0, 0.012),
            (1.146, 0.176, 0, 0.014),
            (3.764, 0.153, -0.025, -0.008),
            (5.299, 0.149, -0.056, -0.072),
            (5.504, 0.148, -0.061, -0.093),
            (5.576, 0.148, -0.066, -0.094),
            (5.893, 0.14, -0.102, -0.128),
            (6.112, 0.122, -0.185, -0.202),
            (6.196, 0.061, -0.242, -0.238),
        ]
        rings = []
        for r, half, offset, z in sections:
            rings.append(
                [
                    at(r, offset + l * half, z + h * half)
                    for l, h in (
                        (-1, -0.087),
                        (-0.19, -0.103),
                        (0.92, -0.081),
                        (0.99, 0.047),
                        (0.35, 0.157),
                    )
                ]
            )
        colors = [EDGE, STEEL, ORANGE, DUSK, DUSK, ORANGE, IVORY, COAL, ORANGE, IVORY]
        for k, (a, b) in enumerate(itertools.pairwise(rings)):
            for j in range(5):
                n = (a[j] - a[j - 1]).cross(u)
                color = STEEL if j == 3 and k in (3, 4) else colors[k]
                quad((a[j - 1], a[j], b[j], b[j - 1]), color, n)
        quad(rings[0], COAL, -u)
        quad(rings[-1], WHITE, u)


def tail_rotor():
    c = part.pivot
    turned(
        c,
        X,
        [(-0.084, 0.088), (-0.068, 0.132), (0.036, 0.132), (0.078, 0.082)],
        [COAL, SLATE, ORANGE],
        12,
    )
    for i in range(4):
        a = tau * (i + 0.204) / 4
        u = Y * cos(a) + Z * sin(a)
        v = X.cross(u)
        tube(c + u * 0.042, c + u * 0.276, 0.042, PRIMER, 7)
        tube(c + u * 0.194 - X * 0.073, c + u * 0.194 + X * 0.062, 0.024, STEEL, 6)
        profiles = [
            (0.209, 0.033),
            (0.342, 0.092),
            (0.728, 0.081),
            (0.855, 0.077),
            (0.966, 0.073),
            (1.071, 0.062),
            (1.127, 0.039),
        ]
        for (r, w), (r2, w2), color in zip(
            profiles, profiles[1:], (SLATE, COAL, ORANGE, WHITE, ORANGE, COAL)
        ):

            def p(t, l, u=u, v=v):
                return c + u * t + v * l + X * (l * 0.136 - 0.014)

            prism([p(r, -w), p(r, w), p(r2, w2), p(r2, -w2)], (0.028, 0, 0), color)


def launch(rescue):
    """Lifeboat and interceptor. From the helicopter the bows face -Y."""
    paint, trim = (ORANGE, SIGNAL) if rescue else (SLATE, RED)
    # Stations run forward to aft. The stem flares and rises above the rails.
    stations = [
        (-4.48, 0.022, 0.53),
        (-4.06, 0.33, 0.38),
        (-3.45, 0.66, 0.23),
        (-2.79, 0.876, 0.09),
        (-1.83, 0.98, 0.02),
        (-0.78, 1, 0),
        (1.37, 1, 0.015),
        (2.74, 0.98, 0.025),
        (3.52, 0.90, 0.06),
    ]
    cross = [
        (-0.60, 0.17, EDGE),
        (-0.26, 0.94, paint),
        (0.13, 1.27, paint),
        (0.31, 1.335, IVORY if rescue else trim),
        (0.40, 1.38, COAL),
        (0.47, 1.46, TIRE),
        (0.715, 1.46, EDGE),
        (0.765, 1.385, paint),
        (0.941, 1.375, trim),
        (0.976, 1.29, DUSK),
        (0.976, 0.004, COAL),
    ]
    for side in [-1, 1]:
        rows = [[V((side * w * b, y, z + h)) for z, b, _ in cross] for y, w, h in stations]
        for a, b in itertools.pairwise(rows):
            for j in range(len(cross) - 1):
                edge = a[j + 1] - a[j]
                normal = V((side * edge.z, 0, -side * edge.x))
                quad((a[j], b[j], b[j + 1], a[j + 1]), cross[j][2], normal)
            quad((a[0], b[0], (0, b[0].y, b[0].z), (0, a[0].y, a[0].z)), EDGE, -Z)
        for i, facing in [(0, -1), (-1, 1)]:
            row = rows[i]
            for j in range(8):
                a, b = row[j], row[j + 1]
                quad((a, b, (0, b.y, b.z), (0, a.y, a.z)), cross[j][2], facing * Y)
        # One continuous stainless pulpit with three bolted feet and safety line.
        posts = []
        for y, w, h in stations[1:] if rescue else stations[1:5]:
            x = side * 1.25 * w
            z = h + 1.52
            tube((x, y, h + 0.92), (x, y, z), 0.028, POLISHED, 6)
            tube((x, y, h + 0.944), (x, y, h + 1.035), 0.052, STEEL, 6)
            posts.append(V((x, y, z)))
        line([V((0, -4.4, 1.94)), *posts], 0.035, POLISHED, 7)
        line([p - Z * 0.26 for p in posts], 0.015, STEEL, 5)
        for j in range(6):
            y = -1.42 + j * 0.73
            x = side * 1.434
            box((x, y, 0.597), (0.096, 0.074, 0.32), COAL)
            box((x, y, 0.841), (0.057, 0.21, 0.091), IVORY if rescue else RED)
        # Towing eye, stepped transom, sealed outboards and propeller cowls.
        x = side * 0.755
        box((x, 3.57, 0.57), (0.56, 0.43, 1.04), PRIMER)
        box((x, 3.79, 0.961), (0.59, 0.63, 0.61), COAL)
        box((x, 3.79, 1.28), (0.552, 0.61, 0.084), SLATE)
        box((x, 4.11, 1.063), (0.562, 0.02, 0.083), trim)
        for i in range(3):
            box((x, 4.11, 0.97 - i * 0.084), (0.436, 0.018, 0.036), VOID)
        tube((x, 3.753, -0.259), (x, 3.905, 1), 0.194, EDGE)
        tube((x, 3.7, -0.222), (x, 4.27, -0.222), 0.18, BLACK)
    # A sealed deck, rubbing strake around the cabin and bow hatches.
    box((0, 0.34, 0.951), (2.6, 6.012, 0.067), PRIMER)
    box((0, -3.18, 1.178), (1.11, 0.89, 0.098), paint)
    box((0, -3.23, 1.239), (0.88, 0.702, 0.063), DUSK)
    tube((0, -3.15, 1.262), (0, -3.15, 1.309), 0.278, STEEL, 12)
    for x in [-0.272, 0.272]:
        tube((x, -3.71, 1.276), (x, -3.71, 1.41), 0.045, STEEL, 6)
        tube((x, -3.827, 1.425), (x, -3.609, 1.425), 0.033, POLISHED, 6)
    if rescue:
        wheelhouse(1.126, -2.29, 2.318, 1.64, 2.339, ORANGE, True)
        # The davit pins and roof raft are visible from both follow shots.
        for y in [-1.19, 1.37]:
            tube((-0.84, y, 2.569), (0.84, y, 2.569), 0.174, IVORY, 12)
            for side in [-1, 1]:
                x = side * 0.539
                tube((x - 0.044, y, 2.568), (x + 0.044, y, 2.568), 0.192, DUSK, 10)
                tube((side * 1.01, y, 2.38), (side * 1.01, y, 2.686), 0.031, STEEL, 6)
        for side in [-1, 1]:
            x = side * 1.01
            tube((x, -1.21, 2.686), (x, 1.4, 2.686), 0.034, POLISHED, 6)
        for side in [-1, 1]:
            p = V((1.205 * side, 0.05, 1.328))
            stencil('RESCUE', p, side * Y, Z, 0.212, WHITE)
            bars(p - side * Y * 1.51, side * Y, Z, 0.215, WHITE)
            stencil('07', p + side * Y * 1.527, side * Y, Z, 0.29, WHITE)
        box((0, -2.361, 1.352), (0.707, 0.082, 0.54), DUSK)
        stencil('07', (0, -2.409, 1.352), X, Z, 0.342, WHITE)
        box((0, 2.38, 1.58), (1.0, 0.097, 1.14), OXIDE)
        box((0, 2.44, 1.58), (0.932, 0.043, 1.018), ORANGE)
        stencil('07', (0, 2.472, 1.56), -X, Z, 0.31, WHITE)
    else:
        wheelhouse(0.921, -0.63, 1.713, 1.614, 2.098, SLATE, False)
        for side in [-1, 1]:
            x = side * 1.253
            tube((x, -0.92, 1.02), (x, 2, 1.02), 0.149, COAL, 8)
            tube((x, -0.63, 1.02), (x, -0.49, 1.02), 0.159, RED, 8)
            box((x, 1.02, 1.271), (0.238, 0.998, 0.079), DUSK)
        # Low armored mount forward of the bridge.
        turned(
            (0, -1.83, 1),
            Z,
            [(0, 0.53), (0.095, 0.53), (0.141, 0.314), (0.62, 0.22)],
            [EDGE, DUSK, COAL],
            10,
        )
        box((0, -1.87, 1.76), (0.702, 0.851, 0.49), SLATE)
        box((0, -2.317, 1.766), (0.49, 0.192, 0.296), COAL)
        tube((0, -2.34, 1.793), (0, -3.88, 1.884), 0.084, EDGE, 8)
        tube((0, -3.66, 1.871), (0, -3.917, 1.889), 0.115, COAL, 8)
        for s in [-1, 1]:
            box((s * 0.346, -1.783, 1.769), (0.081, 0.572, 0.23), PRIMER)
            box((s * 0.391, -1.783, 1.759), (0.023, 0.565, 0.062), RED)
    mast_y = 0.214 if rescue else 0.812
    box((0, mast_y, 2.69), (0.109, 0.108, 1.071), STEEL)
    box((0, mast_y, 3.132), (1.245, 0.069, 0.093), POLISHED)
    tube((0, mast_y, 3.20), (0, mast_y, 3.4), 0.097, EDGE)
    tube((0, mast_y, 3.36), (0, mast_y, 3.548), 0.132, STARBOARD if rescue else PORT, 10, mat=LAMP)
    for side in [-1, 1]:
        x = side * 0.53
        tube((x, mast_y, 3.172), (x, mast_y, 3.258), 0.073, PORT if side < 0 else STARBOARD, 8, mat=LAMP)
        tube((x * 0.76, mast_y, 2.14), (x * 0.764, mast_y, 3.109), 0.019, EDGE, 5)


def wheelhouse(beam, front, rear, rail, top, coat, rescue):
    # The cabin leans aft, with glass recessed inside rubber gaskets.
    mid = (front + rear) / 2
    length = rear - front
    trim = WHITE if rescue else RED
    box((0, mid, 1.286), (beam * 2 + 0.118, length + 0.117, 0.696), coat)
    box((0, mid, 1.556), (beam * 2 + 0.121, length + 0.123, 0.054), trim)
    box((0, mid, rail - 0.039), (beam * 2 + 0.072, length + 0.064, 0.091), COAL)
    box((0, mid + 0.073, top + 0.046), (beam * 2 + 0.043, length - 0.023, 0.126), coat)
    box(
        (0, mid + 0.073, top + 0.114),
        (beam * 2 - 0.057, length - 0.136, 0.033),
        IVORY if rescue else PRIMER,
    )
    for side in [-1, 1]:
        normal = side * X
        for i in range(4):
            a = front + i * length / 4
            b = a + length / 4
            points = [
                V(q)
                for q in [
                    (beam * side, a, rail),
                    (beam * side, b, rail),
                    ((beam - 0.097) * side, b + 0.158 * (3 - i) / 4, top),
                    ((beam - 0.097) * side, a + 0.158 * (4 - i) / 4, top),
                ]
            ]
            quad(points, GLASS, normal, mat=WINDOW)
            line([*points, points[0]], 0.044, COAL, 6)
            line([points[0], points[3]], 0.046, coat, 6)
        for y, sign in [(front, -1), (rear, 1)]:
            inset = 0.158 if sign < 0 else 0
            points = [
                V(p)
                for p in [
                    (0, y, rail),
                    (beam * side, y, rail),
                    ((beam - 0.097) * side, y + inset, top),
                    (0, y + inset, top),
                ]
            ]
            quad(points, GLASS, sign * Y, mat=WINDOW)
            line([*points, points[0]], 0.044, COAL, 6)
            tube(
                (side * 0.172, y + sign * 0.059, rail + 0.086),
                (side * 0.741, y + inset * 0.71 + sign * 0.046, top - 0.119),
                0.018,
                BLACK,
                5,
            )
        x = side * (beam - 0.159)
        tube((x, front - 0.065, 1.412), (x, front - 0.141, 1.412), 0.145, EDGE, 10)
        tube(
            (x, front - 0.14, 1.412),
            (x, front - 0.154, 1.412),
            0.117,
            WHITE_LAMP if rescue else PORT,
            10,
            mat=LAMP,
        )


def main():
    global part
    part = Assembly('RescueSeven')
    cabin()
    bow_gear()
    sponsons()
    landing_gear()
    winch()
    tail()
    nacelles()
    rotor_mast()
    part.build()
    part = Assembly('MainRotor', (0, 0, 2.228))
    main_rotor()
    part.build()
    part = Assembly('TailRotor', (0.347, -7.677, 1.445))
    tail_rotor()
    part.build()
    # All three vehicles share materials and the same weathered paint maps.
    for name, friendly in [('Lifeboat', True), ('Interceptor', False)]:
        part = Assembly(name)
        launch(friendly)
        part.build()
    bpy.ops.export_scene.gltf(
        filepath=str(OUT),
        export_format='GLB',
        export_materials='EXPORT',
        export_animations=False,
        export_vertex_color='NAME',
        export_vertex_color_name='Paint',
        export_all_vertex_colors=False,
        export_cameras=False,
        export_lights=False,
        export_yup=True,
    )


if __name__ == '__main__':
    main()
