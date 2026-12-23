"""Índice diario de disposiciones generales del BOE (sección 1): leyes, decretos-ley, convalidaciones, derogaciones y
disolución de las Cortes. Salida: raw/leyes/sumarios.json {AAAAMMDD: [[id, título]]}.

Uso: python3 scripts/leyes_fetch_sumarios.py [DESDE] [HASTA]   (AAAA-MM-DD)
Sin DESDE continúa desde el último día guardado (o el 2023-12-01 si no hay índice). Sin HASTA, llega a hoy."""
import datetime, json, os, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
OUT = 'raw/leyes/sumarios.json'
DEP = ('JEFATURA DEL ESTADO', 'CORTES GENERALES', 'CONGRESO DE LOS DIPUTADOS', 'PRESIDENCIA DEL GOBIERNO')
L = lambda x: x if isinstance(x, list) else ([x] if x else [])

def dia(d):
    time.sleep(.4)
    try:
        r = urllib.request.urlopen(urllib.request.Request(f'https://www.boe.es/datosabiertos/api/boe/sumario/{d}', headers={'Accept': 'application/json'}), timeout=60)
        j = json.load(r)['data']['sumario']
    except urllib.error.HTTPError as e:
        return d, [] if e.code == 404 else None   # 404: ese día no hubo BOE
    except Exception:
        return d, None
    out = []
    for di in L(j.get('diario')):
        for s in L(di.get('seccion')):
            if s.get('codigo') != '1': continue
            for dp in L(s.get('departamento')):
                if dp.get('nombre') not in DEP: continue
                # según el día, los epígrafes cuelgan del departamento o de su nodo "texto"
                T = dp.get('texto') if isinstance(dp.get('texto'), dict) else {}
                for i in L(dp.get('item')) + L(T.get('item')) + [i for e in L(dp.get('epigrafe')) + L(T.get('epigrafe')) for i in L(e.get('item'))]:
                    out.append([i['identificador'], i['titulo']])
    return d, out

def main(a):
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    F = datetime.date.fromisoformat
    d0 = F(a[0]) if a else datetime.datetime.strptime(max(done), '%Y%m%d').date() if done else F('2023-12-01')
    d1 = F(a[1]) if len(a) > 1 else datetime.date.today()
    hoy = f'{datetime.date.today():%Y%m%d}'
    days = [d for d in (f'{d0 + datetime.timedelta(i):%Y%m%d}' for i in range((d1 - d0).days + 1)) if d not in done or d == hoy]
    os.makedirs('raw/leyes', exist_ok=True)
    fallos = []
    with ThreadPoolExecutor(3) as ex:
        for n, (d, r) in enumerate(ex.map(dia, days)):
            if r is None: fallos.append(d)
            else: done[d] = r
            if n % 50 == 49: json.dump(done, open(OUT, 'w'), ensure_ascii=False)
    json.dump(done, open(OUT, 'w'), ensure_ascii=False)
    print(f'{len(days)} días consultados; {sum(map(len, done.values()))} disposiciones en el índice' + (f'; fallaron {fallos}: vuelve a lanzarlo con DESDE' if fallos else ''))
if __name__ == '__main__': main(sys.argv[1:])
