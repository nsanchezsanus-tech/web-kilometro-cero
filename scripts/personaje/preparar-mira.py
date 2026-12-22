"""
Prepara el vídeo "mira" (giro de cabeza) a partir de un vídeo ya apilado
(color arriba, máscara abajo):
  - se queda con los fotogramas 0..centro (giro de la izquierda al frente);
    la web refleja esa misma toma para mirar a la derecha (sin salto en el centro)
  - limpia el halo del fondo en los bordes (sobre todo en el pelo)
  - iguala el tono con el vídeo "quieto" para que el saludo no cambie de luz
  - codifica con un keyframe por fotograma (-g 1) para saltar a cualquiera al instante

Uso:
  python3 scripts/personaje/preparar-mira.py entrada.mp4 src/assets/video/nacho-mira.mp4 \
      --centro 23 --referencia src/assets/video/nacho-quieto.mp4 --fotograma-ref 190
"""
import argparse, subprocess, numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('entrada'); ap.add_argument('salida')
ap.add_argument('--centro', type=int, default=23, help='fotograma en el que mira de frente')
ap.add_argument('--referencia', help='vídeo apilado cuyo tono hay que igualar')
ap.add_argument('--fotograma-ref', type=int, default=190)
ap.add_argument('--erosion', type=int, default=2, help='px que se recorta el borde de la máscara')
a = ap.parse_args()

def lee(ruta):
    w, h = map(int, subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries',
        'stream=width,height', '-of', 'csv=p=0', ruta]).decode().strip().split(','))
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', ruta, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3), w, h

def media_personaje(fr):
    h = fr.shape[0] // 2
    m = fr[h:, :, 1] > 200
    return fr[:h][m].reshape(-1, 3).mean(0)

fr, w, h2 = lee(a.entrada)
h = h2 // 2
fr = fr[:a.centro + 1]
ganancia = np.ones(3)
if a.referencia:
    ref, _, _ = lee(a.referencia)
    ganancia = media_personaje(ref[a.fotograma_ref]) / media_personaje(fr[a.centro])
    print('ganancia de color RGB:', np.round(ganancia, 3))

enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h2}',
    '-r', '24', '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-g', '1',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', a.salida], stdin=subprocess.PIPE)
for f in fr:
    col = f[:h].astype(np.float32)
    m = Image.fromarray(f[h:, :, 1])
    # 1) recorta el borde de la máscara (ahí está mezclado el fondo gris)
    m = m.filter(ImageFilter.MinFilter(2 * a.erosion + 1)).filter(ImageFilter.GaussianBlur(0.8))
    ma = np.asarray(m, np.float32) / 255
    # 2) el color del borde se rellena con el del interior (convolución normalizada)
    interior = (np.asarray(Image.fromarray(f[h:, :, 1]).filter(ImageFilter.MinFilter(9)), np.float32) / 255)[..., None]
    pre = Image.fromarray(np.clip(col * interior, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
    pes = Image.fromarray((interior[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
    relleno = np.asarray(pre, np.float32) / np.maximum(np.asarray(pes, np.float32)[..., None] / 255, 1e-3)
    col = col * interior + relleno * (1 - interior)
    # 3) tono igualado al vídeo de referencia
    col = np.clip(col * ganancia, 0, 255)
    salida = np.concatenate([col.astype(np.uint8), np.repeat((ma * 255).astype(np.uint8)[..., None], 3, 2)], 0)
    enc.stdin.write(salida.tobytes())
enc.stdin.close(); enc.wait()
print(f'✓ {a.salida}: {len(fr)} fotogramas, {w}x{h2}')
