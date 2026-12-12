import json, os, glob, collections, unicodedata, re
R='raw/'; O='site/data/'
def L(n): return json.load(open(R+n+'.json'))
def norm(s): return re.sub(r'[^a-z]','',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode())
geo_m=json.load(open(R+'mun.topo.json')); geo_c=json.load(open(R+'com.topo.json'))
coms={g['properties']['codi_comarca']:{'n':g['properties']['nom_comarca'],'cap':g['properties']['nom_capital_comarca']} for g in geo_c['objects']['com']['geometries']}
cn={norm(v['n']):k for k,v in coms.items()}
def comcode(name):
    k=norm(name)
    if k in cn: return cn[k]
    for kk,v in cn.items():
        if kk in k or k in kk: return v
    return None
munis={}
for g in geo_m['objects']['mun']['geometries']:
    p=g['properties']; munis[p['codi_municipi_6']]={'n':p['nom_municipi'],'c':p['codi_comarca']}
# EMEX
IND={'pop':'f321','h':'f318','d':'f320','sup':'f271','dens':'f262','a0':'f167','a15':'f27','a65':'f28','a85':'f29',
 'estr':'f184','nest':'f73','cat_parla':'f92','cat_tot':'f96','edsup':'f389','atur':'f242','afil':'f377','lloguer':'f407',
 'pensio':'f376','nat':'f330','mort':'f331','creix':'f53','ist':'f385','rfdb':'f7','irpf':'f10','pib':'f3','llog_pct':'f401',
 'hotel':'f216','turismes':'f19','selectiva':'f368','residus':'f366','hab_ini':'f14'}
rev={v:k for k,v in IND.items()}
def num(x):
    try: return float(x)
    except: return None
years={}; comv={}; catv={}
for f in glob.glob(R+'emex/*.json'):
    i=os.path.basename(f)[:6]
    d=json.load(open(f))
    out={}
    def walk(o,yr=None):
        if isinstance(o,dict):
            yr=o.get('r',yr)
            if 'v' in o and o.get('id') in rev:
                k=rev[o['id']]; v=[num(x) for x in o['v'].split(',')]
                if k not in out:
                    out[k]=v[0]; years.setdefault(k,yr)
                    if len(v)>1 and v[1] is not None: comv.setdefault(munis.get(i,{}).get('c'),{}).setdefault(k,v[1])
                    if len(v)>2 and v[2] is not None: catv.setdefault(k,v[2])
            for vv in o.values(): walk(vv,yr)
        elif isinstance(o,list):
            for x in o: walk(x,yr)
    walk(d)
    if i in munis: munis[i]['s']=out
# ajuntaments
for a in L('ajuntaments'):
    i=a['codi_municipi'][:6]
    if i in munis:
        m=munis[i]; m.update({'mayor':a.get('president'),'party':a.get('partitpol'),'web':a.get('web'),'gent':a.get('gentilici'),'addr':a.get('adre_a'),'tel':a.get('telefon'),'prov':a.get('provincia'),'capcom':a.get('capicom')=='S'})
# council
council=collections.defaultdict(list); ccouncil=collections.defaultdict(list)
for r in L('plens'):
    row=[r.get('nom','').title(),r.get('carrec',''),r.get('partit_politic',''),r.get('area',''),(r.get('data_nomenament') or '')[:10],int(r.get('ordre') or 99)]
    if r['tipus_ens']=='Municipis': council[r['codi_10'][:6]].append(row)
    elif r['tipus_ens']=='Comarques':
        c=comcode(re.sub(r"^Consell Comarcal (de l'|del |de la |de les |dels |de )",'',r['nom_ens']))
        if c: ccouncil[c].append(row)
for d in (council,ccouncil):
    for k in d: d[k].sort(key=lambda x:x[5])
hist=collections.defaultdict(list)
for r in L('alcaldes_hist'):
    hist[r['codi_10'][:6]].append([r['nom_alcalde'].title(),r.get('partit_alcalde',''),r.get('legislatura_alcalde',''),(r.get('data_pressa_possessio') or '')[:10]])
for k in hist: hist[k].sort(key=lambda x:x[3])
json.dump({'council':council,'ccouncil':ccouncil,'hist':hist},open(O+'officials.json','w'),ensure_ascii=False,separators=(',',':'))
# budgets
bud={}
by=collections.defaultdict(lambda: collections.defaultdict(list))
for r in L('pressupostos'):
    i=r['codi_ens'][:6]
    if i in munis and r['codi_ens'][6:]!='' and r['nom_complert'].startswith('Ajuntament'):
        by[i][r['any_exercici']].append(r)
for i,yy in by.items():
    y=max(yy); rows=yy[y]
    def part(tp,cl): return [[r['descripcio'],round(float(r['import']))] for r in sorted(rows,key=lambda r:int(r['codi_pantalla'])) if r['tipus_partida']==tp and r['tipus_classif']==cl]
    bud[i]={'y':y,'inc':part('I','E'),'exp':part('D','F'),'expE':part('D','E')}
json.dump(bud,open(O+'budgets.json','w'),ensure_ascii=False,separators=(',',':'))
# elections
EL=[('A20241','Parlament 2024','2024-05-12'),('E20241','Europees 2024','2024-06-09'),('G20231','Congrés 2023','2023-07-23'),('M20231','Municipals 2023','2023-05-28'),('A20211','Parlament 2021','2021-02-14'),('G20192','Congrés nov. 2019','2019-11-10'),('M20191','Municipals 2019','2019-05-26'),('A20171','Parlament 2017','2017-12-21')]
ine5={k[:5]:k for k in munis}
def key(r):
    lv=r['id_nivell_territorial']
    if lv=='CA': return 'cat'
    if lv=='CO': c=comcode(r['territori_nom']); return 'c'+c if c else None
    if lv=='MU':
        c=r['territori_codi'].zfill(5); return 'm'+ine5[c] if c in ine5 else None
part={}
for r in L('participacio'):
    k=key(r)
    if k: part[(r['id_eleccio'],k)]=[int(r['cens_electoral'] or 0),int(r['votants'] or 0),int(r['vots_valids'] or 0),int(r['vots_blancs'] or 0),int(r['vots_nuls'] or 0)]
res=collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(lambda:[0,0])))
pinfo={}
miss=collections.Counter()
for r in L('vots'):
    k=key(r)
    if not k: miss[(r['id_nivell_territorial'],r['territori_nom'])]+=1; continue
    s=r.get('candidatura_sigles') or r.get('candidatura_denominacio','?')
    x=res[r['id_eleccio']][k][s]; x[0]+=int(r['vots'] or 0); x[1]+=int(r.get('escons') or 0)
    pinfo.setdefault((r['id_eleccio'],s),[r.get('candidatura_denominacio',''),r.get('candidatura_color') or ''])
print('unmatched',list(miss.items())[:10])
for eid,name,date in EL:
    out={'id':eid,'name':name,'date':date,'parties':{},'r':{}}
    for k,ps in res[eid].items():
        lst=sorted(([s,v[0],v[1]] for s,v in ps.items()),key=lambda x:-x[1])
        out['r'][k]=[part.get((eid,k)),lst]
        for s,_,_ in lst: out['parties'][s]=pinfo[(eid,s)]
    json.dump(out,open(O+f'el_{eid}.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump({'munis':munis,'coms':coms,'comv':comv,'catv':catv,'years':years,'elections':[{'id':a,'name':b,'date':c} for a,b,c in EL]},open(O+'base.json','w'),ensure_ascii=False,separators=(',',':'))
print('munis',len(munis),'with stats',sum('s' in m for m in munis.values()),'council',len(council),'ccouncil',len(ccouncil),'budgets',len(bud))
