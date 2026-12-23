import json, re, unicodedata, collections
C = 'raw/congreso/'
dip = json.load(open(C + 'diputados.json'))
V = {v['id']: v for v in json.load(open(C + 'votaciones_index.json'))}
VV = json.load(open(C + 'votos_01.json'))['votes']
LG = json.load(open(C + 'laws_grouped.json'))
BOE = {b['id']: b for b in json.load(open('raw/boe/parsed.json'))}
es = json.load(open('site/data/es.topo.json'))

def norm(s):
    return re.sub(r'[^a-z ]', '', unicodedata.normalize('NFKD', (s or '').lower()).encode('ascii', 'ignore').decode())

# ---- provinces -> INE code
provs = {g['id']: g['properties']['name'] for g in es['objects']['provinces']['geometries'] if g['id'] != '54'}
alias = {'Alicante/Alacant': '03', 'Castellón/Castelló': '12', 'Balears (Illes)': '07', 'Coruña (A)': '15', 'Palmas (Las)': '35', 'Rioja (La)': '26', 'S/C Tenerife': '38'}
def pcode(p):
    if p in alias: return alias[p]
    n = set(norm(p).replace('/', ' ').split())
    for k, v in provs.items():
        if n & set(norm(v).replace('/', ' ').split()): return k
    return None

# ---- groups
GROUPS = [  # short, match, colour, order (left -> right)
    ('EH Bildu', 'Euskal Herria Bildu', '#4FA15A'),
    ('ERC', 'Republicano', '#F2B33D'),
    ('Sumar', 'SUMAR', '#D6336C'),
    ('PSOE', 'Socialista', '#E1251B'),
    ('Mixto', 'Mixto', '#8C8C8C'),
    ('PNV', 'Vasco', '#2E7D4F'),
    ('Junts', 'Junts', '#1FB5A8'),
    ('PP', 'Popular', '#2F80C9'),
    ('Vox', 'VOX', '#6AA84F'),
]
GROUPS[-1] = ('Vox', 'VOX', '#77B83A')
GROUPS[0] = ('EH Bildu', 'Euskal Herria Bildu', '#9BC53D')
def gshort(g):
    for i, (s, m, c) in enumerate(GROUPS):
        if m in g: return i
    return 4
bios = {}
for f in ('raw/congreso/raw/diputados.json', 'raw/congreso/raw/diputados_baja.json'):
    for r in json.load(open(f)): bios.setdefault(r['NOMBRE'], re.sub(r'\s+', ' ', r.get('BIOGRAFIA') or '').strip())
deps = []
for d in dip:
    gi = gshort(d['group'])
    deps.append([d['name'], gi, d['party'], pcode(d['province']), d['province'], d['start'], d['end'], int(d['active'])])

# ---- merge law groups by BOE id
laws = {}
for k, L in LG.items():
    key = L['boe'] or k
    M = laws.setdefault(key, {'keys': [], 'texts': [], 'votes': [], 'boe': L['boe']})
    M['keys'].append(k); M['texts'].append(L['text']); M['votes'] += L['votes']
STAGE = {'convalidacion': 'Convalidación del real decreto-ley', 'tramitacion': 'Tramitarlo como proyecto de ley', 'dictamen': 'Dictamen de comisión',
         'senado': 'Enmiendas del Senado', 'toma': 'Toma en consideración', 'totalidad': 'Enmienda a la totalidad', 'lectura_unica': 'Lectura única', 'avocacion': 'Avocación al pleno'}
def key_vote(vs):
    def f(p): return [v for v in vs if p(v)]
    for p in (lambda v: v[1] == 'convalidacion',
              lambda v: 'conjunto' in ((v[2] or '') + (v[3] or '')).lower(),
              lambda v: 'nuevo dictamen' in (v[2] or '').lower(),
              lambda v: (v[2] or '').startswith('Votación del dictamen'),
              lambda v: v[1] == 'lectura_unica',
              lambda v: v[1] == 'toma',
              lambda v: v[1] == 'totalidad'):
        r = f(p)
        if r: return r[-1]
    return None
def result(v, organic):
    y, n = v[5], v[6]
    conj = 'conjunto' in ((v[2] or '') + (v[3] or '')).lower()
    if v[1] == 'totalidad': return 'devuelto' if y > n else 'sigue'
    if organic and conj: return 'aprobada' if y >= 176 else 'rechazada'
    return 'aprobada' if y > n else ('empate' if y == n else 'rechazada')

TOPICS = [
    ('vivienda', 'Vivienda', ['vivienda', 'arrendamiento', 'alquiler', 'desahucio', 'lanzamiento', 'vulnerabilidad social']),
    ('pensiones', 'Pensiones y Seguridad Social', ['pension', 'seguridad social', 'jubilacion', 'clases pasivas']),
    ('trabajo', 'Trabajo', ['trabajador', 'empleo', 'salario', 'permiso', 'laboral', 'despido', 'jornada', 'conciliacion']),
    ('impuestos', 'Impuestos y cuentas públicas', ['impuesto', 'tributari', 'gravamen', 'fiscal', 'presupuest', 'financiacion territorial', 'credito']),
    ('energia', 'Energía y clima', ['energ', 'electric', 'clima', 'emisiones', 'combustible']),
    ('transporte', 'Transporte', ['transporte', 'ferrocarril', 'autopista', 'movilidad', 'aere', 'abono']),
    ('social', 'Derechos sociales', ['dependencia', 'infancia', 'vulnerab', 'discapacidad', 'pobreza', 'igualdad', 'paritaria', 'mujeres', 'esclerosis', 'farmaceutic', 'salud', 'sanitari']),
    ('emergencias', 'Catástrofes y ayudas', ['dana', 'depresion aislada', 'inundacion', 'incendio', 'accidente', 'volcan', 'fenomenos meteorologicos', 'victimas', 'la palma']),
    ('justicia', 'Justicia e instituciones', ['amnistia', 'judicial', 'justicia', 'penal', 'reincidencia', 'reglamento', 'electoral', 'grupos de interes', 'radio', 'television', 'memoria democratica', 'asociacion', 'defensa']),
    ('exterior', 'Política exterior', ['gaza', 'palestin', 'israel', 'oriente medio', 'iran', 'arancel', 'union europea']),
]
def topics_for(text, mats):
    t = norm(text)
    out = [k for k, _, kws in TOPICS if any(w in t for w in kws)]
    if not out:
        t = norm(' '.join(mats)); out = [k for k, _, kws in TOPICS if any(w in t for w in kws)][:2]
    return out or ['otros']

def plain_items(b):
    """Group the law's own structure into blocks: chapter headings with article count, plus every additional/final provision."""
    blocks, cur = [], None
    for cls, t in b['items']:
        if cls in ('titulo_tit', 'capitulo_tit'):
            cur = [t, 0, []]; blocks.append(cur)
        elif cls == 'articulo':
            if t.startswith('Disposición'):
                if re.search(r'(Entrada en vigor|Títulos? competencial|Facultades de desarrollo|Salvaguard|Habilitación|Desarrollo reglamentario|Normas derogadas|Derogación normativa|Incorporación de)', t):
                    continue
                blocks.append([t, -1, []]); cur = None
            elif cur is not None:
                cur[1] += 1; cur[2].append(re.sub(r'^Artículo\s+\S+\.\s*', '', t))
            else:
                blocks.append([t, -2, []])
    return blocks

out_laws, need = [], set()
for key, M in laws.items():
    b = BOE.get(M['boe']) if M['boe'] else None
    # la avocación al pleno es un trámite: no decide nada sobre el texto
    M['votes'] = [v for v in M['votes'] if v[1] != 'avocacion' and not re.match(r'Solicitud(es)? de avocación', v[2] or '')]
    kv = key_vote(M['votes'])
    if not kv: continue
    title = b['title'] if b else M['texts'][0]
    organic = 'Orgánica' in title or 'Orgánica' in M['texts'][0]
    kind = 'Real decreto-ley' if key.startswith('rdl') or (b and b['rango'] == 'Real Decreto-ley') else ('Ley orgánica' if organic else 'Ley')
    if not b and re.match('Proposición', M['texts'][0]): kind = 'Proposición de ley' + (' orgánica' if organic else '')
    if not b and re.match('Proyecto', M['texts'][0]): kind = 'Proyecto de ley' + (' orgánica' if organic else '')
    stages = []
    for v in sorted(M['votes'], key=lambda v: (v[4], v[0])):
        if v[1] in ('dictamen', 'senado') and v is not kv and not re.search(r'conjunto|dictamen', ((v[2] or '') + (v[3] or '')).lower()):
            continue  # skip individual amendment votes, keep milestones
        stages.append({'id': v[0], 'st': STAGE.get(v[1], v[1]), 'sub': v[2] if v[2] and v[2] != v[3] else None, 'd': v[4], 'y': v[5], 'n': v[6], 'a': v[7], 'x': v[8], 'r': result(v, organic)})
        need.add(v[0])
    need.add(kv[0])
    amend = sum(1 for v in M['votes'] if v[1] in ('dictamen', 'senado')) - sum(1 for s in stages if s['st'] in (STAGE['dictamen'], STAGE['senado']))
    mats = b['mat'] if b else []
    blocks = plain_items(b) if b else []
    mods = sorted({re.sub(r',.*', '', t) for c, t in (b['items'] if b else []) if re.match(r'(Artículo|Disposición)[^.]*\.\s*Modificaci', t)
                   for t in [re.sub(r'^.*?\.\s*Modificación (de la |del |de )?', '', t)]})
    out_laws.append({
        'k': re.sub(r'[^a-z0-9-]', '', key.lower())[:60], 'boe': M['boe'], 'title': title, 'kind': kind,
        'date': kv[4], 'kv': kv[0], 'kst': STAGE.get(kv[1], kv[1]), 'ksub': kv[2] if kv[2] != kv[3] else None,
        'res': result(kv, organic), 'tot': [kv[5], kv[6], kv[7], kv[8]], 'stages': stages, 'amend': max(0, amend),
        'topics': topics_for(title, mats), 'mat': mats, 'blocks': blocks, 'mods': mods,
        'url': b['url'] if b else None,
    })
out_laws.sort(key=lambda l: l['date'], reverse=True)
# unique short keys
seen = collections.Counter()
for l in out_laws:
    if l['boe']: l['k'] = l['boe'].lower()
    seen[l['k']] += 1
    if seen[l['k']] > 1: l['k'] += '-' + str(seen[l['k']])

# deputy loyalty on key votes
grp_major = {}
for l in out_laws:
    s = VV[l['kv']]
    by = collections.defaultdict(collections.Counter)
    for i, ch in enumerate(s):
        if ch in 'SNA': by[deps[i][1]][ch] += 1
    grp_major[l['kv']] = {g: c.most_common(1)[0][0] for g, c in by.items()}
for i, d in enumerate(deps):
    tot = reb = 0
    for l in out_laws:
        ch = VV[l['kv']][i]
        if ch in 'SNA':
            tot += 1; reb += ch != grp_major[l['kv']].get(d[1])
    d += [tot, reb, bios.get(d[0], '')]

data = {
    'groups': [[s, c] for s, m, c in GROUPS],
    'deps': deps, 'provs': provs,
    'topics': [[k, n] for k, n, _ in TOPICS] + [['otros', 'Otros']],
    'laws': out_laws,
    'votes': {k: VV[k] for k in sorted(need)},
    'range': [min(v['date'] for v in V.values()), max(v['date'] for v in V.values())],
}
json.dump(data, open('site/data/congreso.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('laws', len(out_laws), 'with boe', sum(1 for l in out_laws if l['boe']), 'votes', len(need), 'unmapped provs', {d[4] for d in deps if not d[3]})
print(collections.Counter(t for l in out_laws for t in l['topics']))
print(collections.Counter(l['res'] for l in out_laws))
