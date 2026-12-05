import numpy as np
from PIL import Image, ImageFilter

SIZE = 512
OUT = "textures/"


def noise(shape, sigma, rng):
    return rng.normal(0, sigma, shape)


def save(array, name):
    Image.fromarray(np.clip(array, 0, 255).astype(np.uint8)).save(OUT + name)


def facade(name, cols, rows, style, seed, lit_probability):
    rng = np.random.default_rng(seed)
    diffuse = np.zeros((SIZE, SIZE, 3), dtype=np.float64)
    emissive = np.zeros((SIZE, SIZE, 3), dtype=np.float64)
    cw = SIZE // cols
    ch = SIZE // rows

    if style == "glass":
        diffuse[:] = (40, 48, 58)
    elif style == "concrete":
        diffuse[:] = (214, 212, 206)
    elif style == "brick":
        diffuse[:] = (190, 180, 165)

    if style == "brick":
        brick_h = 8
        brick_w = 22
        for y in range(0, SIZE, brick_h):
            offset = (brick_w // 2) if (y // brick_h) % 2 else 0
            for x in range(-brick_w, SIZE + brick_w, brick_w):
                tone = rng.uniform(0.82, 1.12)
                color = np.array((166, 84, 62)) * tone
                x0 = max(0, x + offset + 1)
                x1 = min(SIZE, x + offset + brick_w - 1)
                y0 = y + 1
                y1 = min(SIZE, y + brick_h - 1)
                if x1 > x0 and y1 > y0:
                    diffuse[y0:y1, x0:x1] = color

    for r in range(rows):
        for c in range(cols):
            x0 = c * cw
            y0 = r * ch
            if style == "glass":
                wx0 = x0 + int(cw * 0.05)
                wx1 = x0 + int(cw * 0.95)
                wy0 = y0 + int(ch * 0.08)
                wy1 = y0 + int(ch * 0.74)
                spandrel = (74, 84, 94)
                diffuse[y0:y0 + ch, x0:x0 + cw] = spandrel
                height = wy1 - wy0
                gradient = np.linspace(0, 1, height)[:, None]
                top = np.array((158, 192, 216))
                bottom = np.array((92, 122, 148))
                glass = top * (1 - gradient[..., None]) + bottom * gradient[..., None]
                glass = glass.reshape(height, 1, 3) * rng.uniform(0.82, 1.08)
                diffuse[wy0:wy1, wx0:wx1] = glass
            elif style == "concrete":
                wx0 = x0 + int(cw * 0.14)
                wx1 = x0 + int(cw * 0.86)
                wy0 = y0 + int(ch * 0.22)
                wy1 = y0 + int(ch * 0.72)
                diffuse[wy0 - 3:wy1 + 3, wx0 - 3:wx1 + 3] = (232, 230, 224)
                tone = rng.uniform(0.85, 1.1)
                diffuse[wy0:wy1, wx0:wx1] = np.array((58, 78, 96)) * tone
                diffuse[wy1 + 3:wy1 + 7, wx0 - 5:wx1 + 5] = (170, 168, 162)
            else:
                wx0 = x0 + int(cw * 0.22)
                wx1 = x0 + int(cw * 0.78)
                wy0 = y0 + int(ch * 0.2)
                wy1 = y0 + int(ch * 0.72)
                diffuse[wy0 - 3:wy1 + 3, wx0 - 3:wx1 + 3] = (228, 224, 216)
                tone = rng.uniform(0.8, 1.1)
                diffuse[wy0:wy1, wx0:wx1] = np.array((52, 64, 78)) * tone
                mid = (wx0 + wx1) // 2
                diffuse[wy0:wy1, mid - 1:mid + 1] = (228, 224, 216)
                diffuse[wy1 + 3:wy1 + 8, wx0 - 6:wx1 + 6] = (150, 146, 140)

            if rng.random() < lit_probability:
                warm = np.array((255, 218, 150)) * rng.uniform(0.6, 1.0)
                emissive[wy0:wy1, wx0:wx1] = warm

    diffuse += noise(diffuse.shape, 3.5, rng)
    save(diffuse, name + ".png")
    save(emissive, name + "_emissive.png")


def solar(name):
    rng = np.random.default_rng(7)
    size = 256
    img = np.zeros((size, size, 3), dtype=np.float64)
    ys = np.linspace(0, 1, size)[:, None]
    img[..., 0] = 16 + 14 * ys
    img[..., 1] = 34 + 24 * ys
    img[..., 2] = 82 + 40 * ys
    step = 32
    for i in range(0, size, step):
        img[i:i + 2, :] = (150, 160, 175)
        img[:, i:i + 2] = (150, 160, 175)
    for i in range(step // 2, size, step):
        img[:, i:i + 1] = (95, 105, 120)
    img += noise(img.shape, 2.5, rng)
    save(img, name)


facade("facade_glass", 8, 8, "glass", 11, 0.38)
facade("facade_concrete", 6, 8, "concrete", 21, 0.30)
facade("facade_brick", 4, 6, "brick", 31, 0.35)
solar("solar_panel.png")
