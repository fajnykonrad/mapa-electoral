#!/usr/bin/env python3
"""Comprueba site/data/estadisticas.json: formato, orden, gobiernos, eventos y,
con --red, que el último dato de cada serie coincide con la fuente (Eurostat e INE en directo)."""
import json, re, sys, urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
RAW = BASE / 'raw' / 'temas'
D = json.loads((BASE / 'site/data/estadisticas.json').read_text())
GOB, D = D['gobiernos'], D['temas']
REG = json.loads((RAW / 'registro.json').read_text())
IDS = 'vivienda seguridad empleo economia impuestos pensiones sanidad educacion inmigracion energia igualdad justicia'.split()
PER = dict(anual=r'\d{4}', semestral=r'\d{4}-S[12]', trimestral=r'\d{4}-T[1-4]', mensual=r'\d{4}-(0[1-9]|1[0-2])')
mal = []


def ok(c, m):
    if not c:
        mal.append(m)


ok([t['id'] for t in D] == IDS, 'temas')
n = marcas = 0
ok([g['desde'] for g in GOB] == sorted(g['desde'] for g in GOB), 'orden de los gobiernos')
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
    ev = [e['fecha'] for e in t['eventos']]
    ok(ev == sorted(set(ev)), t['id'] + ': orden de los eventos')
    primero = min(s['datos'][0][0][:4] for s in t['series'])
    for e in t['eventos']:
        marcas += 1
        ok(re.fullmatch(r'\d{4}-\d\d-\d\d', e['fecha']) and e['ambito'] in ('es', 'int') and e['titulo'] and e['que'] and e['url'].startswith('https://'), 'evento ' + e['titulo'])
        ok(e['fecha'][:4] >= primero, f"{t['id']}: {e['titulo']} no sale en ningún gráfico")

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
print(n, 'series,', marcas, 'marcas de eventos;', 'FALLOS: ' + '; '.join(mal) if mal else 'todo correcto')
sys.exit(bool(mal))
