"""Prepara los vídeos del personaje para la web (transparencia "apilada").

Entrada: un mp4 con fondo liso (el que sale del generador de vídeo con IA).
Salida:  un mp4 H.264 del doble de alto: arriba el color, abajo la máscara
         (blanco = personaje). character.js junta las dos mitades con WebGL.
         Funciona en todos los navegadores, Safari/iPhone incluidos.

Necesita ffmpeg y rembg (pip install "rembg[cpu]"); la primera vez descarga
el modelo de recorte (~170 MB).

Uso:
  python3 scripts/personaje/preparar-videos.py entrada.mp4 salida.mp4 [--fotogramas N] [--ancho 540]
    --fotogramas  usa solo los N primeros (p. ej. 88 en "corre": el bucle acaba en el 87)
    --ancho       ancho final de cada mitad, en px (el alto se ajusta solo)
"""
import argparse, json, subprocess, sys
import numpy as np
from PIL import Image
from rembg import new_session, remove

ap = argparse.ArgumentParser()
ap.add_argument('entrada'); ap.add_argument('salida')
ap.add_argument('--fotogramas', type=int, default=0)
ap.add_argument('--ancho', type=int, default=540)
a = ap.parse_args()

info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'json', a.entrada]))['streams'][0]
W, H = info['width'], info['height']
w = a.ancho - a.ancho % 2
h = round(H * w / W / 2) * 2
fps = info['r_frame_rate']

lee = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', a.entrada, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
escribe = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h*2}',
    '-r', fps, '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-g', '12',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', a.salida], stdin=subprocess.PIPE)

sesion = new_session('isnet-general-use')
n = 0
while True:
    buf = lee.stdout.read(W * H * 3)
    if len(buf) < W * H * 3 or (a.fotogramas and n >= a.fotogramas):
        break
    im = Image.frombytes('RGB', (W, H), buf)
    mascara = remove(im, session=sesion, only_mask=True).convert('L')
    color = im.resize((w, h), Image.LANCZOS)
    mascara = mascara.resize((w, h), Image.LANCZOS)
    apilado = Image.new('RGB', (w, h * 2))
    apilado.paste(color, (0, 0))
    apilado.paste(Image.merge('RGB', (mascara, mascara, mascara)), (0, h))
    escribe.stdin.write(apilado.tobytes())
    n += 1
    if n % 24 == 0:
        print(f'  {n} fotogramas', file=sys.stderr)
lee.kill(); escribe.stdin.close(); escribe.wait()
print(f'✓ {a.salida}: {n} fotogramas, {w}x{h * 2}')
