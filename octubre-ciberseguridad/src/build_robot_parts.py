"""Recorta la mascota (sin podio) en piezas para animarla en Remotion (RobotRig.tsx)."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "remotion-reels/public/robot"
ORIGEN = Image.open(RAIZ / "assets/mascota-cpnnet.png").convert("RGBA")
ESPEJO = 926  # eje de simetría: x' = 926 - x


def espejo(puntos):
    return [(ESPEJO - x, y) for x, y in puntos]


def pieza(puntos):
    m = Image.new("L", (ORIGEN.width * 4, ORIGEN.height * 4), 0)
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in puntos], fill=255)
    m = m.resize(ORIGEN.size, Image.LANCZOS)
    out = ORIGEN.copy()
    out.putalpha(ImageChops.multiply(ORIGEN.getchannel("A"), m))
    return out


brazo = [(332, 398), (296, 520), (275, 526), (242, 580), (232, 598), (163, 566), (176, 535), (208, 482), (192, 462), (196, 425), (230, 388), (280, 376)]
antebrazo = [(160, 548), (234, 575), (246, 600), (248, 628), (228, 665), (234, 696), (266, 728), (262, 768), (232, 803), (185, 810), (145, 788), (128, 745), (108, 690), (105, 640), (118, 585), (138, 560)]
muslo = [(322, 695), (340, 660), (386, 678), (438, 752), (422, 785), (408, 825), (380, 876), (345, 887), (268, 864), (266, 820), (292, 738), (308, 706)]
bota_izq = [(264, 866), (370, 868), (368, 895), (381, 905), (383, 930), (370, 1000), (377, 1030), (383, 1081), (350, 1095), (282, 1111), (210, 1107), (165, 1093), (164, 1064), (184, 1028), (212, 996), (232, 950), (248, 892), (266, 884)]
bota_der = [(658, 866), (556, 868), (558, 895), (548, 910), (546, 930), (553, 1000), (546, 1030), (545, 1077), (575, 1093), (650, 1111), (720, 1108), (767, 1092), (767, 1063), (750, 1038), (718, 995), (702, 930), (684, 889), (662, 884)]
piezas = {
    "cabeza": [(0, 0), (931, 0), (931, 372), (532, 372), (532, 392), (398, 392), (398, 372), (0, 372)],
    "torso": [(398, 372), (532, 372), (598, 396), (634, 505), (640, 560), (622, 610), (600, 638), (599, 668), (562, 690), (506, 755), (495, 768), (435, 768), (424, 755), (368, 690), (330, 668), (330, 638), (308, 605), (292, 560), (294, 505), (330, 398)],
    "brazo_izq": brazo,
    "brazo_der": espejo(brazo),
    "antebrazo_izq": antebrazo,
    "antebrazo_der": espejo(antebrazo),
    "muslo_izq": muslo,
    "muslo_der": espejo(muslo),
    "bota_izq": bota_izq,
    "bota_der": bota_der,
}

def sin_reflejo(im):
    """Quita el celeste del podio que asoma bajo las botas."""
    px = im.load()
    for y in range(1045, im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and r < 90 and g > 70 and b > 120 and g > 0.48 * b:
                px[x, y] = (r, g, b, 0)
    return im


SALIDA.mkdir(parents=True, exist_ok=True)
entero = Image.new("RGBA", ORIGEN.size)
for nombre, puntos in piezas.items():
    im = pieza(puntos)
    if nombre.startswith("bota"):
        im = sin_reflejo(im)
    im.save(SALIDA / f"{nombre}.png")
for nombre in ["muslo_izq", "muslo_der", "bota_izq", "bota_der", "torso", "cabeza", "brazo_izq", "brazo_der", "antebrazo_izq", "antebrazo_der"]:
    entero.alpha_composite(Image.open(SALIDA / f"{nombre}.png"))
entero.crop(entero.getbbox()).save(RAIZ / "assets/mascota-cpnnet-sin-podio.png")
