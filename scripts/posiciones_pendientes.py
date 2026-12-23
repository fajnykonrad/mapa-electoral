#!/usr/bin/env python3
"""Paso 1: tras actualizar congreso.json, recalcula votos y prepara fichas vacías para las leyes sin documentar.

  python3 scripts/posiciones_pendientes.py               votos al día + fichas de las leyes nuevas
  python3 scripts/posiciones_pendientes.py CLAVE ...     ficha de esas leyes, aunque ya tengan algo publicado
  python3 scripts/posiciones_pendientes.py --todas       ficha de todas las que no tienen citas ni prensa

En posiciones.json solo se escriben votos. Las fichas van a raw/posiciones/pendiente.json, y nunca se
pisa una que ya esté ahí. Si cambia la votación clave de una ley, sus citas vuelven a pendientes para
revisarlas, porque hablaban de otra votación.
"""
import sys
from posiciones_comprobar import PEND, PUB, anotar, escribir, leer, votos
from posiciones_votos import load


def ficha(vot, ps, previa=None):
    prev = {p['grupo']: p for p in (previa or {}).get('partidos', [])}
    return {'votacion': vot, 'partidos': [{'grupo': p['grupo'], 'voto': p['voto'], 'resumen': prev.get(p['grupo'], {}).get('resumen'),
                                           'citas': prev.get(p['grupo'], {}).get('citas', [])} for p in ps],
            'prensa': (previa or {}).get('prensa', [])}


def main():
    args = sys.argv[1:]; todas = '--todas' in args; claves = [a for a in args if not a.startswith('--')]
    d, pub, pend = load(), leer(PUB), leer(PEND)
    L = {l['k']: l for l in d['laws']}
    if [k for k in claves if k not in L]:
        sys.exit('No están en congreso.json: ' + ', '.join(k for k in claves if k not in L))
    nuevas = devueltas = 0
    for k, l in L.items():
        vot, ps = votos(d, l); old = pub.get(k)
        con = bool(old) and (bool(old['prensa']) or any(p['citas'] for p in old['partidos']))
        grupos = {p['grupo'] for p in ps}
        perdidos = [p['grupo'] for p in (old or {}).get('partidos', []) if p['citas'] and p['grupo'] not in grupos]
        cambia = con and (old.get('votacion', vot)['id'] != vot['id'] or perdidos)
        if cambia:
            if k in pend:
                sys.exit(f'{k}: cambió la votación y ya hay una ficha pendiente; fusiónala o bórrala antes')
            if perdidos:
                sys.exit(f'{k}: hay citas de grupos que ya no existen en congreso.json: {perdidos}')
            pend[k] = ficha(vot, ps, old); devueltas += 1; old = None
        prev = {p['grupo']: p for p in (old or {}).get('partidos', [])}
        pub[k] = {'votacion': vot, 'partidos': [{**p, 'resumen': prev.get(p['grupo'], {}).get('resumen'),
                                                'citas': prev.get(p['grupo'], {}).get('citas', [])} for p in ps],
                  'prensa': (old or {}).get('prensa', [])}
        anotar(d, l, pub[k]['partidos'])
        if k not in pend and (k in claves or (not claves and (old is None or (todas and not con)))):
            pend[k] = ficha(vot, ps); nuevas += 1
    escribir(PUB, pub); escribir(PEND, pend, True)
    print(f'votos al día: {len(L)} leyes · fichas nuevas: {nuevas} · devueltas a revisión: {devueltas} · pendientes en total: {len(pend)}')
    fuera = [k for k in pub if k not in L]
    if fuera:
        print(f'{len(fuera)} leyes publicadas ya no están en congreso.json; se conservan como estaban')


if __name__ == '__main__':
    main()
