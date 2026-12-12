import json,urllib.request,datetime,os,time
from concurrent.futures import ThreadPoolExecutor
os.makedirs('raw/boe/xml',exist_ok=True)
d0=datetime.date(2023,8,17);d1=datetime.date(2026,12,12)
days=[d0+datetime.timedelta(i) for i in range((d1-d0).days+1)]
L=lambda x:x if isinstance(x,list) else ([x] if x else [])
def f(d):
    try:
        r=urllib.request.urlopen(urllib.request.Request(f'https://www.boe.es/datosabiertos/api/boe/sumario/{d:%Y%m%d}',headers={'Accept':'application/json'}),timeout=60)
        j=json.load(r)['data']['sumario']
    except Exception as e: return []
    out=[]
    for di in L(j.get('diario')):
        for s in L(di.get('seccion')):
            if s.get('codigo')!='1': continue
            for dp in L(s.get('departamento')):
                if dp.get('nombre')!='JEFATURA DEL ESTADO': continue
                items=L(dp.get('item'))+[i for e in L(dp.get('epigrafe')) for i in L(e.get('item'))]
                for i in items:
                    t=i['titulo']
                    if t.startswith(('Ley','Real Decreto-ley')): out.append([i['identificador'],t,f'{d:%Y%m%d}'])
    return out
with ThreadPoolExecutor(4) as ex: res=[x for r in ex.map(f,days) for x in r]
json.dump(res,open('raw/boe/jefatura.json','w'),ensure_ascii=False)
print(len(res))
def g(x):
    p=f'raw/boe/xml/{x[0]}.xml'
    if os.path.exists(p): return 0
    open(p,'wb').write(urllib.request.urlopen(f'https://www.boe.es/diario_boe/xml.php?id={x[0]}',timeout=120).read());return 1
with ThreadPoolExecutor(3) as ex: print('new xml',sum(ex.map(g,res)))
