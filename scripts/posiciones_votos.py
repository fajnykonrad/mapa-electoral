#!/usr/bin/env python3
"""Recuento por grupo de cada votación clave, a partir de site/data/congreso.json (nunca de la prensa).
Uso: python3 scripts/posiciones_votos.py [clave ...]"""
import collections, json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def load():
    return json.load(open(os.path.join(R, 'site/data/congreso.json')))


def counts(d, l):
    """{grupo: Counter(S, N, A)} de los diputados que votaron."""
    out = {g[0]: collections.Counter() for g in d['groups']}
    for ch, dep in zip(d['votes'].get(l['kv']) or '', d['deps']):
        if ch in 'SNA':
            out[d['groups'][dep[1]][0]][ch] += 1
    return out


def majority(c):
    """Voto mayoritario; None si nadie votó o si hay empate en cabeza."""
    m = c.most_common(2)
    if not m or (len(m) > 1 and m[0][1] == m[1][1]):
        return None
    return m[0][0]


if __name__ == '__main__':
    d = load()
    for l in d['laws']:
        if not sys.argv[1:] or l['k'] in sys.argv[1:]:
            print(l['k'], l['date'], l['res'], '|', ' '.join(f"{g}:{'/'.join(f'{k}{n}' for k, n in c.items()) or '-'}" for g, c in counts(d, l).items()))
