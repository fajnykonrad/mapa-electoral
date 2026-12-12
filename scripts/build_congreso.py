import json,re,unicodedata,difflib,collections
C='raw/congreso/'
dip=json.load(open(C+'diputados.json')); V=json.load(open(C+'votaciones_index.json')); VV=json.load(open(C+'votos_01.json'))['votes']; INI=json.load(open(C+'iniciativas.json'))
boe=json.load(open('raw/boe/parsed.json'))
def norm(s): return re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFKD',(s or '').lower()).encode('ascii','ignore').decode())
def core(t):
    t=norm(t); t=re.sub(r'^(proyecto de ley|proposicion de ley|ley)( organica)?( \d+ \d{4})?( de \d+ de \w+)?','',t).strip()
    t=re.sub(r'^(de|del|por la que|por el que|sobre|para)\s+','',t); return t
boe_rdl={}; boe_ley=[]
for b in boe:
    t=b['title'] or ''
    m=re.match(r'Real Decreto-ley (\d+)/(\d{4})',t)
    if m: boe_rdl[(int(m.group(1)),m.group(2))]=b
    elif t.startswith('Ley'): boe_ley.append((core(t),b))
def match_bill(title):
    c=core(title); best=(0,None)
    for bc,b in boe_ley:
        r=difflib.SequenceMatcher(None,c,bc).ratio()
        if r>best[0]: best=(r,b)
    return best[1] if best[0]>0.80 else None
# group votes by law
laws={}
def key_for(v):
    t=v['text'] or ''
    m=re.search(r'Real Decreto-ley (\d+)/(\d{4})',t)
    if m and v['title'].startswith('Convalidaci'):
        return 'rdl-%s-%s'%(m.group(2),m.group(1)), 'convalidacion' if t.startswith('Real Decreto') else 'tramitacion'
    if re.match(r'(Proyecto|Proposición) de Ley',t):
        stage={'Dictámenes de Comisiones sobre iniciativas legislativas.':'dictamen','Enmiendas del Senado.':'senado','Toma en consideración de Proposiciones de Ley.':'toma','Debates de totalidad de iniciativas legislativas.':'totalidad','Toma en consideración de Proposiciones de Ley de Comunidades y Ciudades Autónomas.':'toma','Toma en consideración de Proposiciones de Ley de iniciativa popular.':'toma','Tramitación directa y en lectura única de iniciativas legislativas.':'lectura_unica','Avocación de iniciativas legislativas.':'avocacion'}.get(v['title'])
        if stage: return 'bill-'+norm(t)[:150], stage
    return None,None
for v in V:
    k,st=key_for(v)
    if not k: continue
    L=laws.setdefault(k,{'k':k,'text':v['text'],'votes':[]})
    L['votes'].append([v['id'],st,v['subgroup'],v['subtext'],v['date'],v['yes'],v['no'],v['abstain'],v['absent']])
print('laws',len(laws), collections.Counter(k.split('-')[0] for k in laws))
mt=0
for k,L in laws.items():
    if k.startswith('rdl'):
        _,y,n=k.split('-'); b=boe_rdl.get((int(n),y))
    else: b=match_bill(L['text'])
    L['boe']=b['id'] if b else None; mt+=bool(b)
print('matched',mt)
json.dump(laws,open('raw/congreso/laws_grouped.json','w'),ensure_ascii=False)
