#!/usr/bin/env python3
"""Vuelve a generar los vídeos cortos de public/media/vd a partir de los originales de licencia libre.

Uso: python3 scripts/build_video_media.py CARPETA_DE_ORIGINALES [ejercicio ...]
El corte de cada vídeo (segundos y recuadro), su autor y su licencia están en src/domain/catalog/media-manifest-video.json.
Los originales que falten se descargan de `sourceFile` (wger) a esa carpeta; los de Wikimedia Commons hay que bajarlos a
mano (<nombre>.webm). Hacen falta ffmpeg con libx264 y libwebp. Los originales no van en el repositorio.
"""
import json, os, subprocess, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, 'src/domain/catalog/media-manifest-video.json')
W, H, FPS, FADE = 720, 540, 30, 0.24


def run(*cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode:
        sys.exit(p.stderr[-1500:])
    return p.stdout


def make(clip, src, out):
    """Recorte 4:3 sin sonido. La cola se funde con el principio para que el bucle no dé un salto."""
    a, b, (x, y, cw, ch) = clip['cut']['start'], clip['cut']['end'], clip['cut']['crop']
    total = float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src))
    f = min(FADE, max(0.0, total - b - 0.05))
    skip = max(0, a - 0.5)
    a, b = a - skip, b - skip
    base = f'crop={cw}:{ch}:{x}:{y},scale={W}:{H}:flags=lanczos,fps={FPS},format=yuv420p,setsar=1'
    if f < 0.08:
        graph = f'[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS,{base}[o]'
    else:
        graph = (f'[0:v]{base},split=3[x][y][z];[x]trim={a + f:.3f}:{b:.3f},setpts=PTS-STARTPTS[m];'
                 f'[y]trim={b:.3f}:{b + f:.3f},setpts=PTS-STARTPTS[c];[z]trim={a:.3f}:{a + f:.3f},setpts=PTS-STARTPTS[p];'
                 f"[c][p]blend=all_expr='A*(1-T/{f:.3f})+B*(T/{f:.3f})':shortest=1[u];[m][u]concat=n=2:v=1[o]")
    run('ffmpeg', '-v', 'error', '-y', '-ss', f'{skip:.3f}', '-t', f'{b + f + 0.3:.3f}', '-i', src, '-filter_complex', graph, '-map', '[o]',
        '-an', '-map_metadata', '-1', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slower', '-crf', '27', '-pix_fmt', 'yuv420p', '-g', '60',
        '-movflags', '+faststart', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out)
    run('ffmpeg', '-v', 'error', '-y', '-i', out, '-frames:v', '1', '-vf', 'scale=540:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '58', out[:-4] + '.webp')


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    folder, only = sys.argv[1], set(sys.argv[2:])
    data = json.load(open(MANIFEST, encoding='utf-8'))
    for clip in data['clips']:
        if only and clip['exerciseId'] not in only:
            continue
        src = os.path.join(folder, clip['sourceFile'].rsplit('/', 1)[1].replace('File:', ''))
        if not os.path.exists(src):
            if not clip['sourceFile'].startswith('https://wger.de/'):
                print('falta el original:', src)
                continue
            urllib.request.urlretrieve(clip['sourceFile'], src)
        out = os.path.join(ROOT, 'public', clip['file'])
        make(clip, src, out)
        clip['bytes'], clip['posterBytes'] = os.path.getsize(out), os.path.getsize(out[:-4] + '.webp')
        print(clip['exerciseId'], clip['bytes'] // 1024, 'KB')
    with open(MANIFEST, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
