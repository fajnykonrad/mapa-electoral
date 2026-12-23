"""Artículos hoy vigentes (API de legislación consolidada del BOE) que las proposiciones no aprobadas querían
cambiar. Sirven de contexto en explicadas.json. Salida: raw/leyes/vigente/<norma>_<bloque>.txt (última versión)."""
import os, re, sys, time, urllib.request
Q = '''BOE-A-1985-12666 atrescientossiete aquinientossesentaysiete asesentaycinco aveintitres
BOE-A-2015-11722 a14
BOE-A-1995-25444 a379 a568 a172bis a132
BOE-A-1960-10906 aseptimo adiecisiete
BOE-A-2013-11837 a2
BOE-A-2013-12632 a42
BOE-A-2005-18933 a17
BOE-A-2015-11724 a274 a205 a208
BOE-A-1968-444 aprimero asegundo
BOE-A-2015-11430 a34 a44
BOE-A-2002-22188 a11
BOE-A-2000-544 a31
BOE-A-2000-641 a1
BOE-A-2014-3248 a5
BOE-A-1889-4763 art22 art172
BOE-A-1979-23709 adieciseis
BOE-A-2006-21990 a33 a14
BOE-A-2003-21340 a2
BOE-A-2006-9292 a11
BOE-A-1985-11672 adoscientosdieciseis
BOE-A-2002-8627 aunico
BOE-A-1988-18762 a25
BOE-A-2005-3941 a1
BOE-A-1985-5392 a16
BOE-A-2003-23514 a20'''
os.makedirs('raw/leyes/vigente', exist_ok=True)
for ln in Q.splitlines():
    n, *bs = ln.split()
    for b in ['_t'] + bs:
        p = f'raw/leyes/vigente/{n}_{b}.txt'
        if os.path.exists(p): continue
        u = f'https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/{n}/' + ('metadatos' if b == '_t' else f'texto/bloque/{b}')
        try:
            s = urllib.request.urlopen(urllib.request.Request(u, headers={'Accept': 'application/xml'}), timeout=60).read().decode()
            if b == '_t': t = re.search(r'<titulo>(.*?)</titulo>', s, re.S).group(1)
            else: t = re.sub(r'\n\s*\n+', '\n', re.sub(r'<[^>]+>', '', re.split(r'<version ', s)[-1].split('>', 1)[1]).strip())
            open(p, 'w').write(t)
        except Exception as e: print('ERROR', n, b, e)
        time.sleep(.6)
