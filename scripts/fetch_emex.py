import json, urllib.request, os, sys
from concurrent.futures import ThreadPoolExecutor
aj=json.load(open('raw/ajuntaments.json'))
ids=sorted({a['codi_municipi'][:6] for a in aj})
def f(i):
    p=f'raw/emex/{i}.json'
    if os.path.exists(p) and os.path.getsize(p)>1000: return 'skip'
    for t in range(3):
        try:
            d=urllib.request.urlopen(f'https://api.idescat.cat/emex/v1/dades.json?id={i}&lang=ca',timeout=60).read()
            open(p,'wb').write(d); return 'ok'
        except Exception as e: err=str(e)
    return 'ERR '+i+' '+err
with ThreadPoolExecutor(6) as ex:
    res=list(ex.map(f,ids))
print(len(ids), {r:res.count(r) for r in set(res) if not r.startswith('ERR')}, [r for r in res if r.startswith('ERR')][:5])
