"""Genera site/data/ministerios.json. Requiere raw/ministerios/ (ministerios_fetch_boe.py) y raw/leyes/boe/.
Los nombres, cargos y fechas se contrastan con los reales decretos; el script falla si algo no cuadra."""
import json, os, re, html, urllib.request
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
R = B + '/raw/ministerios/'
HOY = '2026-12-23'
boe = lambda i: f'https://www.boe.es/buscar/doc.php?id={i}'
MONCLOA = 'https://www.lamoncloa.gob.es/gobierno/composiciondelgobierno/Paginas/index.aspx'
XV = 'https://www.lamoncloa.gob.es/gobierno/gobiernosporlegislaturas/paginas/xv_legislatura.aspx'
WIKI = 'https://es.wikipedia.org/wiki/Tercer_Gobierno_de_Pedro_S%C3%A1nchez'
IGAE = 'https://www.igae.pap.hacienda.gob.es/sitios/igae/es-ES/Contabilidad/ContabilidadPublica/CPE/EjecucionPresupuestaria/Documents/MENSUAL%2001-26.pdf'
N23, CESE, REEST = 'BOE-A-2023-23543', 'BOE-A-2026-25186', 'BOE-A-2023-23537'

def xml(i):
    for p in (B + f'/raw/leyes/boe/{i}.xml', R + f'boe/{i}.xml'):
        if os.path.exists(p): return open(p, encoding='utf-8').read()
    os.makedirs(R + 'boe', exist_ok=True)
    s = urllib.request.urlopen(f'https://www.boe.es/diario_boe/xml.php?id={i}', timeout=60).read().decode()
    open(R + f'boe/{i}.xml', 'w', encoding='utf-8').write(s); return s
def texto(i):
    s = xml(i); s = s[s.find('<texto>'):]
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()

# id, nombre oficial, corto, titular, partido, nota partido, desde, vice, antes, decreto de nombramiento, decreto de estructura, web, sección IGAE,
D = []
def M(id, nombre, corto, titular, partido, desde, nom, est, web, igae, que, ej, no, org, pal, vice=None, antes=None, pn=None, extra=()):
    D.append(dict(id=id, nombre=nombre, corto=corto, titular=titular, partido=partido, partido_nota=pn, desde=desde, vice=vice, antes=antes,
        que_hace=que, ejemplos=ej, no_hace=no, organismos=[dict(nombre=a, que_es=b) for a, b in org], palabras=pal,
        _nom=nom, _est=est, _igae=igae, web=web, _extra=list(extra)))
I = 'Independiente'
INI = '2023-11-21'

M('economia', 'Ministerio de Economía, Comercio y Empresa', 'Economía', 'Carlos Cuerpo Caballero', I, '2023-12-29', 'BOE-A-2023-26736', 'BOE-A-2024-8194',
  'https://portal.mineco.gob.es/', 'ECONOMÍA, COMERCIO Y EMPRESA',
  'Prepara la política económica general, pone reglas a bancos, seguros y empresas, y ayuda a vender productos españoles en otros países.',
  ['Las reglas sobre seguros y planes de pensiones privados', 'Las estadísticas oficiales, como la subida de los precios (IPC) o el paro que mide la EPA', 'Los préstamos públicos del ICO para empresas y autónomos', 'La ayuda a empresas que quieren vender en el extranjero'],
  'No cobra los impuestos: eso es de Hacienda. Los horarios de las tiendas los regulan sobre todo las comunidades autónomas.',
  [('Instituto Nacional de Estadística (INE)', 'hace las estadísticas oficiales'), ('Instituto de Crédito Oficial (ICO)', 'banco público que presta dinero a empresas'), ('ICEX España Exportación e Inversiones', 'ayuda a las empresas a vender fuera'), ('Comisión Nacional de los Mercados y la Competencia (CNMC)', 'vigila que las empresas compitan con juego limpio; está vinculada al ministerio, pero decide con independencia'), ('Comisión Nacional del Mercado de Valores (CNMV)', 'vigila la bolsa; también decide con independencia')],
  'bancos banco dinero economia ipc precios inflacion empresas comercio tiendas exportar seguros bolsa hipoteca estadisticas ine ico',
  vice='Vicepresidencia primera', pn='No es militante del PSOE, el partido que lo propuso.', extra=['BOE-A-2026-7047'])
M('trabajo', 'Ministerio de Trabajo y Economía Social', 'Trabajo', 'Yolanda Díaz Pérez', 'Sumar', INI, N23, 'BOE-A-2024-10238',
  'https://www.mites.gob.es/', 'TRABAJO Y ECONOMÍA SOCIAL',
  'Propone las reglas del trabajo: contratos, jornada, despidos y seguridad laboral. También se ocupa de la prestación por desempleo.',
  ['El salario mínimo', 'Los tipos de contrato y la jornada de trabajo', 'La prestación por desempleo («el paro»)', 'Las inspecciones a empresas que no cumplen la ley laboral', 'Las normas para prevenir accidentes en el trabajo'],
  'Las pensiones no son de este ministerio, sino del de Inclusión y Seguridad Social. Las oficinas donde te apuntas como demandante de empleo las llevan las comunidades autónomas.',
  [('Servicio Público de Empleo Estatal (SEPE)', 'paga la prestación por desempleo'), ('Inspección de Trabajo y Seguridad Social', 'comprueba que las empresas cumplen las normas laborales'), ('Fondo de Garantía Salarial (FOGASA)', 'paga parte de lo que se debe a los trabajadores si la empresa no puede'), ('Instituto Nacional de Seguridad y Salud en el Trabajo', 'estudia cómo evitar accidentes laborales')],
  'paro desempleo sueldo salario minimo smi contrato despido empleo jornada vacaciones huelga autonomos erte sepe inspeccion trabajador',
  vice='Vicepresidencia segunda', antes='Dirige este ministerio desde enero de 2020.', extra=['BOE-A-2023-23540', 'BOE-A-2020-416'])
M('transicion-ecologica', 'Ministerio para la Transición Ecológica y el Reto Demográfico', 'Medio ambiente y energía', 'Sara Aagesen Muñoz', I, '2024-11-25', 'BOE-A-2024-24521', 'BOE-A-2024-10239',
  'https://www.miteco.gob.es/', 'TRANSICIÓN ECOLÓGICA Y RETO DEMOGR.',
  'Se ocupa de la energía, el agua, la naturaleza y el cambio climático. También busca soluciones para los pueblos que pierden habitantes.',
  ['Las reglas del mercado de la luz y del gas', 'Los grandes ríos y las sequías', 'La protección de las costas y las playas', 'La predicción oficial del tiempo', 'Las medidas contra la despoblación'],
  'El agua del grifo y la recogida de basura son cosa de los ayuntamientos. Muchos espacios naturales los gestionan las comunidades autónomas.',
  [('Confederaciones Hidrográficas', 'gestionan los ríos que pasan por varias comunidades'), ('Agencia Estatal de Meteorología (AEMET)', 'predice el tiempo y avisa de fenómenos peligrosos'), ('Instituto para la Diversificación y Ahorro de la Energía (IDAE)', 'impulsa el ahorro de energía y las renovables'), ('Organismo Autónomo Parques Nacionales', 'trabaja para conservar los parques nacionales')],
  'luz electricidad gas energia factura agua rio sequia playa costa clima tiempo meteorologia nuclear renovables placas solares bosque lobo animales salvajes contaminacion pueblos despoblacion medio ambiente',
  vice='Vicepresidencia tercera', pn='No es militante del PSOE, el partido que la propuso.', extra=['BOE-A-2024-24520'])
M('exteriores', 'Ministerio de Asuntos Exteriores, Unión Europea y Cooperación', 'Asuntos Exteriores', 'José Manuel Albares Bueno', 'PSOE', INI, N23, 'BOE-A-2024-24852',
  'https://www.exteriores.gob.es/', 'ASUNTOS EXT., U. E. Y COOPERACIÓN',
  'Lleva las relaciones de España con otros países y con la Unión Europea, y ayuda a los españoles que están en el extranjero.',
  ['Las embajadas y los consulados', 'La ayuda si tienes una emergencia en otro país', 'Las recomendaciones antes de viajar', 'La ayuda a países con guerras, hambre o desastres'],
  'El pasaporte en España lo hace la Policía Nacional, que depende de Interior.',
  [('Agencia Española de Cooperación Internacional para el Desarrollo (AECID)', 'gestiona la ayuda a otros países'), ('Instituto Cervantes', 'enseña español y difunde la cultura en el mundo')],
  'embajada consulado viaje viajar extranjero europa union europea paises guerra gaza ucrania cooperacion visado diplomacia',
  antes='Dirige este ministerio desde julio de 2021.', extra=['BOE-A-2021-11531'])
M('presidencia-justicia', 'Ministerio de la Presidencia, Justicia y Relaciones con las Cortes', 'Presidencia y Justicia', 'Félix Bolaños García', 'PSOE', INI, N23, 'BOE-A-2024-3790',
  'https://www.mpr.gob.es/', 'PRESIDENCIA, JUSTICIA Y REL. CORTES',
  'Coordina el trabajo del Gobierno, se encarga de su relación con el Congreso y el Senado, y propone las leyes sobre la justicia.',
  ['El Registro Civil: nacimientos, matrimonios y defunciones', 'Las solicitudes de nacionalidad española', 'Las normas sobre cómo funcionan los juzgados', 'La publicación de las leyes en el BOE'],
  'No decide las sentencias: los jueces son independientes del Gobierno. En muchas comunidades, los medios de los juzgados los pone el gobierno autonómico.',
  [('Agencia Estatal Boletín Oficial del Estado (BOE)', 'publica las leyes; sin publicarse, no se aplican'), ('Centro de Investigaciones Sociológicas (CIS)', 'hace encuestas'), ('Centro de Estudios Jurídicos', 'forma a fiscales y a otro personal de la justicia'), ('Centro de Estudios Políticos y Constitucionales', 'investiga sobre política y Constitución')],
  'juez jueces juzgado justicia juicio nacionalidad registro civil nacimiento boda matrimonio divorcio notario indulto amnistia encuesta cis boe codigo penal fiscal abogado religion',
  antes='Era ministro de la Presidencia desde julio de 2021. En noviembre de 2023 sumó Justicia.', extra=['BOE-A-2021-11536'])
M('defensa', 'Ministerio de Defensa', 'Defensa', 'Margarita Robles Fernández', I, INI, N23, 'BOE-A-2024-3791',
  'https://www.defensa.gob.es/', 'DEFENSA',
  'Dirige las Fuerzas Armadas: el Ejército de Tierra, la Armada y el Ejército del Aire y del Espacio.',
  ['Las misiones militares en otros países', 'La ayuda del Ejército en incendios e inundaciones', 'El acceso y la formación de los militares', 'La compra de material militar'],
  'La Policía Nacional no es militar y depende de Interior. La Guardia Civil depende de los dos ministerios: Interior en la seguridad del día a día y Defensa en lo militar.',
  [('Unidad Militar de Emergencias (UME)', 'unidad militar que ayuda en grandes incendios, inundaciones y otros desastres'), ('Centro Nacional de Inteligencia (CNI)', 'servicio secreto español'), ('Instituto Nacional de Técnica Aeroespacial (INTA)', 'investiga sobre aviones, satélites y defensa')],
  'ejercito militar soldados armada guerra armas ume cni otan misiones espias',
  antes='Dirige este ministerio desde junio de 2018.', pn='Independiente. Fue elegida diputada en 2023 en las listas del PSOE.', extra=['BOE-A-2018-7577'])
M('hacienda', 'Ministerio de Hacienda', 'Hacienda', 'Arcadi España García', 'PSOE', '2026-03-27', 'BOE-A-2026-7048', 'BOE-A-2024-3792',
  'https://www.hacienda.gob.es/', 'HACIENDA',
  'Prepara los presupuestos del Estado, se encarga de los impuestos estatales y reparte parte del dinero a las comunidades y los ayuntamientos.',
  ['La declaración de la renta (IRPF)', 'El IVA que pagas al comprar', 'El Catastro, el registro de casas y terrenos', 'El dinero que el Estado envía a comunidades y ayuntamientos'],
  'El recibo del IBI lo cobra tu ayuntamiento. El impuesto de sucesiones lo gestionan las comunidades autónomas.',
  [('Agencia Tributaria (AEAT)', 'cobra los impuestos y persigue el fraude'), ('Sociedad Estatal de Participaciones Industriales (SEPI)', 'agrupa empresas y participaciones del Estado'), ('Fábrica Nacional de Moneda y Timbre', 'fabrica monedas, sellos y documentos como el DNI')],
  'impuestos impuesto renta irpf iva declaracion presupuestos catastro dinero publico aduanas tabaco tasas financiacion autonomica fraude', extra=[])
M('interior', 'Ministerio del Interior', 'Interior', 'Fernando Grande-Marlaska Gómez', I, INI, N23, 'BOE-A-2024-3793',
  'https://www.interior.gob.es/', 'INTERIOR',
  'Se encarga de la seguridad de las personas. Dirige la Policía Nacional y la Guardia Civil, y se ocupa del tráfico y de las cárceles.',
  ['El DNI y el pasaporte', 'El carné de conducir y las normas de tráfico', 'Las cárceles', 'La organización de las elecciones generales', 'Las peticiones de asilo'],
  'La policía local depende de tu ayuntamiento. Cataluña y el País Vasco tienen policía propia y gestionan sus cárceles.',
  [('Policía Nacional', 'cuerpo de seguridad en ciudades; hace el DNI y el pasaporte'), ('Guardia Civil', 'cuerpo de seguridad en zonas rurales, costas y carreteras'), ('Dirección General de Tráfico (DGT)', 'carnés, multas y seguridad en carretera'), ('Instituciones Penitenciarias', 'dirige las cárceles, salvo en Cataluña y el País Vasco'), ('Dirección General de Protección Civil y Emergencias', 'coordina la respuesta ante grandes emergencias')],
  'policia guardia civil dni pasaporte carne carnet conducir trafico multa coche dgt carcel prision elecciones votar asilo refugiados seguridad robo delito denuncia crimen fronteras emergencias',
  antes='Dirige este ministerio desde junio de 2018.', pn='Independiente. Fue elegido diputado en 2023 en las listas del PSOE.', extra=['BOE-A-2018-7577'])
M('transportes', 'Ministerio de Transportes y Movilidad Sostenible', 'Transportes', None, None, None, None, 'BOE-A-2024-4865',
  'https://www.transportes.gob.es/', 'TRANSPORTES Y MOVILIDAD SOSTENIBLE',
  'Se encarga de las carreteras del Estado, los trenes, los aeropuertos y los puertos de interés general.',
  ['Los trenes de Renfe y las vías', 'Las autovías y carreteras del Estado', 'Los abonos y las ayudas para el transporte público', 'La seguridad de los aviones', 'El servicio postal'],
  'El metro y los autobuses de tu ciudad dependen del ayuntamiento o de la comunidad autónoma. Muchas carreteras son autonómicas, provinciales o municipales.',
  [('Renfe-Operadora', 'hace circular trenes públicos'), ('Adif y Adif Alta Velocidad', 'construyen y mantienen vías y estaciones'), ('Puertos del Estado', 'coordina los puertos de interés general'), ('Agencia Estatal de Seguridad Aérea (AESA)', 'vigila la seguridad de los vuelos'), ('Centro Nacional de Información Geográfica', 'distribuye los mapas oficiales')],
  'tren trenes renfe adif cercanias ave autobus carretera autovia autopista peaje avion aeropuerto barco puerto correos abono transporte vuelos mapas metro',
  extra=['BOE-A-2026-23171', 'BOE-A-2026-23172'])
D[-1]['situacion'] = 'Cargo vacante. Óscar Puente Santiago dejó de ser ministro el 4 de noviembre de 2026. Desde entonces, el vicepresidente primero, Carlos Cuerpo Caballero, se encarga de los asuntos ordinarios de este ministerio.'
M('educacion', 'Ministerio de Educación, Formación Profesional y Deportes', 'Educación', 'Milagros Tolón Jaime', 'PSOE', '2025-12-22', 'BOE-A-2025-26353', 'BOE-A-2024-5482',
  'https://www.educacionfpydeportes.gob.es/', 'EDUCACIÓN, F. PROFESIONAL Y DEPORTES',
  'Pone las reglas básicas de la escuela, el instituto y la Formación Profesional en toda España. También se ocupa del deporte.',
  ['Las becas generales para estudiar', 'Lo mínimo que se debe aprender en cada etapa', 'Los títulos de Formación Profesional', 'Los colegios públicos de Ceuta y Melilla', 'Las ayudas al deporte'],
  'Los colegios e institutos, sus profesores y los plazos de matrícula los llevan las comunidades autónomas, menos en Ceuta y Melilla.',
  [('Consejo Superior de Deportes (CSD)', 'dirige la política deportiva del Estado'), ('Consejo Escolar del Estado', 'da su opinión sobre las normas de educación; participan familias, alumnado y docentes')],
  'colegio escuela instituto profesor profesores becas beca fp formacion profesional eso bachillerato alumnos deporte deportes futbol estudiar', extra=[])
M('industria', 'Ministerio de Industria y Turismo', 'Industria y Turismo', 'Jordi Hereu Boher', 'PSC-PSOE', INI, N23, 'BOE-A-2024-8193',
  'https://www.mintur.gob.es/', 'INDUSTRIA Y TURISMO',
  'Apoya a las fábricas y a las pequeñas y medianas empresas, y da a conocer España como destino turístico.',
  ['Las ayudas para modernizar fábricas', 'El registro de marcas e inventos', 'Las normas de seguridad industrial', 'La promoción de España en otros países'],
  'Las licencias y las normas de hoteles y pisos turísticos dependen sobre todo de las comunidades autónomas y los ayuntamientos.',
  [('Oficina Española de Patentes y Marcas (OEPM)', 'registra inventos y marcas'), ('Turespaña', 'promociona España en el extranjero'), ('Paradores de Turismo', 'red pública de hoteles'), ('Escuela de Organización Industrial (EOI)', 'forma en gestión de empresas')],
  'fabrica fabricas industria turismo turistas hotel paradores patente marca invento pymes coches electricos', pn='El PSC es el partido de los socialistas catalanes, unido al PSOE.')
M('agricultura', 'Ministerio de Agricultura, Pesca y Alimentación', 'Agricultura y Pesca', 'Luis Planas Puchades', 'PSOE', INI, N23, 'BOE-A-2024-15212',
  'https://www.mapa.gob.es/', 'AGRICULTURA, PESCA Y ALIMENTACIÓN',
  'Se ocupa del campo, la ganadería, la pesca y los alimentos. Defiende los intereses de España en estos temas en la Unión Europea.',
  ['Las ayudas europeas a agricultores y ganaderos (la PAC)', 'Los seguros del campo ante sequías o granizo', 'Las normas de pesca en el mar', 'Las normas para que se pague un precio justo al agricultor'],
  'Las comunidades autónomas tramitan y pagan muchas de las ayudas al campo, y vigilan la sanidad de los animales en su territorio.',
  [('Fondo Español de Garantía Agraria (FEGA)', 'coordina las ayudas europeas al campo'), ('Agencia de Información y Control Alimentarios (AICA)', 'vigila los contratos entre agricultores, industrias y supermercados'), ('Entidad Estatal de Seguros Agrarios (ENESA)', 'subvenciona los seguros del campo')],
  'campo agricultor agricultores ganadero ganaderia pesca pescador alimentos comida pac tractor vino aceite seguros agrarios etiquetado',
  antes='Dirige este ministerio desde junio de 2018.', extra=['BOE-A-2018-7577'])
M('politica-territorial', 'Ministerio de Política Territorial y Memoria Democrática', 'Política Territorial', 'Ángel Víctor Torres Pérez', 'PSOE', INI, N23, 'BOE-A-2024-5481',
  'https://mpt.gob.es/index.html', 'POLÍTICA TERRITORIAL Y MEM. DEMOCR.',
  'Lleva la relación del Gobierno con las comunidades autónomas y los ayuntamientos. También se ocupa de recordar y reparar a las víctimas de la Guerra Civil y la dictadura.',
  ['Las reuniones entre el Gobierno y las comunidades', 'Los traspasos de competencias a las comunidades', 'La búsqueda de personas desaparecidas en fosas comunes', 'Las ayudas a municipios tras una catástrofe'],
  'No manda sobre las comunidades ni los ayuntamientos: cada uno decide en los asuntos que le tocan.',
  [('Delegaciones del Gobierno', 'representan al Gobierno en cada comunidad autónoma'), ('Oficina de la Conferencia de Presidentes', 'ayuda a preparar las reuniones entre el presidente del Gobierno y los presidentes autonómicos')],
  'comunidades autonomas ayuntamiento ayuntamientos municipios autonomia competencias memoria historica franco dictadura guerra civil fosas canarias ceuta melilla catastrofe dana volcan')
M('vivienda', 'Ministerio de Vivienda y Agenda Urbana', 'Vivienda', 'Isabel Rodríguez García', 'PSOE', INI, N23, 'BOE-A-2024-3794',
  'https://www.mivau.gob.es/', 'VIVIENDA Y AGENDA URBANA',
  'Propone la política de vivienda del Estado: ayudas para alquilar, rehabilitar o construir, y reglas básicas sobre vivienda y suelo.',
  ['Los planes estatales de ayudas a la vivienda', 'Las ayudas para arreglar edificios', 'La vivienda pública del Estado', 'Las normas de calidad de los edificios'],
  'Las comunidades autónomas tramitan la mayoría de las ayudas y tienen sus propias leyes de vivienda. Las licencias de obra las da tu ayuntamiento.',
  [('CASA 47', 'empresa pública estatal de vivienda'), ('Casa de la Arquitectura', 'difunde la arquitectura')],
  'casa casas piso pisos alquiler alquilar hipoteca vivienda comprar rehabilitar obras suelo urbanismo okupas arquitectura',
  antes='Entre julio de 2021 y noviembre de 2023 fue ministra de Política Territorial.', extra=['BOE-A-2021-11537'])
M('cultura', 'Ministerio de Cultura', 'Cultura', 'Ernest Urtasun Domènech', 'Comuns (Sumar)', INI, N23, 'BOE-A-2024-6087',
  'https://www.cultura.gob.es/', 'CULTURA',
  'Protege el patrimonio histórico y apoya el cine, los libros, la música, el teatro y los museos del Estado.',
  ['Los museos estatales, como el Prado', 'Las ayudas al cine y al teatro', 'Los derechos de autor de músicos y escritores', 'La protección de monumentos y obras de arte'],
  'Muchos museos, bibliotecas y fiestas dependen de las comunidades autónomas o de los ayuntamientos.',
  [('Museo Nacional del Prado', 'museo de pintura clásica'), ('Museo Nacional Centro de Arte Reina Sofía', 'museo de arte moderno y contemporáneo'), ('Biblioteca Nacional de España', 'guarda un ejemplar de lo que se publica en España'), ('Instituto de la Cinematografía y de las Artes Audiovisuales (ICAA)', 'apoya el cine español'), ('Instituto Nacional de las Artes Escénicas y de la Música (INAEM)', 'apoya el teatro, la danza y la música')],
  'cine pelicula musica libro libros museo museos teatro arte monumento biblioteca derechos autor toros tauromaquia patrimonio', pn='Los Comuns son un partido catalán que forma parte de la alianza Sumar.')
M('sanidad', 'Ministerio de Sanidad', 'Sanidad', 'Mónica García Gómez', 'Más Madrid (Sumar)', INI, N23, 'BOE-A-2024-15213',
  'https://www.sanidad.gob.es/', 'SANIDAD',
  'Pone las reglas comunes de la sanidad pública y decide qué medicamentos paga. Coordina a las comunidades autónomas.',
  ['Los servicios médicos a los que tienes derecho en toda España', 'La autorización y el precio de los medicamentos con receta', 'El examen MIR para médicos especialistas', 'La donación y el trasplante de órganos', 'Las normas contra el tabaco y otras drogas'],
  'Tu centro de salud, tu hospital y las listas de espera dependen de tu comunidad autónoma. En Ceuta y Melilla los lleva el Estado.',
  [('Agencia Española de Medicamentos y Productos Sanitarios (AEMPS)', 'comprueba que los medicamentos son seguros'), ('Organización Nacional de Trasplantes (ONT)', 'coordina donaciones y trasplantes'), ('Instituto Nacional de Gestión Sanitaria (INGESA)', 'lleva la sanidad pública de Ceuta y Melilla'), ('Agencia Estatal de Salud Pública', 'vigila y previene riesgos para la salud')],
  'medico medicos hospital salud centro de salud medicina medicamentos medicinas receta farmacia enfermera vacuna tabaco drogas mir trasplante organos salud mental aborto eutanasia pandemia', pn='Más Madrid es un partido madrileño que se presentó con Sumar en 2023.')
M('derechos-sociales', 'Ministerio de Derechos Sociales, Consumo y Agenda 2030', 'Derechos Sociales y Consumo', 'Pablo Bustinduy Amador', 'Sumar', INI, N23, 'BOE-A-2024-3795',
  'https://www.dsca.gob.es/', 'DERECHOS SOC., CONSUMO Y AGENDA 2030',
  'Se ocupa de las personas dependientes o con discapacidad, de las familias y de los derechos de quienes compran. También regula el juego y las apuestas.',
  ['Las normas y parte del dinero de la dependencia', 'Los viajes del Imserso', 'Los derechos de las personas consumidoras', 'Las reglas sobre apuestas en internet', 'La protección de los animales de compañía'],
  'Quien valora la dependencia y ofrece los servicios es tu comunidad autónoma. Los servicios sociales de barrio son del ayuntamiento.',
  [('Instituto de Mayores y Servicios Sociales (Imserso)', 'gestiona programas para mayores y dependencia'), ('Agencia Española de Seguridad Alimentaria y Nutrición (AESAN)', 'vigila que los alimentos sean seguros'), ('Real Patronato sobre Discapacidad', 'impulsa los derechos de las personas con discapacidad'), ('Dirección General de Ordenación del Juego', 'autoriza y vigila el juego estatal y por internet')],
  'dependencia discapacidad mayores ancianos imserso consumo consumidor reclamacion comprar juego apuestas mascotas perros gatos animales familia familias numerosas pobreza residencias')
M('ciencia', 'Ministerio de Ciencia, Innovación y Universidades', 'Ciencia y Universidades', 'Diana Morant Ripoll', 'PSOE', INI, N23, 'BOE-A-2024-9155',
  'https://www.ciencia.gob.es/', 'CIENCIA, INNOVACIÓN Y UNIVERSIDADES',
  'Financia la investigación científica y pone las reglas generales de las universidades.',
  ['Las ayudas a la investigación', 'La validez en España de títulos universitarios extranjeros', 'Las normas comunes de los títulos universitarios', 'La participación de España en proyectos del espacio'],
  'Las comunidades autónomas financian las universidades públicas y fijan el precio de la matrícula dentro de unos límites. Las universidades se organizan por sí mismas.',
  [('Consejo Superior de Investigaciones Científicas (CSIC)', 'mayor centro público de investigación'), ('Instituto de Salud Carlos III', 'investiga sobre salud'), ('Agencia Estatal de Investigación', 'reparte ayudas a proyectos científicos'), ('Centro para el Desarrollo Tecnológico y la Innovación (CDTI)', 'ayuda a empresas que innovan'), ('ANECA', 'evalúa la calidad de títulos y profesorado universitario')],
  'universidad universidades ciencia cientificos investigacion titulo homologar carrera espacio satelite selectividad matricula erasmus',
  antes='Desde julio de 2021 era ministra de Ciencia e Innovación. En noviembre de 2023 sumó Universidades.', extra=['BOE-A-2021-11539'])
M('igualdad', 'Ministerio de Igualdad', 'Igualdad', 'Ana Redondo García', 'PSOE', INI, N23, 'BOE-A-2024-4616',
  'https://www.igualdad.gob.es/', 'IGUALDAD',
  'Trabaja para que mujeres y hombres tengan los mismos derechos, y contra la violencia machista y la discriminación.',
  ['El teléfono 016 contra la violencia de género', 'Las políticas contra la violencia hacia las mujeres', 'Los derechos de las personas LGTBI', 'Las medidas contra el racismo y la discriminación'],
  'Las casas de acogida y buena parte de la atención directa a las víctimas dependen de las comunidades autónomas y los ayuntamientos.',
  [('Instituto de las Mujeres', 'impulsa la igualdad entre mujeres y hombres'), ('Delegación del Gobierno contra la Violencia de Género', 'dirige las políticas contra la violencia de género'), ('Consejo para la Eliminación de la Discriminación Racial o Étnica', 'asesora y ayuda contra el racismo')],
  'mujer mujeres igualdad violencia genero machista maltrato 016 lgtbi gay trans racismo discriminacion feminismo')
M('inclusion', 'Ministerio de Inclusión, Seguridad Social y Migraciones', 'Seguridad Social y Migraciones', 'Elma Saiz Delgado', 'PSOE', INI, N23, 'BOE-A-2024-10237',
  'https://www.inclusion.gob.es/', 'INCLUSIÓN, S.S. Y MIGRACIONES',
  'Se encarga de las pensiones y de otras prestaciones de la Seguridad Social. También prepara la política sobre inmigración.',
  ['Las pensiones de jubilación, viudedad e incapacidad', 'El ingreso mínimo vital', 'La prestación por nacimiento de un hijo', 'Las cotizaciones de trabajadores y empresas', 'Las normas sobre permisos de residencia y trabajo'],
  'La prestación por desempleo no es de este ministerio, sino del de Trabajo. El control de las fronteras es de Interior.',
  [('Instituto Nacional de la Seguridad Social (INSS)', 'reconoce las pensiones y otras prestaciones'), ('Tesorería General de la Seguridad Social', 'cobra las cotizaciones y paga las prestaciones'), ('Instituto Social de la Marina', 'atiende a las personas que trabajan en el mar')],
  'pension pensiones jubilacion jubilarse jubilado viudedad seguridad social baja maternidad paternidad cotizar cotizacion ingreso minimo vital imv inmigracion inmigrantes migrantes extranjeros papeles residencia autonomos',
  extra=['BOE-A-2025-26354'])
D[-1]['otros_cargos'] = 'Portavoz del Gobierno desde el 22 de diciembre de 2025.'
M('transformacion-digital', 'Ministerio para la Transformación Digital y de la Función Pública', 'Digital y Función Pública', 'Óscar López Águeda', 'PSOE', '2024-09-06', 'BOE-A-2024-17932', 'BOE-A-2024-3796',
  'https://digital.gob.es/', 'PARA LA TRANSF. DIGITAL Y LA FUNCIÓN PÚBL.',
  'Se ocupa de internet, las telecomunicaciones y la inteligencia artificial. También de las personas que trabajan para el Estado.',
  ['La llegada de internet rápido a los pueblos', 'Las reglas sobre inteligencia artificial', 'Las oposiciones para trabajar en la Administración del Estado', 'Los trámites por internet con el Estado'],
  'Las oposiciones de docentes, personal sanitario y policía local las convocan, en general, las comunidades autónomas y los ayuntamientos.',
  [('Red.es', 'impulsa la digitalización, por ejemplo con ayudas a empresas'), ('Agencia Española de Supervisión de Inteligencia Artificial (AESIA)', 'vigila el uso de la inteligencia artificial'), ('Instituto Nacional de Administración Pública (INAP)', 'selecciona y forma a personal funcionario'), ('MUFACE', 'cubre la asistencia sanitaria de buena parte del funcionariado del Estado'), ('Agencia Estatal de Administración Digital', 'desarrolla los servicios digitales del Estado')],
  'internet movil telefono fibra inteligencia artificial ia funcionario funcionarios oposiciones muface tramites digital redes sociales television tele lobby')
M('juventud', 'Ministerio de Juventud e Infancia', 'Juventud e Infancia', 'Sira Rego', 'Izquierda Unida (Sumar)', INI, N23, 'BOE-A-2024-3797',
  'https://www.juventudeinfancia.gob.es/', 'JUVENTUD E INFANCIA',
  'Defiende los derechos de niños, niñas, adolescentes y jóvenes, y coordina las políticas que les afectan.',
  ['Las leyes para proteger a la infancia de la violencia', 'La coordinación con las comunidades para acoger a menores migrantes que llegan solos', 'Los programas para jóvenes del Injuve', 'Las normas básicas sobre adopción internacional'],
  'La tutela de los menores sin familia que pueda cuidarlos y los centros de menores son de las comunidades autónomas.',
  [('Instituto de la Juventud (Injuve)', 'ofrece programas e información para jóvenes'), ('Consejo Estatal de Participación de la Infancia y de la Adolescencia', 'recoge la opinión de niños, niñas y adolescentes'), ('Observatorio de la Infancia', 'reúne datos sobre la situación de la infancia')],
  'jovenes juventud ninos ninas menores adolescentes infancia adopcion adoptar menas acogida pantallas injuve', pn='Izquierda Unida se presentó con Sumar en 2023.')

ALIAS = {'Sira Rego': 'Sira Abed Rego', 'Margarita Robles Fernández': 'María Margarita Robles Fernández', 'Ana Redondo García': 'Ana María del Carmen Redondo García'}

# --- comprobaciones con el BOE
cese = texto(CESE); ree = texto('BOE-A-2023-26727') + texto(REEST)
for m in D:
    cuerpo = m['nombre'].replace('Ministerio ', '')
    assert m['nombre'] in ree, m['nombre']
    if not m['titular']: assert cuerpo not in cese; continue
    n = ALIAS.get(m['titular'], m['titular'])
    assert re.search(re.escape(n) + r', como [^.]*Ministr[oa] ' + re.escape(cuerpo) + r'\.', cese), (n, cuerpo)
    t = texto(m['_nom']); assert n in t and cuerpo in t, (n, m['_nom'])
    pub = re.search(r'<fecha_publicacion>(\d{4})(\d\d)(\d\d)', xml(m['_nom'])); assert '-'.join(pub.groups()) == m['desde'], (m['id'], pub.groups())
assert len(re.findall(r'como (?:Vice[^.]*? y )?Ministr[oa]', cese)) == sum(bool(m['titular']) for m in D) == 21 and len(D) == 22

# --- presupuesto
filas = {}
for l in open(R + 'igae_2026-01_p215.txt', encoding='utf-8'):
    p = re.split(r'\s{2,}', l.strip())
    if len(p) > 3 and re.fullmatch(r'[\d.]+', p[1]): filas[p[0]] = int(p[1].replace('.', '')) * 1000
NOTA = 'Dinero previsto al empezar 2026 (crédito inicial), no lo que se ha gastado. Es una prórroga: como no se aprobaron presupuestos nuevos, se alargó el de 2023. Solo cuenta la parte del ministerio en el presupuesto del Estado; sus organismos y la Seguridad Social tienen además cuentas propias.'

# --- leyes
CG = json.load(open(B + '/site/data/congreso.json', encoding='utf-8'))['laws']
SIN = {'rdl-2026-23': 'BOE-A-2026-18828', 'rdl-2026-12': 'BOE-A-2026-11397', 'rdl-2026-10': 'BOE-A-2026-9286', 'rdl-2026-4': 'BOE-A-2026-3084', 'rdl-2025-3': 'BOE-A-2025-6596'}
CLAVES = {'economia': 'Economía, Comercio y Empresa', 'trabajo': 'Trabajo y Economía Social', 'transicion-ecologica': 'Transición Ecológica', 'exteriores': 'Asuntos Exteriores', 'presidencia-justicia': 'Presidencia, Justicia',
 'defensa': r'\bDefensa\b', 'hacienda': r'\bHacienda\b', 'interior': r'\bInterior\b', 'transportes': r'\bTransportes\b', 'educacion': 'Educación, Formación', 'industria': 'Industria y Turismo', 'agricultura': 'Agricultura, Pesca',
 'politica-territorial': 'Política Territorial', 'vivienda': 'Vivienda y Agenda', 'cultura': r'\bCultura\b', 'sanidad': r'\bSanidad\b', 'derechos-sociales': 'Derechos Sociales', 'ciencia': 'Ciencia, Innovación', 'igualdad': r'\bIgualdad\b',
 'inclusion': 'Inclusión, Seguridad', 'transformacion-digital': 'Transformación Digital', 'juventud': 'Juventud e Infancia'}
REF = 'https://www.lamoncloa.gob.es/consejodeministros/referencias/Paginas/'
MANUAL = {
 'bill-proyectodeleydelcineydelaculturaaudiovisual': (['cultura', 'transformacion-digital'], 'El Ministerio de Cultura informó de que el Gobierno la aprobó a propuesta de los ministros de Cultura y de Transformación Digital (11 de junio de 2024).', 'https://www.cultura.gob.es/actualidad/2024/06/240611-ley-cine.html'),
 'bill-proyectodeleyporlaquesecrealaautoridadadministrativaind': (['economia'], 'Aparece en el apartado de Economía, Comercio y Empresa del resumen oficial del Consejo de Ministros (19 de marzo de 2024).', REF + '2024/refc20240319.aspx'),
 'bill-proyectodeleyorganicademedidasenmateriadeeficienciadels': (['presidencia-justicia'], 'Aparece en el apartado de Presidencia y Justicia del resumen oficial del Consejo de Ministros (12 de marzo de 2024).', REF + '2024/rerc20240312.aspx'),
 'bill-proyectodeleydemovilidadsostenible': (['transportes'], 'El Ministerio de Transportes anunció que llevaría este texto al Consejo de Ministros, y su ministro lo presentó.', 'https://www.lamoncloa.gob.es/consejodeministros/resumenes/Paginas/2024/130224-rp-cministros.aspx'),
 'boe-a-2024-21414': (['presidencia-justicia'], 'Aparece en el apartado de Presidencia y Justicia del resumen oficial del Consejo de Ministros (12 de marzo de 2024).', REF + '2024/rerc20240312.aspx'),
 'bill-proyectodeleyorganicadelderechodedefensa': (['presidencia-justicia'], 'El Gobierno la aprobó a propuesta del Ministerio de la Presidencia y Justicia (23 de enero de 2024).', REF + '2024/20240123-referencia-consejo-ministros.aspx'),
 'boe-a-2024-15936': (['igualdad'], 'El Gobierno la aprobó a propuesta de la ministra de Igualdad (5 de diciembre de 2023).', 'https://www.igualdad.gob.es/comunicacion/sala-de-prensa/el-gobierno-aprueba-el-proyecto-de-ley-organica-de-representacion-paritaria-y-presencia-equilibrada-de-mujeres-y-hombres/'),
 'bill-proyectodeleydecreaciondelaoficinaespanoladederechosdea': (['cultura'], 'Aparece en el apartado de Cultura del resumen oficial del Consejo de Ministros (27 de febrero de 2024).', REF + '2024/refc20240227.aspx'),
 'boe-a-2026-16653': (['inclusion'], 'No la propuso el ministerio, pero el texto de la ley le encarga aplicarla.', boe('BOE-A-2026-16653')),
 'boe-a-2025-15651': (['transportes', 'hacienda'], 'No la propusieron estos ministerios, pero una parte del texto les encarga tareas sobre el servicio postal.', boe('BOE-A-2025-15651')),
}
ev, rep = {}, []
for l in CG:
    k = l['k']
    if k in MANUAL: ids, por, url = MANUAL[k]; tipo = 'texto' if por.startswith('No la prop') else 'proponente'
    elif l['kind'] == 'Real decreto-ley':
        i = l['boe'] or SIN[k]; t = texto(i)
        ms = [c.group(1) for c in re.finditer(r'artículo 86 de la Constitución(?: [Ee]spañola)?,? a propuesta (?:conjunta )?(.{5,1800}?),? (?:y )?previa deliberación', t)]
        assert len(ms) == 1, (k, i, len(ms)); c = ms[0]
        num = re.search(r'Real Decreto-ley (\d+/\d+)', l['title']).group(1); assert num in re.search('<titulo>(.*?)</titulo>', xml(i)).group(1), k
        ids = [m for m, r in CLAVES.items() if re.search(r, c)]; assert ids, (k, c)
        # nº de ministerios citados = nº de nombres hallados
        resto = c
        for r in CLAVES.values(): resto = re.sub(r, '#', resto)
        rep.append((k, len(ids), c)); por = 'El propio texto dice que el Gobierno lo aprobó a propuesta de ' + ('este ministerio.' if len(ids) == 1 else f'{len(ids)} ministerios.'); url, tipo = boe(i), 'proponente'
    else: continue
    ev[k] = dict(titulo=l['title'], fecha=l['date'], tipo=tipo, por=por, url=url, ministerios=ids)
json.dump(rep, open(R + 'leyes_clausulas.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
assert set(ev) <= {l['k'] for l in CG} and set(MANUAL) <= set(ev)

out = []
for m in D:
    p = filas[m.pop('_igae')]; nom, est, ex = m.pop('_nom'), m.pop('_est'), m.pop('_extra')
    m['presupuesto'] = dict(importe=p, ejercicio=2026, nota=NOTA, url=IGAE)
    m['leyes'] = [k for k, e in sorted(ev.items(), key=lambda x: x[1]['fecha'], reverse=True) if m['id'] in e['ministerios']]
    m['fuentes'] = list(dict.fromkeys([MONCLOA] + ([boe(nom)] if nom else []) + [boe(x) for x in ex] + [boe(CESE)] + [f'https://www.boe.es/buscar/act.php?id={est}', IGAE] + ([WIKI] if m['partido'] else [])))
    m = {k: v for k, v in m.items() if v is not None or k in ('titular', 'partido', 'desde', 'vice', 'no_hace')}
    out.append(m)
json.dump({'actualizado': HOY,
 'en_funciones': {'desde': '2026-11-30', 'texto': 'El Gobierno está «en funciones»: tras las elecciones generales del 29 de noviembre de 2026, sigue trabajando con poderes limitados hasta que tome posesión uno nuevo. Los nombres de esta página pueden cambiar pronto.', 'fuentes': [boe('BOE-A-2026-25185'), boe(CESE)]},
 'presidencia': {'nombre': 'Presidencia del Gobierno', 'titular': 'Pedro Sánchez Pérez-Castejón', 'partido': 'PSOE', 'desde': '2023-11-17', 'antes': 'Es presidente del Gobierno desde junio de 2018.',
   'que_hace': 'Dirige el Gobierno y coordina a los ministros y las ministras. Los propone él, y el rey los nombra.', 'web': 'https://www.lamoncloa.gob.es/', 'fuentes': [MONCLOA, XV, boe('BOE-A-2023-23302'), boe('BOE-A-2026-25185')]},
 'ministerios': out, 'evidencia_leyes': ev}, open(B + '/site/data/ministerios.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'ministerios;', len(ev), 'leyes;', sum(len(m['leyes']) for m in out), 'enlaces')
for r in rep: print(r[0], r[1])
