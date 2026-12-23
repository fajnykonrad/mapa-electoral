#!/usr/bin/env python3
"""Descarga los datos oficiales de la sección «Datos» (12 temas) en raw/temas/.

Uso: python3 scripts/estadisticas_descarga.py [--todo]
Sin --todo solo baja los ficheros que faltan. No usa claves ni datos personales.
"""
import datetime, html, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / 'raw' / 'temas'
TODO = '--todo' in sys.argv

EUROSTAT = {  # nombre -> consulta (todas las dimensiones fijadas)
    'sobrecarga': 'ilc_lvho07a?geo=ES&age=TOTAL&sex=T&rskpovth=TOTAL',
    'visados': 'sts_cobp_a?geo=ES&indic_bt=BPRM_DW&cpa2_1=CPA_F41001_X_410014&unit=THS',
    'smi': 'earn_mw_cur?geo=ES&currency=EUR',
    'pib_crece': 'nama_10_gdp?geo=ES&unit=CLV_PCH_PRE&na_item=B1GQ',
    'pib_hab': 'nama_10_pc?geo=ES&unit=CLV20_EUR_HAB&na_item=B1GQ',
    'pobreza': 'ilc_li02?geo=ES&unit=PC&age=TOTAL&sex=T&statinfo=MED_EI&rskpovth=B_60',
    'pobreza65': 'ilc_li02?geo=ES&unit=PC&age=Y_GE65&sex=T&statinfo=MED_EI&rskpovth=B_60',
    'deuda': 'gov_10dd_edpt1?geo=ES&unit=PC_GDP&sector=S13&na_item=GD',
    'saldo': 'gov_10dd_edpt1?geo=ES&unit=PC_GDP&sector=S13&na_item=B9',
    'ingresos': 'gov_10a_taxag?geo=ES&unit=PC_GDP&sector=S13_S212&na_item=D2_D5_D91_D61_M_D995',
    'gasto': 'gov_10a_main?geo=ES&unit=PC_GDP&sector=S13&na_item=TE',
    'gasto_pensiones': 'spr_exp_pens?geo=ES&unit=PC_GDP&spdepb=TOTAL&spdepm=TOTAL',
    'dependencia65': 'demo_pjanind?geo=ES&indic_de=OLDDEP1',
    'esperanza': 'demo_mlexpec?geo=ES&age=Y_LT1&sex=T',
    'gasto_sanidad': 'gov_10a_exp?geo=ES&unit=PC_GDP&sector=S13&na_item=TE&cofog99=GF07',
    'gasto_educacion': 'gov_10a_exp?geo=ES&unit=PC_GDP&sector=S13&na_item=TE&cofog99=GF09',
    'medicos': 'hlth_rs_prs2?geo=ES&med_spec=PHYS&unit=P_HTHAB&wstatus=PRACT',
    'abandono': 'edat_lfse_14?geo=ES&sex=T&wstatus=POP',
    'superior': 'edat_lfse_03?geo=ES&sex=T&age=Y25-34&isced11=ED5-8',
    'ninis': 'edat_lfse_20?geo=ES&sex=T&age=Y15-29&wstatus=NEMP',
    'llegadas': 'migr_imm1ctz?geo=ES&sex=T&age=TOTAL&agedef=REACH&citizen=FOR_STLS',
    'nacionalidad': 'migr_acq?geo=ES&sex=T&age=TOTAL&agedef=REACH&citizen=TOTAL',
    'irregular': 'migr_eipre?geo=ES&reason=TOTAL&apprehen=TOTAL&citizen=TOTAL&age=TOTAL&sex=T',
    'renovable': 'nrg_ind_ren?geo=ES&unit=PC&nrg_bal=REN_ELC',
    'emisiones': 'env_air_gge?geo=ES&unit=MIO_T&airpol=GHG&src_crf=TOTX4_MEMO',
    'luz': 'nrg_pc_204?geo=ES&currency=EUR&tax=I_TAX&nrg_cons=KWH2500-4999',
    'importada': 'nrg_ind_id?geo=ES&siec=TOTAL',
    'brecha': 'earn_gr_gpgr2?geo=ES&nace_r2=B-S_X_O',
    'parlamento': 'sdg_05_50?geo=ES&sex=F&org_inst=PARL_NAT',
}
INE = {  # nombre -> código de serie del INE
    'ipv': 'IPV1209', 'alquiler': 'IPC292307', 'ipc': 'IPC290750', 'paro': 'EPA423474',
    'temporal': 'EPA450652', 'salario': 'EAES738', 'poblacion': 'ECP4961', 'poblacion_es': 'ECP4901',
}
CGPJ = 'https://www.poderjudicial.es/stfls/ESTADISTICA/FICHEROS/'
OTROS = {
    'interior_hechos_conocidos.csv': 'https://estadisticasdecriminalidad.ses.mir.es/sec/jaxiPx/files/_px/es/csv_bdsc/Datos1/l0/01001.csv_bdsc?nocab=1',
    'interior_hechos_conocidos.px': 'https://estadisticasdecriminalidad.ses.mir.es/sec/jaxiPx/files/_px/es/px/Datos1/l0/01001.px?nocab=1',
    'cgpj_asuntos.xlsx': CGPJ + '3002 Series estadisticas/Series Asuntos.xlsx',
    'cgpj_litigiosidad.xlsx': CGPJ + '3002 Series estadisticas/Series Tasa Litigiosidad.xlsx',
    'cgpj_violencia.xlsx': CGPJ + 'JVM/Series anuales Procesos de Violencia de Género - Año 2025.xlsx',
    'igualdad_boletin_2024.pdf': 'https://violenciagenero.igualdad.gob.es/wp-content/uploads/BEA_2024.pdf',
}
FICHAS = 'https://violenciagenero.igualdad.gob.es/violenciaencifras/victimasmortales/fichamujeres/'
SS = 'https://www.seg-social.es'
SS_PENS = '/wps/portal/wss/internet/EstadisticasPresupuestosEstudios/Estadisticas/EST23/'
SS_HIST = {2008: '2576', 2009: '2584', 2010: '2585', 2011: '2586', 2012: '2587', 2013: '2588', 2014: '2772', 2015: '3030'}
CORRUP = ('https://www.poderjudicial.es/cgpj/es/Temas/Transparencia/Repositorio-de-datos-sobre-procesos-por-corrupcion/'
          'ch.Consulta-de-datos.formato1/?anio={}&trimestre=0&tipo=RN')


def baja(url, data=None, intentos=3):
    url = urllib.parse.quote(url, safe=":/?&=%+,;!~*'()#")
    for n in range(intentos):
        try:
            r = urllib.request.Request(url, data=data, headers={'User-Agent': 'Mozilla/5.0 (compatible; estadisticas-script)', 'Accept': '*/*'})
            return urllib.request.urlopen(r, timeout=90).read()
        except Exception as e:
            if n == intentos - 1:
                raise RuntimeError(f'{url}: {e}')
            time.sleep(3)


def guarda(nombre, url, data=None):
    f = RAW / nombre
    if f.exists() and not TODO:
        return f.read_bytes()
    b = baja(url, data)
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_bytes(b)
    REG[nombre] = {'url': url, 'fecha': datetime.date.today().isoformat()}
    print('ok', nombre, len(b))
    return b


def enlaces(b):
    s = b.decode('utf8', 'replace')
    return [(html.unescape(h), ' '.join(html.unescape(re.sub('<[^>]+>', '', t)).split()))
            for h, t in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', s, re.S)]


def pensiones():
    f = RAW / 'pensiones' / 'avance_mensual.xlsx'
    if TODO or not f.exists():
        pag = baja(SS + SS_PENS + 'ee1edbd1-84be-4848-91b1-f2e3e840dffe')
        u = next(h for h, _ in enlaces(pag) if re.search(r'Avance\+mensual\.xlsx', h))
        guarda('pensiones/avance_mensual.xlsx', SS + u)
    for y, i in SS_HIST.items():
        if not TODO and (RAW / 'pensiones' / f'{y}-12.xlsx').exists():
            continue
        base = SS_PENS + '2575/' + i
        a = next(h for h, t in enlaces(baja(SS + base)) if 'en vigor' in t.lower() and i + '/' in h)
        b = next(h for h, t in enlaces(baja(SS + a)) if 'sexo' in t.lower() and i + '/' in h)
        dic = next(h for h, _ in enlaces(baja(SS + b)) if re.search(rf'REG3(12{y}|{y}12)\.xlsx', h))
        guarda(f'pensiones/{y}-12.xlsx', SS + dic)


def listas_espera():
    """Versión accesible (formulario público) de los Indicadores Clave del SNS."""
    s = guarda('sanidad_formulario.html', 'https://inclasns.sanidad.gob.es/accessible/index').decode('utf8')
    val = dict(re.findall(r'id="(year\d+)" value="(\d+)"', s))
    anios = [val[i] for i, l in re.findall(r'<label[^>]*for="(year\d+)"[^>]*>([^<]+)', s) if l.strip().isdigit()]
    guarda('sanidad_espera.html', 'https://inclasns.sanidad.gob.es/accessible/table',
           '&'.join(['indicator=160'] + ['years=' + a for a in anios]).encode())


def boe():
    from estadisticas_leyes import LEYES
    for i in sorted({l['boe'] for t in LEYES.values() for l in t}):
        guarda(f'boe/{i}.xml', f'https://www.boe.es/diario_boe/xml.php?id={i}')


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    reg = RAW / 'registro.json'
    REG = json.loads(reg.read_text()) if reg.exists() else {}
    try:
        for n, q in EUROSTAT.items():
            guarda(f'eurostat/{n}.json', 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/' + q)
        for n, c in INE.items():
            guarda(f'ine/{n}.json', f'https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/{c}?nult=2000&tip=AM')
        for n, u in OTROS.items():
            guarda(n, u)
        fichas = enlaces(guarda('igualdad/indice.html', FICHAS))
        for h, t in fichas:
            m = re.search(r'Ficha estad.*Año (\d{4})', t)
            if m and h.endswith('.pdf'):
                guarda(f'igualdad/{m[1]}.pdf', h)
        for y in range(2016, 2026):
            guarda(f'corrupcion/{y}.html', CORRUP.format(y))
        pensiones()
        listas_espera()
        boe()
    finally:
        reg.write_text(json.dumps(REG, ensure_ascii=False, indent=1, sort_keys=True))
