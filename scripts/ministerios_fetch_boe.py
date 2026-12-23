"""Recorre los sumarios del BOE (API de datos abiertos) y guarda en raw/ministerios/
las disposiciones de Presidencia del Gobierno (nombramientos, ceses, reestructuraciones)
y los decretos de estructura de los ministerios. Uso: python3 scripts/ministerios_fetch_boe.py"""
import json, urllib.request, urllib.error, datetime, os, re
from concurrent.futures import ThreadPoolExecutor
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'raw', 'ministerios')
os.makedirs(R, exist_ok=True)
D0 = datetime.date(2023, 11, 16)
D1 = datetime.date.today()
L = lambda x: x if isinstance(x, list) else ([x] if x else [])

def items(dp):
    dp = dp.get('texto') or dp
    for i in L(dp.get('item')): yield i
    for e in L(dp.get('epigrafe')):
        for i in L(e.get('item')): yield i

def dia(d):
    u = f'https://www.boe.es/datosabiertos/api/boe/sumario/{d:%Y%m%d}'
    for intento in range(3):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={'Accept': 'application/json'}), timeout=60)
            j = json.load(r)['data']['sumario']; break
        except urllib.error.HTTPError as e:
            if e.code == 404: return [], None      # domingos y días sin BOE
        except Exception: pass
    else: return [], f'{d}'
    out = []
    for di in L(j.get('diario')):
        for s in L(di.get('seccion')):
            for dp in L(s.get('departamento')):
                for i in items(dp):
                    t = i.get('titulo', '')
                    if dp.get('nombre') == 'PRESIDENCIA DEL GOBIERNO' and s['codigo'] in ('1', '2A') \
                       or s['codigo'] == '1' and re.search(r'estructura orgánica básica|reestructura', t):
                        out.append([i['identificador'], f'{d:%Y-%m-%d}', dp['nombre'], t])
    return out, None

dias = [D0 + datetime.timedelta(i) for i in range((D1 - D0).days + 1)]
with ThreadPoolExecutor(4) as ex: res = list(ex.map(dia, dias))
json.dump([x for r, _ in res for x in r], open(R + '/boe_gobierno.json', 'w'), ensure_ascii=False, indent=0)
print('disposiciones', sum(len(r) for r, _ in res), 'días fallidos', [e for _, e in res if e])
