"""Genera src/domain/engine/recipes-data.ts a partir de scripts/plantillas.txt (la fuente de las plantillas).

Uso: python3 scripts/recipes_from_annex.py
Comprueba que las series de cada día suman lo declarado y que ningún código se repite. Dos ejecuciones seguidas dan el
mismo archivo. Los nombres visibles, niveles y palabras de búsqueda están en src/domain/engine/recipes.ts (META).
"""
import json
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'scripts', 'plantillas.txt')
OUT = os.path.join(ROOT, 'src', 'domain', 'engine', 'recipes-data.ts')
WD = {'L': 0, 'M': 1, 'X': 2, 'J': 3, 'V': 4, 'S': 5, 'D': 6}
BASIC = ['pecho', 'espalda', 'cuádriceps', 'isquios', 'glúteos']
EXTRA = ['lateral', 'bíceps', 'tríceps']
# Cardio (1.17): «bici @suave 10–15» en minutos, o «carrera_exterior @intervalos 6x60/120+600+300»: 6 de 60 s con 120 s suaves,
# 600 s de calentamiento y 300 s de vuelta a la calma.
KIND = {'recupera': 'recovery', 'suave': 'easy', 'larga': 'long', 'moderado': 'steady', 'intervalos': 'intervals', 'corre_anda': 'run_walk'}


def cardio(raw):
    m = re.fullmatch(r'([a-z_]+) @([a-z_]+) (?:(\d+)–(\d+)|(\d+)x(\d+)/(\d+)\+(\d+)\+(\d+))', raw)
    if not m:
        return None
    kind = KIND[m.group(2)]
    if m.group(3):
        assert kind not in ('intervals', 'run_walk') and int(m.group(3)) <= int(m.group(4)), raw
        return [m.group(1), 1, int(m.group(3)) * 60, int(m.group(4)) * 60, 's', {'kind': kind}]
    n, work, rest, warm, cool = (int(x) for x in m.groups()[4:])
    total = warm + n * work + (n - 1) * rest + cool
    return [m.group(1), 1, total, total, 's', {'kind': kind, 'intervals': {'warmupSec': warm, 'workSec': work, 'recoverSec': rest, 'reps': n, 'blocks': 1, 'blockRestSec': 0, 'cooldownSec': cool}}]


def parse(block):
    lines = block.split('\n')
    code, title = re.fullmatch(r'([AH]\d\d) \| (.+)', lines[0]).groups()
    r = {'code': code, 'title': title, 'notes': [], 'sessions': []}
    for line in lines[1:]:
        day = re.fullmatch(r'([LMXJVSD]) \| (.+?) \| (.+)', line)
        if day:
            items = []
            for raw in day.group(3).split(', '):
                run = cardio(raw)
                if run:
                    items.append(run)
                    continue
                m = re.fullmatch(r'([a-z0-9_]+) (\d+)×(\d+)–(\d+)( s)?', raw)
                assert m, (code, 'ejercicio mal escrito', raw)
                assert int(m.group(3)) <= int(m.group(4)), (code, raw)
                items.append([m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4)), 's' if m.group(5) else 'rep'])
            r['sessions'].append({'weekday': WD[day.group(1)], 'name': day.group(2), 'items': items})
            continue
        key, value = line.split(': ', 1)
        if key == 'nota':
            r['notes'].append(value)
        elif key == 'control':
            r['controls'] = {k: [int(n), int(d)] for k, n, d in re.findall(r'(\w+) (\d+)/(\d+)', value)}
        elif key == 'secundario':
            q, h = re.fullmatch(r'cuádriceps ([\d.]+) · isquios ([\d.]+)', value).groups()
            r['secondary'] = {'quads': float(q), 'hamstrings': float(h)}
        elif key == 'series':
            r['perSession'] = [int(x) for x in value.split(', ')]
        elif key == 'minutos':
            r['minutes'] = [[int(x) for x in p.split('–')] for p in value.split(', ')]
        else:
            r[{'contexto': 'context', 'objetivo': 'goalText', 'material': 'material'}[key]] = value
    return r


text = '\n'.join(line for line in open(SRC, encoding='utf-8').read().split('\n') if not line.startswith('#')).strip()
data = [parse(b) for b in re.split(r'\n\s*\n', text)]
assert len({r['code'] for r in data}) == len(data), 'hay códigos repetidos'
for r in data:
    # Series: el cardio se anota en minutos y no cuenta como una.
    sums = [sum(i[1] for i in s['items'] if len(i) == 5) for s in r['sessions']]
    if r['code'][0] == 'H' and 'controls' not in r:
        print(r['code'], 'falta el control')
        r['controls'], r['perSession'] = {k: [0, 0] for k in BASIC}, sums
    assert sums == r['perSession'], (r['code'], sums, r['perSession'])
    assert [s['weekday'] for s in r['sessions']] == sorted({s['weekday'] for s in r['sessions']}), (r['code'], 'días repetidos o desordenados')
    assert list(r['controls'])[:5] == BASIC and set(r['controls']) <= {*BASIC, *EXTRA}, (r['code'], r['controls'])
    assert len(r.get('minutes', sums)) == len(sums), r['code']


def js(x):
    return json.dumps(x, ensure_ascii=False)


out = [f"""/**
 * Plantillas de Forja: {len(data)} recetas con su dosis base adulta.
 * ARCHIVO GENERADO desde scripts/plantillas.txt (scripts/recipes_from_annex.py): no editar a mano.
 * Cada fila: [id del ejercicio, series, mínimo, máximo, unidad ('rep' | 's')]. El cardio lleva detrás su tipo y sus intervalos. Unilaterales: series POR LADO.
 * Días: 0 = lunes … 6 = domingo. «controls»: control editorial de referencia (directas/semana y días), que las pruebas
 * comparan con el cálculo real; no sustituye al cálculo. «minutes»: intervalo por sesión previsto al diseñarla.
 */

import type {{ CardioKind, IntervalPlan }} from '../types'

export type RecipeItem = [exerciseId: string, sets: number, min: number, max: number, unit: 'rep' | 's', cardio?: {{ kind: CardioKind; intervals?: IntervalPlan }}]

export interface RecipeData {{
  code: string
  title: string
  context: string
  goalText: string
  material: string
  editorialNotes: string[]
  sessions: {{ weekday: number; name: string; items: RecipeItem[] }}[]
  controls: Record<'pecho' | 'espalda' | 'cuádriceps' | 'isquios' | 'glúteos', [number, number]> & Partial<Record<'lateral' | 'bíceps' | 'tríceps', [number, number]>>
  secondary?: {{ quads: number; hamstrings: number }}
  perSession: number[]
  minutes?: [number, number][]
}}

export const RECIPE_DATA: RecipeData[] = ["""]
for r in data:
    out.append('  {')
    out.append(f"    code: {js(r['code'])}, title: {js(r['title'])},")
    out.append(f"    context: {js(r['context'])}, goalText: {js(r['goalText'])}, material: {js(r['material'])},")
    out.append(f"    editorialNotes: {js(r['notes'])},")
    out.append('    sessions: [')
    for s in r['sessions']:
        items = ', '.join(f"[{js(i[0])}, {i[1]}, {i[2]}, {i[3]}, '{i[4]}'{', ' + js(i[5]) if len(i) > 5 else ''}]" for i in s['items'])
        out.append(f"      {{ weekday: {s['weekday']}, name: {js(s['name'])}, items: [{items}] }},")
    out.append('    ],')
    out.append('    controls: { ' + ', '.join(f'{k}: [{n}, {d}]' for k, (n, d) in r['controls'].items()) + ' },')
    if 'secondary' in r:
        out.append(f"    secondary: {{ quads: {r['secondary']['quads']}, hamstrings: {r['secondary']['hamstrings']} }},")
    out.append(f"    perSession: {js(r['perSession'])},")
    if 'minutes' in r:
        out.append(f"    minutes: {js(r['minutes'])},")
    out.append('  },')
out.append(']\n')
open(OUT, 'w', encoding='utf-8').write('\n'.join(out))
print(len(data), 'plantillas')
