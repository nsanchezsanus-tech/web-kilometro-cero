"""Hoja de sprites del avatar pixel de Nacho para la web (Kilómetro Cero).

Mismo dibujo, colores y proporciones que pixel-nacho/avatar.py (56x120),
con poses nuevas: quieto, saludo (2 fotogramas) y carrera (4 fotogramas).
Los ojos y la boca los pinta la web encima (mirar al cursor, parpadear, hablar).

Uso: python3 -I scripts/personaje/generar-sprites-web.py carpeta_salida
Sale: nacho-sprites.png (fotogramas de 56x120 en fila, tamaño real)
      nacho-sprites-preview.png (x6, para revisar)
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

W, H = 56, 120
C = {
    "skin": (224, 170, 138), "skin_sh": (197, 138, 108), "skin_hi": (238, 192, 160),
    "stub": (184, 130, 106), "blush": (214, 146, 120),
    "hair": (43, 26, 19), "hair_mid": (64, 39, 26), "hair_hi": (96, 62, 40),
    "brow": (36, 21, 15), "eye_w": (246, 240, 234), "iris": (78, 48, 30), "pupil": (24, 14, 10),
    "mous": (48, 30, 21), "mouth": (92, 34, 32), "teeth": (255, 255, 255), "tongue": (176, 82, 78),
    "tee": (32, 34, 44), "tee_sh": (21, 22, 30), "tee_hi": (48, 51, 66),
    "pants": (28, 28, 34), "pants_sh": (18, 18, 23), "pants_hi": (44, 44, 54),
    "shoe": (22, 22, 27), "sole": (242, 242, 242), "lace": (220, 220, 225),
    "mic": (26, 26, 28), "mic_g": (110, 110, 118), "mic_hi": (160, 160, 168),
    "line": (18, 11, 10),
}


class Pen:
    def __init__(self, im):
        self.d = ImageDraw.Draw(im)

    def px(self, x, y, c):
        self.d.point((x, y), fill=C[c])

    def rect(self, x0, y0, x1, y1, c):
        self.d.rectangle((x0, y0, x1, y1), fill=C[c])


# ---------------- piernas ----------------
def leg(p, side, lift=0):
    """side: 'L' = pierna de la izquierda de la pantalla, 'R' = derecha.
    lift: píxeles que sube el pie (rodilla levantada al correr)."""
    x0, x1 = (18, 27) if side == "L" else (29, 38)
    bottom = 111 - lift
    p.rect(x0, 80, x1, bottom, "pants")
    inner = (26, 27) if side == "L" else (29, 30)
    p.rect(inner[0], 86, inner[1], bottom, "pants_sh")
    hx = 19 if side == "L" else 36
    p.rect(hx, 88, hx, max(88, bottom - 3), "pants_hi")
    if lift >= 6:  # rodilla doblada: pliegue y bajo del pantalón más oscuro
        p.rect(x0, bottom - 4, x1, bottom, "pants_sh")
        p.rect(x0 + 1, bottom - 9, x1 - 1, bottom - 9, "pants_sh")
    shoe(p, side, bottom, short=lift >= 6)


def shoe(p, side, top, short=False):
    if side == "L":
        sx0, sx1, so0 = 16, 27, 15
    else:
        sx0, sx1, so0 = 29, 40, 29
    so1 = sx1 if side == "L" else 41
    if short:  # pie levantado: se ve la suela de frente, más corta
        p.rect(sx0 + 1, top, sx1, top + 3, "shoe")
        p.rect(sx0 + 1, top + 4, sx1, top + 5, "sole")
        for x in range(sx0 + 3, sx1 - 1, 2):
            p.px(x, top + 1, "lace")
        return
    p.rect(sx0, top, sx1, top + 5, "shoe")
    p.rect(so0, top + 5, so1, top + 7, "sole")
    laces = (19, 21, 23) if side == "L" else (33, 35, 37)
    for x in laces:
        p.px(x, top + 1, "lace")
    tip = (16, 18) if side == "L" else (38, 40)
    p.rect(tip[0], top + 3, tip[1], top + 4, "sole")


def legs(p, pose):
    lifts = {
        "idle": (0, 0), "wave": (0, 0),
        "runA": (12, 0), "runB": (4, 0), "runC": (0, 12), "runD": (0, 4),
    }[pose]
    p.rect(18, 80, 38, 86, "pants")  # cadera
    leg(p, "L", lifts[0])
    leg(p, "R", lifts[1])


# ---------------- camiseta y cuello ----------------
def torso(p):
    d = p.d
    d.polygon([(12, 47), (22, 44), (34, 44), (44, 47), (47, 60), (41, 62), (40, 82), (16, 82), (15, 62), (9, 60)], fill=C["tee"])
    p.rect(16, 76, 40, 82, "tee")
    p.rect(37, 50, 40, 81, "tee_sh"); p.rect(15, 64, 17, 81, "tee_sh")
    d.line([(14, 49), (20, 46)], fill=C["tee_hi"]); d.line([(36, 46), (42, 49)], fill=C["tee_hi"])
    p.rect(41, 52, 45, 59, "tee_sh")
    p.rect(10, 52, 14, 59, "tee_hi")
    p.rect(24, 40, 32, 46, "skin"); p.rect(24, 44, 32, 46, "skin_sh")
    d.arc((22, 41, 34, 49), 0, 180, fill=C["tee_sh"])


# ---------------- brazos ----------------
def mic(p, x, y):
    """Micro vertical; (x, y) = esquina superior izquierda de la rejilla."""
    p.rect(x + 1, y + 5, x + 4, y + 10, "mic"); p.rect(x, y, x + 5, y + 4, "mic_g"); p.rect(x, y + 4, x + 5, y + 4, "mic")
    p.px(x + 1, y + 1, "mic_hi"); p.px(x + 2, y, "mic_hi"); p.px(x + 3, y + 2, "mic_hi")


def arm_left_chest(p):
    """Brazo de la izquierda de la pantalla doblado con el micro (pose del avatar)."""
    p.rect(9, 59, 14, 69, "skin"); p.rect(9, 67, 14, 69, "skin_sh")
    p.rect(11, 64, 23, 69, "skin"); p.rect(11, 68, 23, 69, "skin_sh")
    p.rect(19, 58, 26, 66, "skin"); p.rect(19, 64, 26, 66, "skin_sh")
    for y in (60, 62):
        p.d.line([(20, y), (25, y)], fill=C["skin_sh"])
    p.px(26, 59, "skin_sh")
    mic(p, 20, 48)


def arm_left_down(p):
    """Brazo de la izquierda de la pantalla estirado hacia atrás/abajo con el micro."""
    p.d.polygon([(9, 59), (14, 59), (13, 79), (8, 79)], fill=C["skin"])
    p.rect(12, 60, 13, 78, "skin_sh")
    p.rect(7, 78, 13, 84, "skin"); p.rect(7, 83, 13, 84, "skin_sh")
    for y in (80, 82):
        p.d.line([(8, y), (12, y)], fill=C["skin_sh"])
    mic(p, 7, 68)  # el micro asoma por encima del puño


def arm_right_pocket(p):
    p.d.polygon([(42, 59), (46, 59), (45, 78), (41, 78)], fill=C["skin"])
    p.rect(44, 60, 45, 77, "skin_sh")
    p.rect(39, 76, 43, 80, "skin"); p.rect(38, 79, 43, 80, "pants_sh")
    p.d.line([(37, 82), (42, 80)], fill=C["pants_sh"])


def arm_right_chest(p):
    """Brazo de la derecha de la pantalla doblado hacia el pecho (braceo)."""
    p.rect(42, 59, 47, 69, "skin"); p.rect(42, 67, 47, 69, "skin_sh")
    p.rect(33, 64, 45, 69, "skin"); p.rect(33, 68, 45, 69, "skin_sh")
    p.rect(30, 58, 37, 66, "skin"); p.rect(30, 64, 37, 66, "skin_sh")
    for y in (60, 62):
        p.d.line([(31, y), (36, y)], fill=C["skin_sh"])
    p.px(30, 59, "skin_sh")


def arm_right_down(p):
    p.d.polygon([(42, 59), (47, 59), (48, 79), (43, 79)], fill=C["skin"])
    p.rect(46, 60, 47, 78, "skin_sh")
    p.rect(43, 78, 49, 84, "skin"); p.rect(43, 83, 49, 84, "skin_sh")
    for y in (80, 82):
        p.d.line([(44, y), (48, y)], fill=C["skin_sh"])


def arm_right_wave(p, frame):
    """Brazo levantado saludando; frame 0/1 = mano inclinada a un lado u otro."""
    k = frame
    p.d.polygon([(43, 50), (47, 49), (51 + k, 35), (47 + k, 35)], fill=C["skin"])
    p.d.line([(47, 49), (51 + k, 36)], fill=C["skin_sh"])
    # mano abierta: palma + 4 dedos + pulgar
    hx = 46 + k * 2
    p.rect(hx, 27, hx + 6, 34, "skin")
    p.rect(hx, 33, hx + 6, 34, "skin_sh")
    for i, fx in enumerate((hx, hx + 2, hx + 4, hx + 6)):
        top = 23 + (1 if i in (0, 3) else 0)
        p.rect(fx, top, fx, 27, "skin")
    p.rect(hx + 1, 25, hx + 1, 27, "skin_sh"); p.rect(hx + 3, 24, hx + 3, 27, "skin_sh"); p.rect(hx + 5, 25, hx + 5, 27, "skin_sh")
    p.rect(hx - 2, 30, hx - 1, 32, "skin")  # pulgar
    # la manga sube con el brazo
    p.rect(41, 47, 46, 53, "tee_sh")


def arms(p, pose):
    if pose == "idle":
        arm_left_chest(p); arm_right_pocket(p)
    elif pose.startswith("wave"):
        arm_left_chest(p)  # el brazo que saluda se pinta después de la cabeza
    elif pose in ("runA", "runB"):  # pierna izq. de pantalla arriba → brazo contrario delante
        arm_left_down(p); arm_right_chest(p)
    else:
        arm_left_chest(p); arm_right_down(p)


# ---------------- cabeza (idéntica al avatar; ojos y boca los repinta la web) ----------------
def head(p):
    d = p.d
    d.ellipse((16, 10, 40, 43), fill=C["skin"])
    p.rect(18, 20, 38, 36, "skin")
    p.rect(14, 24, 16, 31, "skin"); p.rect(40, 24, 42, 31, "skin"); p.px(15, 27, "skin_sh"); p.px(41, 27, "skin_sh")
    p.rect(37, 22, 38, 37, "skin_sh")
    d.chord((18, 26, 38, 43), 20, 160, fill=C["stub"])
    p.rect(22, 34, 34, 36, "stub")
    for (x, y) in [(20, 37), (24, 40), (28, 41), (32, 40), (35, 37), (22, 39), (30, 41), (26, 39), (34, 39)]:
        p.px(x, y, "skin_sh")
    p.rect(20, 21, 25, 22, "brow"); p.rect(31, 21, 36, 22, "brow"); p.px(19, 22, "brow"); p.px(37, 22, "brow")
    for x0 in (20, 31):
        p.rect(x0, 25, x0 + 4, 27, "eye_w")
        p.rect(x0 + 1, 25, x0 + 3, 27, "iris"); p.px(x0 + 2, 26, "pupil"); p.px(x0 + 1, 25, "eye_w")
        d.line([(x0, 24), (x0 + 4, 24)], fill=C["line"])
        p.px(x0 + 2, 28, "skin_sh")
    p.rect(27, 25, 28, 30, "skin_hi"); p.rect(29, 26, 29, 31, "skin_sh")
    p.rect(26, 31, 30, 32, "skin_sh"); p.px(26, 31, "line"); p.px(30, 31, "line")
    p.rect(24, 34, 32, 34, "mous"); p.rect(23, 35, 25, 35, "mous"); p.rect(31, 35, 33, 35, "mous")
    p.rect(26, 35, 30, 35, "mous"); p.px(28, 33, "skin_sh")
    p.rect(25, 37, 31, 37, "mouth")  # boca cerrada
    p.px(27, 41, "skin_sh"); p.px(28, 41, "skin_sh")
    curls = [(18, 14, 5), (23, 9, 5), (28, 7, 5), (33, 9, 5), (38, 13, 5),
             (14, 19, 4), (42, 19, 4), (15, 24, 3), (41, 24, 3),
             (21, 15, 4), (27, 13, 4), (34, 14, 4)]
    for cx, cy, r in curls:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=C["hair"])
    d.polygon([(17, 15), (39, 15), (39, 18), (36, 19), (34, 17), (31, 19), (28, 17), (25, 19), (22, 17), (19, 19), (17, 19)], fill=C["hair"])
    for cx, cy, r in curls:
        p.px(cx - 1, cy - r + 2, "hair_hi"); p.px(cx, cy - r + 1, "hair_mid"); p.px(cx - 2, cy - r + 3, "hair_mid")
        p.px(cx + 1, cy, "hair_mid")
    for (x, y) in [(24, 17), (30, 16), (35, 17), (20, 18)]:
        p.px(x, y, "hair_mid")
    p.rect(16, 24, 17, 29, "hair"); p.rect(39, 24, 40, 29, "hair")


def outline(im):
    a = im.load()
    out = im.copy(); o = out.load()
    for y in range(H):
        for x in range(W):
            if a[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and a[nx, ny][3]:
                    o[x, y] = C["line"] + (255,)
                    break
    return out


def build(pose):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    p = Pen(im)
    legs(p, "idle" if pose.startswith("wave") else pose)
    torso(p)
    arms(p, pose)
    head(p)
    if pose.startswith("wave"):
        arm_right_wave(p, int(pose[-1]))
    return outline(im)


POSES = ["idle", "wave0", "wave1", "runA", "runB", "runC", "runD"]

if __name__ == "__main__":
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGBA", (W * len(POSES), H), (0, 0, 0, 0))
    for i, pose in enumerate(POSES):
        sheet.paste(build(pose), (i * W, 0))
    sheet.save(out / "nacho-sprites.png", optimize=True)
    prev = Image.new("RGBA", sheet.size, (240, 169, 42, 255))
    prev.alpha_composite(sheet)
    prev.resize((sheet.width * 6, H * 6), Image.NEAREST).save(out / "nacho-sprites-preview.png")
    print("ok", out, POSES)
