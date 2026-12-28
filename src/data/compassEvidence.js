// Evidencia específica por dirigente y por cada uno de los 8 ejes de la Brújula.
// Extraída de los 18 cuadernos verificados en NotebookLM (903 fuentes) + registros oficiales/parlamentarios.
// Regla editorial: si no hay postura, voto ni gestión propia documentada en un eje, hasEvidence = false
// para que ese dirigente NUNCA sume una coincidencia falsa en la Brújula.

export const COMPASS_EVIDENCE = {
  'javier-milei': {
    estado: {
      hasEvidence: true,
      stance: 'Redujo ministerios de 18 a 8, recortó 29,7% real el gasto público y dictó 807 normas desregulatorias, incluyendo el DNU 70/2023 y la Ley Bases.',
      quote: 'El ajuste tenía que hacerlo la política.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Eliminó las SIRA y retenciones a 4.400 bienes industriales, bajó aranceles a insumos y creó el RIGI y el RIMI, rechazando el proteccionismo subsidiado.',
      quote: 'Sorprende la defensa encendida de los populistas en favor de la protección de la industria nacional subsidiada.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Sancionó la reforma laboral 2026 y el RIMI, mientras se perdieron 274.000 empleos privados registrados y el salario mínimo cayó 40,8% real.',
      quote: 'Aprobamos la ley de modernización laboral.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Redujo 53,5% real los subsidios energéticos desde 2023, derivando en alzas del 661% en servicios públicos frente a 344% de inflación acumulada.',
      quote: 'Eliminar los subsidios económicos recalibrando la ecuación económica financiera del contrato.',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Impulsó el Plan Nacional de Alfabetización y vouchers, pero el Presupuesto 2026 cayó 47,7% real en Educación frente a 2023 y derogó el piso del 6% del PBI.',
      quote: 'El gasto en educación también aumenta un 8% por encima de la inflación.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Implementó el protocolo antipiquetes (luego anulado judicialmente), el Plan Bandera y leyes antimafia y de reincidencia, con baja del 17% en homicidios.',
      quote: 'Hemos terminado con los piquetes de una vez por todas.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Alineó la política exterior con Estados Unidos y Occidente, ratificó el acuerdo Mercosur-UE, incorporó cazas F-16 y rechazó ingresar a los BRICS.',
      quote: 'Somos un eslabón natural de la cadena de valor estratégica de Occidente.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Cumplió vencimientos y redujo deuda con privados y organismos de 85% a 41% del PBI, aunque la deuda bruta total subió 32% hasta USD 489.634 millones.',
      quote: 'Nosotros bajamos 30.000 millones de dólares la deuda.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Rechazó frontalmente la Agenda 2030 en la ONU y retiró a Argentina de pactos multilaterales globales, aunque promueve plena apertura comercial y financiera con EE. UU.',
      quote: 'La Agenda 2030 es un programa de gobierno supranacional de corte socialista.',
    },
  },

  'cristina-fernandez-de-kirchner': {
    estado: {
      hasEvidence: true,
      stance: 'Estatizó AFJP (2008) e YPF (2012), pero en 2024 planteó revisar la eficiencia estatal y abrir empresas públicas a participación de capital privado.',
      quote: 'No basta con la consigna del "Estado presente" para resolver los problemas del país.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Impulsa un modelo industrialista con valor agregado, exige transferencia tecnológica al RIGI y recibió un plan industrial de 400 páginas del PJ.',
      quote: 'No podemos seguir atados a una economía primarizada.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Alcanzó 53,2% de participación salarial en el PBI (2015) y avaló en 2025 la contrarreforma laboral del PJ: jornada de 42 horas y salario mínimo vital.',
      quote: 'Resulta ineludible discutir seriamente un plan de actualización laboral.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Sostuvo subsidios a servicios públicos como salario indirecto (generando déficit energético) y cuestionó aumentos tarifarios de hasta 1.000%.',
      quote: 'Subsidios a los servicios públicos que eran salarios directos.',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Elevó el gasto educativo consolidado al 6,4% del PBI (Ley 26.075), creó 19 universidades nacionales y propuso jornada completa en barrios vulnerables.',
      quote: 'Tenemos que ir a una escuela de jornada completa en serio.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Creó el Ministerio de Seguridad (2010) con operativos federales y en 2024 propuso inteligencia criminal, policía de proximidad y cámaras con IA.',
      quote: 'Se debe desarrollar más inteligencia para desarmar la criminalidad organizada y policía de proximidad.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Defiende la soberanía en Malvinas ante la ONU, rechaza la tutela del FMI y propuso alianzas estratégicas multipolares para industrializar litio y energía.',
      quote: 'Recuperando para el país una autonomía en materia de diseño y ejecución de políticas públicas.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Bajó la deuda pública del 62,1% al 52,6% del PBI (2007–2015) y exige respetar la Ley 27.612 de Sostenibilidad de la Deuda frente a Milei y el FMI.',
      quote: 'El endeudamiento desmedido en dólares es veneno para nuestra economía bimonetaria.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Impulsa el multilateralismo, la integración con BRICS y acuerdos estratégicos con China, combinando soberanía en Malvinas con adhesión a foros y agendas multilaterales.',
      quote: 'Recuperando para el país una autonomía en materia de diseño y ejecución de políticas públicas.',
    },
  },

  'mauricio-macri': {
    estado: {
      hasEvidence: true,
      stance: 'Impulsó el Compromiso Federal para la Modernización del Estado con expediente electrónico y bajó el déficit primario de 3,8% a 0,4% del PBI en 2019.',
      quote: 'Un Estado plagado de clientelismo, de despilfarro y corrupción.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Eliminó las DJAI, impulsó la apertura comercial y la competitividad exportadora (2015–2019), en un período marcado por caídas del consumo y cierre de PyMEs industriales.',
      quote: '',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Entre 2015 y 2019 el desempleo subió de 5,9% a 8,9%, se perdieron 230.000 empleos privados registrados y el salario real cayó entre 20% y 22%.',
      quote: 'Camuflaron el desempleo con empleo público, nos mintieron.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Redujo subsidios energéticos del 85% al 35%–40% del costo (2016–2019) con subas acumuladas de 1.300%–1.500% en gas y más de 3.400% en luz en AMBA.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Promovió la escolaridad desde los 3 años en 2016, cerró 2019 con 1,1% del PBI nacional en Educación y en 2024 el PRO impulsó declararla servicio esencial.',
      quote: 'Pese a que hubo más recursos, no hubo mejoras en escuelas ni en la seguridad.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Reconstruyó el SNIC y entre 2015 y 2019 los homicidios dolosos bajaron 22,7% en el país (6,6 a 5,1) y 29,4% en Rosario, aunque subieron robos bonaerenses.',
      quote: 'Estimamos en 3.400 homicidios por año, lo que representa un aumento de 40 por ciento.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Articuló el respaldo diplomático de EE. UU., Europa y China ante el FMI en 2018, firmó el principio de acuerdo Mercosur-UE y revirtió la balanza a +USD 16.000M en 2019.',
      quote: 'Sin el apoyo de Estados Unidos, primero, que es el principal accionista.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'La deuda pública bruta subió de 52,6% (2015) a 89,8% del PBI (2019) tras el acuerdo Stand-By con el FMI por USD 57.100 millones (USD 45.000M desembolsados).',
      quote: 'En nuestro gobierno la deuda creció el 26% del PBI, en el gobierno kirchnerista creció el 38% del PBI.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Durante su presidencia (2015–2019) ratificó e integró los 17 ODS de la Agenda 2030 ante la ONU y hoy defiende el multilateralismo y la agenda ambiental frente a Milei.',
      quote: '',
    },
  },

  'axel-kicillof': {
    estado: {
      hasEvidence: true,
      stance: 'Defiende un Estado presente como escudo y red ante el ajuste nacional, aunque en el 3T 2026 logró superávit primario (6,8%) recortando gastos de capital (-34% real).',
      quote: 'Debe actuar como escudo y red ante la ausencia del Estado nacional.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Rechazó el RIGI nacional y promulgó el RPIE bonaerense (Ley 15.510) con créditos productivos del Banco Provincia para PyMEs industriales.',
      quote: 'Están destruyendo producción y trabajo nacional.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Sostiene paritarias estatales y una planta provincial baja (37,6 cargos cada 1.000 habitantes), mientras denuncia el cierre de 9.452 empleadores en PBA (2023–2026).',
      quote: 'Sellamos el acuerdo paritario y salarial con prácticamente todos los trabajadores de la provincia.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Mediante la Ley 15.165 congeló tarifas de luz, gas y peajes por 180 días en 2020 y criticó en 2026 el recorte nacional de subsidios al transporte y zona fría.',
      quote: 'Dejó de subir sin control la tarifa de luz y gas porque fue una decisión del gobierno provincial.',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Destinó $14,47 billones a la DGCyE e inauguró 148 escuelas hasta 2023, pero los salarios docentes cayeron 22,7% real desde 2019 al no compensar el FONID.',
      quote: 'Sin Estado no hay educación.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Creó un fondo municipal de $71.500 millones tras la baja del FOFOFI y redujo los homicidios en PBA a 4,34 en 2024 y 4,2 preliminar en 2025, la menor tasa en 25 años.',
      quote: 'En los seis años de gestión, la Provincia registró niveles de homicidios inferiores a los 25 años anteriores.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Cultiva una agenda provincial directa con China (acuerdos con Sichuan, proyectos energéticos con Huawei y BRICS), respalda el multilateralismo y rechaza el alineamiento con EE. UU.',
      quote: 'No podemos tener una política que responda a intereses que no son los nuestros.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Reestructuró el 98% de los bonos externos bonaerenses en 2021 y cerró litigios en 2025, dejando el stock provincial en USD 12.112 millones (5,0% del PBG).',
      quote: 'Hoy tenemos una deuda insostenible en la provincia y en la Nación; como la dejaron es impagable.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Defiende el multilateralismo, alinea metas verdes y de desarrollo bonaerenses con créditos del BID y la CAF, y promueve vínculos estrechos con China y los BRICS.',
      quote: '',
    },
  },

  'victoria-villarruel': {
    estado: {
      hasEvidence: true,
      stance: 'Desempató la Ley Bases (37 a 36) y facultades delegadas, pero bajo su presidencia el Senado rechazó el DNU 70/2023 (42 a 25) y el DNU 656/2024 de la SIDE.',
      quote: '',
    },
    industria: {
      hasEvidence: false,
      stance: 'No registra definiciones ni propuestas programáticas propias sobre política industrial en las fuentes consultadas.',
      quote: '',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Presidió la media sanción de la reforma laboral (42 a 30) en 2026 y defendió actualizaciones de dietas en el Senado.',
      quote: '',
    },
    tarifas: {
      hasEvidence: false,
      stance: 'No registra declaraciones, votos diferenciados ni propuestas propias sobre tarifas de servicios públicos o subsidios.',
      quote: '',
    },
    educacion: {
      hasEvidence: false,
      stance: 'Sin definiciones programáticas propias en educación o salud; su rol se limitó a presidir las sesiones del Senado.',
      quote: '',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Rechaza reformar la Ley de Seguridad Interior para enviar militares contra narcos en Rosario y advierte que el gasto de Defensa cayó a 0,4% del PBI (SIPRI).',
      quote: 'La función de las Fuerzas Armadas no es combatir a civiles.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Tildó de "colonialista" a Francia en 2024 y objetó en 2026 votar sin estudio suficiente el acuerdo ARTI con Estados Unidos.',
      quote: 'Ningún país colonialista nos va a amedrentar por una canción de cancha.',
    },
    deuda: {
      hasEvidence: false,
      stance: 'No registra definiciones, propuestas ni votos específicos propios sobre deuda pública o financiamiento externo.',
      quote: '',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Enfatiza la soberanía territorial (Malvinas), la defensa nacional y la cautela frente a imposiciones supranacionales o acuerdos externos sin estudio parlamentario.',
      quote: 'Ningún país colonialista nos va a amedrentar por una canción de cancha.',
    },
  },

  'patricia-bullrich': {
    estado: {
      hasEvidence: true,
      stance: 'En la Res. 943/2023 dispuso cobrar operativos en piquetes, pidió a CABA bajar el gasto público y respaldó el recorte del Estado nacional.',
      quote: 'El Estado no va a pagar por el uso de la fuerza de seguridad.',
    },
    industria: {
      hasEvidence: false,
      stance: 'No registra definiciones programáticas ni proyectos propios sobre política industrial o arancelaria en las fuentes.',
      quote: '',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Respaldó la reforma laboral citando la caída del empleo privado formal desde 2010 y relanzó el Servicio Cívico voluntario para jóvenes fuera de escuela y trabajo.',
      quote: 'El empleo privado formal no crece desde hace casi 15 años.',
    },
    tarifas: {
      hasEvidence: false,
      stance: 'No registra propuestas, declaraciones ni medidas propias sobre tarifas de servicios públicos o subsidios en las fuentes.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'En octubre de 2023 rechazó privatizar la educación pública por insostenible y en Seguridad ordenó sancionar a quienes lleven niños en edad escolar a piquetes.',
      quote: 'Se procederá a sancionar a aquellos que lleven niños que deben estar en la escuela.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Implementó el Protocolo Antipiquetes (Res. 943/2023) y el Plan Bandera (1.800 efectivos en Rosario); los homicidios rosarinos cayeron 56% entre 2023 y 2025.',
      quote: 'La ley no se cumple a medias. Se cumple o no se cumple y nosotros la vamos a cumplir.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Rechazó en el Council of the Americas (2023) el ingreso argentino a los BRICS por Rusia e Irán, y promueve alineamiento occidental con EE. UU. sin romper el Mercosur.',
      quote: '',
    },
    deuda: {
      hasEvidence: false,
      stance: 'No registra propuestas ni gestiones propias documentadas sobre renegociación de deuda pública o acuerdos con el FMI.',
      quote: '',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Acompaña el rechazo oficialista a la Agenda 2030 y a los BRICS, priorizando el alineamiento estratégico occidental con EE. UU. e Israel y acuerdos bilaterales.',
      quote: '',
    },
  },

  'guillermo-moreno': {
    estado: {
      hasEvidence: true,
      stance: 'Propone un Estado planificador y comunidad organizada con superávits gemelos (fiscal y comercial) y primacía del Congreso frente a los DNU.',
      quote: 'El peronismo es la comunidad organizada: un gobierno esclavo de un pueblo libre.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Impulsa la reindustrialización urbana, administración del comercio exterior frente a importaciones chinas y sustitución selectiva con mercados de referencia.',
      quote: 'El objetivo central tiene que ser reindustrializar la Argentina.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Defiende un modelo trabajo-céntrico con paritarias libres, meta distributiva 60/40, desocupación menor al 3% y rechazo a la precarización en aplicaciones.',
      quote: 'La sociedad que nosotros tenemos que construir es con trabajo; el trabajo es el ordenador.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Plantea tarifas energéticas y alimentos ordenados por costos primos de producción, criticando aumentos tarifarios sin auditoría de costos empresariales.',
      quote: 'Las tarifas son las que terminan definiendo la rentabilidad empresaria.',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Cuestiona la hegemonía de la escuela austríaca en las facultades, promueve cátedras de economía peronista y su espacio rechaza el veto al financiamiento universitario.',
      quote: 'Vamos a presentar un libro sobre la cátedra de economía peronista.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Propone declarar la emergencia en seguridad con policías provinciales bajo mando presidencial, combatir el narcotráfico en barrios cerrados y reequipar a las FF. AA.',
      quote: 'Hay que declarar la emergencia en seguridad.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Denuncia déficit de cuenta corriente cambiaria (-USD 1.122M en 1T 2026) y plantea una política comercial soberana con balanza comercial superavitaria.',
      quote: 'Gobernamos con balanza comercial favorable; por lo tanto hay equilibrio en el sector externo.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Rechaza el superávit oficial por capitalizar intereses de LECAPs y propone pagar deuda con Ley de Arrendamientos (tope 2%), retenciones núcleo y bono a 25 años.',
      quote: 'El alquiler anual no puede ser más del 2% del valor de la hectárea.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Declara agotado el globalismo liberal, rechaza la Agenda 2030 y critica frontalmente el vínculo comercial con China por destruir el empleo industrial argentino.',
      quote: 'Si sos chinófilo, te olvidás de la industria.',
    },
  },

  'juan-grabois': {
    estado: {
      hasEvidence: true,
      stance: 'Defiende un Estado activo y redistributivo: impulsó la Ley 27.453 de Barrios Populares, defendió el FISU (1.278 obras) y propuso un plan habitacional de USD 24.000M.',
      quote: 'Lograr que toda familia tenga un techo, todo campesino tierra, todo trabajador sus derechos.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Propone convertir a Buenos Aires en polo informático frente a enclaves de IA, impulsar la Ley de Envases y revisar beneficios impositivos a grandes plataformas.',
      quote: 'Para que la IA no nos tenga de enclave como un data center.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Coautor de la Ley 27.345 de Emergencia Social, litiga por el monotributo social e impulsó el Salario Básico Universal para 7,5 millones de trabajadores informales.',
      quote: 'Planteamos la adopción del salario básico universal como una medida para mitigar los daños del acuerdo.',
    },
    tarifas: {
      hasEvidence: false,
      stance: 'No registra definiciones programáticas propias sobre cuadros tarifarios en las fuentes consultadas, más allá de reclamos generales por acceso a gas natural.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Docente de la UBA, encabezó clases públicas universitarias y reclamó una transformación educativa bonaerense contra programas obsoletos.',
      quote: 'Se puede hacer una transformación sideral.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Prometió mano dura contra el narcotráfico y el dinero sucio rumbo a 2027, tras criticar en 2024 el uso de gendarmes en protestas sociales.',
      quote: 'Implacables contra el narcotráfico, contra el crimen organizado y contra el dinero sucio.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Promueve la integración latinoamericana frente a la hegemonía de EE. UU. y defiende lazos comerciales y financieros con China y el sur global.',
      quote: 'En un contexto de integración latinoamericana y justicia social.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Rechazó el acuerdo con el FMI de 2022 (sus tres diputados no lo votaron) y exigió investigar la fuga de capitales y el préstamo de 2018 en el Congreso.',
      quote: 'Al FMI no le van a faltar excusas para enviarnos al default. Es una pistola sobre las sienes de la Argentina.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Adhiere a la agenda ambiental y de derechos globales, promueve la integración latinoamericana y su espacio impulsa acuerdos comerciales y financieros con China.',
      quote: 'En un contexto de integración latinoamericana y justicia social.',
    },
  },

  'myriam-bregman': {
    estado: {
      hasEvidence: true,
      stance: 'Rechazó facultades delegadas en la Ley Bases y el DNU 70/23, impulsó equiparar dietas políticas al salario docente (3609-D-2026) y defendió empresas estatales.',
      quote: 'Le están dando a Milei ese poder de monarca.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Respaldó a 900 obreros de FATE para sostener la producción local, rechazó derogar la Ley 25.542 del libro y propone estatizar la industria energética.',
      quote: 'Esta fábrica tiene que preservar los puestos de trabajo.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Presentó el proyecto 6561-D-2026 para derogar la Ley 27.802 laboral y propone reducir la jornada a 6 horas y 5 días sin rebaja salarial.',
      quote: 'A este gobierno hay que derrotarlo empezando por tirar abajo la nefasta reforma laboral.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Presentó un amparo judicial contra la suba de más de 500% del subte porteño y exige atar las tarifas de servicios públicos al salario mínimo.',
      quote: 'La ley indica que la tarifa se tiene que establecer en base al salario mínimo, vital y móvil.',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Rechazó declarar esencial la educación en la Ley Bases para resguardar el derecho a huelga y exigió blindar el presupuesto universitario y docente.',
      quote: 'Se propone poner a la educación como servicio esencial, pero no como derecho.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Impugnó el protocolo antipiquetes (Res. 943/23, anulado en 2025), rechaza bajar la imputabilidad a 14 años y cuestiona la militarización de la seguridad.',
      quote: 'El derecho a la protesta es el primero de los derechos.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Rechazó reunirse con el embajador de EE. UU. por injerencia, cuestionó el respaldo a Gran Bretaña en Malvinas y pidió romper relaciones con Israel.',
      quote: 'Somos una fuerza política que cuestiona la injerencia económica y política de su país en el nuestro.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Califica de fraudulenta e ilegítima la deuda con el FMI, rechaza los acuerdos de ajuste y exige desconocer su pago para priorizar salarios y salud.',
      quote: 'Por pagarle al FMI una deuda fraudulenta que contrajeron los ahora socios de Milei.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Desde el internacionalismo socialista rechaza la injerencia del FMI y EE. UU., pero adhiere a agendas internacionales de derechos humanos, género y ambiente.',
      quote: '',
    },
  },

  'karina-milei': {
    estado: {
      hasEvidence: true,
      stance: 'Asumió por Decreto 12/2023 tras limitar la norma antinepotismo y elevó 219% el presupuesto de su Secretaría al absorber Cultura, Marca País e Inversiones.',
      quote: '',
    },
    industria: {
      hasEvidence: false,
      stance: 'No registra definiciones, proyectos ni medidas propias sobre política industrial o apertura comercial en las fuentes.',
      quote: '',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Pese al recorte estatal general de La Libertad Avanza, su Secretaría incorporó 269 trabajadores en ocho meses y designó allegados partidarios.',
      quote: '',
    },
    tarifas: {
      hasEvidence: false,
      stance: 'No registra declaraciones, iniciativas ni intervenciones propias en materia de tarifas de servicios públicos o subsidios.',
      quote: '',
    },
    educacion: {
      hasEvidence: false,
      stance: 'Sin definiciones sobre presupuesto universitario ni paritarias; su única intervención registrada fue lanzar en 2025 la agrupación estudiantil secundaria Bases.',
      quote: '',
    },
    seguridad: {
      hasEvidence: false,
      stance: 'No registra declaraciones ni planes propios de seguridad ciudadana; su rol documentado fue la disputa interna por el control político de áreas de Defensa e Inteligencia.',
      quote: '',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Absorbió Marca País y la Agencia de Inversiones desde Cancillería e intervino ante la embajada de Francia en julio de 2024 para desautorizar a Villarruel.',
      quote: 'No representan la posición del Gobierno.',
    },
    deuda: {
      hasEvidence: false,
      stance: 'No registra posturas, declaraciones ni gestiones propias respecto de la deuda pública o acuerdos con el FMI.',
      quote: '',
    },
    soberania: {
      hasEvidence: false,
      stance: 'No registra declaraciones programáticas propias sobre Agenda 2030, globalismo o organismos multilaterales en las fuentes consultadas.',
      quote: '',
    },
  },

  'nicolas-del-cano': {
    estado: {
      hasEvidence: true,
      stance: 'Propone nacionalizar la banca, el comercio exterior y empresas privatizadas bajo control obrero, y que todo funcionario cobre igual que un docente.',
      quote: 'Un legislador no tiene que ser un privilegiado.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Denuncia la falta de dólares para insumos de la industria nacional por fuga de capitales y plantea expropiar grandes mineras y anular el pacto YPF-Chevron.',
      quote: 'La falta de dólares para los insumos de la industria nacional; la sangría de recursos es enorme.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Impulsa reducir la jornada a 6 horas sin rebaja salarial en las 12.000 grandes empresas para crear un millón de empleos; votó contra la reforma laboral 2026.',
      quote: 'Queremos hacer un gran movimiento de lucha histórica similar al que conquistó las 8 horas.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Propone reestatizar luz, gas y agua bajo control de trabajadores y usuarios para frenar tarifazos, y presentó en 2026 el proyecto 3445-D-2026 de emergencia crediticia.',
      quote: 'Este acuerdo no solamente va a traer mayor inflación, sino además los tarifazos.',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Reclama recomposición salarial docente con cláusula gatillo y restitución del FONID; votó a favor del financiamiento universitario y contra el Presupuesto 2027.',
      quote: 'Que a los docentes y al resto de los trabajadores se les reponga lo perdido en sus salarios.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Rechaza el protocolo antipiquetes de Bullrich por inconstitucional y denuncia criminalización de la protesta social.',
      quote: 'Vamos a manifestarnos y a marchar por las calles porque no estamos en estado de sitio. Esto es inconstitucional.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Plantea el monopolio estatal del comercio exterior, rechaza la injerencia del FMI y defendió en 2026 la soberanía sobre Malvinas y la ley de tierras.',
      quote: 'Las Malvinas son argentinas. Y nuestras tierras también.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Propone romper con el FMI y desconocer la deuda externa para financiar salarios y jubilaciones; votó en contra del acuerdo de USD 45.000 millones en 2022.',
      quote: 'Para invertir las prioridades, proponemos romper con el FMI y decirle no al pago de la deuda.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Sostiene una perspectiva internacionalista antiimperialista que rechaza el FMI y el alineamiento con EE. UU., defendiendo agendas globales de derechos y ambiente.',
      quote: '',
    },
  },

  'sergio-massa': {
    estado: {
      hasEvidence: true,
      stance: 'Defiende un Estado presente y articulador: impulsó orden fiscal gradual (2,4% de déficit primario en 2022), lotes en tierras fiscales y un Gobierno de Unidad Nacional.',
      quote: '¿Sabés qué es el GDE? ¿Cómo vas a presidir si no conocés el Estado?',
    },
    industria: {
      hasEvidence: true,
      stance: 'Rechaza la apertura irrestricta para proteger PyMEs; eliminó retenciones a economías regionales en 2023 y propuso alivio impositivo a la producción local.',
      quote: 'Milei propone abrir la economía. No quiero volver a la etapa de la Argentina en que cerraron las PyMEs.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Sancionó la Ley 27.725 que eliminó Ganancias de cuarta categoría, defendió paritarias libres y propuso convertir planes sociales en empleo registrado.',
      quote: 'He propuesto transformar los planes sociales en puestos de trabajo.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Aplicó desde agosto de 2022 la segmentación tarifaria de luz, gas y agua con tope de 400 kWh/mes, ahorrando 0,2 puntos del PBI en subsidios energéticos.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Defiende la universidad pública gratuita; propuso destinar 8% del PBI a educación, abrir 700 jardines maternales, duplicar escuelas técnicas y sumar robótica.',
      quote: '8 puntos del PBI van a estar asignados a la inversión educativa.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Reivindica el COT de Tigre (800 cámaras y baja del 69,8% en robo automotor según CESVI) y propuso replicarlo en 140 ciudades con una agencia federal en Rosario.',
      quote: 'La seguridad no es de jurisdicciones, la seguridad es un derecho a que vos seas dueño de la calle.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Promueve relaciones comerciales pragmáticas con Brasil, China y el Mercosur, renovó el swap chino, reivindicó Malvinas y cobró peaje en la hidrovía.',
      quote: 'No se debe regir por ideologías y caprichos.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Renegoció con el FMI usando yuanes del swap chino y DEGs de Qatar, cuestionó los sobrecargos del Fondo en el G20 e incumplió la meta fiscal 2023 (2,9% vs 1,9%).',
      quote: 'No se utilizará el saldo de adelantos del Tesoro en lo que resta del año.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Promueve un multilateralismo pragmático: renovó el swap con China, integró el G20 y gestionó financiamiento con organismos internacionales (BID, CAF y FMI).',
      quote: 'No se debe regir por ideologías y caprichos.',
    },
  },

  'jorge-macri': {
    estado: {
      hasEvidence: true,
      stance: 'Eliminó más de 20 áreas ministeriales en acuerdo con LLA y sancionó el Presupuesto 2027 porteño de $24,09 billones con equilibrio fiscal y rebajas de ABL y patentes.',
      quote: 'En esta Ciudad se bajan impuestos.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Elevó 25% el tope de exención de Ingresos Brutos para PyMEs industriales porteñas hasta $3.110 millones anuales (90% del sector) y fijó alícuota industrial del 1%.',
      quote: 'En 2027 subimos el tope para que más PyMEs industriales dejen de pagar Ingresos Brutos.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Digitalizó el presentismo docente por huella dactilar, aplicó recortes de contratos y gestiona una brecha de precariedad del 69,3% en villas frente al 19,2% formal.',
      quote: 'Buenos Aires no se hizo grande poniéndole la pata encima a los que trabajan, invierten y producen.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Aplicó ajustes mensuales en subte, colectivos y peajes de IPC más 2% en 2026 (subte a $1.684) y propuso llevar el boleto a $2.104 en 2027 por Decreto 390/26.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Destinó 19,7% del Presupuesto 2027 a Educación e implementó Gemini desde 5° grado bajo Buenos Aires Aprende, con fusión de escuelas y cierre de 50 cursos de adultos.',
      quote: '',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Redujo el delito casi 30% en 2025 con 36.512 detenciones y mínimo de robos en 25 años, aunque las alcaidías porteñas duplican su capacidad de alojamiento.',
      quote: 'La seguridad de los porteños es nuestra prioridad máxima.',
    },
    exterior: {
      hasEvidence: false,
      stance: 'No registra definiciones programáticas propias sobre política exterior nacional en las fuentes consultadas.',
      quote: '',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Acordó con Nación saldar $813.000 millones de deuda de coparticipación 2025 en bonos a 7 meses, manteniendo el reclamo judicial por USD 6.000 millones (2020–2023).',
      quote: 'Después de meses de trabajo conjunto, diálogo permanente con el ministro de Economía, Luis Caputo.',
    },
    soberania: {
      hasEvidence: false,
      stance: 'No registra definiciones programáticas propias sobre Agenda 2030 o arquitectura multilateral global en las fuentes consultadas.',
      quote: '',
    },
  },

  'martin-lousteau': {
    estado: {
      hasEvidence: true,
      stance: 'Excluyó a Aerolíneas, Correo y RTA de privatizaciones en su dictamen propio de Ley Bases y exigió terminar obras públicas con más del 75% de avance.',
      quote: 'El Estado tiene que demostrar que puede bajar impuestos y mejorar la calidad de los bienes y servicios.',
    },
    industria: {
      hasEvidence: true,
      stance: 'En su dictamen de Ley Bases disolvió el RIGI por considerarlo excesivamente generoso para grandes capitales frente a las PyMEs e impulsó proyectos de GNL y minería.',
      quote: 'Mi primera pelea fue para que no intervinieran en el precio de la leche en polvo.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Propuso en su dictamen laboral estandarizar multas, incentivar la formalización de PyMEs y actualizar la ultraactividad de convenios colectivos.',
      quote: '',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'En el Senado (2022) advirtió contra el atraso tarifario por su impacto en el déficit fiscal, proponiendo esquemas sostenibles sin subsidios regresivos.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Votó a favor del financiamiento universitario, presentó el Expediente 1092/24 de emergencia universitaria y propuso actualizar partidas bimestralmente por inflación.',
      quote: '',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Preside desde agosto de 2024 la Bicameral de Inteligencia, votó contra el DNU de fondos reservados de la SIDE y exigió control estatal sobre Nucleoeléctrica.',
      quote: '',
    },
    exterior: {
      hasEvidence: false,
      stance: 'No registra una plataforma propia de política exterior en el archivo consultado, más allá de críticas puntuales a los viajes presidenciales.',
      quote: '',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Votó a favor del acuerdo con el FMI en el Senado (2022) para evitar el default, reclamando reducir déficit fiscal, emisión monetaria y acumular reservas.',
      quote: 'Evitarle mayores dolores al pueblo argentino.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Defiende la cooperación multilateral, los estándares de la OCDE y organismos internacionales, marcando distancia del aislacionismo libertario.',
      quote: '',
    },
  },

  'maximiliano-pullaro': {
    estado: {
      hasEvidence: true,
      stance: 'Impulsó la reforma constitucional santafesina 2025, la Ley 14.283 para bajar el déficit previsional y sostuvo obra pública provincial frente al recorte nacional.',
      quote: 'Cuando el Estado no ejerce su rol, alguien ocupa ese lugar y nunca es para cuidar a la sociedad.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Lanzó el programa Genera (hasta $300 millones para energía productiva) y créditos con el CFI, rechazando cualquier suba de retenciones al campo y la industria.',
      quote: 'No le vamos a permitir a ningún gobierno nacional que venga por más retenciones al campo y a la industria.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Aplicó el plus Asistencia Perfecta a docentes, subió aportes estatales al 21% con la Ley 14.283 y fijó piso salarial policial de $1.350.000 en 2026.',
      quote: 'Nosotros somos gente de trabajo en cada pueblo y en cada ciudad.',
    },
    tarifas: {
      hasEvidence: true,
      stance: 'Ante el corte nacional de $1.500 millones mensuales al transporte, mantuvo $2.000 millones provinciales y advirtió que readecuaría tarifas de forma gradual.',
      quote: 'Nos vamos a arreglar, vamos a readecuar las tarifas y vamos a salir adelante.',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Eliminó la no repitencia secundaria el 11/12/2023, escaló el Plan Raíz de alfabetización a 104.827 alumnos e inauguró 25 edificios escolares en Santa Fe.',
      quote: 'El futuro de Santa Fe está en sus escuelas, con los niños aprendiendo.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Articuló el Plan Bandera, sumó 2.000 policías y 7.000 cámaras, invirtió $119.000 millones en cárceles de alto perfil y bajó homicidios provinciales a 210 en 2025.',
      quote: 'No hay seguridad en la calle si no hay control en las cárceles.',
    },
    exterior: {
      hasEvidence: false,
      stance: 'No registra definiciones programáticas propias sobre política exterior nacional, más allá de misiones comerciales provinciales.',
      quote: '',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Judicializó ante la Corte una deuda previsional nacional de $1,5–$2 billones y en 2026 firmó acuerdos de cobro con ANSES ($120.000M) y el REOR.',
      quote: 'Firmamos un acuerdo para que se reconozca y se empiece a saldar lo que le corresponde a los santafesinos.',
    },
    soberania: {
      hasEvidence: false,
      stance: 'No registra definiciones propias sobre Agenda 2030 o globalismo, enfocándose en misiones exportadoras provinciales.',
      quote: '',
    },
  },

  'martin-llaryora': {
    estado: {
      hasEvidence: true,
      stance: 'Administra Córdoba con Presupuesto 2025 superior a $9 billones, superávit fiscal, $935.398 millones en obra pública y apoyo legislativo inicial a la Ley Bases.',
      quote: 'Es hora de darle instrumentos al gobierno; por más que uno no esté de acuerdo es momento de acompañar.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Impulsó la nueva Ley de Biocombustibles junto a Pullaro y Frigerio, defendió la cadena del maní y reclamó eliminar retenciones y ampliar gasoductos productivos.',
      quote: 'Los biocombustibles industrializan y generan miles de puestos de trabajo, además de mejorar la competitividad.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Atribuye al parate nacional el salto del desempleo en Gran Córdoba al 10,9% y 47,7% de informalidad en 2026, mientras el sindicato estatal alerta por contratos.',
      quote: 'Sigamos defendiendo la producción, porque gobernar es generar trabajo y ustedes son parte de eso.',
    },
    tarifas: {
      hasEvidence: false,
      stance: 'No registra definiciones programáticas propias sobre tarifas nacionales en las fuentes consultadas, más allá de reportes fiscales acordados con Nación.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Asigna 47% de la inversión social provincial a Educación, creó la Red de Educación Superior con 185 institutos en la UPC y reclamó por el FONID y universidades.',
      quote: '',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Destina 21% de la inversión social 2025 a Seguridad y el 98% del impuesto inmobiliario rural ($251.000 millones) a infraestructura, conectividad y patrullas rurales.',
      quote: '',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Alinea la producción exportadora cordobesa con la Agenda 2030, compara el corte de biocombustibles con Brasil y EE. UU. y rechaza castigar exportaciones.',
      quote: 'Nuestro país niega el cambio climático. En Córdoba no y además seguimos la Agenda 2030.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Pactó con ANSES $60.000 millones ante la Corte y compensó $142.959 millones con Nación, dejando un saldo de $295.746 millones a pagar hasta diciembre de 2027.',
      quote: 'Ahora es momento de que el gobierno nacional cumpla con la ley.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Adhiere explícitamente a la Agenda 2030 y a la agenda climática global en la gestión cordobesa, diferenciándose del rechazo del Gobierno nacional.',
      quote: 'Nuestro país niega el cambio climático. En Córdoba no y además seguimos la Agenda 2030.',
    },
  },

  'miguel-angel-pichetto': {
    estado: {
      hasEvidence: true,
      stance: 'Votó facultades delegadas en la Ley Bases y propuso empresas mixtas ante déficits públicos, pero luego defendió al INTA y al INTI frente a la demolición estatal.',
      quote: 'Se puede avanzar a un modelo de empresas mixtas, con participación del Estado y capital privado.',
    },
    industria: {
      hasEvidence: true,
      stance: 'Impulsó aranceles al acero chino, objetó el Decreto 1366/2026 del RIGI y criticó la apertura importadora irrestricta ante la crisis de fábricas nacionales.',
      quote: 'El Estado tiene la responsabilidad de defender el entramado productivo.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Acotó la reforma laboral de Ley Bases de 60 a 14 artículos sin tocar sindicatos, retomó tres puntos del DNU 70/2023 y rechazó reformas laborales extremas.',
      quote: 'El proyecto de reforma laboral que presentó la diputada Diez es aberrante.',
    },
    tarifas: {
      hasEvidence: false,
      stance: 'No registra definiciones programáticas propias sobre cuadros tarifarios, salvo menciones a zonas frías en la Ley Bases y auditorías a CAMMESA.',
      quote: '',
    },
    educacion: {
      hasEvidence: true,
      stance: 'Votó a favor del financiamiento universitario citando su costo de 0,14% del PBI según la OPC e impulsó auditorías de la AGN sobre la UBA.',
      quote: 'La propuesta no es ir a buscar si alguien se robó una partida, es ver cómo están las universidades.',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Propuso una Agencia Federal antinarco, delegar el narcomenudeo a provincias, desplegar militares en fronteras y expulsar a extranjeros que cometan delitos.',
      quote: 'Debemos recuperar el sentido de la patria y fortalecer las Fuerzas Armadas para que cuiden la frontera.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Criticó la apertura importadora desde China, relativizó el impacto económico de la cercanía con Trump y judicializó la venta de tierras a extranjeros del DNU 70/23.',
      quote: 'Mientras la Justicia demora, se pueden concretar esas ventas, con grave riesgo para el patrimonio nacional.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Apoyó acordar con el FMI en 2022 para evitar el default y exigió en 2025 que toda nueva deuda o swap pase por el Congreso nacional.',
      quote: 'En la medida que haya una propuesta seria que se eleve al Congreso la acompañaremos para evitar el default.',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Combina defensa del interés nacional (aranceles al acero chino, límites a venta de tierras a extranjeros) con rechazo a agendas progresistas globales.',
      quote: 'Mientras la Justicia demora, se pueden concretar esas ventas, con grave riesgo para el patrimonio nacional.',
    },
  },

  'cesar-biondini': {
    estado: {
      hasEvidence: true,
      stance: 'Propone ampliar capacidades estatales locales con policía judicial, microredes energéticas y control soberano sobre recursos estratégicos.',
      quote: '',
    },
    industria: {
      hasEvidence: true,
      stance: 'Defiende al empresariado nacional frente al capital extranjero en Vaca Muerta y criticó la disputa del gobierno de Milei con Techint en febrero de 2026.',
      quote: 'Lo peor de los argentinos es mejor que cualquier extranjero.',
    },
    trabajo: {
      hasEvidence: true,
      stance: 'Señaló la falta de empleo como problema central en CABA y prometió un plan local para generar 150.000 puestos de trabajo en cuatro años (La Ciudad Debate 2025).',
      quote: 'Una de ellas busca generar en cuatro años unos 150 mil puestos de empleo.',
    },
    tarifas: {
      hasEvidence: false,
      stance: 'No registra definiciones ni propuestas propias sobre tarifas o subsidios de servicios públicos en las fuentes consultadas.',
      quote: '',
    },
    educacion: {
      hasEvidence: false,
      stance: 'No registra propuestas ni declaraciones propias sobre presupuesto escolar, universidades o política educativa en el archivo.',
      quote: '',
    },
    seguridad: {
      hasEvidence: true,
      stance: 'Plantea reformar la Policía de la Ciudad y crear una policía judicial especializada en CABA bajo la doctrina de tolerancia cero del Frente Patriota Federal.',
      quote: 'Planteamos la reforma de la policía de la Ciudad.',
    },
    exterior: {
      hasEvidence: true,
      stance: 'Sostiene una postura nacionalista contraria al alineamiento con Estados Unidos y acusó en octubre de 2025 a Milei de buscar un protectorado.',
      quote: 'Milei quiere convertir a la Argentina en un protectorado de Estados Unidos.',
    },
    deuda: {
      hasEvidence: true,
      stance: 'Como precandidato presidencial en agosto de 2023 (Crónica TV), manifestó su rechazo frontal a los acuerdos con el Fondo Monetario Internacional.',
      quote: '',
    },
    soberania: {
      hasEvidence: true,
      stance: 'Sostiene un nacionalismo soberanista frontal contrario al globalismo, la Agenda 2030 y el alineamiento subordinado con potencias extranjeras.',
      quote: 'Milei quiere convertir a la Argentina en un protectorado de Estados Unidos.',
    },
  },
};
