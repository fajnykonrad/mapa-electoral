"""Añadir explicaciones de leyes nuevas sin tocar las publicadas hasta que estén revisadas (ver docs/leyes.md).

  python3 scripts/leyes_nuevas.py pendientes [clave=BOE-A-AAAA-N ...]
      Busca en congreso.json textos sin explicación, baja su texto del BOE y añade una plantilla vacía a
      scripts/leyes_pendientes.json. No borra lo que ya esté escrito allí. clave=ID fija el BOE a mano.
  python3 scripts/leyes_nuevas.py validar     Revisa las pendientes terminadas (y las ya publicadas).
  python3 scripts/leyes_nuevas.py fusionar    Pasa a explicadas.json solo las terminadas y sin errores.
  python3 scripts/leyes_nuevas.py estados     Contrasta "estado" con raw/congreso/iniciativas.json.
"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leyes_fetch_boe import baja
CONG, PUB = 'site/data/congreso.json', 'site/data/leyes/explicadas.json'
PEND, IDX, INI = 'scripts/leyes_pendientes.json', 'raw/leyes/sumarios.json', 'raw/congreso/iniciativas.json'
OBL, OPC = ('titulo', 'resumen', 'cambia', 'afecta', 'estado', 'glosario', 'fuentes', 'base'), ('ejemplo',)

def lee(p, d=None): return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else d
def guarda(p, o):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p + '.tmp', 'w', encoding='utf-8') as f: json.dump(o, f, ensure_ascii=False, indent=1)
    os.replace(p + '.tmp', p)
def leyes(): return lee(CONG)['laws']
def ficha(b): return f'https://www.boe.es/diario_boe/txt.php?id={b}'

def norma(t):
    """'real decreto-ley 3/2027' a partir de un título; None si no lleva número."""
    m = re.match(r'\s*(Real Decreto-ley|Ley Orgánica|Ley) (\d+/\d{4})', t); return f'{m[1]} {m[2]}'.lower() if m else None

def busca_boe(l, idx):
    if l.get('boe'): return l['boe']
    n = norma(l['title'])
    return next((i for d in sorted(idx) for i, t in idx[d] if n and norma(t) == n), None)

def pendientes(args):
    pub, pend, idx = lee(PUB, {}), lee(PEND, {}), lee(IDX, {})
    fijas = dict(a.split('=', 1) for a in args); L = leyes()
    ajenas = set(fijas) - {l['k'] for l in L}
    if ajenas: sys.exit(f'No están en congreso.json: {sorted(ajenas)}')
    if not idx: print('Aviso: falta raw/leyes/sumarios.json; ejecuta antes leyes_fetch_sumarios.py')
    nuevas = [l for l in L if l['k'] not in pub and (l['k'] not in pend or l['k'] in fijas)]
    boe = {l['k']: fijas.get(l['k']) or busca_boe(l, idx) for l in nuevas}
    mal = baja([b for b in boe.values() if b])
    if any(boe.values()): subprocess.run([sys.executable, 'scripts/leyes_texto.py'], check=True)
    for l in nuevas:
        b = boe[l['k']]; b = None if b in mal else b
        e = pend.get(l['k']) or {'terminada': False, **dict.fromkeys(('titulo', 'resumen'), ''), 'cambia': [], 'afecta': '', 'estado': '', 'glosario': [], 'ejemplo': ''}
        e.update(fuentes=[ficha(b)] if b else [], base='texto' if b else 'titulo')
        e['_info'] = {'titulo_oficial': l['title'], 'fecha': l['date'], 'votacion': l.get('kst'), 'resultado': l.get('res'), 'texto': f'raw/leyes/txt/{b}.txt' if b else None}
        pend[l['k']] = e
    if nuevas: guarda(PEND, pend)
    print(f'{len(nuevas)} nuevas ({sum(1 for b in boe.values() if b and b not in mal)} con texto del BOE); {len(pend)} en {PEND}')

def errores(k, e, claves):
    r = []; T = lambda x: isinstance(x, str) and x.strip()
    if k not in claves: r.append('la clave no existe en congreso.json')
    r += [f'falta {c}' for c in OBL if c not in e] + [f'campo desconocido: {c}' for c in e if c not in OBL + OPC]
    if r: return r
    r += [f'{c} vacío' for c in ('titulo', 'resumen', 'afecta', 'estado') if not T(e[c])]
    if 'ejemplo' in e and not T(e['ejemplo']): r.append('ejemplo vacío: quítalo')
    c, g, f = e['cambia'], e['glosario'], e['fuentes']
    if not (isinstance(c, list) and 2 <= len(c) <= 5 and all(map(T, c))): r.append('cambia debe tener de 2 a 5 frases')
    if not (isinstance(g, list) and all(isinstance(x, list) and len(x) == 2 and all(map(T, x)) for x in g)): r.append('glosario: pares [término, definición]')
    if not (isinstance(f, list) and all(isinstance(u, str) and re.match(r'https?://\S+$', u) for u in f)): r.append('fuentes: solo direcciones http(s)')
    if e['base'] not in ('texto', 'titulo'): r.append('base debe ser "texto" o "titulo"')
    elif e['base'] == 'texto' and not f: r.append('base "texto" exige al menos una fuente')
    if r: return r
    for t in [e['titulo'], e['resumen'], e['afecta'], e['estado'], e.get('ejemplo', ''), *c, *(x for p in g for x in p)]:
        r += [f'frase de {len(o.split())} palabras: {o[:50]}...' for o in re.split(r'(?<=[.:;]) ', t) if len(o.split()) > 34]
        if re.search(r'[\U0001F000-\U0001FAFF\u2600-\u27BF<>]', t): r.append(f'emoji o etiqueta HTML: {t[:50]}')
    return r

def limpia(e):
    e = {c: v for c, v in e.items() if c not in ('terminada', '_info')}
    if not str(e.get('ejemplo') or '').strip(): e.pop('ejemplo', None)
    return e

def validar(_=None):
    ks = {l['k'] for l in leyes()}; mal = 0
    pub, pend = lee(PUB, {}), lee(PEND, {}); listas = {k: limpia(e) for k, e in pend.items() if e.get('terminada')}
    for donde, o in (('publicada', pub), ('pendiente', listas)):
        for k, e in o.items():
            for x in errores(k, e, ks): print(f'{donde} {k}: {x}'); mal += 1
    print(f'{len(pub)} publicadas, {len(listas)} terminadas de {len(pend)} pendientes, {len(ks - set(pub))} sin publicar; {mal} errores'); return mal

def fusionar(_=None):
    L = leyes(); ks = {l['k'] for l in L}; pub, pend, n = lee(PUB, {}), lee(PEND, {}), 0
    for k in [k for k, e in pend.items() if e.get('terminada')]:
        e = limpia(pend[k]); r = errores(k, e, ks)
        if r: print(f'NO se publica {k}:', '; '.join(r)); continue
        pub[k] = e; del pend[k]; n += 1
    if n:
        orden = {l['k']: i for i, l in enumerate(L)}
        guarda(PUB, dict(sorted(pub.items(), key=lambda x: orden.get(x[0], 1e9)))); guarda(PEND, pend)
    print(f'{n} publicadas; quedan {len(pend)} pendientes')

def estados(_=None):
    J = lee(INI)
    if J is None: sys.exit(f'Falta {INI}')
    J = J if isinstance(J, list) else next(iter(J.values())); pub = lee(PUB, {})
    def n(t):
        t = re.sub(r'\(.*?\)', '', t); t = re.sub(r'(del?|de los|el) (Grupos?|Parlamento|Asamblea|Sr\.) .*?(?=, |para |sobre |por la que |de (modific|reform|medidas|creaci|protecc))', '', t, count=1)
        return set(re.sub(r'\W+', ' ', t.lower()).replace('orgánica', '').split())
    N = [(n(x['title']), x) for x in J]; dudas = 0
    for l in leyes():
        e = pub.get(l['k'])
        if not e or l['kst'].startswith('Conval') or norma(l['title']): continue   # decretos-ley y leyes ya numeradas
        t = l['title']; pre = ('121',) if l['kind'].startswith('Proyecto') else ('125',) if re.search(r'del Parlamento de|de la Asamblea', t) else ('122', '123')
        w = n(t); c = [(len(w & a) / max(1, len(w | a)), x['presented'], x) for a, x in N if x['expediente'].startswith(pre) and x['presented'] <= l['date']]
        if not c: print(f'{l["k"]}: sin iniciativa parecida'); dudas += 1; continue
        # un mismo título puede registrarse varias veces: las retiradas o inadmitidas no son la que se votó
        q, _, _, x = max(((q, not re.match('Retir|Inadm|Deca', str(x['result'])), f, x) for q, f, x in c), key=lambda z: z[:3]); r, s = str(x['result']), e['estado'].lower()
        dice = 'caducó' if 'caduc' in s else 'rechazada' if re.search('no salió adelante|fue rechazada', s) else 'aprobada' if 'en vigor' in s or 'se publicó' in s or 'publicada' in s else '?'
        real = 'caducó' if r.startswith('Caduc') else 'rechazada' if r.startswith('Rech') else 'aprobada' if re.match('Aprob|Subsum', r) else r
        if dice != real or q < .6: print(f'{q:.2f} {x["expediente"][:10]} {r} | dice: {dice} | {t[:80]}'); dudas += 1
    print(dudas, 'para mirar a mano')

if __name__ == '__main__':
    F = {'pendientes': pendientes, 'validar': validar, 'fusionar': fusionar, 'estados': estados}
    if len(sys.argv) < 2 or sys.argv[1] not in F: sys.exit(__doc__)
    r = F[sys.argv[1]](sys.argv[2:]); sys.exit(1 if r else 0)
