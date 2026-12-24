"""Gobiernos y acontecimientos que se señalan en los gráficos de la sección «Datos».

Fechas contrastadas en diciembre de 2026: gobiernos, con la cronología de CIDOB (día en que
el presidente promete el cargo o, en 1977 y en las coaliciones, se forma el Gobierno); acontecimientos, con el artículo enlazado de Wikipedia o
con la fuente que se indica. ambito: 'es' (España) o 'int' (internacional).
"""
W = 'https://es.wikipedia.org/wiki/'

# desde, partido (clave de color), nombre corto, quién gobernaba
GOBIERNOS = [
 ('1939-04-01', 'Dictadura', 'Dictadura', 'dictadura de Franco, sin elecciones libres'),
 ('1975-11-20', 'Transición', 'Transición', 'gobiernos de la Transición, antes de las primeras elecciones libres'),
 ('1977-07-05', 'UCD', 'UCD', 'UCD, con Adolfo Suárez y después Leopoldo Calvo-Sotelo'),
 ('1982-12-02', 'PSOE', 'PSOE', 'PSOE, con Felipe González'),
 ('1996-05-05', 'PP', 'PP', 'PP, con José María Aznar'),
 ('2004-04-17', 'PSOE', 'PSOE', 'PSOE, con José Luis Rodríguez Zapatero'),
 ('2011-12-21', 'PP', 'PP', 'PP, con Mariano Rajoy'),
 ('2018-06-02', 'PSOE', 'PSOE', 'PSOE, con Pedro Sánchez'),
 ('2020-01-13', 'PSOE', 'PSOE', 'PSOE en coalición con Unidas Podemos, con Pedro Sánchez'),
 ('2023-11-21', 'PSOE', 'PSOE', 'PSOE en coalición con Sumar, con Pedro Sánchez'),
]

E = lambda fecha, ambito, titulo, que, url: dict(fecha=fecha, ambito=ambito, titulo=titulo, que=que, url=url if url.startswith('http') else W + url)

EVENTOS = {
 'petroleo': E('1973-10-16', 'int', 'Crisis del petróleo', 'Varios países productores recortaron la venta de petróleo. El precio se disparó y frenó la economía de medio mundo.', 'Crisis_del_petróleo_de_1973'),
 'franco': E('1975-11-20', 'es', 'Muerte de Franco', 'Terminó una dictadura de casi cuarenta años y empezó la Transición a la democracia.', 'Francisco_Franco'),
 'constitucion': E('1978-12-06', 'es', 'Referéndum de la Constitución', 'Los españoles aprobaron en las urnas la Constitución que sigue en vigor.', 'Constitución_española_de_1978'),
 'colza': E('1981-05-01', 'es', 'Intoxicación por aceite de colza', 'Un aceite adulterado enfermó a más de 20.000 personas y causó cientos de muertes.', 'Enfermedad_del_aceite_tóxico_de_colza'),
 'cee': E('1986-01-01', 'es', 'Entrada en la Comunidad Europea', 'España pasó a formar parte de lo que hoy es la Unión Europea.', 'Adhesión_de_España_a_las_Comunidades_Europeas'),
 'toledo': E('1995-04-06', 'es', 'Pacto de Toledo', 'El Congreso acordó unas bases comunes para reformar las pensiones.', 'Pacto_de_Toledo'),
 'kioto': E('1997-12-11', 'int', 'Protocolo de Kioto', 'Los países industrializados se comprometieron a limitar los gases que calientan el planeta.', 'Protocolo_de_Kioto'),
 'bolonia': E('1999-06-19', 'int', 'Declaración de Bolonia', 'Veintinueve países europeos acordaron hacer más parecidos sus títulos universitarios.', 'Proceso_de_Bolonia'),
 'euro': E('2002-01-01', 'int', 'Llegada del euro', 'Los billetes y monedas de euro empezaron a circular en doce países, entre ellos España.', 'Euro'),
 '11m': E('2004-03-11', 'es', 'Atentados del 11-M en Madrid', 'Un ataque yihadista contra cuatro trenes de Cercanías mató a más de 190 personas.', 'Atentados_del_11_de_marzo_de_2004'),
 'malaya': E('2006-03-29', 'es', 'Operación Malaya', 'Empezaron las detenciones por una gran trama de corrupción urbanística en Marbella.', 'Caso_Malaya'),
 'ampliacion': E('2007-01-01', 'int', 'Rumanía y Bulgaria entran en la UE', 'Sus ciudadanos pasaron a ser ciudadanos de la Unión Europea.', 'Ampliación_de_la_Unión_Europea_de_2007'),
 'lehman': E('2008-09-15', 'int', 'Quiebra de Lehman Brothers', 'Cayó un gran banco de Estados Unidos y la crisis financiera se extendió por el mundo. En España coincidió con el fin de la burbuja inmobiliaria.', 'Lehman_Brothers'),
 'gripea': E('2009-06-11', 'int', 'Pandemia de gripe A', 'La Organización Mundial de la Salud declaró una pandemia por un nuevo virus de la gripe.', 'Pandemia_de_gripe_A_(H1N1)_de_2009-2010'),
 'grecia': E('2010-05-02', 'int', 'Rescate de Grecia', 'La eurozona aprobó un gran préstamo para Grecia. Creció la desconfianza hacia la deuda de otros países, entre ellos España.', 'Crisis_de_la_deuda_soberana_en_Grecia'),
 'fukushima': E('2011-03-11', 'int', 'Accidente nuclear de Fukushima', 'Un terremoto y un tsunami causaron un accidente grave en una central japonesa y reabrieron el debate nuclear.', 'Accidente_nuclear_de_Fukushima_I'),
 '15m': E('2011-05-15', 'es', 'Movimiento 15-M', 'Miles de personas llenaron las plazas para protestar por la crisis y pedir otra forma de hacer política.', 'Movimiento_15-M'),
 'eta': E('2011-10-20', 'es', 'ETA anuncia el fin de la violencia', 'La banda terrorista comunicó el cese definitivo de su actividad armada.', 'Anuncio_del_cese_definitivo_de_la_actividad_armada_de_ETA'),
 'rescate': E('2012-06-09', 'es', 'Rescate a la banca española', 'La eurozona aceptó prestar hasta 100.000 millones de euros para sanear bancos y cajas.', 'Rescate_bancario_español'),
 'barcenas': E('2013-01-31', 'es', 'Papeles de Bárcenas', 'Un periódico publicó una supuesta contabilidad oculta del PP.', 'Caso_Bárcenas'),
 'refugiados': E('2015-09-02', 'int', 'Crisis de los refugiados', 'La foto de Alan Kurdi, un niño sirio ahogado en una playa turca, dio la vuelta al mundo mientras cientos de miles de personas llegaban a Europa.', 'Crisis_migratoria_de_2015_en_Europa'),
 'paris': E('2015-12-12', 'int', 'Acuerdo de París', 'Casi todos los países acordaron actuar para frenar el calentamiento del planeta.', 'Acuerdo_de_París'),
 'manada': E('2016-07-07', 'es', 'Caso de La Manada', 'Una violación en grupo en los sanfermines provocó protestas y un gran debate sobre el consentimiento.', 'Caso_de_La_Manada'),
 'barcelona': E('2017-08-17', 'es', 'Atentados de Barcelona y Cambrils', 'Un ataque yihadista empezó con un atropello masivo en Las Ramblas.', 'Atentados_de_Cataluña_de_2017'),
 '1o': E('2017-10-01', 'es', 'Referéndum del 1 de octubre en Cataluña', 'El Gobierno catalán celebró una votación sobre la independencia que el Tribunal Constitucional había suspendido.', 'Referéndum_de_independencia_de_Cataluña_de_2017'),
 'metoo': E('2017-10-15', 'int', 'Movimiento Me Too', 'Mujeres de muchos países empezaron a contar en las redes el acoso y las agresiones sexuales que habían sufrido.', 'Me_Too_(movimiento)'),
 '8m': E('2018-03-08', 'int', 'Huelga feminista del 8 de marzo', 'Hubo paros y manifestaciones por la igualdad en España y en muchos otros países.', 'Paro_Internacional_de_Mujeres_2018'),
 'gurtel': E('2018-05-24', 'es', 'Sentencia del caso Gürtel', 'La Audiencia Nacional condenó a empresarios y cargos por una trama de corrupción vinculada al PP.', 'Caso_Gürtel'),
 'proces': E('2019-10-14', 'es', 'Sentencia del procés', 'El Tribunal Supremo condenó a dirigentes independentistas catalanes por el referéndum de 2017.', 'Juicio_a_los_líderes_del_proceso_independentista_catalán'),
 'ere': E('2019-11-19', 'es', 'Sentencia del caso ERE', 'La Audiencia de Sevilla condenó a antiguos cargos socialistas de la Junta de Andalucía. En 2024 el Tribunal Constitucional anuló parte de esas condenas.', 'Caso_ERE_en_Andalucía'),
 'covid': E('2020-03-14', 'int', 'Pandemia de covid-19', 'El virus se extendió por el mundo. Ese día España declaró el estado de alarma y confinó a la población.', 'Pandemia_de_COVID-19_en_España'),
 'vacuna': E('2020-12-27', 'es', 'Empieza la vacunación contra la covid', 'España puso las primeras vacunas, a la vez que otros países europeos.', 'Vacunación_contra_la_COVID-19_en_España'),
 'ceuta': E('2021-05-17', 'es', 'Entrada masiva en Ceuta', 'Miles de personas cruzaron desde Marruecos en pleno choque diplomático entre los dos países.', 'Incidente_fronterizo_entre_España_y_Marruecos_de_2021'),
 'ucrania': E('2022-02-24', 'int', 'Invasión rusa de Ucrania', 'La guerra encareció la energía y los alimentos, y millones de personas huyeron a otros países de Europa.', 'Guerra_ruso-ucraniana'),
 'bce': E('2022-07-21', 'int', 'Suben los tipos de interés', 'El Banco Central Europeo los subió por primera vez en once años para frenar los precios. Las hipotecas se encarecieron.', 'https://www.ecb.europa.eu/press/pr/date/2022/html/ecb.mp220721~53e5bdd317.es.html'),
 'rubiales': E('2023-08-20', 'es', 'Caso Rubiales', 'El presidente de la Federación de Fútbol besó sin su consentimiento a Jenni Hermoso tras ganar España el Mundial. Fue condenado por agresión sexual.', 'Caso_Rubiales'),
 'koldo': E('2024-02-21', 'es', 'Primeras detenciones del caso Koldo', 'La Guardia Civil detuvo a veinte personas por contratos de mascarillas. El caso alcanzó después a dirigentes del PSOE.', 'Caso_Koldo'),
 'vivienda24': E('2024-10-13', 'es', 'Protesta por la vivienda en Madrid', 'Miles de personas se manifestaron contra el precio de los alquileres. Después hubo marchas en otras ciudades.', 'https://www.elespectador.com/mundo/europa/crisis-de-vivienda-en-madrid-miles-de-personas-marchan-contra-altos-precios-de-alquileres/'),
 'dana': E('2024-10-29', 'es', 'Inundaciones de Valencia', 'Una dana causó más de doscientas muertes y enormes daños, sobre todo en la provincia de Valencia.', 'Inundaciones_de_la_DANA_de_2024_en_España'),
 'apagon': E('2025-04-28', 'es', 'Gran apagón', 'España y Portugal se quedaron sin electricidad durante horas.', 'Apagón_en_la_península_ibérica_de_2025'),
 'iran': E('2026-02-28', 'int', 'Guerra en Irán', 'Estados Unidos e Israel atacaron Irán. El cierre del estrecho de Ormuz encareció el petróleo.', 'Guerra_de_Estados_Unidos_e_Israel_contra_Irán'),
}

TEMAS = {
 'vivienda': 'lehman rescate covid ucrania bce vivienda24',
 'seguridad': 'eta manada barcelona 1o covid rubiales',
 'empleo': 'euro lehman grecia 15m covid ucrania iran',
 'economia': 'euro lehman grecia rescate covid ucrania iran',
 'impuestos': 'euro lehman grecia rescate covid ucrania dana',
 'pensiones': 'petroleo franco cee toledo lehman covid ucrania',
 'sanidad': 'constitucion colza lehman gripea covid vacuna',
 'educacion': 'bolonia euro lehman 15m covid',
 'inmigracion': 'euro 11m ampliacion lehman refugiados covid ceuta ucrania',
 'energia': 'kioto lehman fukushima paris covid ucrania apagon iran',
 'igualdad': 'lehman manada metoo 8m covid rubiales',
 'justicia': 'malaya lehman barcenas 1o gurtel proces ere covid koldo',
}


def eventos(tema):
    return sorted((EVENTOS[k] for k in TEMAS[tema].split()), key=lambda e: e['fecha'])


def gobiernos():
    return [dict(desde=d, partido=p, corto=c, quien=q) for d, p, c, q in GOBIERNOS]
