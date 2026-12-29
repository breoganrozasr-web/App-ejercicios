"""Copia a la app SOLO los dibujos de RepDB que se usan y genera src/domain/catalog/media-manifest-repdb.json.

Uso: python3 scripts/build_repdb_media.py <carpeta con el repositorio público de RepDB>
Licencia (LICENSE-DATA.md de RepDB, nivel gratuito): uso dentro de aplicaciones con enlace visible «Exercise data by RepDB
(repdb.co)»; se pueden reescalar; no se pueden redistribuir como conjunto de datos ni usar con IA generativa.
"""
import json
import os
import sys

from PIL import Image

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'public', 'media', 'rd')
SIZE = 420

# Ejercicio de Forja -> dibujo de RepDB. Cada pareja se ha mirado: el dibujo es de ESTE ejercicio.
MAP = {
    'sentadilla_hack': 'hack-squat', 'sentadilla_bulgara': 'bulgarian-split-squat', 'peso_muerto_sumo': 'sumo-deadlift', 'buenos_dias': 'good-morning',
    'curl_nordico': 'nordic-hamstring-curl', 'hip_thrust_maquina': 'plate-loaded-glute-drive', 'hip_thrust_multipower': 'smith-machine-hip-thrust',
    'remo_maquina': 'chest-supported-machine-row', 'remo_t': 't-bar-row', 'remo_barra_prono': 'barbell-row', 'face_pull': 'face-pull',
    'elevacion_lateral_polea': 'cable-lateral-raise', 'elevacion_lateral_maquina': 'plate-loaded-lateral-raise', 'pajaros_maquina': 'machine-reverse-fly',
    'pajaros_polea': 'cable-reverse-fly', 'press_inclinado_multipower': 'smith-machine-incline-bench-press', 'fondos_paralelas': 'dips',
    'curl_predicador': 'preacher-curl', 'curl_maquina': 'machine-preacher-curl', 'curl_muneca': 'barbell-wrist-curl', 'curl_muneca_mancuernas': 'dumbbell-wrist-curl',
    'elevacion_piernas_colgado': 'hanging-leg-raise', 'elevacion_rodillas_colgado': 'hanging-knee-raise', 'rueda_abdominal': 'ab-wheel-rollout',
    'cinta': 'treadmill-running', 'bici': 'stationary-bike', 'eliptica': 'elliptical-trainer', 'remo_ergometro': 'rowing-machine',
    # Ejercicios que ya estaban y no tenían dibujo.
    'zancada_atras_peso_corporal': 'bodyweight-reverse-lunge', 'flexiones_inclinadas': 'incline-push-ups', 'flexiones_rodillas': 'knee-push-ups',
    'peso_muerto_convencional': 'deadlift', 'hip_thrust_barra': 'hip-thrust', 'remo_pecho_apoyado': 'chest-supported-db-row', 'remo_banda_anclaje': 'banded-standing-row',
    # 1.17: cardio, calistenia, potencia y movilidad.
    'carrera_exterior': 'running', 'caminata': 'walking', 'caminata_inclinada': 'incline-treadmill-walk', 'bici_exterior': 'cycling', 'escaleras': 'stair-climber', 'comba': 'jump-rope',
    'suspension_barra': 'dead-hang', 'dominadas_escapulares': 'scapular-pull-ups', 'dominadas_negativas': 'negative-pull-ups', 'flexiones_pica': 'pike-push-ups', 'paseo_granjero': 'dumbbell-farmers-walk',
    'salto_vertical': 'jump-squat', 'salto_cajon': 'box-jump', 'balon_suelo': 'medicine-ball-slam', 'balon_lateral': 'medicine-ball-side-throw', 'trineo_empuje': 'sled-push',
    'mov_gemelo': 'standing-calf-stretch', 'mov_tobillo': 'bench-ankle-stretch', 'mov_cadera_90': '90-90-switch', 'mov_flexor': 'half-kneeling-hip-flexor-rock', 'mov_sentadilla': 'deep-squat-hold',
    'mov_zancada_giro': 'worlds-greatest-stretch', 'mov_gato': 'cat-cow', 'mov_nino': 'childs-pose', 'mov_hombro': 'cross-body-shoulder-stretch', 'mov_muneca': 'kneeling-wrist-stretch',
    # 1.18: variantes de gimnasio y calistenia.
    'press_declinado_barra': 'decline-bench-press-barbell', 'aperturas_inclinadas': 'incline-dumbbell-fly', 'jalon_unilateral': 'one-arm-lat-pulldown', 'dominadas_neutras': 'neutral-grip-pull-ups',
    'remo_polea_unilateral': 'one-arm-seated-cable-row', 'remo_pendlay': 'pendlay-row', 'elevaciones_frontales': 'dumbbell-front-raise', 'elevacion_lateral_tumbado': 'side-lying-lateral-raise',
    'curl_arana': 'spider-curl', 'curl_martillo_polea': 'cable-hammer-curl', 'curl_predicador_unilateral': 'one-arm-dumbbell-preacher-curl', 'curl_inverso': 'ez-bar-reverse-curl',
    'triceps_polea_sobre_cabeza': 'cable-overhead-tricep-extension', 'patada_triceps_polea': 'cable-tricep-kickback', 'press_frances_mancuernas': 'db-skull-crusher', 'sentadilla_copa': 'db-goblet-squat',
    'zancada_multipower': 'smith-machine-split-squat', 'prensa_unilateral': 'single-leg-press', 'extension_cuadriceps_unilateral': 'single-leg-extension', 'peso_muerto_rumano_unilateral': 'single-leg-romanian-deadlift',
    'hip_thrust_unilateral': 'single-leg-hip-thrust', 'pallof': 'cable-pallof-press', 'dead_bug': 'dead-bug', 'bird_dog': 'bird-dog', 'elevacion_rodillas_paralelas': 'captains-chair-knee-raise',
}

NEW = set(list(MAP)[list(MAP).index('press_declinado_barra'):])

# Revisados y descartados (no confundir con «no existe»).
EXCLUDED = {
    'sled-row': 'Es un remo con trineo, no un arrastre andando.',
    'thoracic-bridge': 'Es un puente completo: demasiado para una rutina de movilidad general.',
    'doorway-chest-stretch': 'No se ve la puerta ni el apoyo.',
    'kettlebell-tibialis-raise': 'Es sentado y con pesa rusa, no apoyado en la pared.',
    'clap-push-ups': 'No se ha añadido: es una flexión, no una dominada explosiva.',
    'horizontal-leg-press': 'Enseña una prensa inclinada con discos, no la prensa sentada de placas.',
}

data = {e['id']: e for e in json.load(open(os.path.join(SRC, 'exercises.json'), encoding='utf-8'))['exercises']}
os.makedirs(OUT, exist_ok=True)
items = []
for fid, rid in MAP.items():
    imgs = data[rid]['images']['flat']
    order = [imgs[k] for k in ('start', 'peak', 'main') if k in imgs]
    frames, size = [], 0
    for i, rel in enumerate(order, 1):
        name = f'{fid}-{i}.webp'
        path = os.path.join(OUT, name)
        Image.open(os.path.join(SRC, rel)).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS).save(path, 'WEBP', quality=76, method=6)
        size += os.path.getsize(path)
        frames.append(f'media/rd/{name}')
    items.append({
        'id': f'rd-{fid}', 'exerciseId': fid, 'kind': 'frames', 'provider': 'repdb', 'frames': frames, 'colored': True,
        'sourceUrl': 'https://repdb.co', 'sourceId': rid, 'author': 'RepDB', 'license': 'RepDB Free Tier License v1.0',
        'licenseUrl': 'https://github.com/RepDB/exercise-dataset/blob/main/LICENSE-DATA.md', 'attribution': 'Dibujo: RepDB (repdb.co).',
        'modifications': f'Reescalado a {SIZE} px.', 'cachePolicy': 'offline_permitido', 'checkedAt': '2026-12-29' if fid in NEW else '2026-12-15',
        'verification': 'Revisión visual de los dibujos: corresponden a este ejercicio.', 'bytes': size,
    })
out = os.path.join(ROOT, 'src', 'domain', 'catalog', 'media-manifest-repdb.json')
json.dump({'generatedAt': '2026-12-29', 'license': 'RepDB Free Tier License v1.0', 'excluded': EXCLUDED, 'items': items}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(items), 'ejercicios,', sum(i['bytes'] for i in items) // 1024, 'KB')
