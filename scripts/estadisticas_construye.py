#!/usr/bin/env python3
"""Construye site/data/estadisticas.json con lo descargado en raw/temas/.

No interpola ni estima: los huecos de la fuente se quedan como huecos. Solo se calculan
tres cosas a partir de dos cifras oficiales: tasas de delitos por habitante, porcentaje de
población extranjera y media de jubilación de ambos sexos (2008-2015), y se dice en `nota`.
"""
import html, json, re, subprocess
from pathlib import Path
import openpyxl
from estadisticas_leyes import LEYES

BASE = Path(__file__).resolve().parent.parent
RAW = BASE / 'raw' / 'temas'
REG = json.loads((RAW / 'registro.json').read_text())
PROV = {}     # id de serie -> periodos que la fuente marca como provisionales
ROTAS = {}    # id de serie -> periodos con ruptura marcada por la fuente


# ---------- lectores ----------
def eurostat(nombre, dec=None, desde=None):
    d = json.loads((RAW / f'eurostat/{nombre}.json').read_text())
    assert all(s == 1 for i, s in zip(d['id'], d['size']) if i != 'time'), nombre
    t = list(d['dimension']['time']['category']['index'])
    est = {t[int(k)]: v for k, v in d.get('status', {}).items()}
    out = []
    for k, v in sorted(d['value'].items(), key=lambda x: int(x[0])):
        if desde and t[int(k)] < desde:
            continue
        out.append([t[int(k)], round(v, dec) if dec is not None else v])
    per = {p for p, _ in out}
    PROV[nombre] = [p for p, e in est.items() if 'p' in e and p in per]
    ROTAS[nombre] = [p for p, e in est.items() if 'b' in e and p in per and p != out[0][0]]
    return out


def ine(nombre, desde=None, filtro=None):
    out = []
    for x in json.loads((RAW / f'ine/{nombre}.json').read_text())['Data']:
        p, y = x['T3_Periodo'], x['Anyo']
        if filtro and p != filtro:
            continue
        per = f'{y}-{p[1:]}' if p[0] == 'M' else f'{y}-{p}' if p[0] == 'T' else str(y)
        if x['Valor'] is not None and not (desde and per < desde):
            out.append([per, x['Valor']])
            if x['T3_TipoDato'] != 'Definitivo':
                PROV.setdefault(nombre, []).append(per)
    return sorted(out)


def hoja(fich, nombre):
    return list(openpyxl.load_workbook(RAW / fich, data_only=True)[nombre].iter_rows(values_only=True))


def fila(filas, etiqueta, cabecera=None):
    """Fila `etiqueta` con sus años. Si hay varias tablas, la que sigue a `cabecera`."""
    anios = None
    for r in filas:
        r = [c for c in r if c is not None]
        nums = [c for c in r if isinstance(c, (int, float)) and 1990 < c < 2100 and c == int(c)]
        if len(nums) > 5 and len(nums) >= len(r) - 1:
            if cabecera is None or r[0] == cabecera:
                anios = [int(c) for c in nums]
            else:
                anios = None
        elif anios and r and str(r[0]).strip() == etiqueta:
            assert len(r) - 1 == len(anios), (etiqueta, len(r), len(anios))
            return [[str(a), v] for a, v in zip(anios, r[1:])]
    raise KeyError(etiqueta)


def interior():
    d = {}
    for l in (RAW / 'interior_hechos_conocidos.csv').read_text(encoding='utf-8-sig').splitlines()[1:]:
        c, tipo, y, v = l.split(';')
        if c == 'TOTAL NACIONAL':
            d.setdefault(tipo, {})[y] = int(v.replace('.', ''))
    return d


POB = dict(ine('poblacion', filtro='1 de enero de'))
POB_ES = dict(ine('poblacion_es', filtro='1 de enero de'))
DEL = interior()


def tasa(tipo, por, dec):
    return [[y, round(v / POB[y] * por, dec)] for y, v in sorted(DEL[tipo].items())]


def pension_media():
    out = []
    for y in range(2008, 2016):
        filas = hoja(f'pensiones/{y}-12.xlsx', openpyxl.load_workbook(RAW / f'pensiones/{y}-12.xlsx').sheetnames[0])
        cab = next(i for i, r in enumerate(filas) if r and 'Jubilación' in [str(c).strip() for c in r if c])
        col = next(j for j, c in enumerate(filas[cab]) if str(c).strip() == 'Jubilación')
        tot = next(r for r in filas[cab:] if r and any(str(c).strip().lower() == 'total sistema' for c in r if c))
        pares = [(tot[col + 2 * i], tot[col + 2 * i + 1]) for i in range(3)]
        pares = [(n, m) for n, m in pares if n and m]
        assert len(pares) >= 2 and sum(n for n, _ in pares) > 4.5e6, (y, pares)
        out.append([str(y), round(sum(n * m for n, m in pares) / sum(n for n, _ in pares), 2)])
    for r in hoja('pensiones/avance_mensual.xlsx', 'P. Media €'):
        r = [c for c in r if c is not None]
        if r and '% de var' in str(r[0]):
            break
        if len(r) == 7 and re.fullmatch(r'20\d\d', str(r[0])):
            out.append([str(r[0]), round(r[2], 2)])
    return out


def espera():
    s = (RAW / 'sanidad_espera.html').read_text(errors='replace')
    filas = [[' '.join(html.unescape(re.sub('<[^>]+>', ' ', c)).split()) for c in re.findall(r'<t[hd].*?</t[hd]>', f, re.S)]
             for f in re.findall(r'<tr.*?</tr>', s, re.S)]
    cab, es = filas[0], filas[1]
    assert cab[0] == 'CC.AA.' and es[0] == 'ES'
    return [[a, float(v.replace(',', '.'))] for a, v in zip(cab[1:], es[1:]) if v]


def asesinadas():
    # 2003-2011: rótulos del gráfico de la pág. 11 del Boletín Estadístico Anual 2024 (es una imagen).
    # 2012-2025: ficha anual actualizada de cada año. El total acumulado oficial sirve de control.
    d = dict(zip(range(2003, 2012), [71, 72, 57, 69, 71, 76, 58, 74, 62]))
    acum = {}
    for y in range(2012, 2027):
        t = subprocess.run(['pdftotext', '-raw', str(RAW / f'igualdad/{y}.pdf'), '-'], capture_output=True, text=True).stdout
        acum[y] = int(re.search(rf'MORTALES 2003 - {y}: ?([\d.]+)', t)[1].replace('.', ''))
        d[y] = max(int(n) for n in re.findall(r'^TOTAL (\d+) 100[.,]0', t, re.M))
    for y in acum:
        assert sum(v for a, v in d.items() if a <= y) == acum[y], (y, acum[y])
    return [[str(y), v] for y, v in sorted(d.items()) if y < 2026], d[2026]


def corrupcion():
    out = []
    for y in range(2016, 2026):
        s = re.sub(r'<(script|style|nav).*?</\1>', '', (RAW / f'corrupcion/{y}.html').read_text(errors='replace'), flags=re.S)
        t = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', s)).split())
        assert re.search(rf'<option selected[^>]*value="{y}"', s), y
        t = t[t.index('PERSONAS Y PROCEDIMENTOS'):t.index('REMITIDOS AL')]
        n = [[int(x.replace('.', '')) for x in m.split()] for m in re.findall(r'(?:Supremo|Nacional|CC\.AA\.|Total)((?: [\d.]+){8})', t)]
        assert len(n) == 4 and all(sum(c[:3]) == c[3] for c in zip(*n)), (y, n)
        out.append([str(y), n[3][7]])
    return out


# Por defecto el dato se dibuja en mitad de su periodo; estos son una foto a principio o a final.
MOMENTO = dict(extranjeros='inicio', dependencia65='inicio', smi='inicio',
               deuda='fin', espera='fin', tramite='fin', pension='fin')


# ---------- definición de temas ----------
def fecha(n):
    return REG[n]['fecha']


def S(id, titulo, explica, unidad, frec, fuente, url, raw, datos, nota='', dec=1, clave=None, **x):
    clave = clave or id
    assert datos == sorted(datos) and len({p for p, _ in datos}) == len(datos), id
    s = dict(id=id, titulo=titulo, explica=explica, unidad=unidad, frecuencia=frec, fuente=fuente, url=url,
             consultado=fecha(raw), nota=nota, decimales=dec, datos=datos)
    prov, rot = PROV.get(clave, []), ROTAS.get(clave, []) + x.pop('rupturas', [])
    prov = [p for p in prov if p in dict(datos)]
    if prov:
        s['provisional'] = prov
        s['nota'] += f" Dato{'s' if len(prov) > 1 else ''} provisional{'es' if len(prov) > 1 else ''}: {', '.join(prov)}."
    if rot:
        s['rupturas'] = sorted(set(rot))
        s['nota'] += f" La línea se corta donde cambió la forma de medir ({', '.join(s['rupturas'])}): compara con cuidado los datos de antes y de después."
    s['nota'] = s['nota'].strip()
    if id in MOMENTO:
        s['momento'] = MOMENTO[id]
    s.update(x)
    return s


def EU(id, titulo, explica, unidad, frec, nota='', dec=1, origen='', red=None, desde=None, **x):
    ds = REG[f'eurostat/{id}.json']['url'].split('/data/')[1].split('?')[0]
    return S(id, titulo, explica, unidad, frec, f"Eurostat{(', con datos de ' + origen).replace('de el ', 'del ') if origen else ''} ({ds})",
             f'https://ec.europa.eu/eurostat/databrowser/view/{ds}/default/table?lang=en',
             f'eurostat/{id}.json', eurostat(id, red, desde), nota, dec, **x)


def INE(id, tabla, op, titulo, explica, unidad, frec, nota='', dec=1, desde=None, **x):
    return S(id, titulo, explica, unidad, frec, f'INE, {op}', f'https://www.ine.es/jaxiT3/Tabla.htm?t={tabla}',
             f'ine/{id}.json', ine(id, desde), nota, dec, **x)


INTERIOR = dict(fuente='Ministerio del Interior, Portal Estadístico de Criminalidad, y población del INE',
                url='https://estadisticasdecriminalidad.ses.mir.es/publico/portalestadistico/seriesAnuales',
                raw='interior_hechos_conocidos.csv', frec='anual')
DENUNCIA = 'Solo cuenta lo que se denuncia o descubre la policía: si la gente denuncia más, la cifra sube aunque no haya más delitos. '
CALC = 'Tasa calculada por esta web: delitos del Ministerio del Interior entre la población del INE a 1 de enero. '
EPA21 = 'No se corrigen los efectos de la época del año: es normal que el dato cambie entre verano e invierno. En 2021 la encuesta se adaptó a una nueva norma europea.'
INFO = DEL['5.5.1.-Estafas informáticas']
TOT = DEL['TOTAL INFRACCIONES PENALES']
mil = lambda n: f'{n:,}'.replace(',', '.')
ASES, ASES26 = asesinadas()
CG = 'https://www.poderjudicial.es/cgpj/es/Temas/Estadistica-Judicial/Estadistica-por-temas/'

TEMAS = [
 ('vivienda', 'Vivienda', 'Cuánto cuesta comprar o alquilar una casa, cuántas se van a construir y a cuánta gente le cuesta pagarla.', [
  INE('ipv', 80270, 'Índice de Precios de Vivienda', 'Precio de las viviendas', 'Cómo cambia el precio de las casas que se venden, nuevas y de segunda mano. No son euros: es un índice en el que la media de 2025 vale 100. Si marca 50, las casas costaban la mitad que en 2025.', 'índice, 2025 = 100', 'trimestral', 'No descuenta la subida general de los precios.'),
  INE('alquiler', 24079, 'Índice de Precios de Consumo', 'Precio de los alquileres', 'Cómo cambia lo que pagan los hogares que viven de alquiler. Es un índice en el que la media de 2025 vale 100.', 'índice, 2025 = 100', 'mensual', 'Incluye los contratos antiguos y los nuevos, por eso se mueve más despacio que los precios de los anuncios. No descuenta la subida general de los precios.'),
  EU('visados', 'Viviendas con permiso para construirse', 'Cuántas viviendas recibieron autorización ese año. Es una pista de las que se construirán después.', 'miles de viviendas', 'anual', 'No todas las viviendas autorizadas llegan a construirse.'),
  EU('sobrecarga', 'Personas que gastan demasiado en la vivienda', 'Porcentaje de personas en hogares que dedican más del 40 % de sus ingresos a pagar la vivienda.', '% de la población', 'anual', 'Los ingresos son los del año anterior a la encuesta.', origen='la Encuesta de Condiciones de Vida del INE'),
 ]),
 ('seguridad', 'Seguridad y delincuencia', 'Cuántos delitos registra la policía por cada habitante. Ojo: depende de lo que se denuncia.', [
  S('delitos', 'Delitos registrados', 'Todos los delitos que conocen los cuerpos de policía en un año, por cada 1.000 habitantes.', 'por 1.000 habitantes', datos=tasa('TOTAL INFRACCIONES PENALES', 1000, 1),
    nota=DENUNCIA + f"Incluye las estafas por internet, que pasaron de {mil(INFO['2010'])} en 2010 a {mil(INFO['2025'])} en 2025 (de un total de {mil(TOT['2025'])} delitos). " + CALC + 'En 2015 se añadieron las estafas informáticas de Cataluña y el País Vasco, y en 2020 algunos robos de Cataluña que antes faltaban.', rupturas=['2015', '2020'], **INTERIOR),
  S('homicidios', 'Homicidios y asesinatos', 'Muertes causadas a propósito por otra persona, por cada 100.000 habitantes.', 'por 100.000 habitantes', datos=tasa('1.1.1.-Homicidios dolosos/asesinatos consumados', 1e5, 2), nota='Son pocos casos al año, así que pequeñas variaciones pueden parecer grandes. No incluye los intentos. ' + CALC, dec=2, **INTERIOR),
  S('robos', 'Robos en viviendas', 'Robos en casas forzando la entrada, por cada 100.000 habitantes.', 'por 100.000 habitantes', datos=tasa('5.2.2.-Robos con fuerza en viviendas', 1e5, 1), nota=DENUNCIA + 'No incluye los robos con violencia dentro de la casa. ' + CALC, **INTERIOR),
  S('sexuales', 'Delitos sexuales', 'Delitos contra la libertad sexual registrados, por cada 100.000 habitantes.', 'por 100.000 habitantes', datos=tasa('3. LIBERTAD SEXUAL', 1e5, 1), nota=DENUNCIA + 'Muchos de estos delitos no se denuncian, y eso cambia con los años. En octubre de 2022 y abril de 2023 cambió la ley que los define. ' + CALC, **INTERIOR),
 ]),
 ('empleo', 'Empleo y salarios', 'Cuánta gente busca trabajo y no lo encuentra, qué contratos hay y cuánto se cobra.', [
  INE('paro', 65219, 'Encuesta de Población Activa', 'Tasa de paro', 'De cada 100 personas que trabajan o buscan trabajo, cuántas no lo encuentran.', '% de la población activa', 'trimestral', EPA21, dec=2),
  INE('temporal', 65328, 'Encuesta de Población Activa', 'Contratos temporales', 'De cada 100 personas asalariadas, cuántas tienen un contrato con fecha de fin.', '% de asalariados', 'trimestral', EPA21 + ' Los fijos discontinuos cuentan como indefinidos.'),
  INE('salario', 28191, 'Encuesta Anual de Estructura Salarial', 'Salario de en medio (mediana)', 'Si ponemos en fila a todos los asalariados según lo que cobran, es el sueldo del que queda justo en el centro. La mitad cobra más y la mitad, menos.', 'euros brutos al año', 'anual', 'No descuenta la subida de los precios. No incluye el trabajo doméstico ni la agricultura, la ganadería y la pesca.', dec=0),
  EU('smi', 'Salario mínimo', 'Lo mínimo que se puede pagar por un mes de trabajo a jornada completa, repartido en 12 pagas.', 'euros brutos al mes (12 pagas)', 'semestral', 'En España se suele decir en 14 pagas: 1.425 euros en 12 pagas son unos 1.221 en 14. No descuenta la subida de los precios.', dec=0),
 ]),
 ('economia', 'Economía y precios', 'Cuánto suben los precios, si la economía crece y cuánta gente vive con pocos ingresos.', [
  INE('ipc', 76134, 'Índice de Precios de Consumo', 'Subida de los precios (IPC)', 'Cuánto cuesta más, o menos, la compra de una familia media que un año antes. Si marca 3 %, lo que costaba 100 euros cuesta ahora 103.', '% respecto a un año antes', 'mensual', 'Aunque el porcentaje baje, los precios siguen subiendo mientras esté por encima de cero. La serie empieza en 1962; aquí se muestra desde 1995 para que coincida con los demás gráficos de este tema.', desde='1995-01'),
  EU('pib_crece', 'Crecimiento de la economía (PIB)', 'Cuánto creció o bajó en un año el valor de todo lo que se produce en España, sin contar la subida de los precios.', '% respecto al año anterior', 'anual', origen='el INE'),
  EU('pib_hab', 'PIB por habitante', 'El valor de lo que produce el país repartido entre todos sus habitantes, sin contar la subida de los precios.', 'euros de 2020 por persona', 'anual', 'Es una media: no dice cómo se reparte el dinero.', dec=0, origen='el INE'),
  EU('pobreza', 'Personas en riesgo de pobreza', 'Porcentaje de personas con ingresos por debajo del 60 % de los ingresos de la persona que está en el medio.', '% de la población', 'anual', 'Los ingresos son los del año anterior a la encuesta. Desde 2004 es la misma encuesta; los datos anteriores no se comparan bien y no se muestran.', desde='2004', origen='la Encuesta de Condiciones de Vida del INE'),
 ]),
 ('impuestos', 'Impuestos y cuentas públicas', 'Cuánto ingresan y gastan todas las administraciones, y cuánto deben. Se compara con el PIB, que es todo lo que produce el país en un año.', [
  EU('deuda', 'Deuda pública', 'Todo el dinero que deben las administraciones, comparado con lo que produce el país en un año.', '% del PIB', 'anual', 'El porcentaje también cambia si crece o baja el PIB, aunque la deuda siga igual.', origen='el Banco de España'),
  EU('saldo', 'Déficit o superávit', 'La diferencia entre lo que ingresan y lo que gastan las administraciones en un año. Por debajo de cero, gastan más de lo que ingresan.', '% del PIB', 'anual'),
  EU('ingresos', 'Impuestos y cotizaciones', 'Lo que se recauda con todos los impuestos y con las cotizaciones a la Seguridad Social.', '% del PIB', 'anual'),
  EU('gasto', 'Gasto público', 'Todo lo que gastan las administraciones: pensiones, sanidad, educación, intereses de la deuda y lo demás.', '% del PIB', 'anual'),
 ]),
 ('pensiones', 'Pensiones', 'Cuánto se cobra de jubilación, cuánto cuesta al país y cuántas personas mayores hay.', [
  S('pension', 'Pensión media de jubilación', 'Lo que cobra de media una persona jubilada con pensión de la Seguridad Social.', 'euros al mes (14 pagas)', 'anual', 'Seguridad Social, Estadísticas de pensiones', 'https://www.seg-social.es/wps/portal/wss/internet/EstadisticasPresupuestosEstudios/Estadisticas/EST23', 'pensiones/avance_mensual.xlsx', pension_media(), 'Dato de diciembre de cada año. No descuenta la subida de los precios. De 2008 a 2015, la media se calcula aquí con los datos oficiales de hombres y mujeres por separado.', dec=0),
  EU('gasto_pensiones', 'Gasto en pensiones', 'Lo que se gasta en todo tipo de pensiones: jubilación, viudedad, incapacidad y otras.', '% del PIB', 'anual', 'El porcentaje sube en 2020 en parte porque el PIB cayó mucho con la pandemia.'),
  EU('dependencia65', 'Personas mayores por cada 100 en edad de trabajar', 'Cuántas personas de 65 años o más hay por cada 100 personas de entre 15 y 64 años.', 'mayores por cada 100', 'anual', 'La fuente no tiene dato de 1961.', origen='el INE'),
  EU('pobreza65', 'Mayores en riesgo de pobreza', 'Porcentaje de personas de 65 años o más con ingresos por debajo del 60 % de los ingresos de la persona que está en el medio.', '% de mayores de 65', 'anual', 'Los ingresos son los del año anterior a la encuesta. No tiene en cuenta si la casa es propia. Los datos anteriores a 2004 son de otra encuesta y no se muestran.', desde='2004', origen='la Encuesta de Condiciones de Vida del INE'),
 ]),
 ('sanidad', 'Sanidad', 'Cuánto se espera para una operación, cuánto se gasta y cuánto vivimos.', [
  S('espera', 'Espera para una operación', 'Días que llevan esperando, de media, las personas apuntadas para una operación no urgente en la sanidad pública.', 'días', 'anual', 'Ministerio de Sanidad, Indicadores Clave del SNS (SISLE)', 'https://inclasns.sanidad.gob.es/accessible/index', 'sanidad_espera.html', espera(), 'Situación a 31 de diciembre. Es la media de España; entre comunidades hay mucha diferencia. En 2018 Andalucía cambió su forma de contar. La fuente no da datos separados de Cataluña hasta 2016.', dec=0, rupturas=['2018']),
  EU('gasto_sanidad', 'Gasto público en sanidad', 'Lo que gastan todas las administraciones en hospitales, centros de salud, medicinas y otros servicios sanitarios.', '% del PIB', 'anual', 'El porcentaje sube en 2020 en parte porque el PIB cayó mucho con la pandemia.'),
  EU('medicos', 'Médicos en activo', 'Cuántos médicos trabajan atendiendo a pacientes por cada 100.000 habitantes, en la sanidad pública y en la privada.', 'por 100.000 habitantes', 'anual', 'La propia Eurostat avisa de que son cifras estimadas a partir de encuestas.', dec=0, desde='1996'),
  EU('esperanza', 'Esperanza de vida', 'Los años que viviría de media un bebé nacido ese año si las condiciones de salud no cambiaran.', 'años', 'anual', 'La bajada de 2020 coincide con la pandemia de covid-19.', origen='el INE', eje_cero=False),
 ]),
 ('educacion', 'Educación', 'Cuántos jóvenes dejan de estudiar pronto, cuántos llegan a estudios superiores y cuánto se gasta.', [
  EU('abandono', 'Abandono escolar temprano', 'De cada 100 jóvenes de 18 a 24 años, cuántos no siguen estudiando y no tienen Bachillerato ni FP de grado medio.', '% de 18 a 24 años', 'anual', origen='la EPA del INE'),
  EU('superior', 'Jóvenes con estudios superiores', 'De cada 100 personas de 25 a 34 años, cuántas tienen un título universitario o de FP de grado superior.', '% de 25 a 34 años', 'anual', origen='la EPA del INE'),
  EU('ninis', 'Jóvenes que ni estudian ni trabajan', 'De cada 100 jóvenes de 15 a 29 años, cuántos no tienen trabajo ni están estudiando.', '% de 15 a 29 años', 'anual', 'Incluye a quienes buscan trabajo y a quienes no pueden trabajar, por ejemplo por enfermedad o por cuidar a otros.', origen='la EPA del INE'),
  EU('gasto_educacion', 'Gasto público en educación', 'Lo que gastan todas las administraciones en colegios, institutos, universidades y becas.', '% del PIB', 'anual', 'Es un porcentaje del PIB: puede bajar aunque se gasten más euros.'),
 ]),
 ('inmigracion', 'Inmigración', 'Cuántas personas extranjeras viven en España, cuántas llegan y cuántas obtienen la nacionalidad.', [
  S('extranjeros', 'Población extranjera', 'De cada 100 personas que viven en España, cuántas no tienen la nacionalidad española.', '% de la población', 'anual', 'INE, Estadística Continua de Población', 'https://www.ine.es/jaxiT3/Tabla.htm?t=77019', 'ine/poblacion.json', [[y, round((POB[y] - POB_ES[y]) / POB[y] * 100, 1)] for y in sorted(POB)], 'Situación a 1 de enero. Quien consigue la nacionalidad española deja de contar. Porcentaje calculado por esta web con las dos cifras del INE.', clave='poblacion'),
  EU('llegadas', 'Llegadas de personas extranjeras', 'Personas de otra nacionalidad que vinieron a vivir a España ese año, con cualquier situación legal.', 'personas', 'anual', 'Cuenta a quien se queda, o piensa quedarse, al menos un año. No descuenta a quienes se van. Falta el dato de 2003.', dec=0, origen='el INE'),
  EU('irregular', 'Personas localizadas sin papeles', 'Personas de fuera de la UE a las que las autoridades encontraron en España sin permiso para estar.', 'personas', 'anual', 'No es el número de personas que entran ni de las que viven sin papeles: depende también de cuántos controles se hacen. Cifras redondeadas.', dec=0, origen='el Ministerio del Interior'),
  EU('nacionalidad', 'Personas que obtienen la nacionalidad', 'Personas residentes en España que consiguieron la nacionalidad española ese año.', 'personas', 'anual', 'Depende también de lo rápido que se resuelven las solicitudes.', dec=0),
 ]),
 ('energia', 'Energía y clima', 'De dónde sale la electricidad, cuánto cuesta y cuántos gases que calientan el planeta emitimos.', [
  EU('renovable', 'Electricidad renovable', 'Qué parte de la electricidad que se consume viene del sol, el viento, el agua y otras fuentes que no se agotan.', '% del consumo eléctrico', 'anual', 'Eurostat suaviza los cambios del agua y del viento para que un año muy lluvioso o seco no engañe.', red=1),
  EU('emisiones', 'Gases de efecto invernadero', 'Los gases que calientan el planeta emitidos en España en un año.', 'millones de toneladas de CO₂ equivalente', 'anual', 'No resta lo que absorben los bosques ni cuenta los vuelos y barcos internacionales.', red=1),
  EU('luz', 'Precio de la electricidad en casa', 'Lo que paga de media un hogar con un consumo normal, con todos los impuestos.', 'euros por kilovatio hora', 'semestral', 'Hogares que gastan entre 2.500 y 5.000 kWh al año. No descuenta la subida general de los precios.', dec=3),
  EU('importada', 'Energía que viene de fuera', 'Qué parte de toda la energía que se usa, incluidos petróleo y gas, hay que comprarla a otros países.', '% de la energía', 'anual', red=1),
 ]),
 ('igualdad', 'Igualdad y violencia de género', 'Diferencias entre mujeres y hombres en el sueldo y la política, y violencia contra las mujeres.', [
  S('asesinadas', 'Mujeres asesinadas por su pareja o expareja', 'Número de mujeres asesinadas cada año por su pareja o expareja.', 'víctimas al año', 'anual', 'Delegación del Gobierno contra la Violencia de Género', 'https://violenciagenero.igualdad.gob.es/violenciaencifras/victimasmortales/fichamujeres/', 'igualdad/2025.pdf', ASES, f'Los casos en investigación pueden cambiar los datos. En 2026 iban {ASES26} hasta el 9 de diciembre; no se dibuja porque el año no ha terminado. De 2003 a 2005 los datos salían de noticias de prensa. Si necesitas ayuda: teléfono 016.', dec=0),
  S('denuncias', 'Denuncias por violencia de género', 'Denuncias que llegan cada año a los juzgados.', 'denuncias', 'anual', 'Consejo General del Poder Judicial', CG + 'Datos-penales--civiles-y-laborales/Violencia-domestica-y-Violencia-de-genero/Datos-sobre-Violencia-sobre-la-mujer-en-la-estadistica-del-CGPJ/', 'cgpj_violencia.xlsx', fila(hoja('cgpj_violencia.xlsx', 'Denuncias, Víctimas y Renuncias'), 'Denuncias Recibidas'), 'Que suban puede significar que hay más violencia, que se denuncia más o las dos cosas.', dec=0),
  EU('brecha', 'Diferencia de salario entre hombres y mujeres', 'Cuánto menos cobran de media las mujeres por cada hora de trabajo. Si marca 10 %, por cada 100 euros de un hombre una mujer cobra 90.', '% por hora trabajada', 'anual', 'Compara todos los trabajos juntos: no significa que por el mismo puesto se cobre distinto. Solo empresas de 10 o más trabajadores y sin la administración pública.', origen='el INE'),
  EU('parlamento', 'Mujeres en el Parlamento', 'De cada 100 escaños de las Cortes Generales, cuántos ocupan mujeres.', '% de los escaños', 'anual'),
 ]),
 ('justicia', 'Justicia y corrupción', 'Cuántos casos llegan a los tribunales, cuántos se acumulan y cuántos son por corrupción.', [
  S('tramite', 'Casos sin resolver', 'Asuntos que seguían pendientes en los juzgados y tribunales al terminar el año.', 'asuntos', 'anual', 'Consejo General del Poder Judicial', CG + 'Actividad-de-los-organos-judiciales/Juzgados-y-Tribunales/Series-estadisticas-de-actividad-de-los-organos/', 'cgpj_asuntos.xlsx', fila(hoja('cgpj_asuntos.xlsx', 'Serie Total'), 'España', 'En trámite'), 'No incluye los tribunales centrales, como el Supremo o la Audiencia Nacional.', dec=0),
  S('litigiosidad', 'Casos nuevos en los tribunales', 'Asuntos que entran en los juzgados en un año por cada 1.000 habitantes.', 'por 1.000 habitantes', 'anual', 'Consejo General del Poder Judicial', CG + 'Actividad-de-los-organos-judiciales/Juzgados-y-Tribunales/Series-estadisticas-de-actividad-de-los-organos/', 'cgpj_litigiosidad.xlsx', [[y, round(v, 1)] for y, v in fila(hoja('cgpj_litigiosidad.xlsx', 'Serie Total'), 'España')], 'Desde finales de 2015 la policía ya no envía a los juzgados muchos atestados sin autor conocido.'),
  S('corrupcion', 'Procesos por corrupción', 'Procedimientos en los que un juez decidió ese año llevar a juicio a personas por delitos de corrupción.', 'procedimientos', 'anual', 'Consejo General del Poder Judicial, Repositorio sobre procesos por corrupción', 'https://www.poderjudicial.es/cgpj/es/Temas/Transparencia/Repositorio-de-datos-sobre-procesos-por-corrupcion/Consulta-de-datos/', 'corrupcion/2025.html', corrupcion(), 'No mide cuánta corrupción hay, sino los casos que avanzan en los tribunales, que suelen ser de hechos de años antes. El repositorio empezó en 2015 y el primer año completo es 2016.', dec=0),
 ]),
]


def leyes(tema, claves):
    out = []
    for l in LEYES[tema]:
        s = (RAW / f"boe/{l['boe']}.xml").read_text(errors='replace')
        vig = re.search(r'<fecha_vigencia>(\d{8})', s)[1]
        if 'efecto' in l:
            assert l['efecto'] in s, l['boe']
        else:
            assert vig == l['fecha'].replace('-', ''), (l['boe'], vig)
        k = l.get('k') or claves.get(l['boe'])
        assert k is None or k in claves.values(), k
        out.append(dict(fecha=l['fecha'], titulo=l['titulo'], que=l['que'], k=k, url=f"https://www.boe.es/buscar/doc.php?id={l['boe']}"))
    return sorted(out, key=lambda x: x['fecha'])


if __name__ == '__main__':
    congreso = json.loads((BASE / 'site/data/congreso.json').read_text())['laws']
    claves = {(l['boe'] or 'sin-' + l['k']): l['k'] for l in congreso}
    temas = [dict(id=i, nombre=n, intro=t, series=s, leyes=leyes(i, claves)) for i, n, t, s in TEMAS]
    (BASE / 'site/data/estadisticas.json').write_text(json.dumps({'temas': temas}, ensure_ascii=False, separators=(',', ':')) + '\n')
    for t in temas:
        print(t['id'], len(t['leyes']), 'leyes,', sum(1 for l in t['leyes'] if l['k']), 'con ficha')
        for s in t['series']:
            print('   ', s['id'], s['datos'][0], s['datos'][-1], len(s['datos']), s.get('rupturas', ''))
