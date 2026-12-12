#!/usr/bin/env python3
"""
Render the DIAKO JADE CORE app icon to PNG without any image libraries.

The mark is the same hexagonal-cage geometry as the in-app logo
(`src/components/shell/Sidebar.tsx`), so the desktop icon and the app's own
brand mark cannot drift apart.

Pure-Python: 4x supersampled signed-distance rendering, PNG encoded by hand.
Usage:  python3 src-tauri/icons/generate_icon.py
Output: build/app-icon.png  (1024x1024 RGBA, input for `tauri icon`)
"""

import math
import os
import struct
import zlib

SIZE = 1024
SS = 3                 # supersampling factor per axis
W = SIZE * SS

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "build", "app-icon.png"))


# ---------------------------------------------------------------- geometry
def hex_points(cx, cy, r):
    """Pointy-top hexagon, matching `M24 3 42 13v22L24 45 6 35V13z`."""
    return [(cx, cy - r)] + [(cx + r * math.sin(math.radians(60 * i)),
                              cy - r * math.cos(math.radians(60 * i))) for i in range(1, 6)]


def seg_dist(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    denom = vx * vx + vy * vy
    t = 0.0 if denom == 0 else max(0.0, min(1.0, (wx * vx + wy * vy) / denom))
    dx, dy = px - (ax + t * vx), py - (ay + t * vy)
    return math.hypot(dx, dy)


def poly_dist(px, py, pts):
    return min(seg_dist(px, py, pts[i][0], pts[i][1],
                        pts[(i + 1) % len(pts)][0], pts[(i + 1) % len(pts)][1])
               for i in range(len(pts)))


def coverage(d):
    """Antialiased coverage from a signed distance, in device pixels."""
    return max(0.0, min(1.0, 0.5 - d))


def mix(dst, src, a):
    return tuple(dst[i] + (src[i] - dst[i]) * a for i in range(4))


# ---------------------------------------------------------------- palette
TILE_TOP = (10, 42, 34)
TILE_MID = (4, 18, 14)
TILE_BOT = (1, 8, 6)
JADE_HI = (184, 255, 228)
JADE_MID = (67, 216, 164)
JADE_DEEP = (12, 107, 80)
CORE_HOT = (234, 255, 246)


def render():
    cx = cy = W / 2.0
    radius_tile = W * 0.5 - SS * 3
    half = W * 0.5
    # hexagon sized so it breathes inside the tile
    r_hex = W * 0.30
    hexp = hex_points(cx, cy, r_hex)
    r_cage = r_hex * (6.4 / 21.0)            # 6.4 units on a 21-unit hexagon
    r_hot = r_hex * (2.1 / 21.0)             # 2.1 units on a 21-unit hexagon

    # corner radius of the tile (112/512 of the artboard -> 21.9% of the side)
    r_corner = W * 0.219

    rows = []
    for y in range(W):
        row = []
        fy = y + 0.5
        for x in range(W):
            fx = x + 0.5
            px, py = x + 0.5, y + 0.5

            # ---- rounded-rect tile distance (offset-based)
            qx = abs(px - cx) - (half - SS * 3 - r_corner)
            qy = abs(py - cy) - (half - SS * 3 - r_corner)
            outside = math.hypot(max(qx, 0.0), max(qy, 0.0))
            inside = min(max(qx, qy), 0.0)
            d_tile = outside + inside - r_corner
            a_tile = coverage(d_tile)
            if a_tile <= 0.0:
                row.append((0.0, 0.0, 0.0, 0.0))
                continue

            # vertical gradient of the dark tile
            t = y / (W - 1.0)
            if t < 0.55:
                k = t / 0.55
                base = tuple(TILE_TOP[i] + (TILE_MID[i] - TILE_TOP[i]) * k for i in range(3))
            else:
                k = (t - 0.55) / 0.45
                base = tuple(TILE_MID[i] + (TILE_BOT[i] - TILE_MID[i]) * k for i in range(3))

            # soft light from the top-centre
            dl = math.hypot((px - cx) / (W * 0.62), (py - W * 0.34) / (W * 0.62))
            glow = max(0.0, 1.0 - dl) ** 2 * 0.30
            base = tuple(min(255.0, base[i] + 42 * glow) for i in range(3))

            col = (base[0], base[1], base[2], 1.0)

            # ---- hexagon cage
            d_hex = abs(poly_dist(px, py, hexp))
            a_hex = coverage(d_hex - SS * 3.2)
            if a_hex > 0:
                # gradient along the mark's diagonal
                g = max(0.0, min(1.0, ((px - cx) + (py - cy)) / (2.4 * r_hex) + 0.5))
                if g < 0.55:
                    s = g / 0.55
                    ink = tuple(JADE_HI[i] + (JADE_MID[i] - JADE_HI[i]) * s for i in range(3))
                else:
                    s = (g - 0.55) / 0.45
                    ink = tuple(JADE_MID[i] + (JADE_DEEP[i] - JADE_MID[i]) * s for i in range(3))
                col = mix(col, (ink[0], ink[1], ink[2], 1.0), a_hex * 0.92)

            # ---- internal lattice (thin diagonals + vertical)
            d_lat = min(
                abs(seg_dist(px, py, cx, cy - r_hex, cx, cy + r_hex)),
                abs(seg_dist(px, py, hexp[2][0], hexp[2][1], hexp[5][0], hexp[5][1])),
                abs(seg_dist(px, py, hexp[1][0], hexp[1][1], hexp[4][0], hexp[4][1])),
            )
            a_lat = coverage(d_lat - SS * 1.3)
            if a_lat > 0 and a_hex > 0:
                col = mix(col, (JADE_MID[0], JADE_MID[1], JADE_MID[2], 1.0), a_lat * 0.30)

            dist_c = math.hypot(px - cx, py - cy)

            # ---- inner core disc: the translucent jade wash from the in-app logo
            a_disc = coverage(dist_c - r_cage)
            if a_disc > 0:
                col = mix(col, (92.0, 242.0, 192.0, 1.0), a_disc * 0.16)

            # ---- inner cage ring
            a_ring = coverage(abs(dist_c - r_cage) - SS * 2.0)
            if a_ring > 0:
                col = mix(col, (JADE_HI[0], JADE_HI[1], JADE_HI[2], 1.0), a_ring * 0.90)

            # ---- core halo (inverse-distance falloff avoids a hard rim)
            halo = max(0.0, 1.0 - dist_c / (r_hex * 0.80))
            halo = halo ** 2.6
            if halo > 0.002:
                col = mix(col, (92.0, 242.0, 192.0, 1.0), halo * 0.38)

            # ---- hot centre
            a_hot = coverage(dist_c - r_hot)
            if a_hot > 0:
                col = mix(col, (float(CORE_HOT[0]), float(CORE_HOT[1]), float(CORE_HOT[2]), 1.0), a_hot)

            # ---- faint rim light on the tile edge
            a_rim = coverage(abs(d_tile) - SS * 2.0)
            if a_rim > 0:
                col = mix(col, (67.0, 216.0, 164.0, 1.0), a_rim * 0.20)

            col = (col[0] / 255, col[1] / 255, col[2] / 255, a_tile)
            row.append(col)
        rows.append(row)
    return rows


def downsample(rows):
    out = []
    for y in range(SIZE):
        orow = []
        for x in range(SIZE):
            r = g = b = a = 0.0
            for sy in range(SS):
                row = rows[y * SS + sy]
                for sx in range(SS):
                    p = row[x * SS + sx]
                    pa = p[3]
                    r += p[0] * pa
                    g += p[1] * pa
                    b += p[2] * pa
                    a += pa
            n = SS * SS
            a /= n
            if a > 0.0001:
                orow.append((r / a / n, g / a / n, b / a / n, a))
            else:
                orow.append((0.0, 0.0, 0.0, 0.0))
        out.append(orow)
    return out


def write_png(path, pixels):
    raw = bytearray()
    for row in pixels:
        raw.append(0)  # filter: none
        for (r, g, b, a) in row:
            raw += bytes((
                max(0, min(255, round(r * 255))),
                max(0, min(255, round(g * 255))),
                max(0, min(255, round(b * 255))),
                max(0, min(255, round(a * 255))),
            ))

    def chunk(tag, data):
        out = struct.pack(">I", len(data)) + tag + data
        return out + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0)
    png = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr)
           + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b""))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as fh:
        fh.write(png)


if __name__ == "__main__":
    write_png(OUT, downsample(render()))
    print(f"wrote {OUT} ({os.path.getsize(OUT) / 1024:.1f} KB)")
