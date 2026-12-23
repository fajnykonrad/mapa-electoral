#!/usr/bin/env python3
"""Paso 3: comprueba las fichas de raw/posiciones/pendiente.json y publica las que pasan enteras.

  python3 scripts/posiciones_fusionar.py                    solo comprueba, no escribe nada
  python3 scripts/posiciones_fusionar.py --publicar         publica las fichas sin ningún error
  python3 scripts/posiciones_fusionar.py --publicadas [--parte 1/4]    vuelve a abrir lo ya publicado
  python3 scripts/posiciones_fusionar.py --muestra 15 [SEMILLA]        vuelve a abrir 15 citas al azar

Cada cita se busca letra por letra en su página. Las fichas vacías se saltan.
Termina con código 1 si algo falla.
"""
import random, sys
from posiciones_comprobar import PEND, PUB, anotar, cita, escribir, leer, prensa, resumen, votos
from posiciones_votos import load


def comprobar(ley, vot, ps, fresh=False):
    """(ley lista para publicar, errores)"""
    err, v = [], {p['grupo']: p for p in ps}
    if ley.get('votacion', {}).get('id') != vot['id']:
        err.append('la votación clave no es la de congreso.json: ejecuta posiciones_pendientes.py')
    vistos = [p.get('grupo') for p in ley['partidos']]
    err += [f'grupo desconocido: {g}' for g in vistos if g not in v]
    if len(set(vistos)) != len(vistos):
        err.append('hay grupos repetidos')
    P = {p['grupo']: p for p in ley['partidos'] if p.get('grupo') in v}; out = []
    for g, base in v.items():
        p = P.get(g, {}); cs = []
        for c in p.get('citas') or []:
            ok, e = cita(c, fresh)
            if e: err.append(f"{g} · {c.get('autor')}: {e} · {(c.get('texto') or '')[:60]} · {c.get('url')}")
            else: cs.append(ok)
        r = (p.get('resumen') or '').strip() or None
        if r and not p.get('citas'): err.append(f'{g}: hay resumen sin ninguna cita que lo respalde')
        if resumen(r, base['voto']): err.append(f"{g}: {resumen(r, base['voto'])}")
        out.append({**base, 'resumen': r, 'citas': cs})
    pr = []
    for a in ley.get('prensa') or []:
        ok, e = prensa(a, fresh)
        if e: err.append(f"prensa: {e} · {a.get('url')}")
        else: pr.append(ok)
    if len({a['url'] for a in pr}) != len(pr):
        err.append('prensa: artículo repetido')
    return {'votacion': vot, 'partidos': out, 'prensa': pr}, err


def main():
    a = sys.argv[1:]; d = load(); L = {l['k']: l for l in d['laws']}; pub = leer(PUB); mal = 0
    if '--muestra' in a:
        i = a.index('--muestra'); n = int(a[i + 1]); random.seed(int(a[i + 2]) if len(a) > i + 2 else None)
        Q = [(k, p['grupo'], c) for k, x in pub.items() for p in x['partidos'] for c in p['citas']]
        for k, g, c in random.sample(Q, min(n, len(Q))):
            e = cita(c, True)[1]; mal += bool(e)
            print('FALLO: ' + e if e else 'ok', '|', k[:40], '|', g, '|', c['autor'], '|', c['texto'][:60], '|', c['url'])
        print('fallos:', mal); sys.exit(bool(mal))
    if '--publicadas' in a:
        ks = [k for k, x in pub.items() if k in L and (x['prensa'] or any(p['citas'] for p in x['partidos']))]
        if '--parte' in a:
            i, n = map(int, a[a.index('--parte') + 1].split('/')); ks = ks[i - 1::n]
        for k in ks:
            for e in comprobar(pub[k], *votos(d, L[k]), fresh=True)[1]:
                mal += 1; print('FALLO', k, '·', e)
        print(f'leyes comprobadas: {len(ks)} · fallos: {mal}'); sys.exit(bool(mal))
    pend = leer(PEND); listas = []
    for k, x in pend.items():
        if k not in L:
            mal += 1; print('FALLO', k, '· no está en congreso.json'); continue
        if not x.get('prensa') and not any(p.get('citas') or p.get('resumen') for p in x['partidos']):
            continue
        ley, err = comprobar(x, *votos(d, L[k]))
        for e in err: print('FALLO', k, '·', e)
        mal += bool(err)
        if not err: listas.append((k, ley))
    if '--publicar' in a and listas:
        for k, ley in listas:
            anotar(d, L[k], ley['partidos']); pub[k] = ley; del pend[k]
        escribir(PUB, pub); escribir(PEND, pend, True)
    print(f"fichas correctas: {len(listas)}{' (publicadas)' if '--publicar' in a else ''} · con errores: {mal} · pendientes: {len(pend)}")
    sys.exit(bool(mal))


if __name__ == '__main__':
    main()
