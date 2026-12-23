"""Convierte los XML del BOE en texto plano legible (raw/leyes/txt/) con análisis, preámbulo y articulado."""
import glob, html, os, re
os.makedirs('raw/leyes/txt', exist_ok=True)
clean = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t))).strip()
for f in sorted(glob.glob('raw/leyes/boe/*.xml')):
    s = open(f, encoding='utf-8').read(); i = os.path.basename(f)[:-4]
    g = lambda t: (m := re.search(rf'<{t}[^>]*>(.*?)</{t}>', s, re.S)) and clean(m.group(1))
    out = ['# ' + (g('titulo') or ''), f"publicado {g('fecha_publicacion')} vigencia {g('fecha_vigencia')} derogado {g('estatus_derogacion')} {g('fecha_derogacion')}"]
    for r, p, t in re.findall(r'<posterior referencia="([^"]*)"[^>]*>\s*<palabra[^>]*>(.*?)</palabra>\s*<texto>(.*?)</texto>', s, re.S):
        out.append(f'POSTERIOR {r}: {clean(p)} {clean(t)}')
    tx = s[s.rfind('<texto>\n'):] if '<texto>\n' in s else s[s.rfind('<texto>'):]
    out.append('---')
    for tr, cls, b in re.findall(r'<(tr)[^>]*>.*?</tr>|<p class="([^"]*)"[^>]*>(.*?)</p>', tx, re.S):
        if b: out.append(('## ' if cls in ('articulo', 'titulo_num', 'titulo_tit', 'capitulo_num', 'capitulo_tit', 'anexo_num', 'anexo_tit', 'seccion') else '') + clean(b))
    open(f'raw/leyes/txt/{i}.txt', 'w').write('\n'.join(out))
