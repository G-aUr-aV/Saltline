"""Blender 5 • Captain Elias Ward, in a lifejacket and retrieval harness.
Build with blender -b --factory-startup -P tools/ward_asset.py.
The deck boots, gloves and inverse kinematics are shared with guard_asset.
"""

import sys
from math import sin, cos, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import guard_asset as g

V, T, X, Y, Z = g.V, g.T, g.X, g.Y, g.Z
loft, pad, rod, disc, box = g.loft, g.pad, g.rod, g.disc, g.box
wool, coat, black, brass = 0x222C37, 0x19222E, 0x0D151E, 0xE7B965
safety, trim, strap, piping = 0xEC5912, 0x922D0B, 0x333942, 0xE8E1CC
skin, shade, hair = 0xBA8264, 0x8B5943, 0x6E6C64
head, chest = "head", "chest"
standard = g.pose


def brace(name, t):
    # He looks up, raises a hand for the winch and keeps the other on
    # the lifejacket strap. The hoist point stays fixed in chest space.
    out = standard("idle", t)
    a = tau * t
    breathe, signal = sin(a), cos(a)
    body = out[chest] = out["hips"] @ Z(-6) @ X(-4 + breathe * 1.4)
    out[head] = body @ T((0, 0.039, 0.712)) @ Z(5 + 15 * signal) @ X(16 + 9 * breathe)
    for i in g.sides:
        suffix = ".R" if i > 0 else ".L"
        top = body @ V((i * 0.219, 0, 0.46))
        if i > 0:
            end = (0.26 + 0.118 * signal, 0.261, 0.967 + 0.035 * breathe)
            pole = V((0.96, 0.17, -0.41))
            hand = body @ T(end) @ X(19) @ Y(signal * 18)
        else:
            pole = V((-0.79, -0.12, -1))
            hand = body @ T((-0.062, 0.246, 0.323)) @ Z(-25) @ X(32)
        mid = g.bend(top, hand.translation, pole, 0.311, 0.343)
        out["arm" + suffix] = g.limb(top, mid)
        out["sleeve" + suffix] = g.limb(mid, hand.translation)
        out["hand" + suffix] = hand
    return out


g.pose = brace
g.clips = {"idle": 95}
g.rest = brace("bind", 0)
# Wet wool collar and brass fastenings.
loft(
    "hips",
    (0, 0, 0),
    [
        (-0.157, 0.18, 0.132),
        (-0.09, 0.224, 0.152),
        (0.05, 0.187, 0.14),
        (0.12, 0.164, 0.129),
    ],
    coat,
    14,
    wrinkle=0.028,
)
loft(
    chest,
    (0, 0, 0),
    [
        (-0.06, 0.185, 0.143),
        (0.14, 0.185, 0.139),
        (0.28, 0.22, 0.145),
        (0.472, 0.256, 0.145),
        (0.552, 0.182, 0.094),
    ],
    wool,
    16,
    power=0.8,
    wrinkle=0.019,
)
loft(
    chest,
    (0, 0, 0),
    [(0.44, 0.177, 0.149), (0.56, 0.182, 0.14), (0.68, 0.16, 0.126, 0, -0.04)],
    coat,
    18,
)
# Split inflatable collar, silver reflective tape, buckle, lifting strop.
for i in g.sides:
    suffix = ".R" if i > 0 else ".L"
    g.legs(i, suffix)
    g.arms(i, suffix)
    for j in range(4):
        disc(
            "sleeve" + suffix,
            (0, 0, 0.177 + j * 0.023),
            0.082 - j * 0.0045,
            0.011,
            brass,
            n=11,
        )
    loft(
        chest,
        (i * 0.115, 0.132, 0.182),
        [
            (-0.12, 0.058, 0.042),
            (-0.08, 0.08, 0.061),
            (0.19, 0.098, 0.078),
            (0.315, 0.105, 0.096, 0.032 * i, -0.032),
            (0.391, 0.084, 0.101, 0.047 * i, -0.119),
            (0.402, 0.069, 0.08, 0.031 * i, -0.165),
        ],
        safety,
        13,
        power=0.73,
        wrinkle=0.024,
    )
    pad(chest, (i * 0.216, 0.045, 0.315), (0.037, 0.071, 0.343), trim, X(13))
    pad(
        chest,
        (i * 0.121, 0.206, 0.399),
        (0.112, 0.022, 0.091),
        piping,
        X(9),
        bevel=0.009,
    )
    rod(chest, (i * 0.059, 0.17, 0.04), (i * 0.178, 0.145, 0.502), 0.014, strap)
    pad(chest, (i * 0.116, 0.198, 0.237), (0.115, 0.023, 0.022), piping)
    pad(chest, (i * 0.125, -0.127, 0.329), (0.212, 0.118, 0.421), safety, bevel=0.042)
    rod(chest, (i * 0.18, 0.158, 0.39), (0, 0.211, 0.59), 0.011, strap)
for z in (0.01, 0.148):
    loft(
        chest,
        (0, 0, 0),
        [(z, 0.224, 0.205), (z + 0.046, 0.225, 0.209)],
        strap,
        16,
        power=0.63,
        caps=False,
    )
    pad(chest, (0, 0.214, z + 0.025), (0.12, 0.028, 0.064), black)
    box(chest, (0, 0.228, z + 0.025), (0.051, 0.019, 0.03), g.silver)
# Weathered, angular face, cropped silver hair and peaked seaman's cap.
disc(head, (0, -0.01, -0.127), 0.082, 0.183, shade, n=12)
loft(
    head,
    (0, 0, 0),
    [
        (-0.13, 0.044, 0.057, 0, 0.057),
        (-0.116, 0.074, 0.086, 0, 0.032),
        (-0.066, 0.092, 0.101, 0, 0.019),
        (-0.029, 0.098, 0.106, 0, 0.017),
        (0.046, 0.101, 0.123),
        (0.097, 0.097, 0.114),
        (0.129, 0.082, 0.084),
        (0.145, 0.047, 0.068),
    ],
    skin,
    22,
    power=0.86,
)
loft(
    head,
    (0, 0.117, 0),
    [(-0.049, 0.023, 0.014), (-0.032, 0.018, 0.029), (0.042, 0.01, 0.009)],
    skin,
    10,
)
for i in g.sides:
    pad(head, (i * 0.104, -0.004, -0.009), (0.028, 0.037, 0.059), skin, bevel=0.012)
    pad(head, (i * 0.098, 0.021, 0.034), (0.016, 0.068, 0.081), hair, bevel=0.008)
    pad(head, (i * 0.044, 0.113, 0.009), (0.043, 0.008, 0.008), black, Z(-i * 11))
    pad(
        head,
        (i * 0.047, 0.115, 0.024),
        (0.061, 0.013, 0.014),
        hair,
        Z(-i * 8) @ Y(-i * 7),
    )
pad(head, (0, 0.123, -0.078), (0.076, 0.007, 0.006), shade)
loft(
    head,
    (0, 0, 0),
    [
        (0.07, 0.11, 0.137),
        (0.109, 0.119, 0.139),
        (0.16, 0.139, 0.15),
        (0.178, 0.131, 0.146),
        (0.185, 0.061, 0.091),
    ],
    coat,
    22,
    rot=X(-7),
)
loft(
    head,
    (0, 0, 0),
    [(0.088, 0.119, 0.142), (0.096, 0.12, 0.143)],
    brass,
    22,
    rot=X(-7),
    caps=False,
)
loft(
    head,
    (0, 0.093, 0.067),
    [(-0.009, 0.114, 0.098), (0.003, 0.115, 0.119)],
    black,
    20,
    rot=X(-12),
)
disc(head, (0, 0.157, 0.11), 0.025, 0.012, brass, rot=X(88), n=10)
g.export("Ward", "Flight harness", "ward.glb")
