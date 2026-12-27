#!/usr/bin/env python3
"""Generate crisp PWA icons for 私人健身教练."""

from PIL import Image, ImageDraw

BG = (14, 14, 18, 255)
CORAL = (255, 90, 58, 255)
CORAL_DEEP = (232, 68, 40, 255)
WHITE = (255, 255, 255, 255)
CREAM = (255, 236, 228, 255)


def rounded_rect(draw: ImageDraw.ImageDraw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def draw_mark(draw: ImageDraw.ImageDraw, size: int) -> None:
    cx = size / 2
    # Soft inner disc
    pad = size * 0.14
    draw.ellipse([pad, pad, size - pad, size - pad], fill=CORAL)
    inner = size * 0.20
    draw.ellipse([inner, inner, size - inner, size - inner], fill=CORAL_DEEP)

    s = size / 180.0

    def X(v):
        return cx + (v - 90) * s

    def Y(v):
        return (v * s) + (size - 180 * s) / 2

    # Head
    r = 11 * s
    hx, hy = X(90), Y(48)
    draw.ellipse([hx - r, hy - r, hx + r, hy + r], fill=WHITE)

    # Torso
    torso_w = 16 * s
    draw.rounded_rectangle(
        [X(90) - torso_w / 2, Y(62), X(90) + torso_w / 2, Y(112)],
        radius=7 * s,
        fill=WHITE,
    )

    # Arms in a strong V / ready stance
    arm_w = 9 * s
    draw.polygon(
        [
            (X(74), Y(70)),
            (X(50), Y(52)),
            (X(44), Y(60)),
            (X(70), Y(82)),
        ],
        fill=WHITE,
    )
    draw.polygon(
        [
            (X(106), Y(70)),
            (X(130), Y(52)),
            (X(136), Y(60)),
            (X(110), Y(82)),
        ],
        fill=WHITE,
    )
    # Hands
    hr = 6.2 * s
    draw.ellipse([X(47) - hr, Y(54) - hr, X(47) + hr, Y(54) + hr], fill=CREAM)
    draw.ellipse([X(133) - hr, Y(54) - hr, X(133) + hr, Y(54) + hr], fill=CREAM)

    # Legs
    draw.polygon(
        [
            (X(80), Y(108)),
            (X(68), Y(148)),
            (X(80), Y(150)),
            (X(90), Y(112)),
        ],
        fill=WHITE,
    )
    draw.polygon(
        [
            (X(100), Y(108)),
            (X(112), Y(148)),
            (X(100), Y(150)),
            (X(90), Y(112)),
        ],
        fill=WHITE,
    )
    # Feet
    draw.rounded_rectangle([X(60), Y(146), X(84), Y(156)], radius=4 * s, fill=CREAM)
    draw.rounded_rectangle([X(96), Y(146), X(120), Y(156)], radius=4 * s, fill=CREAM)


def make_icon(size: int, path: str, maskable: bool = False) -> None:
    img = Image.new("RGBA", (size, size), BG)
    draw = ImageDraw.Draw(img)
    if not maskable:
        radius = int(size * 0.22)
        # Fill full square for iOS (no transparency)
        draw.rectangle([0, 0, size, size], fill=BG)
        # Subtle inner rounded plate
        inset = int(size * 0.04)
        rounded_rect(draw, [inset, inset, size - inset, size - inset], int(size * 0.20), (22, 22, 28, 255))
    draw_mark(draw, size)
    img.convert("RGB").save(path, "PNG", optimize=True)
    print(f"wrote {path} ({size}x{size})")


def main() -> None:
    make_icon(180, "public/apple-touch-icon.png")
    make_icon(192, "public/icon-192.png")
    make_icon(512, "public/icon-512.png")
    make_icon(512, "public/icon-512-maskable.png", maskable=True)
    make_icon(32, "public/favicon-32.png")


if __name__ == "__main__":
    main()
