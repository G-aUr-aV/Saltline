"""Build the Saltline sentry and its six in-place animations in Blender 5.

From the project root, run blender -b --factory-startup -P tools/guard_asset.py
The only source image is the game's own rigging.webp. All geometry is authored
here in metres. Positive Blender Y is forward, corresponding to glTF -Z.
"""

from math import copysign, cos, pi, radians, sin, sqrt, tau
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
I = Matrix.Identity(4)
V = Vector
T = Matrix.Translation
X = lambda a: Matrix.Rotation(radians(a), 4, "X")
Y = lambda a: Matrix.Rotation(radians(a), 4, "Y")
Z = lambda a: Matrix.Rotation(radians(a), 4, "Z")
sides = (-1, 1)
clips = {"idle": 72, "run": 20, "strafe": 24, "fire": 6, "crouch": 60, "fall": 27}


def limb(a, b):
    """Return an untwisted limb frame, with its local Z pointing distally."""
    z = (b - a).normalized()
    y = z.cross(V((1, 0, 0))).normalized()
    x = y.cross(z)
    return T(a) @ Matrix((x, y, z)).transposed().to_4x4()


def bend(a, b, elbow, upper, lower):
    """Solve elbow/knee placement in a plane defined by its pole vector."""
    d = (b - a).length
    axis = (b - a).normalized()
    pole = (elbow - axis * axis.dot(elbow)).normalized()
    x = (upper * upper + d * d - lower * lower) / (2 * d)
    return a + axis * x + pole * sqrt(max(0, upper * upper - x * x))


def clamp(t):
    return min(max(t, 0.0), 1.0)


def ease(x):
    q = clamp(x)
    return q * q * (3.0 - 2.0 * q)


def pose(name, t):
    # The arm chain follows two points on one rigid weapon. This keeps both
    # gloves on the rifle through the recoil, shoulder swing and collapse.
    a = t * tau
    breath = 0.0 if name in ("bind", "fall", "fire") else sin(a)
    run = float(name == "run")
    side = float(name == "strafe")
    move = run + side
    crouch = float(name == "crouch")
    kick = sin(pi * t**0.525) * (1 - t) ** 1.45 if name == "fire" else 0.0
    fall = t if name == "fall" else 0.0
    drop = ease((fall - 0.085) / 0.56)
    collapse = ease((fall - 0.28) / 0.56)
    rebound = sin(clamp((fall - 0.84) / 0.16) * pi)
    step = sin(a) * move
    sway = cos(a) * move
    lift = move * (0.025 * cos(2 * a) - 0.032)
    pelvis = T(
        (
            0.028 * step + 0.16 * drop,
            -0.18 * drop - 0.19 * crouch,
            0.932 + lift + 0.004 * breath - 0.32 * crouch - 0.638 * drop + 0.051 * collapse,
        )
    )
    body = pelvis @ Z(-13 + 5 * sway + 7 * collapse) @ Y(1 + 2 * step + 10 * drop)
    body @= X(-3 + breath * 0.55 - 6 * run - 9 * crouch + 5 * kick + 96 * collapse - 4 * rebound)
    head = body @ T((0.015, 0.036 - 0.132 * collapse, 0.715)) @ Z(13 - 4 * sway - 12 * drop)
    head @= X(1 + run * 5 + 4 * crouch + 6 * kick - 24 * drop + 42 * collapse) @ Y(8 + step * 2)
    shoulder = body @ V((0.105, 0.059, 0.511))
    gun = T(shoulder + V((0, 0, 0.23 * collapse))) @ Z(3.5 + 2.5 * sway + 49.5 * drop)
    gun @= X(
        4.5 + breath * 0.5 - 9 * run + cos(a * 2) * move * 1.8 + 9 * kick - 17 * drop + 3 * crouch + 9 * collapse
    )
    gun @= Y(1.5 + 3 * step - 38 * drop) @ T((0, 0.192 - 0.057 * kick, 0))
    hips = pelvis @ T((0, 0, -0.169 * drop)) @ X(69 * collapse)
    out = {"hips": hips, "chest": body, "head": head, "rifle": gun}
    for i in sides:
        suffix = ".R" if i > 0 else ".L"
        top = body @ V((i * 0.215, 0, 0.452))
        hand = gun @ T((0.016, 0.042, -0.087) if i > 0 else (-0.025, 0.279, -0.052))
        joint = bend(
            top,
            hand.translation,
            V((i * (0.69 + 0.5 * drop), -0.18 + 0.88 * drop, -1 + 0.68 * drop)),
            0.311,
            0.343,
        )
        out["arm" + suffix] = limb(top, joint)
        out["sleeve" + suffix] = limb(joint, hand.translation)
        out["hand" + suffix] = hand
        hip = hips @ V((0.102 * i, 0, 0))
        # Stance phase moves at ground speed. The toe rolls over as the leg
        # leaves contact. The lifted boot returns along a continuous arc.
        q = (t + (0.5 if i < 0 else 0)) % 1
        st = 0.386 if run else 0.46
        airborne = clamp((q - st) / (1 - st))
        stride = (0.5 - min(1.0, q / st) + ease(airborne)) * move
        arc = sin(pi * airborne) * move
        heel = 0.15 * arc * run + 0.073 * arc * side
        foot_rot = -32 * arc * run + 6 * cos(a) * i * run + -8 * crouch * (i + 1) + (63 + 16 * i) * collapse
        foot_x = i * (0.162 + move * (-0.076 * run + 0.103 * side) + 0.035 * crouch) + stride * 0.35 * side
        foot_y = -0.121 * i * (1 - 0.7 * move) + 0.624 * stride * run - 0.088 * i * crouch + 0.505 * drop
        angle = radians(foot_rot)
        foot_z = 0.106 * cos(angle) + max(0.101 * sin(angle), -0.202 * sin(angle)) + heel
        foot = T((foot_x, foot_y, foot_z)) @ Z(-i * (11 - 8 * run + 10 * crouch + 22 * drop)) @ X(foot_rot)
        knee = bend(
            hip,
            foot.translation,
            V((i * (0.24 + 0.23 * crouch + 0.25 * drop), 1 - drop, 0.97 * drop)),
            0.444,
            0.444,
        )
        out["thigh" + suffix] = limb(hip, knee)
        out["calf" + suffix] = limb(knee, foot.translation)
        out["boot" + suffix] = foot
    return out


rest = pose("bind", 0)
parents = {"hips": None, "chest": "hips", "head": "chest", "rifle": "chest"}
for suffix in (".R", ".L"):
    for chain, parent in ((("thigh", "calf", "boot"), "hips"), (("arm", "sleeve", "hand"), "chest")):
        for part in chain:
            key = part + suffix
            parents[key] = parent
            parent = key

# Shared vertices and their skin weights, with loop UVs at each fabric seam.
vertices, weights, colors, faces, surfaces = [], [], [], [], []
fabric, shell, insignia, optic = range(4)
snow, dry, navy = 0xFFFFFF, 0xD5DCEB, 0x8E9DB1
black, rubber, shadow = 0x10161C, 0x1A2027, 0x252D37
slate, steel, silver = 0x354350, 0x566470, 0x83929A
orange, lamp = 0xF04C16, 0xFF5015
vest = (0.012, 0.013, 0.487, 0.486)
camo = (0.512, 0.013, 0.987, 0.486)
visor = (0.012, 0.513, 0.487, 0.988)
glove = (0.515, 0.515, 0.985, 0.982)


def vert(bone, v, color, blend=None):
    vertices.append(tuple(rest[bone] @ v))
    colors.append([(color >> shift & 255) / 255.0 for shift in (16, 8, 0)] + [1.0])
    weights.append({bone: 1} if not blend else {bone: 1 - blend[1], blend[0]: blend[1]})
    return len(vertices) - 1


def poly(inds, material, smooth=False, uv=None):
    faces.append(inds)
    surfaces.append((material, smooth, uv))


def uvmap(region, u, v):
    a, b, c, d = region
    return (a + u * (c - a), 1 - (b + v * (d - b)))


def box(b, c, size, color, rot=I, mat=shell, tex=None):
    m = T(c) @ rot
    x, y, z = [v * 0.5 for v in size]
    idx = [
        vert(b, m @ V((i * x, j * y, k * z)), color)
        for k in sides
        for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ]
    for ring in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)):
        uv = [uvmap(tex, u, v) for u, v in ((0, 1), (1, 1), (1, 0), (0, 0))] if tex else None
        poly([idx[j] for j in ring], mat, False, uv)


def loft(
    b, c, profile, color, n=10, rot=I, mat=shell, tex=None, power=1, soft=True, caps=True, blend=None, wrinkle=0
):
    """A tapered shape. Rows hold z, x and y radii, optional x and y centre."""
    m = T(c) @ rot

    def shape(x):
        return copysign(abs(x) ** power, x)

    prev, prev_v = [], 0.0
    for j, row in enumerate(profile):
        z, rx, ry, dx, dy = list(row) + [0] * (5 - len(row))
        row_w = blend.get(j) if blend else None
        ids = []
        v = 1 - (z - profile[0][0]) / (profile[-1][0] - profile[0][0])
        for i in range(n):
            a = tau * i / n
            u = 1 + wrinkle * sin(3 * a + j * 0.65)
            h = z + wrinkle * 0.22 * sin(2 * a - j * 0.7)
            point = V((dx + rx * shape(sin(a)) * u, dy - ry * shape(cos(a)) * u, h))
            ids.append(vert(b, m @ point, color, row_w))
        if j:
            for i in range(n):
                k = (i + 1) % n
                uv = (
                    [
                        uvmap(tex, u, vv)
                        for u, vv in ((i / n, prev_v), ((i + 1) / n, prev_v), ((i + 1) / n, v), (i / n, v))
                    ]
                    if tex
                    else None
                )
                poly((prev[i], prev[k], ids[k], ids[i]), mat, soft, uv)
        if caps and j in (0, len(profile) - 1):
            cap = ids[::-1] if not j else ids
            uv = (
                [uvmap(tex, 0.5 + 0.49 * sin(tau * i / n), 0.5 + 0.49 * cos(tau * i / n)) for i in range(n)]
                if tex
                else None
            )
            poly(cap, mat, False, uv)
        prev, prev_v = ids, v


def pad(b, c, size, color, rot=I, mat=shell, tex=None, bevel=0.005):
    x, y, z = [v * 0.5 for v in size]
    k = min(bevel, x * 0.44, y * 0.44, z * 0.45)
    loft(
        b,
        c,
        [(-z, x - k, y - k), (-z + k, x, y), (z - k, x, y), (z, x - k, y - k)],
        color,
        8,
        rot,
        mat,
        tex,
        0.245,
        soft=True,
    )


def disc(b, c, r, h, color, rot=I, n=8, mat=shell, cap=True):
    loft(b, c, [(-h / 2, r, r), (h / 2, r, r)], color, n, rot, mat, caps=cap)


def rod(b, a, c, r, color, mat=shell, n=6):
    m = limb(V(a), V(c))
    disc(b, (V(a) + V(c)) * 0.5, r, (V(a) - V(c)).length, color, m.to_quaternion().to_matrix().to_4x4(), n, mat)


def panel(b, rows, color, tex, n=8):
    """Curve a cut panel over a convex surface. Profile rows run top to bottom."""
    prev, prev_v = [], 0.0
    for j, (z, x, y, max_y) in enumerate(rows):
        ids = []
        v = (rows[0][0] - z) / (rows[0][0] - rows[-1][0])
        for i in range(n + 1):
            f = 1 - 2 * i / n
            p = V((x * f, max_y - (max_y - y) * f * f, z))
            ids.append(vert(b, p, color))
        if j:
            for i in range(n):
                uv = [
                    uvmap(tex, u, vv)
                    for u, vv in ((i / n, prev_v), (i / n, v), ((i + 1) / n, v), ((i + 1) / n, prev_v))
                ]
                poly((prev[i], ids[i], ids[i + 1], prev[i + 1]), fabric, True, uv)
        prev, prev_v = ids, v


def helmet():
    b = "head"
    # Rubber hood below the composite shell. The respirator projects in front
    # of the seal. Its two clips and the helmet-mounted mic are asymmetric.
    loft(
        b,
        (0, 0, 0),
        [
            (-0.132, 0.076, 0.092, 0, 0.022),
            (-0.102, 0.097, 0.115),
            (-0.048, 0.116, 0.132),
            (0.02, 0.124, 0.134),
            (0.09, 0.111, 0.126),
            (0.136, 0.074, 0.088),
        ],
        rubber,
        14,
    )
    loft(
        b,
        (0, -0.012, 0),
        [
            (-0.006, 0.125, 0.149),
            (0.031, 0.141, 0.161),
            (0.091, 0.141, 0.164),
            (0.133, 0.128, 0.151),
            (0.169, 0.101, 0.124),
            (0.19, 0.062, 0.071),
            (0.196, 0.023, 0.032),
        ],
        dry,
        16,
        mat=fabric,
        tex=camo,
        power=0.84,
    )
    loft(
        b,
        (0, -0.008, 0),
        [(0.044, 0.148, 0.17), (0.051, 0.149, 0.172), (0.068, 0.146, 0.17)],
        shadow,
        16,
        power=0.82,
        caps=False,
    )
    # The visor and filter use the same UV space as the classic renderer.
    panel(
        b,
        [
            (0.146, 0.095, 0.05, 0.122),
            (0.088, 0.127, 0.054, 0.166),
            (0.056, 0.131, 0.056, 0.172),
            (0.018, 0.125, 0.05, 0.169),
            (-0.026, 0.117, 0.042, 0.154),
            (-0.074, 0.101, 0.061, 0.157),
            (-0.133, 0.06, 0.081, 0.137),
        ],
        snow,
        visor,
        12,
    )
    pad(b, (0, 0.154, 0.118), (0.064, 0.028, 0.069), black, X(18))
    pad(b, (0, 0.166, 0.121), (0.049, 0.012, 0.041), slate, X(18), bevel=0.002)
    box(b, (0, 0.171, 0.121), (0.027, 0.009, 0.018), steel, X(18))
    box(b, (0, 0.177, 0.123), (0.019, 0.007, 0.007), rubber, X(18))
    # Wet metal catchlights on the helmet hinge and respirator clips.
    for i in sides:
        disc(b, (i * 0.022, 0.175, 0.111), 0.004, 0.008, silver, X(90), 6)
        pad(b, (i * 0.104, 0.086, 0.097), (0.029, 0.055, 0.027), shadow, Z(23 * i))
        box(b, (i * 0.106, 0.092, 0.108), (0.018, 0.028, 0.01), steel, Z(23 * i))
        rod(b, (i * 0.13, 0.066, 0.052), (i * 0.118, 0.079, 0.085), 0.009, slate)
        for j in range(3):
            box(b, (i * 0.122, 0.07 + j * 0.011, -0.056), (0.006, 0.006, 0.023), black, Y(i * 18) @ Z(-i * 19))
        # Inset reflective stripe on the nape.
        box(b, (i * 0.035, -0.151, 0.114), (0.046, 0.006, 0.018), silver, X(-16) @ Z(11 * i))
    # Raised pressure seals and a hard jaw piece that also read in profile.
    for i in sides:
        pad(b, (i * 0.106, 0.051, -0.044), (0.036, 0.111, 0.09), slate, Z(18 * i) @ X(17))
        pad(b, (i * 0.132, -0.022, 0.004), (0.052, 0.107, 0.128), black, X(-8))
        disc(b, (i * 0.157, -0.018, 0.003), 0.045, 0.019, slate, Y(90), 10)
        disc(b, (i * 0.169, -0.018, 0.003), 0.033, 0.008, steel, Y(90))
        disc(b, (i * 0.175, -0.018, 0.003), 0.027, 0.006, shadow, Y(90))
        box(b, (i * 0.18, -0.021, 0.007), (0.008, 0.03, 0.009), snow, mat=insignia)
        rod(b, (i * 0.147, 0.003, 0.033), (i * 0.115, -0.024, 0.126), 0.012, shadow)
        pad(b, (i * 0.135, 0.022, 0.089), (0.029, 0.134, 0.032), shadow, X(-7))
        for j in range(3):
            box(b, (i * 0.15, -0.008 + j * 0.028, 0.09 - j * 0.003), (0.008, 0.013, 0.016), steel)
        rot = X(9) @ Z(-i * 28)
        disc(b, (i * 0.063, 0.133, -0.076), 0.032, 0.034, black, rot @ X(90), 10)
        disc(b, (i * 0.073, 0.149, -0.077), 0.026, 0.01, steel, rot @ X(90), 10)
        disc(b, (i * 0.076, 0.155, -0.079), 0.021, 0.008, black, rot @ X(90))
        for k in (-1, 0, 1):
            box(b, (i * 0.078, 0.159, -0.079 + 0.01 * k), (0.027, 0.004, 0.003), slate, rot)
        # Emissive eyes sit on the curved lens; no opaque bar across the nose.
        for j in range(3):
            x = i * (0.038 + j * 0.018)
            y = 0.173 - 0.113 * (x / 0.128) ** 2
            box(
                b,
                (x, y, 0.029 + 0.001 * j),
                (0.023, 0.006, 0.009 - j * 0.0015),
                snow,
                Z(-i * (25 + 11 * j)),
                optic,
            )
        rod(b, (i * 0.099, 0.103, 0.062), (i * 0.024, 0.17, 0.063), 0.009, shadow)
        rod(b, (i * 0.095, 0.105, -0.014), (i * 0.03, 0.159, -0.017), 0.006, black)
        box(b, (i * 0.075, -0.048, 0.171), (0.032, 0.131, 0.011), slate, Y(i * 31))
        box(b, (i * 0.073, -0.082, 0.169), (0.036, 0.028, 0.011), snow, Y(i * 31), insignia)
    rod(b, (-0.17, -0.017, 0.006), (-0.162, 0.09, -0.045), 0.006, steel)
    rod(b, (-0.162, 0.09, -0.045), (-0.09, 0.185, -0.066), 0.006, rubber)
    pad(b, (-0.083, 0.187, -0.066), (0.055, 0.025, 0.026), shadow, Z(18))
    pad(b, (0, -0.161, 0.069), (0.127, 0.045, 0.061), shadow, X(-15))
    box(b, (0, -0.185, 0.072), (0.086, 0.006, 0.014), snow, X(-15), insignia)
    # Central air intake and grille.
    disc(b, (0, 0.163, -0.075), 0.038, 0.027, shadow, X(90), 8)
    disc(b, (0, 0.177, -0.075), 0.031, 0.01, black, X(90), 8)
    for j in range(-2, 3):
        box(b, (0, 0.183, -0.075 + j * 0.009), (0.049 - 0.004 * abs(j), 0.003, 0.0025), slate)


def body_armor():
    b = "chest"
    # Flexible underwater suit and its collar, then the floating plate carrier.
    loft(
        b,
        (0, 0, 0),
        [
            (-0.116, 0.147, 0.114),
            (-0.054, 0.182, 0.14),
            (0.023, 0.181, 0.125),
            (0.099, 0.168, 0.119),
            (0.112, 0.175, 0.124),
            (0.138, 0.179, 0.122),
            (0.218, 0.183, 0.128),
            (0.327, 0.209, 0.135),
            (0.41, 0.221, 0.119),
            (0.474, 0.199, 0.117),
            (0.51, 0.128, 0.107),
        ],
        dry,
        14,
        mat=fabric,
        tex=camo,
        blend={0: ("hips", 0.94), 1: ("hips", 0.8), 2: ("hips", 0.6), 3: ("hips", 0.24)},
        wrinkle=0.026,
    )
    loft(
        b,
        (0, 0.01, 0),
        [
            (0.457, 0.144, 0.119),
            (0.497, 0.151, 0.143),
            (0.522, 0.148, 0.136),
            (0.543, 0.154, 0.14),
            (0.581, 0.13, 0.121),
            (0.603, 0.096, 0.092),
        ],
        navy,
        14,
        mat=fabric,
        tex=glove,
    )
    loft(
        b,
        (0, 0.014, 0),
        [(0.532, 0.156, 0.139), (0.537, 0.157, 0.142), (0.546, 0.156, 0.142)],
        shadow,
        14,
        caps=False,
    )
    loft(
        b,
        (0, 0, 0),
        [
            (0.108, 0.177, 0.145),
            (0.13, 0.197, 0.164),
            (0.35, 0.22, 0.173),
            (0.435, 0.217, 0.161),
            (0.481, 0.188, 0.14),
            (0.49, 0.176, 0.134),
        ],
        snow,
        16,
        mat=fabric,
        tex=vest,
        power=0.59,
    )
    panel(
        b,
        [
            (0.474, 0.159, 0.115, 0.168),
            (0.421, 0.19, 0.125, 0.184),
            (0.34, 0.194, 0.142, 0.195),
            (0.292, 0.19, 0.139, 0.19),
            (0.123, 0.174, 0.147, 0.201),
        ],
        snow,
        vest,
    )
    for i in sides:
        # Reinforced shoulder webbing and twin quick-release clasps.
        pad(b, (i * 0.138, -0.003, 0.48), (0.077, 0.296, 0.061), shadow, Y(i * 11))
        pad(b, (i * 0.119, 0.139, 0.436), (0.067, 0.057, 0.144), slate, X(29) @ Y(i * 11))
        pad(b, (i * 0.124, 0.166, 0.413), (0.062, 0.042, 0.071), black, X(22))
        box(b, (i * 0.123, 0.187, 0.414), (0.051, 0.014, 0.034), steel, X(22))
        box(b, (i * 0.123, 0.195, 0.414), (0.022, 0.007, 0.026), shadow, X(22))
        # Side plates / utility pouch.
        pad(b, (0.192 * i, -0.026, 0.209), (0.091, 0.16, 0.18), dry, mat=fabric, tex=glove)
        box(b, (0.228 * i, -0.026, 0.247), (0.038, 0.165, 0.046), shadow)
        box(b, (0.242 * i, -0.026, 0.224), (0.016, 0.054, 0.063), black)
    for j in (-1, 0, 1):
        k = j * 0.113
        y = 0.199 - 0.017 * abs(j)
        rot = Z(-j * 9)
        pad(b, (k, y, 0.196), (0.109, 0.072, 0.158), dry, rot, fabric, glove, 0.011)
        pad(b, (k, y + 0.025, 0.242), (0.111, 0.055, 0.068), slate, rot @ X(3))
        box(b, (k, y + 0.052, 0.219), (0.029, 0.015, 0.129), rubber, rot)
        box(b, (k, y + 0.059, 0.205), (0.035, 0.018, 0.046), steel, rot)
        box(b, (k, y + 0.069, 0.211), (0.03, 0.008, 0.016), black, rot)
    # Double stitching along each seam of the magazine pouches.
    for j in (-1, 0, 1):
        for k in sides:
            x = j * 0.113 + k * 0.038
            y = 0.226 - 0.02 * abs(j) - 0.006 * j * k
            rod(b, (x, y, 0.139), (x, y, 0.234), 0.0027, steel, n=4)
        box(b, (j * 0.113, 0.245 - 0.017 * abs(j), 0.17), (0.031, 0.008, 0.011), steel, Z(-j * 9))
    # Horizontal webbing, pull tab and an angled strip of emergency tape.
    for j in range(2):
        pad(b, (0, 0.186, 0.308 + 0.04 * j), (0.291, 0.022, 0.024), shadow)
        for i in range(-2, 3):
            box(b, (0.056 * i, 0.198, 0.308 + 0.04 * j), (0.008, 0.006, 0.027), slate)
    box(b, (-0.075, 0.202, 0.344), (0.101, 0.008, 0.037), snow, Y(-10), insignia)
    for j in (0, 1, 2):
        box(b, (-0.095 + 0.021 * j, 0.208, 0.343 + 0.003 * j), (0.009, 0.004, 0.023), black, Y(-26))
    # A steel D-ring hung from a chest loop.
    box(b, (0.118, 0.201, 0.333), (0.028, 0.01, 0.071), rubber, Y(12))
    for a, c in (
        ((0.103, 0.208, 0.335), (0.14, 0.209, 0.341)),
        ((0.14, 0.209, 0.341), (0.145, 0.207, 0.31)),
        ((0.145, 0.207, 0.31), (0.131, 0.21, 0.291)),
        ((0.131, 0.21, 0.291), (0.111, 0.21, 0.303)),
        ((0.111, 0.21, 0.303), (0.103, 0.208, 0.335)),
    ):
        rod(b, a, c, 0.004, silver, n=5)
    # Dry pack: main roll, strap loops and lower bedroll, plus antenna.
    pad(b, (0, -0.187, 0.302), (0.322, 0.157, 0.409), dry, mat=fabric, tex=camo, bevel=0.035)
    pad(b, (0, -0.241, 0.337), (0.288, 0.079, 0.241), slate, bevel=0.018)
    pad(b, (0, -0.272, 0.335), (0.226, 0.04, 0.154), dry, mat=fabric, tex=vest)
    disc(b, (0, -0.202, 0.137), 0.083, 0.327, shadow, Y(90), 12)
    for i in sides:
        pad(b, (i * 0.097, -0.278, 0.335), (0.033, 0.036, 0.234), rubber)
        box(b, (i * 0.097, -0.298, 0.358), (0.04, 0.017, 0.045), steel)
        box(b, (i * 0.097, -0.307, 0.359), (0.026, 0.007, 0.035), black)
        disc(b, (i * 0.103, -0.202, 0.137), 0.087, 0.038, black, Y(90), 12, cap=False)
    pad(b, (-0.176, -0.144, 0.368), (0.068, 0.126, 0.19), rubber)
    disc(b, (-0.179, -0.172, 0.477), 0.016, 0.058, steel)
    rod(b, (-0.18, -0.171, 0.497), (-0.215, -0.199, 0.793), 0.006, black)
    rod(b, (-0.215, -0.199, 0.79), (-0.216, -0.2, 0.812), 0.008, steel)
    box(b, (0, -0.293, 0.294), (0.097, 0.011, 0.022), snow, mat=insignia)
    # Separate belt follows the hips, allowing the torso to lean independently.
    b = "hips"
    loft(b, (0, 0, 0), [(0.007, 0.193, 0.151), (0.078, 0.194, 0.156)], black, 16, power=0.71)
    pad(b, (0, 0.158, 0.039), (0.095, 0.026, 0.06), steel)
    box(b, (0, 0.173, 0.039), (0.058, 0.018, 0.041), shadow)
    for i in sides:
        pad(b, (0.173 * i, -0.047, 0.028), (0.093, 0.131, 0.127), shadow)
        box(b, (0.211 * i, -0.046, 0.042), (0.026, 0.139, 0.042), black)
        for j in (0, 1):
            pad(b, (i * (0.076 + 0.044 * j), 0.143 - 0.017 * j, 0.043), (0.037, 0.064, 0.102), slate, Z(-i * 17))
            box(b, (i * (0.076 + 0.044 * j), 0.155 - 0.017 * j, 0.062), (0.042, 0.058, 0.016), rubber, Z(-i * 17))


def arms(i, suffix):
    upper, lower, hand = [key + suffix for key in ("arm", "sleeve", "hand")]
    loft(
        upper,
        (0, 0, 0),
        [
            (-0.083, 0.037, 0.049),
            (-0.047, 0.093, 0.088),
            (0.014, 0.107, 0.098),
            (0.095, 0.096, 0.096),
            (0.153, 0.078, 0.083),
            (0.161, 0.084, 0.089),
            (0.19, 0.076, 0.079),
            (0.22, 0.082, 0.087),
            (0.236, 0.074, 0.077),
            (0.29, 0.078, 0.073),
            (0.336, 0.056, 0.053),
        ],
        snow,
        10,
        mat=fabric,
        tex=camo,
        wrinkle=0.041,
        blend={0: ("chest", 0.7), 1: ("chest", 0.25), 9: (lower, 0.19), 10: (lower, 0.42)},
    )
    loft(
        upper,
        (0, 0, 0),
        [(-0.058, 0.099, 0.096), (-0.013, 0.118, 0.118), (0.055, 0.117, 0.11), (0.092, 0.102, 0.102)],
        slate,
        12,
        power=0.78,
    )
    loft(
        upper,
        (0, 0, 0),
        [(0.061, 0.116, 0.111), (0.094, 0.107, 0.108)],
        snow,
        12,
        mat=insignia,
        power=0.78,
        caps=False,
    )
    pad(upper, (0.109 * i, 0, 0.008), (0.039, 0.131, 0.114), shadow, bevel=0.011)
    for j in (-1, 1):
        box(upper, (0.132 * i, 0.024 * j, 0.007), (0.011, 0.042, 0.018), silver, X(-j * 33))
    # Elbow gasket and gathered cuffs.
    loft(
        lower,
        (0, 0, 0),
        [
            (-0.046, 0.044, 0.046),
            (-0.011, 0.076, 0.071),
            (0.016, 0.083, 0.076),
            (0.044, 0.079, 0.071),
            (0.073, 0.082, 0.078),
            (0.112, 0.075, 0.07),
            (0.163, 0.072, 0.066),
            (0.177, 0.063, 0.061),
            (0.197, 0.071, 0.063),
            (0.245, 0.056, 0.051),
            (0.273, 0.052, 0.05),
        ],
        snow,
        10,
        mat=fabric,
        tex=camo,
        wrinkle=0.036,
        blend={0: (upper, 0.39), 1: (upper, 0.23), 10: (hand, 0.29)},
    )
    pad(upper, (0.047 * i, 0.02, 0.308), (0.083, 0.13, 0.111), shadow, bevel=0.016)
    loft(lower, (0, 0, 0), [(0.204, 0.072, 0.066), (0.262, 0.061, 0.056)], rubber, 10, caps=False)
    if i < 0:
        pad(lower, (-0.053, 0, 0.223), (0.034, 0.083, 0.074), steel)
        pad(lower, (-0.07, 0, 0.223), (0.011, 0.068, 0.06), black, bevel=0.002)
        box(lower, (-0.077, 0, 0.224), (0.005, 0.047, 0.033), 0x437B76)
        box(lower, (-0.08, -0.005, 0.227), (0.003, 0.023, 0.006), snow)
    # Both wrists are centred at the actual grips, not parented to the chest.
    disc(lower, (0, 0, 0.272), 0.053, 0.057, shadow, n=10)
    pad(hand, (0, -0.037, -0.008), (0.107, 0.132, 0.095), dry, mat=fabric, tex=glove, bevel=0.017)
    pad(hand, (0.034 * i, 0.001, -0.006), (0.061, 0.114, 0.109), shadow, bevel=0.014)
    if i > 0:
        for j in range(4):
            h = 0.029 - 0.023 * j
            f = 0.038 - 0.003 * j
            pad(hand, (-0.008, f, h), (0.078, 0.044, 0.023), rubber, Y(-5), bevel=0.004)
            box(hand, (0.018, f + 0.018, h), (0.019, 0.018, 0.019), slate)
        pad(hand, (-0.046, -0.005, 0.017), (0.043, 0.087, 0.033), slate, X(15))
    else:
        for j in range(4):
            p = 0.039 - 0.026 * j
            pad(hand, (0.035, p, -0.014), (0.08, 0.025, 0.031), rubber, Y(-7), bevel=0.004)
            box(hand, (0.074, p, 0.006), (0.028, 0.023, 0.055), shadow, Y(13))
        pad(hand, (-0.036, 0.002, 0.043), (0.038, 0.104, 0.04), slate, X(8))


def legs(i, suffix):
    thigh, calf, boot = [key + suffix for key in ("thigh", "calf", "boot")]
    loft(
        thigh,
        (0, 0, 0),
        [
            (-0.064, 0.076, 0.089),
            (-0.027, 0.103, 0.116),
            (0.049, 0.113, 0.134),
            (0.139, 0.114, 0.133),
            (0.18, 0.106, 0.119),
            (0.212, 0.108, 0.111),
            (0.29, 0.095, 0.106),
            (0.31, 0.109, 0.112),
            (0.349, 0.091, 0.101),
            (0.369, 0.099, 0.103),
            (0.402, 0.082, 0.083),
            (0.452, 0.078, 0.081),
            (0.497, 0.06, 0.065),
        ],
        snow,
        12,
        mat=fabric,
        tex=camo,
        blend={0: ("hips", 0.67), 1: ("hips", 0.42), 2: ("hips", 0.15), 11: (calf, 0.22), 12: (calf, 0.5)},
        wrinkle=0.042,
    )
    loft(
        calf,
        (0, 0, 0),
        [
            (-0.055, 0.059, 0.056),
            (-0.012, 0.082, 0.08),
            (0.027, 0.092, 0.09),
            (0.079, 0.085, 0.083),
            (0.097, 0.089, 0.089),
            (0.156, 0.081, 0.095),
            (0.172, 0.086, 0.102),
            (0.223, 0.078, 0.084),
            (0.259, 0.083, 0.092),
            (0.303, 0.074, 0.082),
            (0.339, 0.069, 0.079),
        ],
        dry,
        10,
        mat=fabric,
        tex=camo,
        blend={0: (thigh, 0.43), 1: (thigh, 0.22)},
        wrinkle=0.04,
    )
    for z, r in ((0.147, 0.137), (0.257, 0.115), (0.373, 0.102)):
        loft(thigh, (0, 0, z), [(-0.017, 0.91 * r, r), (0.017, 0.91 * r, r)], shadow, 10, caps=False)
    # Holster on the right, a strapped trauma pouch on the left.
    if i > 0:
        pad(thigh, (0.125, 0, 0.187), (0.088, 0.157, 0.221), rubber, X(-9), bevel=0.017)
        pad(thigh, (0.157, 0, 0.18), (0.059, 0.14, 0.133), slate, X(-9))
        box(thigh, (0.18, 0, 0.182), (0.027, 0.12, 0.042), black, X(-9))
        pad(thigh, (0.133, 0.054, 0.045), (0.049, 0.149, 0.076), shadow, X(-5))
        box(thigh, (0.166, 0.092, 0.038), (0.021, 0.019, 0.039), steel)
    else:
        pad(thigh, (-0.107, -0.008, 0.203), (0.117, 0.201, 0.211), snow, X(5), fabric, glove, 0.012)
        pad(thigh, (-0.153, -0.008, 0.159), (0.056, 0.207, 0.083), slate, X(5))
        for k in sides:
            box(thigh, (-0.177, 0.052 * k, 0.198), (0.022, 0.037, 0.147), shadow, X(5))
            box(thigh, (-0.184, 0.05 * k, 0.184), (0.018, 0.041, 0.023), steel, X(5))
        box(thigh, (-0.188, -0.01, 0.184), (0.012, 0.033, 0.044), snow, mat=insignia)
    # Knee pads have an angular rigid cap over a soft wrap.
    pad(calf, (0, -0.063, 0.008), (0.164, 0.108, 0.206), shadow, X(-7), bevel=0.02)
    pad(calf, (0, -0.103, 0.001), (0.127, 0.077, 0.16), slate, X(-5), bevel=0.022)
    for k in range(3):
        box(calf, (0, -0.14, -0.037 + 0.038 * k), (0.086, 0.011, 0.009), rubber, X(-5))
    loft(calf, (0, 0, 0), [(0.084, 0.092, 0.092), (0.112, 0.091, 0.095)], black, 10, caps=False)
    loft(
        calf,
        (0, 0, 0),
        [
            (0.259, 0.084, 0.092),
            (0.28, 0.088, 0.089),
            (0.304, 0.084, 0.085),
            (0.32, 0.078, 0.081),
            (0.369, 0.073, 0.077),
            (0.403, 0.075, 0.084),
            (0.46, 0.068, 0.073),
        ],
        rubber,
        10,
        blend={4: (boot, 0.23), 5: (boot, 0.32), 6: (boot, 0.52)},
    )
    for j in range(4):
        box(calf, (0, -0.084 + j * 0.004, 0.286 + j * 0.029), (0.073, 0.009, 0.015), steel, Y(9 * (-1) ** j))
    # Heel, tapered toe and two stepped rubber soles, seated on the deck.
    loft(
        boot,
        (0, 0, 0),
        [
            (-0.089, 0.078, 0.147, 0, 0.05),
            (-0.066, 0.083, 0.155, 0, 0.05),
            (-0.025, 0.08, 0.148, 0, 0.046),
            (-0.005, 0.075, 0.127, 0, 0.03),
            (0.026, 0.073, 0.093),
            (0.064, 0.072, 0.08),
        ],
        shadow,
        12,
        power=0.65,
    )
    loft(
        boot,
        (0, 0, 0),
        [
            (-0.106, 0.076, 0.147, 0, 0.055),
            (-0.098, 0.084, 0.158, 0, 0.055),
            (-0.075, 0.084, 0.16, 0, 0.055),
            (-0.067, 0.082, 0.158, 0, 0.055),
        ],
        black,
        12,
        power=0.57,
        soft=False,
    )
    for j in range(4):
        box(boot, (0, 0.061 + j * 0.036, -0.09), (0.164, 0.013, 0.019), rubber)
    pad(boot, (0, 0.149, -0.039), (0.15, 0.119, 0.054), rubber, X(-7), bevel=0.012)
    for j in range(3):
        box(boot, (0, 0.067 + j * 0.022, 0.026 - 0.015 * j), (0.081, 0.014, 0.018), black, X(-32))


def carbine():
    b = "rifle"
    pad(b, (0, 0.105, 0), (0.073, 0.285, 0.096), steel)
    pad(b, (0, 0.038, -0.033), (0.067, 0.199, 0.089), shadow)
    pad(b, (0, -0.129, -0.016), (0.055, 0.189, 0.067), rubber)
    pad(b, (0, -0.209, -0.035), (0.059, 0.042, 0.127), black)
    # Cocking rail, sights, trigger guard, magazine and staggered fore-end vents.
    box(b, (0, 0.136, 0.05), (0.051, 0.381, 0.016), black)
    for k in range(13):
        box(b, (0, -0.038 + 0.025 * k, 0.059), (0.06, 0.011, 0.011), slate)
    pad(b, (0, 0.032, -0.103), (0.049, 0.059, 0.134), rubber, X(-13))
    box(b, (0, 0.074, -0.094), (0.024, 0.078, 0.013), shadow)
    pad(b, (0, 0.148, -0.116), (0.061, 0.082, 0.186), slate, X(11))
    box(b, (0, 0.162, -0.186), (0.066, 0.089, 0.021), black, X(11))
    for i in sides:
        for k in range(3):
            box(b, (i * 0.03, 0.12 + 0.019 * k, -0.114), (0.009, 0.009, 0.098), black, X(11))
        box(b, (i * 0.036, 0.102, 0.002), (0.012, 0.103, 0.035), rubber)
        box(b, (i * 0.042, 0.1, 0.007), (0.009, 0.073, 0.015), steel)
        disc(b, (i * 0.04, 0.021, -0.021), 0.01, 0.017, silver, Y(90))
    pad(b, (0, 0.092, 0.082), (0.061, 0.106, 0.053), slate)
    disc(b, (0, 0.095, 0.11), 0.039, 0.123, shadow, X(90), 12)
    disc(b, (0, 0.152, 0.11), 0.043, 0.03, steel, X(90), 12)
    disc(b, (0, 0.168, 0.11), 0.037, 0.008, black, X(90), 12)
    disc(b, (0, 0.173, 0.11), 0.029, 0.006, 0x1D5559, X(90), 12)
    disc(b, (0.04, 0.089, 0.11), 0.014, 0.022, black, Y(90))
    disc(b, (0, 0.382, 0), 0.043, 0.331, rubber, X(90))
    disc(b, (0, 0.309, 0), 0.054, 0.192, slate, X(90))
    for k in range(6):
        disc(b, (0, 0.235 + 0.031 * k, 0), 0.058, 0.012, black, X(90), cap=False)
    for i in sides:
        box(b, (i * 0.044, 0.303, 0), (0.026, 0.181, 0.03), shadow)
        for k in range(5):
            box(b, (i * 0.057, 0.254 + k * 0.027, 0.001), (0.008, 0.014, 0.018), black)
    disc(b, (0, 0.502, 0), 0.024, 0.216, black, X(90), 10)
    for j in range(3):
        disc(b, (0, 0.43 + 0.024 * j, 0), 0.029, 0.01, steel if j == 0 else shadow, X(90), 10, cap=False)
    disc(b, (0, 0.571, 0), 0.032, 0.091, steel, X(90), 10)
    disc(b, (0, 0.612, 0), 0.034, 0.022, rubber, X(90), 10)
    disc(b, (0, 0.623, 0), 0.024, 0.006, black, X(90), 10)
    for j in range(6):
        rot = Y(j * 60)
        box(b, rot @ V((0, 0.57, 0.031)), (0.011, 0.051, 0.006), black, rot)
    box(b, (0, 0.406, 0.053), (0.023, 0.037, 0.084), black)
    box(b, (0, 0.406, 0.096), (0.011, 0.026, 0.019), silver)
    pad(b, (0.061, 0.336, 0.029), (0.053, 0.12, 0.052), shadow)
    disc(b, (0.061, 0.399, 0.029), 0.018, 0.01, steel, X(90))
    disc(b, (0.061, 0.406, 0.029), 0.012, 0.005, snow, X(90), 8, optic)


def armature(name="Sentry"):
    arm = bpy.data.armatures.new("Breakwater")
    rig = bpy.data.objects.new(name, arm)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for key, parent in parents.items():
        bone = arm.edit_bones.new(key)
        bone.head = rest[key].translation
        bone.tail = rest[key] @ V((0, 0, 0.13))
        bone.align_roll((rest[key] @ V((0, 1, 0))) - bone.head)
        if parent:
            bone.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def materials():
    image = bpy.data.images.load(str(ROOT / "assets" / "rigging.webp"))
    image.scale(768, 768)
    pixels = np.array(image.pixels[:], dtype=np.float32).reshape((-1, 4))
    pixels[:, :3] = np.minimum(pixels[:, :3] * 1.28 + 0.004, 1)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    for name, tint, metal, rough in (
        ("Fabric", snow, 0.11, 0.66),
        ("Shell", snow, 0.4, 0.41),
        ("Insignia", orange, 0.16, 0.36),
        ("Visor", lamp, 0.22, 0.17),
    ):
        m = bpy.data.materials.new(name)
        m.use_backface_culling = True
        tree = m.node_tree
        shader = tree.nodes.get("Principled BSDF")
        shader.inputs["Metallic"].default_value = metal
        shader.inputs["Roughness"].default_value = rough
        shader.inputs["Base Color"].default_value = [
            ((tint >> shift & 255) / 255.0) ** 2.2 for shift in (16, 8, 0)
        ] + [1.0]
        if name == "Fabric":
            node = tree.nodes.new("ShaderNodeTexImage")
            node.image = image
            tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
        if name == "Visor":
            shader.inputs["Emission Color"].default_value = (1.0, 0.047, 0.005, 1)
            shader.inputs["Emission Strength"].default_value = 2.9
        yield m


def bind(rig, label="Coastal sentry"):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(vertices, [], faces, shade_flat=False)
    for m in materials():
        mesh.materials.append(m)
    mesh.uv_layers.new(name="Rigging")
    colorset = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    for point, rgb in zip(colorset.data, colors):
        point.color_srgb = rgb
    mesh.color_attributes.active_color = colorset
    uv = mesh.uv_layers["Rigging"]
    for polygon, (material, smooth, pattern) in zip(mesh.polygons, surfaces):
        polygon.material_index = material
        polygon.use_smooth = smooth
        # Keep untextured UVs shared so a default quad map does not split each edge.
        for i, loop in enumerate(polygon.loop_indices):
            uv.data[loop].uv = pattern[i] if pattern else (0.0, 0.0)
    mesh.update()
    model = bpy.data.objects.new("Operator", mesh)
    scene.collection.objects.link(model)
    groups = {key: model.vertex_groups.new(name=key) for key in parents}
    for index, links in enumerate(weights):
        for key, w in links.items():
            groups[key].add([index], w, "REPLACE")
    mod = model.modifiers.new(type="ARMATURE", name="Skeleton")
    mod.object = rig
    model.parent = rig
    return model


def animate(rig):
    # Work in world-space for the two-bone solves and store the result in
    # Blender-local transform channels for ordinary glTF skinning.
    rig.animation_data_create()
    local = {name: b.matrix_local for name, b in rig.data.bones.items()}
    axes = {name: rest[name].inverted() @ m for name, m in local.items()}
    for action_name, count in clips.items():
        action = bpy.data.actions.new(action_name)
        action.use_fake_user = True
        rig.animation_data.action = action
        prior = {}
        for frame in range(count + 1):
            motion = pose(action_name, frame / count)
            space = {k: motion[k] @ axes[k] for k in motion}
            for key, parent in parents.items():
                m = local[key].inverted()
                if parent:
                    m = m @ local[parent] @ space[parent].inverted()
                basis = m @ space[key]
                bone = rig.pose.bones[key]
                bone.rotation_mode = "QUATERNION"
                q = basis.to_quaternion()
                if key in prior and prior[key].dot(q) < 0:
                    q.negate()
                prior[key] = q
                bone.location = basis.translation
                bone.rotation_quaternion = q
                bone.keyframe_insert(data_path="location", frame=frame, group=key)
                bone.keyframe_insert(data_path="rotation_quaternion", frame=frame, group=key)
        track = rig.animation_data.nla_tracks.new()
        track.name = action_name
        track.strips.new(action_name, 0, action)
        track.mute = True
        rig.animation_data.action = None
    rig.animation_data.action = bpy.data.actions["idle"]
    scene.frame_start = 0
    scene.frame_end = max(clips.values())
    scene.frame_set(0)


def export(character, label, output):
    rig = armature(character)
    model = bind(rig, label)
    animate(rig)
    target = ROOT / "assets" / output
    bpy.ops.export_scene.gltf(
        filepath=str(target),
        export_format="GLB",
        export_yup=True,
        export_skins=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_frame_range=False,
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_anim_slide_to_zero=True,
        export_vertex_color="ACTIVE",
        export_morph=False,
        export_image_format="JPEG",
        export_jpeg_quality=88,
        export_image_quality=88,
    )
    print(
        character + ":",
        len(vertices),
        "points,",
        sum(len(f) - 2 for f in faces),
        "triangles,",
        target.stat().st_size,
        "bytes",
    )


if __name__ == "__main__":
    helmet()
    body_armor()
    for i in sides:
        side = ".R" if i > 0 else ".L"
        legs(i, side)
        arms(i, side)
    carbine()
    export("Sentry", "Coastal sentry", "guard.glb")
