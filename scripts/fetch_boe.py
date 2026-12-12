import json,urllib.request,urllib.parse,os,time
from concurrent.futures import ThreadPoolExecutor
allr=[];off=0
while True:
    q={"query":{"query_string":{"query":"(rango@codigo:1300 or rango@codigo:1290 or rango@codigo:1320) and ambito@codigo:1"},"range":{"fecha_publicacion":{"gte":"20230817"}}},"sort":[{"fecha_publicacion":"desc"}]}
    u="https://www.boe.es/datosabiertos/api/legislacion-consolidada?"+urllib.parse.urlencode({"query":json.dumps(q),"limit":"500","offset":str(off)})
    d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"Accept":"application/json"}),timeout=120))['data']
    allr+=d; off+=500
    if len(d)<500: break
json.dump(allr,open('raw/boe/laws.json','w'),ensure_ascii=False)
print('laws',len(allr))
os.makedirs('raw/boe/xml',exist_ok=True)
def f(x):
    i=x['identificador'];p=f'raw/boe/xml/{i}.xml'
    if os.path.exists(p): return 0
    open(p,'wb').write(urllib.request.urlopen(f'https://www.boe.es/diario_boe/xml.php?id={i}',timeout=120).read()); time.sleep(.2); return 1
with ThreadPoolExecutor(3) as ex: print(sum(ex.map(f,allr)))
