#!/usr/bin/env python3
"""Comprueba site/data/estadisticas.json: formato, orden, claves de leyes, fechas del BOE y,
con --red, que el último dato de cada serie coincide con la fuente (Eurostat e INE en directo)."""
import json, re, sys, urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
RAW = BASE / 'raw' / 'temas'
D = json.loads((BASE / 'site/data/estadisticas.json').read_text())['temas']
CLAVES = {l['k'] for l in json.loads((BASE / 'site/data/congreso.json').read_text())['laws']}
REG = json.loads((RAW / 'registro.json').read_text())
IDS = 'vivienda seguridad empleo economia impuestos pensiones sanidad educacion inmigracion energia igualdad justicia'.split()
PER = dict(anual=r'\d{4}', semestral=r'\d{4}-S[12]', trimestral=r'\d{4}-T[1-4]', mensual=r'\d{4}-(0[1-9]|1[0-2])')
mal = []


def ok(c, m):
    if not c:
        mal.append(m)


ok([t['id'] for t in D] == IDS, 'temas')
n = leyes = 0
for t in D:
    ok(2 <= len(t['series']) <= 4, t['id'] + ': número de series')
    for s in t['series']:
        n += 1
        ps = [p for p, _ in s['datos']]
        ok(ps == sorted(set(ps)), s['id'] + ': orden o duplicados')
        ok(all(re.fullmatch(PER[s['frecuencia']], p) for p in ps), s['id'] + ': periodo')
        ok(all(isinstance(v, (int, float)) for _, v in s['datos']), s['id'] + ': valor')
        ok(all(s[c] for c in 'titulo explica unidad fuente url consultado'.split()), s['id'] + ': campo vacío')
        ok(all(p in s['nota'] for p in s.get('rupturas', []) + s.get('provisional', [])), s['id'] + ': aviso sin explicar')
    for l in t['leyes']:
        leyes += 1
        ok(l['k'] is None or l['k'] in CLAVES, f"clave {l['k']}")
        x = (RAW / f"boe/{l['url'].split('id=')[1]}.xml").read_text(errors='replace')
        v = re.search(r'<fecha_vigencia>(\d{8})', x)[1]
        if v != l['fecha'].replace('-', ''):
            print(f"  aviso: {l['titulo']}: {l['fecha']}, vigor general en el BOE {v} (efecto fijado en el texto)")

if '--red' in sys.argv:
    S = {s['id']: s for t in D for s in t['series']}
    get = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'estadisticas'}), timeout=60))
    c = 0
    for f, r in REG.items():
        m = re.match(r'(eurostat|ine)/(\w+)\.json', f)
        if not m or m[2] not in S:
            continue
        p, v = S[m[2]]['datos'][-1]
        d = get(r['url'])
        if m[1] == 'eurostat':
            per = {i: q for q, i in d['dimension']['time']['category']['index'].items()}
            i = max(map(int, d['value']))
            q, w = per[i], d['value'][str(i)]
        else:
            x = d['Data'][-1]
            q, w = str(x['Anyo']), x['Valor']
        ok(p.startswith(q) and abs(v - w) < .06, f'{m[2]}: {p} {v} frente a {q} {w}')
        c += 1
    print(c, 'series contrastadas en directo')
print(n, 'series,', leyes, 'marcas de ley;', 'FALLOS: ' + '; '.join(mal) if mal else 'todo correcto')
sys.exit(bool(mal))
