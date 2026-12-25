# -*- coding: utf-8 -*-
"""红果代餐 —— 纯标准库生成 PWA PNG 图标（不依赖 Pillow）。
原创「红色果实」：米白底 + 圆润红果 + 双叶 + 小柄。
用法：python tools/make_icons.py
"""
import math, os, struct, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "icons")

CREAM = (250, 244, 232)
RED = (198, 60, 47)
GREEN_D = (62, 142, 100)
GREEN_L = (87, 169, 120)
STEM = (107, 58, 46)
WHITE = (255, 255, 255)


def coverage(v):
    """v>0 表示在形状内部；返回边缘覆盖率 0..1（边缘宽约 0.014）。"""
    w = 0.012
    return max(0.0, min(1.0, v / w + 0.5))


def draw_glyph(x, y, gx, gy):
    """在归一化坐标 (x,y) 上按 z 序叠加图形，gx/gy 为图形坐标。返回预乘 rgba。"""
    r = g = b = 0.0
    a = 0.0

    def put(col, cov):
        nonlocal r, g, b, a
        if cov <= 0:
            return
        if cov > 1:
            cov = 1.0
        r = r * (1 - cov) + col[0] * cov
        g = g * (1 - cov) + col[1] * cov
        b = b * (1 - cov) + col[2] * cov
        a = a * (1 - cov) + cov

    # 1 果实（椭圆）
    e = math.sqrt(((gx - 0.50) / 0.305) ** 2 + ((gy - 0.585) / 0.30) ** 2)
    put(RED, coverage((1.0 - e) * 0.30))
    # 2 高光
    put(WHITE, 0.30 * coverage((1.0 - math.sqrt(((gx - 0.395) / 0.105) ** 2 + ((gy - 0.47) / 0.075) ** 2)) * 0.075))
    put(WHITE, 0.20 * coverage((1.0 - math.sqrt(((gx - 0.615) / 0.036) ** 2 + ((gy - 0.70) / 0.030) ** 2)) * 0.03))
    # 3 左叶（小）
    t = (0.50 - gx) / 0.40
    if 0 <= t <= 1 and 0.03 <= gy <= 0.36:
        cy = 0.28 - 0.19 * t
        hw = 0.78 * 0.18 * math.sin(math.pi * t) ** 0.85 + 0.015
        put(GREEN_L, coverage((1 - abs(gy - cy) / hw) * hw))
    # 4 右叶（大）
    t = (gx - 0.50) / 0.43
    if 0 <= t <= 1 and 0.03 <= gy <= 0.36:
        cy = 0.30 - 0.22 * t
        hw = 0.80 * 0.20 * math.sin(math.pi * t) ** 0.85 + 0.015
        put(GREEN_D, coverage((1 - abs(gy - cy) / hw) * hw))
    # 5 果柄
    if 0.04 <= gy <= 0.34:
        dx = 0.512 + 0.028 * math.sin((gy - 0.05) * 5.0)
        put(STEM, coverage(0.024 - abs(gx - dx)))
    return r, g, b, a


def render(size, mode):
    """mode: 'maskable'（满版米白底，图形缩到安全区）；'transparent'（透明底，图形满版）。
    返回 RGBA 字节（每像素 4 字节）。"""
    buf = bytearray()
    ss = 4
    inv = 1.0 / (ss * ss)
    for py in range(size):
        for px in range(size):
            pr = pg = pb = pa = 0.0
            for sy in range(ss):
                for sx in range(ss):
                    fx = (px + (sx + 0.5) / ss) / size
                    fy = (py + (sy + 0.5) / ss) / size
                    if mode == "maskable":
                        gx = (fx - 0.5) / 0.72 + 0.5
                        gy = (fy - 0.5) / 0.72 + 0.5
                        gr, gg, gb, ga = draw_glyph(fx, fy, gx, gy)
                        # 米白底在下（预乘）
                        pr += CREAM[0] * (1 - ga) + gr
                        pg += CREAM[1] * (1 - ga) + gg
                        pb += CREAM[2] * (1 - ga) + gb
                        pa += 1.0
                    else:
                        gr, gg, gb, ga = draw_glyph(fx, fy, fx, fy)
                        pr += gr
                        pg += gg
                        pb += gb
                        pa += ga
            A = pa * inv
            if A <= 0.0001:
                buf += b"\x00\x00\x00\x00"
            else:
                buf.append(int(max(0, min(255, pr * inv))))
                buf.append(int(max(0, min(255, pg * inv))))
                buf.append(int(max(0, min(255, pb * inv))))
                buf.append(int(max(0, min(255, A * 255))))
    return bytes(buf)


def png_write(path, size, rgba, opaque=False):
    """opaque=True 写 RGB(ctype 2)；否则写 RGBA(ctype 6)。rgba 为未预乘数据。"""
    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    if opaque:
        ch = 3
        ctype = 2
        stride = size * 3
        rows = []
        for y in range(size):
            base = y * size * 4
            rgb = bytearray(stride)
            for x in range(size):
                rgb[x * 3] = rgba[base + x * 4]
                rgb[x * 3 + 1] = rgba[base + x * 4 + 1]
                rgb[x * 3 + 2] = rgba[base + x * 4 + 2]
            rows.append(b"\x00" + bytes(rgb))
    else:
        ch = 4
        ctype = 6
        stride = size * 4
        rows = [b"\x00" + rgba[y * stride:(y + 1) * stride] for y in range(size)]
    ihdr = struct.pack(">IIBBBBB", size, size, 8, ctype, 0, 0, 0)
    data = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b""))
    with open(path, "wb") as f:
        f.write(data)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ("icon-192.png", 192, "maskable", True),
        ("icon-512.png", 512, "maskable", True),
        ("icon-maskable-512.png", 512, "maskable", True),
        ("apple-touch-icon.png", 180, "maskable", True),
        ("favicon-64.png", 64, "transparent", False),
    ]
    for name, size, mode, opaque in jobs:
        rgba = render(size, mode)
        png_write(os.path.join(OUT, name), size, rgba, opaque=opaque)
        print("written", name, size)


if __name__ == "__main__":
    main()
