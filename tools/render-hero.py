"""Render the landing film from the owned Bakery captures. See BAG-057."""

from functools import cache
from pathlib import Path
import subprocess

from imageio_ffmpeg import get_ffmpeg_exe
from PIL import Image, ImageDraw, ImageFont, ImageOps


LANDING = Path(__file__).resolve().parents[1] / "landing"
SIZE = (1200, 876)
FPS = 30
LENGTH = 336
BLUE = "#263dad"
PAPER = "#fff6e4"
GOLD = "#ffd16b"
INK = "#172443"
PANEL_TOP = 244
PANEL_HEIGHT = 604


def ease(value):
    value = min(1, max(0, value))
    return value * value * (3 - 2 * value)


@cache
def font(name, size, weight):
    face = ImageFont.truetype(LANDING / (name + ".woff2"), size)
    face.set_variation_by_axes([
        weight if axis["name"] == b"Weight" else axis["default"]
        for axis in face.get_variation_axes()
    ])
    return face


@cache
def photo(name):
    with Image.open(LANDING / "film-src" / (name + ".jpg")) as source:
        return source.convert("RGB")


@cache
def backplate():
    plate = Image.new("RGB", SIZE, BLUE)
    draw = ImageDraw.Draw(plate)
    for location in range(0, SIZE[0], 44):
        draw.line((location, 0, location, SIZE[1]), fill="#3249b8")
    for location in range(0, SIZE[1], 44):
        draw.line((0, location, SIZE[0], location), fill="#3249b8")
    return plate


def title_plate(chapter, title, detail, backdrop=None):
    plate = (backdrop or backplate()).copy()
    draw = ImageDraw.Draw(plate)
    draw.rounded_rectangle((49, 43, 75, 50), 3, fill=GOLD)
    draw.text((91, 36), chapter, fill=PAPER, font=font("inter", 23, 750))
    draw.text((46, 76), title, fill=PAPER, font=font("fraunces", 81, 650))
    draw.text((52, 180), detail, fill=GOLD, font=font("inter", 32, 760))
    return plate


@cache
def framed_image(name, crop, size, center):
    picture = ImageOps.fit(photo(name).crop(crop), size, Image.Resampling.LANCZOS, centering=center)
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), 16, fill=255)
    return picture, mask


def panel(canvas, name, crop, rectangle, center=(.5, .5), travel=0):
    x, y, width, height = rectangle
    x += travel
    picture, mask = framed_image(name, crop, (width, height), center)
    panel_chrome(canvas, (x, y, width, height))
    canvas.paste(picture, (x, y), mask)


def panel_chrome(canvas, rectangle):
    x, y, width, height = rectangle
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle((x + 5, y + 7, x + width + 5, y + height + 7), 17, fill="#1d318d")
    draw.rounded_rectangle((x - 2, y - 2, x + width + 1, y + height + 1), 17, fill="#f1ddae")


@cache
def bakery_backdrop(drift):
    plate = backplate().copy()
    picture = ImageOps.fit(photo("storefront-final").crop((335, 510, 1350, 805)), (570, 900),
                           Image.Resampling.LANCZOS, centering=(.66, .42)).crop((0, drift, 570, drift + SIZE[1]))
    mask = Image.new("L", (570, 1))
    mask.putdata([round(152 * ease(x / 540)) for x in range(570)])
    plate.paste(picture, (630, 0), mask.resize(picture.size))
    return plate


def preview_transition(canvas, before, after, crop, rectangle, center, progress):
    x, y, width, height = rectangle
    if progress <= 0 or progress >= 1:
        panel(canvas, after if progress >= 1 else before, crop, rectangle, center)
        return
    previous, mask = framed_image(before, crop, (width, height), center)
    updated, _ = framed_image(after, crop, (width, height), center)
    panel_chrome(canvas, rectangle)
    canvas.paste(Image.blend(previous, updated, ease(progress)), (x, y), mask)


def click_marker(canvas, start, end, time):
    position = ease(time / .38)
    x = round(start[0] + (end[0] - start[0]) * position)
    y = round(start[1] + (end[1] - start[1]) * position)
    draw = ImageDraw.Draw(canvas)
    ring = (time - .38) / .25
    if 0 <= ring <= 1:
        radius = round(14 + 24 * ring)
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), outline=GOLD, width=4)
    cursor = [(x, y), (x + 8, y + 31), (x + 15, y + 22), (x + 24, y + 27), (x + 27, y + 22), (x + 18, y + 17), (x + 28, y + 15)]
    draw.polygon(cursor, fill=PAPER, outline=INK, width=2)


def cover(time):
    drift = round(22 * ease(time / 1.1))
    canvas = title_plate("BAGGED  /  WORDPRESS DEMO", "Make it yours.", "The Bakery storefront", bakery_backdrop(drift))
    panel(canvas, "storefront-final", (268, 57, 1390, 703), (50, 245, 1098, 572), (.5, .23), drift // 2)
    return canvas


def layout(time):
    changed = time >= .61
    state = "design-editorial" if changed else "design-counter"
    canvas = title_plate("STOREFRONT DESIGN", "Pick a layout.", "Counter to Editorial")
    drift = round(29 * (1 - ease(time / .26)))
    panel(canvas, state, (268, 0, 560, 510), (50, PANEL_TOP, 356, PANEL_HEIGHT), (.5, 0), -drift // 2)
    preview = (430 + drift, PANEL_TOP, 718, PANEL_HEIGHT)
    preview_transition(canvas, "design-counter", "design-editorial", (566, 0, 1389, 760), preview, (.5, 0), (time - .61) / .17)
    if time < .95:
        click_marker(canvas, (295, 742), (83, 686), time - .23)
    return canvas


def style(time):
    state = "design-editorial" if time < .38 else "design-ink" if time < 1.03 else "design-type"
    subline = "Ink & butter" if time < 1.03 else "Modern sans"
    canvas = title_plate("STOREFRONT DESIGN", "Set the tone.", subline)
    drift = round(24 * (1 - ease(time / .20)))
    panel(canvas, state, (566, 0, 1389, 735), (443, PANEL_TOP, 705, PANEL_HEIGHT), (.5, 0), drift)
    panel(canvas, state, (271, 482, 563, 735), (49, 342, 371, 322), (.5, .24), -drift // 2)
    click_marker(canvas, (318, 630), (123, 433) if time < .76 else (165, 531), time if time < .76 else time - .68)
    return canvas


def image_swap(time):
    canvas = title_plate("ELEMENTOR  /  HOME", "Swap the photo.", "Pear & almond pastry")
    if .41 <= time < 1.06:
        panel(canvas, "photo-picker", (452, 28, 1370, 720), (50, PANEL_TOP, 1098, PANEL_HEIGHT), (.49, 0))
        click_marker(canvas, (655, 572), (531, 448), time - .43)
    else:
        switched = time >= 1.06
        editor = "photo-after" if switched else "photo-before"
        panel(canvas, editor, (266, 0, 546, 475), (50, PANEL_TOP, 356, PANEL_HEIGHT), (.5, 0))
        result = "storefront-final" if switched else "photo-before"
        crop = (333, 371, 1329, 838) if switched else (557, 394, 1137, 792)
        drift = round(30 * (1 - ease((time - 1.06) / .3))) if switched else 0
        panel(canvas, result, crop, (429, PANEL_TOP, 719, PANEL_HEIGHT), (.55, .42), drift)
    return canvas


@cache
def menu_photo(sourdough, size):
    if sourdough:
        with Image.open(LANDING.parent / "fixtures" / "media" / "country-sourdough.jpg") as source:
            image = source.convert("RGB")
    else:
        image = photo("plain-bread")
    return ImageOps.fit(image, size, Image.Resampling.LANCZOS, centering=(.5, .68))


def menu_image(canvas, position, size, progress):
    picture = menu_photo(False, size).copy()
    width, height = size
    reveal = round(width * progress)
    if reveal:
        picture.paste(menu_photo(True, size).crop((0, 0, reveal, height)))
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width - 1, height - 1), 10, fill=255)
    canvas.paste(picture, position, mask)


def rolling_text(canvas, box, before, after, face, colors, progress, centered=False):
    x, y, width, height = box
    foreground, background = colors
    tile = Image.new("RGB", (width, height), background)
    draw = ImageDraw.Draw(tile)
    left = width // 2 if centered else 0
    anchor = "mm" if centered else "lm"
    offset = round(height * progress)
    for index, label in enumerate((before, after)):
        draw.text((left, height // 2 + index * height - offset), label, fill=foreground, font=face, anchor=anchor)
    canvas.paste(tile, (x, y))


def menu_edit(time):
    canvas = title_plate("ELEMENTOR  /  MENU", "Edit a menu item.", "Name, photo & price")
    editor = (50, PANEL_TOP, 356, PANEL_HEIGHT)
    title_change = ease((time - .58) / .23)
    photo_change = ease((time - 1.30) / .30)
    price_change = ease((time - 2.09) / .24)

    if time < .98:
        name = "menu-title-sourdough" if time >= .58 else "menu-title-bread"
        panel(canvas, name, (0, 0, 280, 475), editor)
        click_marker(canvas, (305, 633), (131, 571), time - .18)
    elif time < 1.74:
        panel(canvas, "photo-before", (266, 0, 546, 475), editor)
        menu_image(canvas, (75, 563), (305, 130), photo_change)
        click_marker(canvas, (305, 741), (201, 620), time - .92)
    else:
        name = "menu-price-sourdough" if time >= 2.09 else "menu-price-bread"
        panel(canvas, name, (0, 0, 280, 475), editor)
        if time < 2.42:
            click_marker(canvas, (301, 782), (132, 713), time - 1.71)

    preview = (429, PANEL_TOP, 719, PANEL_HEIGHT)
    panel_chrome(canvas, preview)
    cream, price_fill = "#fbf0d1", "#f3dfaa"
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle((429, PANEL_TOP, 1148, PANEL_TOP + PANEL_HEIGHT - 1), radius=16, fill=cream)
    draw.text((459, 274), "THE BAKERY MENU", fill=INK, font=font("inter", 22, 760))
    draw.line((459, 309, 1118, 309), fill="#decc9b", width=2)
    rolling_text(canvas, (459, 323, 486, 55), "Bread", "Country Sourdough",
                 font("inter", 47, 800), (INK, cream), title_change)
    draw.rounded_rectangle((963, 322, 1118, 379), radius=11, fill=price_fill)
    rolling_text(canvas, (972, 329, 138, 43), "US$5.00", "US$9.50",
                 font("inter", 29, 790), (INK, price_fill), price_change, centered=True)
    menu_image(canvas, (459, 402), (659, 414), photo_change)
    return canvas


SCENES = ((0, cover), (36, layout), (91, style), (144, image_swap), (199, menu_edit), (292, cover))


def frame_at(frame):
    index = max(i for i, (start, _) in enumerate(SCENES) if frame >= start)
    start, scene = SCENES[index]
    time = (LENGTH - 1 - frame) / FPS if index == len(SCENES) - 1 else (frame - start) / FPS
    current = scene(time)
    if not index or frame - start >= 7:
        return current
    previous_start, previous_scene = SCENES[index - 1]
    prior = previous_scene((start - previous_start - 1) / FPS)
    boundary = round(SIZE[0] * ease((frame - start + 1) / 7))
    prior.paste(current.crop((0, 0, boundary, SIZE[1])), (0, 0))
    return prior


def render():
    output = LANDING / "hero-film.mp4"
    pending = LANDING / "hero-film.pending.mp4"
    encoder = [
        get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "x".join(map(str, SIZE)),
        "-framerate", str(FPS), "-i", "pipe:0", "-an", "-c:v", "libx264",
        "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(pending),
    ]
    try:
        with subprocess.Popen(encoder, stdin=subprocess.PIPE) as pipe:
            for frame in range(LENGTH):
                pipe.stdin.write(frame_at(frame).tobytes())
            pipe.stdin.close()
            if pipe.wait():
                raise RuntimeError("FFmpeg could not encode the landing film")
        pending.replace(output)
        frame_at(0).save(LANDING / "hero-film.jpg", quality=88, optimize=True)
    finally:
        pending.unlink(missing_ok=True)


if __name__ == "__main__":
    render()
