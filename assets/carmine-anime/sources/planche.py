"""Assembler les captures synchronisées de verifier-anime.cjs (Pillow)."""

import sys
from pathlib import Path
from shutil import copyfile
from zipfile import ZIP_DEFLATED, ZipFile
from PIL import Image, ImageDraw, ImageFont

captures = Path(sys.argv[1])
web = Path(__file__).resolve().parents[3] / "essais/heros-carmin/nouvelle-generation"


def font(size):
    for f in [
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default(size=size)


plate = Image.new("RGB", (1080, 650), "#f8f6f1")
ink = ImageDraw.Draw(plate)
for i, (mode, label) in enumerate(
    [("actuel", "Carmine d’origine"), ("anime", "Carmine animé"), ("nouveau", "Prototype détaillé")]
):
    x = i * 360
    picture = Image.open(captures / (mode + "-trois.png")).convert("RGB")
    plate.paste(picture.resize((360, 360), Image.Resampling.LANCZOS), (x, 37))
    ink.text((x + 14, 7), label, font=font(22), fill="#293538")
    bird = Image.open(captures / (mode + "-jeu.png")).convert("RGB")
    w, h = bird.size
    sample = bird.crop((w // 2 - 55, h // 2 - 42, w // 2 + 55, h // 2 + 48))
    plate.paste(Image.new("RGB", (360, 222), "#637c94"), (x, 427))
    plate.paste(sample, (x + 20, 483))
    plate.paste(sample.resize((220, 180), Image.Resampling.NEAREST), (x + 130, 446))
ink.text(
    (14, 400),
    "Course à 0,15 s · Vue verticale à taille de jeu, puis agrandie ×2",
    font=font(17),
    fill="#38474a",
)
plate.save(web / "carmine-anime.webp", quality=93, method=6)

details = Image.new("RGB", (1080, 402), "#f8f6f1")
legende = ImageDraw.Draw(details)
for i, (nom, label) in enumerate(
    [
        ("visage", "Visage"),
        ("poignee", "Main au repos"),
        ("prise-frappe", "Prise pendant la frappe"),
    ]
):
    cadre = Image.open(captures / f"anime-{nom}.png").convert("RGB")
    details.paste(cadre.resize((360, 360), Image.Resampling.LANCZOS), (i * 360, 0))
    legende.text((i * 360 + 12, 368), label, font=font(20), fill="#293538")
details.save(web / "visage-et-prise.webp", quality=94, method=6)

port = Image.new("RGB", (720, 800), "#f8f6f1")
legende = ImageDraw.Draw(port)
for i, (nom, label) in enumerate(
    [
        ("arc-port", "Port de trois quarts"),
        ("arc-dessus", "Arc du dessus · 90°"),
        ("arc-profil", "Port de profil"),
        ("arc-main", "Main porteuse"),
    ]
):
    cadre = Image.open(captures / f"anime-{nom}.png").convert("RGB")
    x, y = (i % 2) * 360, (i // 2) * 400
    port.paste(cadre.resize((360, 360), Image.Resampling.LANCZOS), (x, y))
    legende.text((x + 12, y + 366), label, font=font(19), fill="#293538")
port.save(web / "arc-au-repos.webp", quality=94, method=6)

# Les deux Carmine partagent le format de case et les huit noms de directions.
asset = Path(__file__).resolve().parents[1]
with Image.open(captures / "course.png") as course:
    assert course.size == (768, 768) and course.mode == "RGBA"
    for y in range(0, 768, 96):
        for x in range(0, 768, 96):
            bounds = course.crop((x, y, x + 96, y + 96)).getchannel("A").getbbox()
            assert bounds and min(bounds[:2]) > 1 and max(bounds[2:]) < 95, (x, y, bounds)
copyfile(captures / "course.png", asset / "course.png")
with ZipFile(asset.parent / "carmine-3d/course-2d.zip") as patron:
    with ZipFile(asset / "course-2d.zip", "w", compression=ZIP_DEFLATED) as archive:
        archive.write(asset / "course.png", "course.png")
        for fichier in ("course.tres", "UTILISATION.txt"):
            archive.writestr(fichier, patron.read(fichier))
