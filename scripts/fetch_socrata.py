import json, urllib.request, urllib.parse, sys, os
B="https://analisi.transparenciacatalunya.cat/resource/"
OUT=sys.argv[1]
def get(ds, params, name):
    rows=[]; off=0
    while True:
        p=dict(params); p["$limit"]="50000"; p["$offset"]=str(off); p.setdefault("$order",":id")
        url=B+ds+".json?"+urllib.parse.urlencode(p)
        r=json.load(urllib.request.urlopen(url, timeout=300))
        rows+=r; off+=50000
        if len(r)<50000: break
    json.dump(rows, open(os.path.join(OUT,name+".json"),"w"))
    print(name, len(rows), flush=True)
E="('G20261','A20241','E20241','G20231','M20231','A20211','M20191','A20171','G20192')"
lv="('MU','CO','CA')"
get("ntc4-rnwr", {"$select":"id_eleccio,id_nivell_territorial,territori_codi,territori_nom,candidatura_sigles,candidatura_denominacio,candidatura_color,vots,escons","$where":f"id_eleccio in {E} AND id_nivell_territorial in {lv}"}, "vots")
get("irrv-2mfc", {"$select":"id_eleccio,id_nivell_territorial,territori_codi,territori_nom,cens_electoral,votants,abstencio,vots_nuls,vots_blancs,vots_valids,escons","$where":f"id_eleccio in {E} AND id_nivell_territorial in {lv}"}, "participacio")
get("nm3n-3vbj", {}, "plens")
get("2v2p-vu4h", {}, "alcaldes_hist")
get("vevv-8fvw", {}, "ajuntaments")
get("vq27-2ky2", {"$where":"any_eleccio in ('2023','2019')"}, "municipals_regidors")
get("4g9s-gzp6", {"$where":"nivell='1' AND any_exercici in ('2026','2025')"}, "pressupostos")
