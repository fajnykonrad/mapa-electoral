#!/usr/bin/env python3
"""Lee artículos públicos y muestra los párrafos con citas, para documentar posiciones.json.

Uso: python3 scripts/posiciones_fetch.py [-a] [-g regex] URL [URL ...]
  -a  todo el texto   -g  solo párrafos que casan con la expresión
Lo usa un asistente de IA (Claude), así que se identifica como tal y obedece también las reglas
de robots.txt dirigidas a los agentes de Anthropic. No reintenta si el sitio rechaza la petición.
El texto se guarda en una caché local (POSICIONES_CACHE), fuera del repositorio.
"""
import argparse, hashlib, html, json, os, re, sys, tempfile, urllib.error, urllib.parse, urllib.request, urllib.robotparser

CACHE = os.environ.get('POSICIONES_CACHE') or os.path.join(tempfile.gettempdir(), 'posiciones-cache')
UA = 'Claude-User (mapa-electoral, lector de fuentes)'
AGENTS = ['Claude-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-Web', 'anthropic-ai', '*']
# Medios que rechazan expresamente el acceso de Anthropic: no se leen ni se citan.
BLOCKED = ['europapress.es', 'larazon.es', 'rtve.es', '20minutos.es', 'efe.com', 'gaceta.es', 'lavozdegalicia.es', 'congreso.es']
_robots = {}


def allowed(url):
    p = urllib.parse.urlsplit(url)
    base = f'{p.scheme}://{p.netloc}'
    host = p.netloc.lower()
    if any(host == b or host.endswith('.' + b) for b in BLOCKED):
        return False
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            with urllib.request.urlopen(urllib.request.Request(base + '/robots.txt', headers={'User-Agent': UA}), timeout=20) as r:
                rp.parse(r.read().decode('utf-8', 'replace').splitlines())
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                rp.disallow_all = True
            else:
                rp.allow_all = True
        except Exception:
            rp.allow_all = True
        _robots[base] = rp
    return all(_robots[base].can_fetch(a, url) for a in AGENTS)


def clean(s):
    s = re.sub(r'<br\s*/?>', ' ', s, flags=re.I)
    s = re.sub(r'<[^>]+>', '', s)
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()


def parse(raw):
    body = re.sub(r'<(script|style|noscript|svg)\b.*?</\1>', ' ', raw, flags=re.S | re.I)
    def meta(*names):
        for n in names:
            for tag in re.findall(r'<meta\b[^>]*>', raw, flags=re.I):
                if re.search(r'(?:property|name|itemprop)=["\']?' + re.escape(n) + r'["\'\s>]', tag, re.I):
                    m = re.search(r'content="([^"]*)"', tag, re.I) or re.search(r"content='([^']*)'", tag, re.I)
                    if m and m.group(1).strip():
                        return clean(m.group(1))
        return ''
    h1 = [clean(x) for x in re.findall(r'<h1\b[^>]*>(.*?)</h1>', body, flags=re.S | re.I)]
    date = meta('article:published_time', 'datePublished', 'date', 'DC.date.issued', 'dc.date')
    if not date:
        m = re.search(r'"datePublished"\s*:\s*"([^"]+)"', raw) or re.search(r'<time[^>]+datetime="([^"]+)"', raw)
        date = m.group(1) if m else ''
    paras = [clean(x) for x in re.findall(r'<(?:p|li|h2|h3|blockquote)\b[^>]*>(.*?)</(?:p|li|h2|h3|blockquote)>', body, flags=re.S | re.I)]
    text = clean(re.sub(r'<(/?(?:p|div|li|h\d|br|blockquote|section|article)\b[^>]*)>', ' ', body, flags=re.I))
    seen, ps = set(), []
    for p in paras:
        if len(p) > 40 and p not in seen:
            seen.add(p); ps.append(p)
    return {'title': meta('og:title') or (h1[0] if h1 else ''), 'h1': [h for h in h1 if h], 'date': date, 'paras': ps, 'text': text}


def path(url):
    return os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest()[:16] + '.json')


def get(url, fresh=False):
    f = path(url)
    if not url.startswith(('http://', 'https://')):
        raise ValueError('URL no http(s)')
    if not allowed(url):
        return {'url': url, 'error': 'el sitio no permite el acceso de Claude'}
    if not fresh and os.path.exists(f):
        return json.load(open(f))
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=30) as r:
            b = r.read(); cs = r.headers.get_content_charset(); final = r.geturl()
    except Exception as e:
        return {'url': url, 'error': str(e)}
    if not cs:
        m = re.search(rb'charset=["\']?([\w-]+)', b[:3000]); cs = m.group(1).decode() if m else 'utf-8'
    try:
        raw = b.decode(cs, 'replace')
    except LookupError:
        raw = b.decode('utf-8', 'replace')
    d = parse(raw); d.update(url=url, final=final)
    os.makedirs(CACHE, exist_ok=True)
    json.dump(d, open(f, 'w'), ensure_ascii=False)
    return d


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('-a', action='store_true'); ap.add_argument('-g'); ap.add_argument('urls', nargs='+')
    a = ap.parse_args()
    for u in a.urls:
        d = get(u)
        print('\n=====', u)
        if d.get('error'):
            print('ERROR', d['error']); continue
        print('T:', d['title'], '| H1:', d['h1'][:1], '|', d['date'][:25])
        for p in d['paras']:
            if a.a or (re.search(a.g, p, re.I) if a.g else re.search(r'["“”«»]', p)):
                print('-', p[:1100])
