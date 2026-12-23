#!/usr/bin/env python3
"""Reglas comunes de posiciones.json: qué se votó y qué hace falta para publicar una cita o un artículo.

Lo usan posiciones_pendientes.py y posiciones_fusionar.py. Pasos y criterios: docs/posiciones.md
"""
import json, os, re, sys, unicodedata, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from posiciones_fetch import get
from posiciones_votos import R, counts, majority

PUB = os.path.join(R, 'site/data/leyes/posiciones.json')
PEND = os.path.join(R, 'raw/posiciones/pendiente.json')
MIN_PALABRAS = 3
MEDIOS = {'democrata.es': 'Demócrata', 'bolsamania.com': 'Bolsamanía', 'eldiario.es': 'elDiario.es', 'publico.es': 'Público',
          'elespanol.com': 'El Español', 'theobjective.com': 'The Objective', 'libertaddigital.com': 'Libertad Digital',
          'eldebate.com': 'El Debate', 'naiz.eus': 'Naiz', 'infobae.com': 'Infobae', 'okdiario.com': 'OKDiario',
          'elfarodeceuta.es': 'El Faro de Ceuta', 'redaccionmedica.com': 'Redacción Médica', 'eaj-pnv.eus': 'EAJ-PNV',
          'ehbildu.eus': 'EH Bildu', 'lamoncloa.gob.es': 'La Moncloa', 'psoe.es': 'PSOE', 'pp.es': 'Partido Popular'}


def objeto(kst):
    """Qué se decidía con el voto. Un trámite desconocido se queda en 'otro' y se muestra sin interpretar."""
    k = (kst or '').lower()
    if k.startswith('enmienda a la totalidad'): return 'enmienda'
    if k.startswith('toma en consideración'): return 'debate'
    if k.startswith('convalidación'): return 'decreto'
    if k.startswith('dictamen'): return 'ley'
    return 'otro'


def votos(d, l):
    """Parte calculada de una ley: votación clave y voto de cada grupo que exista en congreso.json."""
    C = counts(d, l)
    return ({'id': l['kv'], 'fecha': l['date'], 'tramite': l['kst'], 'detalle': l.get('ksub') or None, 'objeto': objeto(l['kst'])},
            [{'grupo': g[0], 'voto': majority(C[g[0]]), 'recuento': {x: C[g[0]][x] for x in 'SNA'}} for g in d['groups']])


def anotar(d, l, ps):
    """Marca con "voto_autor" las citas de quien votó distinto a la mayoría de su grupo (típico del Mixto)."""
    idx = {g[0]: i for i, g in enumerate(d['groups'])}; V = d['votes'].get(l['kv']) or ''
    for p in ps:
        for c in p['citas']:
            c.pop('voto_autor', None)
            n = set(re.findall(r'\w{3,}', plain(c['autor'])))
            m = [i for i, q in enumerate(d['deps']) if q[1] == idx.get(p['grupo']) and n and n <= set(re.findall(r'\w{3,}', plain(q[0])))]
            if len(m) == 1 and V[m[0]:m[0] + 1] in ('S', 'N', 'A') and p['voto'] and V[m[0]] != p['voto']:
                c['voto_autor'] = V[m[0]]
    return ps


def medio(url):
    h = (urllib.parse.urlsplit(url).hostname or '').removeprefix('www.')
    while h and h not in MEDIOS:
        h = h.partition('.')[2]
    return MEDIOS.get(h, '') + (' (agencias)' if h == 'infobae.com' and '/agencias/' in url else '')


def ws(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def plain(s):
    return unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()


def spans(p):
    """Trozos entrecomillados de un párrafo."""
    return [ws(x) for x in re.findall(r'“([^”]*)”?', p) + re.findall(r'«([^»]*)»?', p) + p.split('"')[1::2]]


def fecha(page):
    m = re.match(r'\d{4}-\d\d-\d\d', page.get('date') or '')
    return m.group(0) if m else None


def _url(u):
    return urllib.parse.urlsplit(u or '').scheme in ('http', 'https') and bool(urllib.parse.urlsplit(u).hostname)


def cita(c, fresh=False):
    """(cita lista para publicar, error). El texto debe estar entre comillas en la página y el autor, cerca."""
    if not all(ws(c.get(x)) for x in ('texto', 'autor', 'cargo', 'url')):
        return None, 'faltan campos (texto, autor, cargo, url)'
    if not _url(c['url']):
        return None, 'la url no es http(s)'
    if c.get('traducida') and not ws(c.get('original')):
        return None, 'una cita traducida necesita "original" con el texto literal'
    t = ws(c['original'] if c.get('traducida') else c['texto'])
    if len(t.split()) < MIN_PALABRAS:
        return None, f'menos de {MIN_PALABRAS} palabras: no explica un motivo'
    p = get(c['url'], fresh)
    if p.get('error'):
        return None, 'no se pudo leer: ' + p['error']
    ps = p['paras']
    hit = [i for i, x in enumerate(ps) if any(t in s for s in spans(x))]
    if not hit:
        return None, 'el texto está, pero no entre comillas' if t in ws(p['text']) else 'el texto no aparece en la página'
    # Si el medio escribe mal el apellido, se indica en "autor_en_fuente"; se publica el nombre correcto.
    names = [w for w in plain(ws(c.get('autor_en_fuente') or c['autor'])).split() if len(w) > 2]
    if not names or not any(re.search(r'\b' + re.escape(names[-1]) + r'\b', plain(' '.join(ps[max(0, i - 3):i + 3]))) for i in hit):
        return None, 'el autor no aparece junto a la cita'
    f, m = fecha(p) or c.get('fecha'), medio(c['url']) or ws(c.get('fuente'))
    if not f or not m:
        return None, 'falta la fecha o el nombre de la fuente y la página no los da'
    out = {'texto': ws(c['texto']), 'autor': ws(c['autor']), 'cargo': ws(c['cargo']), 'fecha': f, 'fuente': m, 'url': c['url']}
    for x in ('traducida', 'original', 'autor_en_fuente'):
        if c.get(x): out[x] = c[x]
    return out, None


def prensa(a, fresh=False):
    """(artículo, error). Titular y fecha se toman siempre de la página, no de quien rellena la ficha."""
    if not _url(a.get('url')):
        return None, 'la url no es http(s)'
    p = get(a['url'], fresh)
    if p.get('error'):
        return None, 'no se pudo leer: ' + p['error']
    t, f, m = ws((p['h1'] or [p['title']])[0]), fecha(p) or a.get('fecha'), medio(a['url']) or ws(a.get('medio'))
    if not (t and f and m):
        return None, 'falta titular, fecha o medio'
    return {'titular': t, 'medio': m, 'fecha': f, 'url': a['url']}, None


def resumen(r, voto):
    """Error si el resumen contradice el voto calculado."""
    r = r or ''
    for ini, v in (('Votó a favor', 'S'), ('Votó en contra', 'N'), ('Se abstuvo', 'A')):
        if r.startswith(ini) and voto != v:
            return f'el resumen dice «{ini}» y el voto calculado es {voto}'


def leer(f):
    return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}


def escribir(f, x, bonito=False):
    os.makedirs(os.path.dirname(f), exist_ok=True)
    with open(f + '.tmp', 'w', encoding='utf-8') as h:
        json.dump(x, h, ensure_ascii=False, **({'indent': 1} if bonito else {'separators': (',', ':')}))
    os.replace(f + '.tmp', f)
