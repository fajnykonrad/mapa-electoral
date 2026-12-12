import re,glob,json,html,os
out=[]
def clean(t): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',t))).replace('\xa0',' ').replace(' ',' ').strip()
meta={x['identificador']:x for x in json.load(open('raw/boe/laws.json'))}
jef={x[0] for x in json.load(open('raw/boe/jefatura.json'))}
for f in sorted(glob.glob('raw/boe/xml/*.xml')):
    i=os.path.basename(f)[:-4]
    if i not in jef: continue
    s=open(f,encoding='utf-8').read()
    g=lambda tag:(m:=re.search(rf'<{tag}[^>]*>(.*?)</{tag}>',s,re.S)) and clean(m.group(1))
    mats=[clean(x) for x in re.findall(r'<materia[^>]*>(.*?)</materia>',s,re.S)]
    mods=[[r,clean(p),clean(t)] for r,p,t in re.findall(r'<anterior referencia="([^"]+)"[^>]*>\s*<palabra[^>]*>(.*?)</palabra>\s*<texto>(.*?)</texto>',s,re.S)]
    tx=s[s.find('<texto'):]
    items=[];cur=None
    for cls,body in re.findall(r'<p class="(articulo|titulo_num|titulo_tit|capitulo_num|capitulo_tit|anexo_num|anexo_tit)"[^>]*>(.*?)</p>',tx,re.S):
        t=clean(body)
        if t.startswith(('«','"','“')): continue
        items.append([cls,t])
    # count paragraphs per top-level item for weight
    out.append({'id':i,'title':g('titulo'),'rango':g('rango'),'num':g('numero_oficial'),'date':g('fecha_disposicion'),'pub':g('fecha_publicacion'),
      'mat':mats,'mods':mods,'items':items,'url':f'https://www.boe.es/buscar/act.php?id={i}','dept':g('departamento')})
json.dump(out,open('raw/boe/parsed.json','w'),ensure_ascii=False)
print(len(out)); x=[o for o in out if 'Real Decreto-ley 9/2024' in (o['title'] or '')]
print(x[0]['title'] if x else None, len(x[0]['items']) if x else 0)
for it in (x[0]['items'] if x else [])[:400]:
    if it[1].startswith('Disposición'): print(it[1][:130])
print(x[0]['mat'] if x else '')
