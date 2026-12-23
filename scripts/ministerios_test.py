"""Pruebas de la sección de ministerios (datos, enlaces y ejecución del script con node).
Uso: python3 scripts/ministerios_test.py [--enlaces]"""
import json, os, re, subprocess, sys
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
d = json.load(open(S + '/data/ministerios.json')); K = {l['k'] for l in json.load(open(S + '/data/congreso.json'))['laws']}
CAMPOS = 'id nombre corto titular partido desde vice que_hace ejemplos no_hace organismos presupuesto leyes web fuentes'.split()
assert len(d['ministerios']) == 22 and len({m['id'] for m in d['ministerios']}) == 22
for m in d['ministerios']:
    assert all(c in m for c in CAMPOS), m['id']; assert 3 <= len(m['ejemplos']) <= 5 and m['organismos'] and set(m['leyes']) <= K and re.fullmatch('[a-z-]+', m['id'])
JS = r"""
const fs=require('fs');const S=process.argv[1];global.window={};global.fetch=async u=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(S+'/'+u))});
(0,eval)(fs.readFileSync(S+'/js/ministerios.js','utf8'));const M=window.Ministerios,A=require('assert');
(async()=>{const el={innerHTML:'',querySelector:()=>null};await M.home(el);A((el.innerHTML.match(/class="mn-fila"/g)||[]).length===22);const D=await M.load();let u=el.innerHTML;
for(const m of D.ministerios){await M.ficha(el,m.id);A(el.innerHTML.includes(m.corto));A(!/undefined|null|NaN|\[object/.test(el.innerHTML),m.id);A.equal((el.innerHTML.match(/href="#ley-/g)||[]).length,m.leyes.length);u+=el.innerHTML}
A(!/href="(?!https?:|#)/.test(u));await M.ficha(el,'nada');A(/No encontramos/.test(el.innerHTML));
const Q={'becas':'educacion','pensiones':'inclusion','trenes':'transportes','DNI':'interior','¿quién se encarga del paro?':'trabajo','impuestos':'hacienda','alquiler':'vivienda','hospital':'sanidad','médico':'sanidad','universidad':'ciencia','luz':'transicion-ecologica','perros':'derechos-sociales','cine':'cultura','embajada':'exteriores','ejército':'defensa','jueces':'presidencia-justicia','toros':'cultura','internet':'transformacion-digital','agricultores':'agricultura','racismo':'igualdad','inflación':'economia','turismo':'industria','ayuntamientos':'politica-territorial','jóvenes':'juventud','carnet de conducir':'interior','seguridad social':'inclusion'};
for(const q in Q){const r=M.buscar(q);if(!r[0]||r[0].id!==Q[q])console.log('BUSCA',q,r.map(x=>x.id))}
const m=D.ministerios[0];m.que_hace='<img src=x onerror=1>';m.web='javascript:alert(1)';m.fuentes=['javascript:1'];await M.ficha(el,m.id);A(!/<img|href="javascript/.test(el.innerHTML));console.log('node OK')})().catch(e=>{console.error(e);process.exit(1)})"""
subprocess.run(['node', '-e', JS, S], check=True)
if '--enlaces' in sys.argv:
    from concurrent.futures import ThreadPoolExecutor
    us = sorted({u for m in d['ministerios'] for u in [m['web'], m['presupuesto']['url'], *m['fuentes']]} | {e['url'] for e in d['evidencia_leyes'].values()} | set(d['presidencia']['fuentes']))
    def f(u): return u, subprocess.run(['curl', '-sL', '-m', '40', '-o', '/dev/null', '-w', '%{http_code}', u], capture_output=True, text=True).stdout
    with ThreadPoolExecutor(4) as ex: r = list(ex.map(f, us))
    print(len(r), 'enlaces;', sum(c == '200' for _, c in r), 'con 200'); [print(c, u) for u, c in r if c != '200']
print('datos OK')
