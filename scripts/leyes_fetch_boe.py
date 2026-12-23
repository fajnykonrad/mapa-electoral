"""Descarga de textos del BOE a raw/leyes/boe/. Uso: python3 scripts/leyes_fetch_boe.py [BOE-A-AAAA-N ...]
Sin argumentos, baja los de congreso.json y los que cita explicadas.json."""
import json, os, re, sys, time, urllib.request
def baja(ids, espera=1):
    os.makedirs('raw/leyes/boe', exist_ok=True); mal = []
    for b in ids:
        p = f'raw/leyes/boe/{b}.xml'
        if os.path.exists(p): continue
        try:
            d = urllib.request.urlopen(f'https://www.boe.es/diario_boe/xml.php?id={b}', timeout=120).read()
            if b'<titulo>' not in d: raise ValueError('respuesta sin <titulo>')
            open(p, 'wb').write(d); print('ok', b, len(d))
        except Exception as e:
            print('ERROR', b, e); mal.append(b)
        time.sleep(espera)
    return mal
if __name__ == '__main__':
    ids = sys.argv[1:]
    if not ids:
        ids = {l['boe'] for l in json.load(open('site/data/congreso.json'))['laws'] if l.get('boe')}
        ids |= set(re.findall(r'txt\.php\?id=(BOE-A-\d+-\d+)', open('site/data/leyes/explicadas.json').read()))
    sys.exit(bool(baja(sorted(ids, reverse=True))))
