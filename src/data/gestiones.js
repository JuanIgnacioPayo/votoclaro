import { HISTORICAL_GESTIONES_1900 } from './historicalPresidents1900.generated.js';

/**
 * Datos estructurados por gestión presidencial (independientes de los perfiles personales).
 * Permite auditar la actualidad nacional (Gestión Actual 2023–2027) y comparar gestiones anteriores
 * (2019–2023, 2015–2019, 2007–2015) con la misma vara verificable: tablero de bolsillo, herencia, logros y costos.
 */

const BASE_GESTIONES = [
  {
    id: '2023-2027',
    period: '2023–2027',
    president: 'Javier Milei',
    shortName: 'Milei',
    photoUrl: '/avatars/javier-milei.jpg',
    title: 'Gestión Actual (2023–2027)',
    subtitle: 'Poder Ejecutivo Nacional · Análisis macroeconómico, institucional y social verificable',
    isCurrent: true,
    status: 'active',
    heritageSummary:
      'Al asumir en diciembre de 2023, la economía registraba una inflación interanual del 160,9% (nov. 2023), reservas netas negativas (~-US$ 11.200 millones), brecha cambiaria superior al 150%, deuda comercial con importadores cercana a US$ 50.000 millones y un elevado déficit financiero consolidado.',
    metrics: [
      {
        label: 'Inflación anual (IPC)',
        value: '31,5%',
        delta: 'vs. 160,9% (nov. 2023)',
        signal: 'favorable',
        note: 'Fuerte baja en pesos tras el salto de dic. 2023 (25,5% mensual).',
        source: 'INDEC (2025)',
      },
      {
        label: 'Resultado fiscal primario',
        value: '+1,4% PBI',
        delta: 'Superávit base caja',
        signal: 'favorable',
        note: 'Ajuste de 30%–40% real del gasto; en debate cómputo de intereses capitalizados (OPC/FMI).',
        source: 'Min. Economía / OPC',
      },
      {
        label: 'Inflación en dólares',
        value: 'Apreciación alta',
        delta: 'Ancla cambiaria 2%',
        signal: 'mixto',
        note: 'Encarecimiento en USD de alimentos, tarifas y servicios; récord de turismo emisivo.',
        source: 'BCRA / INDEC',
      },
      {
        label: 'Empleo privado registrado',
        value: '-274.000',
        delta: 'Puestos perdidos vs. nov. 2023',
        signal: 'alerta',
        note: 'Caída concentrada en industria, construcción y comercio; cierre de PyMEs.',
        source: 'SIPA / SRT',
      },
      {
        label: 'Salario Mínimo real',
        value: '-40%+',
        delta: 'Poder adquisitivo vs. nov. 2023',
        signal: 'alerta',
        note: 'Fuerte rezago del SMVM y licuación inicial de jubilaciones mínimas.',
        source: 'CIFRA-CTA / INDEC',
      },
      {
        label: 'Obra pública y tarifas',
        value: '-78% real',
        delta: 'Freno a obra nacional',
        signal: 'mixto',
        note: 'Ahorro fiscal inmediato pero fuerte suba de tarifas y deterioro de infraestructura.',
        source: 'OPC / Min. Economía',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Equilibrio fiscal de caja (superávit primario 1,3%–1,4% del PBI) y desaceleración del IPC en pesos (31,5% anual en 2025).',
      },
      {
        signal: 'mixto',
        text: 'Esquema de ancla cambiaria (crawling peg del 2% y luego bandas): contuvo el IPC en pesos pero generó fuerte inflación en dólares.',
      },
      {
        signal: 'alerta',
        text: 'Caída del empleo privado registrado (-274.000 puestos SIPA), cierre de empresas y caída real del salario mínimo y la obra pública.',
      },
    ],
    analyses: [
      {
        id: 'ancla-cambiaria-carry-trade',
        title: 'Ancla cambiaria, carry trade («bicicleta financiera») y drenaje de divisas',
        category: 'Tipo de cambio y finanzas',
        badge: 'En debate',
        claim:
          'El oficialismo defiende el deslizamiento cambiario lento (crawling peg del 2% mensual en 2024 y posterior esquema de bandas) como ancla indispensable para coordinar expectativas y bajar la inflación en pesos.',
        shortDebunk:
          'Al correr las tasas de interés en pesos (Lecaps, Boncaps, plazos fijos) muy por encima de la suba del dólar, se incentivó el carry trade: inversores venden dólares, capturan altas tasas en pesos y recompran más dólares. El reverso fue apreciación real del peso, encarecimiento en dólares, auge del turismo emisivo y vulnerabilidad ante salidas rápidas de capitales.',
        deepAnalysis:
          'El mecanismo combina dos piezas: un tipo de cambio administrado que sube más lento que los precios internos (ancla cambiaria) y tasas en pesos que superan ese ritmo de devaluación.\n\n' +
          '1) Argumento oficial: junto al superávit fiscal, el ancla cambiaria permitió desacelerar la inflación en pesos de forma marcada (cerrando 2025 en 31,5% anual) y contener la brecha cambiaria.\n\n' +
          '2) Costos y riesgos verificables: durante 2024 y tramos de 2025 el carry trade generó retornos elevados en moneda dura sin requerir inversión productiva. Cuando aumentan las dudas sobre la sostenibilidad cambiaria, esos pesos buscan dolarizarse rápido («capitales golondrina»), presionando las reservas y los dólares financieros.\n\n' +
          '3) Efecto en cuenta corriente: la apreciación real del peso abarató el turismo al exterior y los consumos con tarjeta en dólares, ampliando el déficit de servicios y drenando divisas genuinas, mientras sectores industriales y economías regionales enfrentan costos internos crecientes en moneda dura.',
        dataPoints: [
          '2024: crawling peg oficial fijado en 2% mensual frente a tasas en pesos (Lecaps / plazos fijos) significativamente superiores.',
          '2025: cierre inflacionario anual de 31,5% (INDEC), pero con episodios de volatilidad cambiaria y presión sobre cuenta corriente por turismo emisivo.',
          'Debate técnico abierto entre competitividad exportadora, acumulación genuina de reservas y uso del tipo de cambio como ancla antiinflacionaria.',
        ],
        source: 'BCRA · INDEC · Infobae · Ámbito · Chequeado (2024–2026)',
      },
      {
        id: 'devaluacion-118-inflacion-dolares',
        title: 'Desinflación en pesos vs. devaluación inicial del 118% e inflación en dólares',
        category: 'Inflación y precios',
        badge: 'Contexto omitido',
        claim:
          'Se presenta la caída del IPC mensual desde el 25,5% de diciembre de 2023 hasta menos del 2% mensual como una baja lineal sin explicitar el salto cambiario inicial ni el encarecimiento en dólares.',
        shortDebunk:
          'Aunque la herencia de noviembre de 2023 era crítica (160,9% interanual), el pico de 25,5% fue inducido en gran parte por la devaluación oficial del 118,6% del 12 de diciembre ($366 a $800), y el ancla posterior produjo una marcada inflación en dólares.',
        deepAnalysis:
          'Para evaluar con precisión la trayectoria de precios 2023–2026 hay que contemplar tres hechos simultáneos:\n\n' +
          '1) Herencia recibida: noviembre de 2023 ya tenía 160,9% de inflación interanual, precios relativos pisados, brecha superior al 150% y reservas netas muy negativas.\n\n' +
          '2) Salto inducido: el 12 de diciembre de 2023 el Ministerio de Economía dispuso una devaluación discrecional del tipo de cambio oficial de $366 a $800 (+118,6%), llevando el IPC de diciembre al 25,5% mensual. Comparar los meses posteriores contra ese pico sobredimensiona la caída si no se aclara su origen.\n\n' +
          '3) Inflación en dólares: al desacelerar los precios en pesos más lento que el crawling peg del 2%, los precios internos de alimentos, servicios, tarifas y costos empresariales medidos en dólares crecieron fuertemente entre 2024 y 2026.',
        dataPoints: [
          'Noviembre 2023 (herencia): IPC interanual 160,9% (INDEC), reservas netas BCRA ~-US$ 11.200 millones.',
          '12 de diciembre de 2023: salto del dólar oficial de $366 a $800 (+118,6%) → IPC diciembre 2023: 25,5% mensual.',
          '2024–2026: marcada apreciación real del peso (inflación en dólares) con suba de costos internos en moneda dura.',
        ],
        source: 'INDEC · BCRA · Chequeado · Infobae (2023–2026)',
      },
      {
        id: 'superavit-intereses-capitalizados',
        title: 'Superávit fiscal de caja vs. intereses capitalizados (GFSM 2014 FMI + OPC)',
        category: 'Cuentas públicas',
        badge: 'Dato incompleto',
        claim:
          'El Gobierno reporta superávit financiero sostenido desde 2024 en base caja del Sector Público Nacional.',
        shortDebunk:
          'El resultado primario de caja muestra un ajuste histórico real, pero la contabilidad base caja no computa como gasto corriente los intereses capitalizados de instrumentos como Lecaps y Boncaps, que según el Manual GFSM 2014 del FMI y la OPC sí integran el resultado devengado.',
        deepAnalysis:
          'La discusión no niega el fuerte recorte del gasto primario (30%–40% real en 2024), sino cómo se mide el resultado financiero total.\n\n' +
          'En base caja (criterio tradicional del Ministerio de Economía), solo se registran los intereses pagados en efectivo ese mes. Al migrar deuda remunerada del BCRA hacia letras capitalizables del Tesoro (Lecaps/Boncaps), los intereses se acumulan al capital y se pagan al vencimiento.\n\n' +
          'Bajo el estándar internacional GFSM 2014 del FMI (base devengado) y los reportes de la Oficina de Presupuesto del Congreso (OPC), esos intereses capitalizados se computan mes a mes, reduciendo o revirtiendo el superávit financiero según el trimestre analizado.',
        dataPoints: [
          'Superávit primario de caja 2024–2026: ~1,3% a 1,4% del PBI.',
          'Manual GFSM 2014 (FMI) y OPC: los intereses capitalizados deben imputarse en base devengado al período en que se generan.',
          'El ajuste fiscal recayó en gran medida sobre jubilaciones, obra pública (-78% real), transferencias a provincias y universidades.',
        ],
        source: 'FMI (GFSM 2014 / Staff Report) · OPC · Ministerio de Economía · Chequeado',
      },
      {
        id: 'canasta-ipc-2004-vs-2017',
        title: 'Canasta del IPC: ponderación 2004 vs. ENGHo 2017/18 y peso de tarifas',
        category: 'Inflación y precios',
        badge: 'Dato incompleto',
        claim:
          'La inflación mensual medida por el INDEC refleja plenamente el impacto del aumento de servicios públicos y transporte en los hogares.',
        shortDebunk:
          'El IPC oficial mide correctamente los precios bajo su metodología vigente, pero utiliza ponderadores de consumo de 2004/2005 donde vivienda, luz, gas, agua y transporte pesan menos que en la estructura actual relevada por la ENGHo 2017/18.',
        deepAnalysis:
          'El INDEC elaboró técnicamente la actualización de la canasta en base a la Encuesta Nacional de Gastos de los Hogares (ENGHo) 2017/18, pero su implementación fue postergada.\n\n' +
          'Cuando los precios regulados (tarifas de energía, agua, transporte, prepagas, telecomunicaciones) aumentan mucho más rápido que los alimentos o la indumentaria, una canasta vieja con menor ponderación de servicios tiende a arrojar una variación general menor que la que perciben los hogares urbanos en su presupuesto mensual.',
        dataPoints: [
          'Ponderadores vigentes del IPC INDEC: basados en la ENGHo 2004/2005.',
          'ENGHo 2017/18 otorga mayor peso relativo a vivienda, servicios públicos, transporte y comunicaciones.',
          'Diferencia más notoria en períodos de recomposición tarifaria acelerada (2024–2026).',
        ],
        source: 'INDEC (ENGHo 2004/05 y 2017/18) · Chequeado',
      },
      {
        id: 'economia-dual-empleo-pymes',
        title: 'Economía dual: crecimiento extractivo vs. empleo privado y cierre de PyMEs (SIPA/SRT)',
        category: 'Producción y trabajo',
        badge: 'Alerta',
        claim:
          'La recuperación del PBI y de las exportaciones energéticas y agropecuarias demuestra una reactivación generalizada.',
        shortDebunk:
          'Los datos oficiales muestran una economía a dos velocidades: crecen energía, minería, agro e intermediación financiera, mientras caen los sectores intensivos en empleo (industria manufacturera, construcción y comercio), con pérdida neta de puestos registrados y empresas.',
        deepAnalysis:
          'Los indicadores sectoriales del INDEC, el SIPA y la Superintendencia de Riesgos del Trabajo (SRT) reflejan una fuerte heterogeneidad.\n\n' +
          'Sectores de alta productividad por trabajador pero baja generación directa de empleo (Vaca Muerta, minería, complejo agroexportador) traccionan el producto y el superávit comercial. En contraste, industria, construcción y comercio —que explican la mayor parte del empleo formal urbano— sufrieron contracción de actividad, caída del consumo masivo, pérdida de alrededor de 274.000 empleos privados registrados y reducción del padrón de empleadores PyME.',
        dataPoints: [
          'SIPA / CIFRA-CTA: caída acumulada de ~274.000 puestos de trabajo privados registrados y suba del desempleo de 5,7% hacia ~8%.',
          'SRT: reducción significativa en la cantidad de empleadores registrados, concentrada en micro y pequeñas empresas.',
          'Salario Mínimo Vital y Móvil: pérdida real superior al 40% en poder adquisitivo.',
        ],
        source: 'INDEC · SIPA · SRT · CIFRA-CTA · Chequeado (2024–2026)',
      },
    ],
  },
  {
    id: '2019-2023',
    period: '2019–2023',
    president: 'Alberto Fernández',
    shortName: 'A. Fernández',
    photoUrl: '/avatars/alberto-fernandez.jpg',
    title: 'Gestión Anterior (2019–2023)',
    subtitle: 'Presidencia Alberto Fernández · Pandemia, reestructuración FMI, emisión e inflación récord',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Al asumir en diciembre de 2019, el país arrastraba dos años consecutivos de recesión (2018–2019), inflación anual del 53,8%, pobreza del 35,5%, cepo cambiario restablecido en octubre de 2019 y una deuda impagable de US$ 44.000 millones con el FMI.',
    metrics: [
      {
        label: 'Inflación acumulada / cierre',
        value: '211,4%',
        delta: 'En 2023 (1.020% en 4 años)',
        signal: 'alerta',
        note: 'La inflación anual más alta desde 1990; aceleración continua desde 2021.',
        source: 'INDEC (2019–2023)',
      },
      {
        label: 'Reservas netas BCRA',
        value: '-US$ 11.200M',
        delta: 'Al 10 de dic. 2023',
        signal: 'alerta',
        note: 'Agotamiento de reservas líquidas y deuda comercial SIRA cercana a US$ 50.000M.',
        source: 'BCRA / FMI',
      },
      {
        label: 'Pobreza (EPH)',
        value: '41,7%',
        delta: 'vs. 35,5% (2° sem. 2019)',
        signal: 'alerta',
        note: 'Suba de 6,2 puntos porcentuales pese a la recuperación del empleo post-pandemia.',
        source: 'INDEC EPH (2° sem. 2023)',
      },
      {
        label: 'Empleo registrado privado',
        value: '+340.000',
        delta: 'Recuperación 2021–2023',
        signal: 'favorable',
        note: 'Desempleo bajó al 5,7%, aunque con fuerte deterioro del salario real e informalidad.',
        source: 'SIPA / INDEC',
      },
      {
        label: 'Brecha cambiaria',
        value: '>150%',
        delta: 'Dólar oficial vs. paralelos',
        signal: 'alerta',
        note: 'Múltiples tipos de cambio, restricciones a importaciones y distorsión de precios.',
        source: 'BCRA',
      },
      {
        label: 'Infraestructura energética',
        value: 'Gasoducto NK',
        delta: 'Inaugurado en 2023',
        signal: 'favorable',
        note: 'Permitió comenzar a revertir el déficit de la balanza energética desde Vaca Muerta.',
        source: 'ENARSA / Sec. Energía',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Recuperación rápida del PBI en 2021 (+10,7%) y 2022 (+5,0%), baja del desempleo al 5,7% y construcción del Gasoducto Presidente Néstor Kirchner.',
      },
      {
        signal: 'mixto',
        text: 'Reestructuración de la deuda privada (2020) y refinanciación con el FMI (2022), aunque sin lograr estabilización macroeconómica.',
      },
      {
        signal: 'alerta',
        text: 'Emisión monetaria masiva, inflación del 211,4% en 2023, reservas netas negativas en -US$ 11.200M, brecha >150% y fuerte caída del salario real informal.',
      },
    ],
    analyses: [
      {
        id: '2019-2023-emision-inflacion',
        title: 'Financiamiento monetario del déficit y escalada inflacionaria al 211,4%',
        category: 'Inflación y emisión',
        badge: 'Alerta',
        claim:
          'Se atribuyó la aceleración de precios casi exclusivamente a la pandemia de COVID-19, la guerra en Ucrania y la sequía histórica de 2023.',
        shortDebunk:
          'Los shocks externos (pandemia y sequía de ~US$ 20.000M en 2023) fueron reales y severos, pero la inflación ya había saltado al 50,9% en 2021 y 94,8% en 2022 impulsada por el financiamiento monetario persistente del déficit fiscal y la expansión de LELIQ.',
        deepAnalysis:
          'Sin acceso a crédito voluntario tras el default selectivo de 2019, el Tesoro financió el déficit (especialmente en 2020 por IFE/ATP y luego en 2022–2023) mediante adelantos transitorios y transferencia de utilidades del BCRA.\n\n' +
          'Para esterilizar el excedente de pesos, el BCRA multiplicó el stock de pasivos remunerados (LELIQ y pases) a tasas crecientes, generando un déficit cuasifiscal de varios puntos del PBI que alimentó una espiral inflacionaria culminando en 211,4% en 2023.',
        dataPoints: [
          'IPC anual INDEC: 36,1% (2020) → 50,9% (2021) → 94,8% (2022) → 211,4% (2023).',
          'Sequía 2023: pérdida estimada de ~US$ 20.000 millones en exportaciones agropecuarias (Bolsa de Comercio de Rosario).',
          'Gasto electoral 2023 («Plan Platita»): amplió el déficit primario en el segundo semestre y aceleró la inflación mensual por encima del 12%.',
        ],
        source: 'INDEC · BCRA · Bolsa de Comercio de Rosario · Chequeado',
      },
      {
        id: '2019-2023-cepo-reservas-sira',
        title: 'Cepo extremo, reservas netas negativas (-US$ 11.200M) y deuda comercial SIRA',
        category: 'Sector externo',
        badge: 'Alerta',
        claim:
          'El estricto control de cambios y el sistema SIRA buscaban cuidar los dólares para la producción nacional.',
        shortDebunk:
          'El atraso del dólar oficial con brechas de hasta 150%–200% desincentivó exportaciones, incentivó sobrefacturación de importaciones y dejó reservas netas negativas récord junto a una deuda impaga con proveedores del exterior cercana a US$ 50.000 millones.',
        deepAnalysis:
          'Aunque la balanza comercial fue superavitaria entre 2020 y 2022, el BCRA no logró acumular reservas netas genuinas. En 2023, golpeado por la sequía, utilizó encajes y swaps (China) para sostener el tipo de cambio oficial antes de las elecciones, mientras el sistema SIRA acumulaba autorizaciones impagas de importación.',
        dataPoints: [
          'Reservas netas al 10/12/2023: ~-US$ 11.200 millones (estimaciones privadas y FMI).',
          'Stock de deuda comercial de importadores (SIRA/padrón BCRA): ~US$ 42.000 a US$ 50.000 millones.',
        ],
        source: 'BCRA · FMI · INDEC · Chequeado',
      },
      {
        id: '2019-2023-empleo-vs-salarios',
        title: 'Más empleo con trabajadores pobres: desempleo en 5,7% pero pobreza en 41,7%',
        category: 'Trabajo e ingresos',
        badge: 'Mixto',
        claim:
          'La gestión destacó haber llevado la desocupación al nivel más bajo en décadas (5,7%) con creación sostenida de puestos registrados.',
        shortDebunk:
          'El empleo efectivamente creció tras el piso pandémico de 2020, pero la inflación erosionó el salario real (sobre todo de informales y cuentapropistas), consolidando el fenómeno de trabajadores registrados bajo la línea de pobreza.',
        deepAnalysis:
          'Entre 2021 y 2023 el mercado laboral recuperó el empleo perdido en la cuarentena y sumó puestos formales privados (+340.000 vs. 2019). Sin embargo, el índice de salarios del INDEC corrió persistentemente detrás de la inflación, llevando la pobreza del 35,5% (2019) al 41,7% (2° semestre 2023).',
        dataPoints: [
          'Desocupación INDEC: bajó de 8,9% (4° trim. 2019) a 5,7% (3° trim. 2023).',
          'Pobreza EPH INDEC: subió de 35,5% (2° sem. 2019) a 41,7% (2° sem. 2023).',
        ],
        source: 'INDEC (EPH e Índice de Salarios) · SIPA',
      },
      {
        id: '2019-2023-causas-institucionales',
        title: 'Causas judiciales e institucionales: Fiesta de Olivos, Seguros y violencia de género',
        category: 'Institucionalidad y Justicia',
        badge: 'Alerta',
        claim:
          'Durante su mandato defendió la transparencia institucional y las políticas de género como ejes centrales de su gobierno.',
        shortDebunk:
          'Su gestión y pospresidencia quedaron marcadas por tres expedientes judiciales verificables: la violación del aislamiento en Olivos (acuerdo de reparación de 2022), el procesamiento en la Causa Seguros por intermediarios en Nación Seguros y el procesamiento confirmado en Cámara por lesiones y amenazas contra Fabiola Yañez.',
        deepAnalysis:
          'Más allá del balance macroeconómico, el mandato de Alberto Fernández acumuló tres frentes judiciales de alto impacto público:\n\n' +
          '1) Fiesta de Olivos (julio 2020): en plena vigencia del ASPO dispuesto por DNU propio, se realizó un festejo de cumpleaños en la Quinta de Olivos. En 2022 acordó una reparación económica de $1,6 millones (más $1,4 millones por Fabiola Yañez) homologada judicialmente.\n\n' +
          '2) Causa Seguros (Decreto 823/2021): la Justicia Federal investiga presunta administración fraudulenta y negociaciones incompatibles por el direccionamiento de pólizas estatales hacia Nación Seguros con comisiones millonarias a brokers allegados.\n\n' +
          '3) Causa por violencia de género: en 2024–2025 la Justicia Federal dictó y confirmó en Cámara su procesamiento por lesiones leves y graves agravadas por el vínculo y amenazas coactivas en perjuicio de su expareja Fabiola Yañez.',
        dataPoints: [
          'Mayo 2022: acuerdo de reparación económica homologado por el Juzgado Federal de San Isidro en la causa Fiesta de Olivos.',
          '2024–2025: investigación judicial por Decreto 823/2021 (Nación Seguros) y procesamiento confirmado en Cámara Federal en la causa por violencia de género.',
        ],
        source: 'Poder Judicial de la Nación (CIJ) · Chequeado · La Nación · Infobae',
      },
    ],
  },
  {
    id: '2015-2019',
    period: '2015–2019',
    president: 'Mauricio Macri',
    shortName: 'Macri',
    photoUrl: '/avatars/mauricio-macri.jpg',
    title: 'Gestión Anterior (2015–2019)',
    subtitle: 'Presidencia Mauricio Macri · Salida del cepo, endeudamiento, FMI 2018 y recesión',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Al asumir en diciembre de 2015, la economía llevaba 4 años de estancamiento del PBI per cápita, tenía cepo cambiario, inflación estimada en ~27%, déficit fiscal primario elevado (~3,8%–5% PBI según criterio), tarifas muy atrasadas y el INDEC desacreditado desde 2007.',
    metrics: [
      {
        label: 'Inflación anual (IPC)',
        value: '53,8%',
        delta: 'En 2019 (~300% acum. 4 años)',
        signal: 'alerta',
        note: 'Se duplicó respecto de 2015 pese a la promesa de llevarla a un dígito.',
        source: 'INDEC normalizado',
      },
      {
        label: 'Acuerdo FMI (2018)',
        value: 'US$ 44.000M',
        delta: 'Mayor préstamo historia FMI',
        signal: 'alerta',
        note: 'Desembolsado entre 2018 y 2019 tras el cierre del crédito privado y corrida cambiaria.',
        source: 'FMI / BCRA',
      },
      {
        label: 'Pobreza (EPH)',
        value: '35,5%',
        delta: 'vs. ~30% estimado en 2015',
        signal: 'alerta',
        note: 'Bajó al 25,7% en 2017 pero se disparó tras las devaluaciones de 2018 y 2019.',
        source: 'INDEC / UCA',
      },
      {
        label: 'Salario real privado',
        value: '-15% a -20%',
        delta: 'Caída acumulada 2015–2019',
        signal: 'alerta',
        note: 'Fuerte retroceso tras el salto del dólar de $18 (2017) a $63 (2019).',
        source: 'SIPA / INDEC',
      },
      {
        label: 'Normalización INDEC',
        value: 'Restituido',
        delta: 'Credibilidad estadística',
        signal: 'favorable',
        note: 'Se levantó la censura del FMI y se restablecieron series confiables de IPC y pobreza.',
        source: 'INDEC / FMI',
      },
      {
        label: 'Déficit primario',
        value: '-0,4% PBI',
        delta: 'vs. -3,8% PBI en 2015',
        signal: 'favorable',
        note: 'Reducción fuerte del déficit primario en 2018–2019, aunque compensada por más intereses.',
        source: 'Min. Hacienda / OPC',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Normalización institucional del INDEC, salida inicial del cepo (2015), reducción del déficit primario al -0,4% del PBI y obra de infraestructura vial/aeroportuaria.',
      },
      {
        signal: 'mixto',
        text: 'Reestructuración tarifaria y apertura al financiamiento externo en 2016–2017 que permitió crecer 2,8% en 2017, pero generó alta vulnerabilidad externa.',
      },
      {
        signal: 'alerta',
        text: 'Carry trade de LEBACs, corrida cambiaria 2018, préstamo récord del FMI (US$ 44.000M), inflación del 53,8%, caída del salario real y retorno del cepo en 2019.',
      },
    ],
    analyses: [
      {
        id: '2015-2019-lebacs-fmi-corrida',
        title: 'Endeudamiento externo, carry trade con LEBACs, corrida 2018 y acuerdo con el FMI',
        category: 'Deuda y finanzas',
        badge: 'Alerta',
        claim:
          'El gobierno sostuvo que el préstamo de US$ 44.000 millones del FMI se utilizó exclusivamente para pagar deuda heredada.',
        shortDebunk:
          'Según el informe oficial del BCRA (2020) y la evaluación ex-post del propio FMI (2021), una porción muy significativa de los dólares ingresados terminó financiando la formación de activos externos (fuga de capitales) y el desarme del carry trade en LEBACs antes de reimponer el cepo.',
        deepAnalysis:
          'Entre 2016 y 2017, Argentina financió el déficit fiscal gradualista con deuda externa en dólares y atrajo capitales de corto plazo mediante tasas altas en LEBACs con dólar calmo.\n\n' +
          'En abril de 2018, al subir las tasas en EE.UU. y cerrarse el mercado voluntario, esos capitales salieron abruptamente, duplicando el dólar en pocos meses. El acuerdo Stand-By con el FMI (US$ 57.000M aprobados, US$ 44.000M desembolsados) no evitó la recesión, el reperfilamiento de deuda en pesos ni el regreso del cepo tras las PASO de 2019.',
        dataPoints: [
          'Evaluación Ex-Post del FMI (dic. 2021): reconoció que el programa no logró restaurar la confianza y que hubo salidas sustanciales de capitales.',
          'Tipo de cambio oficial: pasó de $9,80 (dic. 2015) a ~$63 (dic. 2019), con salto abrupto desde $18 en dic. 2017.',
        ],
        source: 'FMI (Ex-Post Evaluation 2021) · BCRA · Chequeado',
      },
      {
        id: '2015-2019-inflacion-tarifas-salarios',
        title: 'Tarifazos, inflación del 53,8% y caída del poder adquisitivo',
        category: 'Inflación y bolsillo',
        badge: 'Alerta',
        claim:
          'Al asumir se prometió que bajar la inflación sería «lo más fácil» y que el ajuste tarifario normalizaría la economía sin dañar el crecimiento.',
        shortDebunk:
          'La combinación de recomposición tarifaria acelerada, devaluaciones de 2016, 2018 y 2019 e indexación llevó la inflación anual al 47,6% (2018) y 53,8% (2019), recortando entre 15% y 20% el salario real y elevando la pobreza al 35,5%.',
        deepAnalysis:
          'Si bien las tarifas heredadas en 2015 tenían subsidios insostenibles, la velocidad de los aumentos sumada al salto cambiario de 2018–2019 derrumbó el consumo interno, provocó dos años de caída del PBI (-2,6% en 2018 y -2,0% en 2019) y redujo el entramado de PyMEs industriales.',
        dataPoints: [
          'PBI real (INDEC): -2,1% (2016), +2,8% (2017), -2,6% (2018), -2,0% (2019).',
          'Inflación anual INDEC: 24,8% (2017), 47,6% (2018), 53,8% (2019).',
        ],
        source: 'INDEC · SIPA · Chequeado',
      },
    ],
  },
  {
    id: '2007-2015',
    period: '2007–2015',
    president: 'Cristina Fernández de Kirchner',
    shortName: 'Cristina K.',
    photoUrl: '/avatars/cristina-fernandez-de-kirchner.jpg',
    title: 'Gestiones Anteriores (2007–2015)',
    subtitle: 'Presidencias Cristina Fernández de Kirchner · AUH, YPF, intervención del INDEC y cepo',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Al asumir en diciembre de 2007, Argentina venía de 5 años de fuerte crecimiento (~8% anual), superávits gemelos (fiscal y comercial), reservas en alza (~US$ 46.000M), pero ya mostraba recalentamiento inflacionario y el INDEC había sido intervenido en enero de 2007.',
    metrics: [
      {
        label: 'Inflación real estimada',
        value: '25%–38% anual',
        delta: 'INDEC intervenido (2007–2015)',
        signal: 'alerta',
        note: 'El IPC oficial marcaba ~10% mientras institutos provinciales y el Congreso medían el doble o triple.',
        source: 'IPC Congreso / IPC San Luis / FMI',
      },
      {
        label: 'Salario real (en dólares)',
        value: 'Pico histórico',
        delta: 'Entre los más altos de Latam',
        signal: 'favorable',
        note: 'Paritarias activas, AUH (2009) y moratorias previsionales ampliaron cobertura e ingresos.',
        source: 'CEPAL / OIT / ANSES',
      },
      {
        label: 'PBI per cápita (2011–2015)',
        value: 'Estancado',
        delta: 'Sin crecimiento neto tras 2011',
        signal: 'alerta',
        note: 'Tras crecer fuerte en 2010–2011, el cepo y la falta de divisas frenaron la expansión.',
        source: 'INDEC / Banco Mundial',
      },
      {
        label: 'Resultado fiscal',
        value: 'De +1% a -5% PBI',
        delta: 'Pérdida del superávit fiscal',
        signal: 'alerta',
        note: 'Los subsidios energéticos y al transporte superaron el 4% del PBI en 2014–2015.',
        source: 'OPC / Min. Economía',
      },
      {
        label: 'Balanza energética',
        value: 'Déficit ~US$ 6.000M',
        delta: 'En 2013 (era superávit en 2007)',
        signal: 'alerta',
        note: 'Tarifas congeladas y caída de producción obligaron a importar gas y combustibles.',
        source: 'Sec. Energía / INDEC',
      },
      {
        label: 'Cobertura social y jubilatoria',
        value: 'AUH + 97% jub.',
        delta: 'Ampliación histórica de derechos',
        signal: 'favorable',
        note: 'Creación de la AUH (2009), estatización de AFJP y casi universalización previsional.',
        source: 'ANSES / CEPAL',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Creación de la AUH (2009), ampliación previsional, salarios reales altos en términos regionales, desendeudamiento en moneda extranjera inicial y recuperación estatal de YPF.',
      },
      {
        signal: 'mixto',
        text: 'Fuerte inversión en ciencia (CONICET, ARSAT) y universidades, financiada crecientemente con emisión y reservas del BCRA a partir de 2011.',
      },
      {
        signal: 'alerta',
        text: 'Intervención y manipulación estadística del INDEC (2007–2015), imposición del cepo cambiario (2011), déficit energético, pérdida de los superávits gemelos y juicios externos (YPF/holdouts).',
      },
    ],
    analyses: [
      {
        id: '2007-2015-indec-opacidad',
        title: 'Intervención del INDEC y subestimación oficial de la inflación y pobreza',
        category: 'Institucionalidad y datos',
        badge: 'Alerta',
        claim:
          'Durante los dos mandatos se sostuvieron oficialmente cifras de inflación cercana al 10% anual y pobreza de un dígito (~5%) hacia 2015.',
        shortDebunk:
          'Tanto organismos provinciales (CABA, San Luis), el IPC Congreso, la UCA y una moción de censura formal del FMI (2013) documentaron que las cifras del INDEC entre 2007 y 2015 no reflejaban la inflación real (25%–38%) ni la pobreza real (~29%–30%).',
        deepAnalysis:
          'La manipulación del IPC también tuvo un costo financiero directo: Argentina enfrentó demandas internacionales por el pago de cupones atados al PBI (fallo adverso en Londres) y perdió la referencia oficial para negociar contratos, salarios y políticas sociales durante 8 años.',
        dataPoints: [
          'Febrero 2013: primera moción de censura en la historia del FMI por falta de precisión en datos de IPC y PBI.',
          'Estimaciones independientes de pobreza en 2015 (UCA / CEDLAS): ~29%–30% frente al ~5% anunciado oficialmente antes de discontinuar la medición.',
        ],
        source: 'FMI · UCA · IPC CABA / San Luis · Chequeado',
      },
      {
        id: '2007-2015-cepo-energia-estancamiento',
        title: 'Pérdida de los superávits gemelos, déficit energético y cepo cambiario (2011)',
        category: 'Macroeconomía',
        badge: 'Alerta',
        claim:
          'Se sostuvo que las restricciones cambiarias desde 2011 protegían el consumo popular y el crecimiento industrial.',
        shortDebunk:
          'El congelamiento tarifario disparó los subsidios y convirtió un superávit energético en un déficit de hasta US$ 6.000 millones anuales. Sin dólares genuinos, el cepo frenó la inversión y dejó al PBI per cápita estancado entre 2011 y 2015.',
        deepAnalysis:
          'Mientras el primer mandato (2007–2011) combinó recuperación rápida tras la crisis global de 2009 con fuerte expansión del consumo y el empleo, el segundo mandato (2011–2015) acumuló desequilibrios fiscales y cambiarios (cepo, brecha del 50%, reservas netas líquidas al mínimo en diciembre de 2015 y litigio con holdouts y por la expropiación de YPF).',
        dataPoints: [
          'Subsidios económicos (energía + transporte): crecieron hasta superar el 4% del PBI en 2014.',
          'Juicio por expropiación de YPF (2012): derivó años después en una condena de primera instancia en Nueva York por ~US$ 16.100 millones (aún en litigio/apelación).',
        ],
        source: 'BCRA · Sec. Energía · OPC · Chequeado',
      },
    ],
  },
  {
    id: '2003-2007',
    period: '2003–2007',
    president: 'Néstor Kirchner',
    shortName: 'N. Kirchner',
    photoUrl: '/avatars/nestor-kirchner.jpg',
    title: 'Presidencia Néstor Kirchner (2003–2007)',
    subtitle: 'Rebote poscrisis, superávits gemelos, canje de deuda 2005 e intervención del INDEC en 2007',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Asumió en mayo de 2003 con 54% de pobreza, desocupación cercana al 18%, deuda soberana en default desde fines de 2001 y un tipo de cambio competitivo heredado de la devaluación de 2002.',
    metrics: [
      {
        label: 'PBI per cápita (mandato)',
        value: '+35,8%',
        delta: 'Crecimiento ~8% anual',
        signal: 'favorable',
        note: 'Expansión sostenida con industria, consumo interno y precios internacionales favorables.',
        source: 'Banco Mundial / INDEC',
      },
      {
        label: 'Desocupación (cierre)',
        value: '7,5%',
        delta: 'vs. 17,8% en mayo 2003',
        signal: 'favorable',
        note: 'Reducción de más de 10 puntos porcentuales con fuerte creación de empleo registrado.',
        source: 'INDEC EPH',
      },
      {
        label: 'Pobreza (2006/07)',
        value: '~26,9%',
        delta: 'vs. 54,0% en mayo 2003',
        signal: 'favorable',
        note: 'Último registro comparable previo a la intervención del INDEC en enero de 2007.',
        source: 'INDEC / CEDLAS',
      },
      {
        label: 'Deuda pública (% PBI)',
        value: '62,1%',
        delta: 'vs. 146% en 2002–2003',
        signal: 'favorable',
        note: 'Canje de deuda 2005 (76% aceptación) y cancelación total al FMI en enero de 2006 (US$ 9.530M).',
        source: 'Secretaría de Finanzas / BCRA',
      },
      {
        label: 'Inflación anual (2007)',
        value: '~25% est.',
        delta: 'INDEC oficial marcó 8,5%',
        signal: 'alerta',
        note: 'La intervención del INDEC en enero de 2007 inició 8 años de subestimación estadística.',
        source: 'IPC provinciales / Congreso',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Superávits gemelos (fiscal y comercial), crecimiento del PBI per cápita (+35,8%), caída de la desocupación al 7,5%, canje de deuda 2005 y cancelación de la deuda con el FMI (2006).',
      },
      {
        signal: 'mixto',
        text: 'Congelamiento de tarifas de servicios públicos y retenciones agropecuarias sostuvieron el consumo inicial pero incubaron subsidios crecientes y tensiones sectoriales.',
      },
      {
        signal: 'alerta',
        text: 'Intervención del INDEC en enero de 2007 que distorsionó las mediciones oficiales de inflación y pobreza, y aceleración inflacionaria por encima del 20% anual.',
      },
    ],
    analyses: [
      {
        id: '2003-2007-superavits-y-canje',
        title: 'Superávits gemelos, canje de deuda 2005 y salida del FMI',
        category: 'Macroeconomía y deuda',
        badge: 'A favor',
        claim:
          'La gestión sostuvo disciplina fiscal y comercial combinada con una reestructuración soberana con quita.',
        shortDebunk:
          'Los datos oficiales de Secretaría de Finanzas, BCRA y Banco Mundial confirman superávit primario continuo, baja de la relación deuda/PBI del 146% al 62,1% y un crecimiento acumulado del PBI per cápita del 35,8%.',
        deepAnalysis:
          'El canje de deuda de 2005 reestructuró el 76,15% de los bonos en default con una quita significativa, aunque dejó un remanente de acreedores holdouts que litigaron en Nueva York durante la década siguiente. En enero de 2006 se canceló al contado la deuda con el FMI utilizando reservas del BCRA (US$ 9.530 millones).',
        dataPoints: [
          'Crecimiento del PBI real (INDEC): +8,8% (2003), +9,0% (2004), +8,9% (2005), +8,0% (2006), +9,0% (2007).',
          'Reservas internacionales del BCRA: pasaron de ~US$ 11.000M (mayo 2003) a más de US$ 46.000M (dic. 2007).',
        ],
        source: 'Banco Mundial · BCRA · Secretaría de Finanzas',
      },
      {
        id: '2003-2007-intervencion-indec',
        title: 'Intervención del INDEC en enero de 2007',
        category: 'Institucionalidad y datos',
        badge: 'Alerta',
        claim:
          'En 2007 el gobierno desplazó a las autoridades técnicas del IPC alegando cambios metodológicos.',
        shortDebunk:
          'A partir de enero de 2007 el IPC oficial se desacopló sistemáticamente de los institutos provinciales (San Luis, CABA, Santa Fe), marcando 8,5% en 2007 frente a estimaciones reales cercanas al 25%.',
        deepAnalysis:
          'El desplazamiento del equipo técnico del IPC en el INDEC marcó el inicio de una brecha estadística que afectó la credibilidad de los bonos ajustados por CER, las paritarias y las series oficiales de pobreza durante casi una década.',
        dataPoints: [
          'IPC oficial INDEC 2007: 8,5% vs. IPC San Luis y estimaciones privadas (~22%–25%).',
        ],
        source: 'IPC San Luis · FMI · INDEC (revisión histórica)',
      },
    ],
  },
  {
    id: '2002-2003',
    period: '2002–2003',
    president: 'Eduardo Duhalde',
    shortName: 'Duhalde',
    photoUrl: '/avatars/eduardo-duhalde.jpg',
    title: 'Presidencia Eduardo Duhalde (2002–2003)',
    subtitle: 'Salida de la Convertibilidad, pesificación asimétrica, pico de pobreza y estabilización de emergencia',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Designado por la Asamblea Legislativa en enero de 2002 tras la renuncia de De la Rúa, el default declarado por Rodríguez Saá, el corralito bancario y una parálisis total del sistema de pagos.',
    metrics: [
      {
        label: 'Pobreza (cierre)',
        value: '54,0%',
        delta: 'Pico histórico de 57,5% (oct. 2002)',
        signal: 'alerta',
        note: 'La devaluación licuó los salarios reales en más de 25% en un solo año.',
        source: 'INDEC EPH',
      },
      {
        label: 'Desocupación (cierre)',
        value: '17,8%',
        delta: 'Bajó desde pico récord 21,5% (mayo 2002)',
        signal: 'alerta',
        note: 'El Plan Jefes y Jefas de Hogar alcanzó a casi 2 millones de beneficiarios.',
        source: 'INDEC EPH',
      },
      {
        label: 'Inflación anual (2002)',
        value: '41,0%',
        delta: 'Frenó a 3,7% en 2003',
        signal: 'mixto',
        note: 'Pese a la devaluación de más del 200%, se evitó una hiperinflación descontrolada.',
        source: 'INDEC',
      },
      {
        label: 'Deuda pública (% PBI)',
        value: '146%',
        delta: 'Deuda en default + devaluación',
        signal: 'alerta',
        note: 'Salto contable al derrumbarse el PBI medido en dólares tras el fin del 1 a 1.',
        source: 'Secretaría de Finanzas',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Logró frenar la espiral inflacionaria tras la devaluación, reabrir el mercado cambiario, levantar el corralito (dic. 2002) y entregar la economía en rebote con superávit comercial y fiscal.',
      },
      {
        signal: 'mixto',
        text: 'Restauró retenciones a las exportaciones y lanzó el Plan Jefes y Jefas de Hogar para contener la emergencia social.',
      },
      {
        signal: 'alerta',
        text: 'Pesificación asimétrica con fuerte pérdida para ahorristas, pico histórico de pobreza (57,5%) y represión en Avellaneda (junio 2002) que aceleró el llamado a elecciones.',
      },
    ],
    analyses: [
      {
        id: '2002-2003-salida-convertibilidad',
        title: 'Salida de la Convertibilidad, pesificación asimétrica y estabilización',
        category: 'Crisis y estabilización',
        badge: 'En debate',
        claim:
          'El gobierno sostuvo que la pesificación era inevitable para evitar la quiebra masiva de deudores y bancos.',
        shortDebunk:
          'La medida licuó pasivos privados y logró reactivar la economía desde el segundo semestre de 2002, pero transfirió el costo a ahorristas y asalariados, llevando la pobreza al récord del 57,5% en octubre de 2002.',
        deepAnalysis:
          'Con la Ley de Emergencia Pública (enero 2002) se abandonó la paridad 1 a 1 tras 11 años. Los depósitos en dólares se pesificaron a $1,40 + CER mientras las deudas se pesificaron 1 a 1, generando un costo fiscal compensado con bonos públicos. Hacia fines de 2002, bajo la conducción de Roberto Lavagna en Economía, el dólar se estabilizó cerca de $3 y comenzó el rebote productivo.',
        dataPoints: [
          'PBI real (INDEC): -10,9% en 2002; inicio de recuperación en el 3° trimestre de 2002.',
          'Pobreza INDEC: 57,5% en octubre de 2002 y 54,0% en mayo de 2003.',
        ],
        source: 'INDEC · BCRA · Secretaría de Finanzas',
      },
    ],
  },
  {
    id: '1999-2001',
    period: '1999–2001',
    president: 'Fernando de la Rúa',
    shortName: 'De la Rúa',
    photoUrl: '/avatars/fernando-de-la-rua.jpg',
    title: 'Presidencia Fernando de la Rúa (1999–2001)',
    subtitle: 'Recesión en Convertibilidad, Blindaje, Megacanje, corralito y renuncia en diciembre de 2001',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Asumió en diciembre de 1999 en medio de una recesión iniciada en 1998 tras la devaluación de Brasil, con desocupación del 13,8%, déficit fiscal creciente y rigidez cambiaria por la Ley de Convertibilidad.',
    metrics: [
      {
        label: 'Pobreza (oct. 2001)',
        value: '38,3%',
        delta: 'vs. 26,7% en oct. 1999',
        signal: 'alerta',
        note: 'Casi 12 puntos de aumento en dos años de recesión continua y caída del empleo.',
        source: 'INDEC EPH',
      },
      {
        label: 'Desocupación (oct. 2001)',
        value: '18,3%',
        delta: 'vs. 13,8% en 1999',
        signal: 'alerta',
        note: 'Fuerte destrucción de empleo formal y expansión de cuasimonedas provinciales.',
        source: 'INDEC EPH',
      },
      {
        label: 'PBI per cápita (mandato)',
        value: '-7,6%',
        delta: 'Contracción en 2000 y 2001',
        signal: 'alerta',
        note: 'Deflación (-1,5% en 2001) acompañada de parálisis productiva y fuga de depósitos.',
        source: 'Banco Mundial / INDEC',
      },
      {
        label: 'Deuda pública (% PBI)',
        value: '53,7%',
        delta: 'Sin acceso al crédito externo',
        signal: 'alerta',
        note: 'Blindaje (2000) y Megacanje (2001) postergaron vencimientos a tasas insostenibles.',
        source: 'FMI / Secretaría de Finanzas',
      },
    ],
    highlights: [
      {
        signal: 'mixto',
        text: 'Mantuvo la estabilidad de precios nominales (deflación) al defender la Convertibilidad, pero a costa de una contracción severa de la actividad y el crédito.',
      },
      {
        signal: 'alerta',
        text: 'Recorte del 13% a salarios públicos y jubilaciones (Ley de Déficit Cero), Blindaje y Megacanje fallidos, corralito bancario (dic. 2001) y crisis social con 39 fallecidos que derivó en su renuncia.',
      },
    ],
    analyses: [
      {
        id: '1999-2001-corralito-colapso',
        title: 'Déficit Cero, Megacanje, corralito y colapso de la Convertibilidad',
        category: 'Crisis económica e institucional',
        badge: 'Alerta',
        claim:
          'El gobierno sostuvo que sostener el 1 a 1 mediante ajustes fiscales y acuerdos con el FMI evitaría el colapso financiero.',
        shortDebunk:
          'Los recortes procíclicos profundizaron la recesión, el FMI suspendió el desembolso en diciembre de 2001 y la fuga de depósitos forzó el corralito bancario, precipitando la mayor crisis institucional de la democracia.',
        deepAnalysis:
          'Sin moneda propia para absorber shocks externos (devaluación de Brasil en 1999 y tasas altas globales), la economía argentina encadenó caídas de PBI y recaudación. El Megacanje de junio de 2001 amplió plazos a tasas superiores al 14% anual en dólares, elevando la carga de intereses sin restaurar la solvencia.',
        dataPoints: [
          'PBI real (INDEC): -0,8% (2000) y -4,4% (2001).',
          'Fuga de depósitos en 2001: caída superior al 20% del stock bancario antes del Decreto 1570/01 (corralito).',
        ],
        source: 'INDEC · BCRA · FMI (IEO 2004)',
      },
    ],
  },
  {
    id: '1989-1999',
    period: '1989–1999',
    president: 'Carlos Menem',
    shortName: 'Menem',
    photoUrl: '/avatars/carlos-menem.jpg',
    title: 'Presidencias Carlos Menem (1989–1999)',
    subtitle: 'Fin de la hiperinflación, Ley de Convertibilidad 1 a 1, privatizaciones y desempleo de dos dígitos',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Asumió anticipadamente en julio de 1989 en medio de una hiperinflación superior al 3.000% anual, saqueos, reservas agotadas y pobreza cercana al 47% en el Gran Buenos Aires.',
    metrics: [
      {
        label: 'Inflación anual (cierre)',
        value: '-1,8%',
        delta: 'vs. 3.079% en 1989',
        signal: 'favorable',
        note: 'La Ley de Convertibilidad (abril 1991) erradicó la hiperinflación crónica.',
        source: 'INDEC',
      },
      {
        label: 'PBI per cápita (mandato)',
        value: '+31,5%',
        delta: 'Fuerte expansión 1991–1998',
        signal: 'favorable',
        note: 'Crecimiento impulsado por estabilidad, crédito e inversión, frenado en 1998–1999.',
        source: 'Banco Mundial / INDEC',
      },
      {
        label: 'Desocupación (cierre)',
        value: '13,8%',
        delta: 'Pico de 18,4% en mayo 1995',
        signal: 'alerta',
        note: 'El desempleo estructural saltó a dos dígitos tras la reconversión productiva y privatizaciones.',
        source: 'INDEC EPH',
      },
      {
        label: 'Pobreza (cierre)',
        value: '26,7%',
        delta: 'Bajó al 16% en 1994, subió en 1999',
        signal: 'mixto',
        note: 'Fuerte mejora inicial al frenar la hiperinflación; deterioro en el segundo mandato.',
        source: 'INDEC GBA',
      },
      {
        label: 'Deuda pública (% PBI)',
        value: '43%',
        delta: 'Creció en USD de ~65B a ~121B',
        signal: 'alerta',
        note: 'El ratio parecía moderado por el tipo de cambio fijo 1 a 1, pero era vulnerable a una devaluación.',
        source: 'Secretaría de Finanzas',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Erradicación de la hiperinflación mediante la Convertibilidad (1991), crecimiento del PBI per cápita (+31,5%), modernización de telecomunicaciones y creación del Mercosur.',
      },
      {
        signal: 'mixto',
        text: 'Privatizaciones masivas (YPF, ENTel, Aerolíneas, servicios públicos) y apertura comercial que atrajeron inversión pero desindustrializaron ramas locales.',
      },
      {
        signal: 'alerta',
        text: 'Salto del desempleo estructural a dos dígitos (pico 18,4% en 1995), fuerte aumento de la deuda externa en dólares, rigidez cambiaria sin salida ordenada y causas de corrupción/venta ilegal de armas.',
      },
    ],
    analyses: [
      {
        id: '1989-1999-convertibilidad-luces-sombras',
        title: 'Convertibilidad 1 a 1: fin de la hiperinflación vs. desempleo y vulnerabilidad externa',
        category: 'Estabilidad y empleo',
        badge: 'En debate',
        claim:
          'El régimen de Convertibilidad logró una década de estabilidad de precios y crecimiento inédito en Argentina.',
        shortDebunk:
          'Efectivamente eliminó la hiperinflación y expandió el PBI per cápita un 31,5% en 10 años, pero la apreciación cambiaria y la apertura abrupta dispararon el desempleo a dos dígitos (18,4% en 1995) y acumularon deuda en dólares sin red de salida.',
        deepAnalysis:
          'Mientras el primer mandato (1989–1995) cosechó el dividendo antiinflacionario y el ingreso de divisas por privatizaciones, el segundo mandato (1995–1999) enfrentó el Efecto Tequila, la crisis asiática y la devaluación brasileña de 1999 con déficit fiscal financiado con deuda externa, dejando una trampa macroeconómica severa para el gobierno siguiente.',
        dataPoints: [
          'IPC anual INDEC: 3.079% (1989), 1.344% (1990), 84% (1991), 3,9% (1994), -1,8% (1999).',
          'Desocupación urbana INDEC: 7,1% (oct. 1989) → 18,4% (mayo 1995) → 13,8% (oct. 1999).',
        ],
        source: 'INDEC · Banco Mundial · Secretaría de Finanzas',
      },
    ],
  },
  {
    id: '1983-1989',
    period: '1983–1989',
    president: 'Raúl Alfonsín',
    shortName: 'Alfonsín',
    photoUrl: '/avatars/raul-alfonsin.jpg',
    title: 'Presidencia Raúl Alfonsín (1983–1989)',
    subtitle: 'Recuperación democrática, Juicio a las Juntas, Plan Austral e hiperinflación de 1989',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Asumió en diciembre de 1983 tras 7 años de dictadura militar, heredando una deuda externa multiplicada (US$ 45.000M), inflación superior al 400% anual, déficit fiscal elevado y fuerzas armadas en tensión institucional.',
    metrics: [
      {
        label: 'Inflación anual (1989)',
        value: '3.079%',
        delta: 'Hiperinflación al cierre',
        signal: 'alerta',
        note: 'Tras la tregua del Plan Austral (1985), el desequilibrio fiscal derivó en hiperinflación.',
        source: 'INDEC',
      },
      {
        label: 'Pobreza (oct. 1989)',
        value: '47,3%',
        delta: 'vs. ~16% en 1983 (GBA)',
        signal: 'alerta',
        note: 'La hiperinflación de 1989 destruyó el poder adquisitivo y disparó la pobreza urbana.',
        source: 'INDEC GBA',
      },
      {
        label: 'PBI per cápita (mandato)',
        value: '-14,2%',
        delta: 'Década perdida latinoamericana',
        signal: 'alerta',
        note: 'Caída acumulada en un contexto de crisis regional de deuda y fuga de capitales.',
        source: 'Banco Mundial / INDEC',
      },
      {
        label: 'Desocupación (1989)',
        value: '7,1%',
        delta: 'Suba moderada vs. ~4% en 1983',
        signal: 'mixto',
        note: 'El ajuste del mercado laboral operó sobre todo por licuación salarial y no por despidos masivos.',
        source: 'INDEC EPH',
      },
      {
        label: 'Institucionalidad',
        value: 'Juicio a las Juntas',
        delta: 'CONADEP y consolidación democrática',
        signal: 'favorable',
        note: 'Primer proceso judicial civil en América Latina contra una dictadura militar y pacto de paz con Chile (Beagle).',
        source: 'Archivo Histórico / CSJN',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'Consolidación del sistema democrático, creación de la CONADEP, Juicio a las Juntas (1985), Ley de Divorcio Vincular, Patria Potestad Compartida y Tratado de Paz con Chile.',
      },
      {
        signal: 'mixto',
        text: 'El Plan Austral (1985) logró frenar transitoriamente la inflación durante un año sin recesión inicial, pero no resolvió el déficit fiscal estructural ni el peso de la deuda externa.',
      },
      {
        signal: 'alerta',
        text: 'Agotamiento económico, cesación de pagos de facto (1988), hiperinflación de 1989 (3.079%), salto de la pobreza al 47,3% y traspaso anticipado del mando 5 meses antes de término.',
      },
    ],
    analyses: [
      {
        id: '1983-1989-democracia-vs-hiperinflacion',
        title: 'Consolidación democrática y Juicio a las Juntas vs. colapso hiperinflacionario de 1989',
        category: 'Institucionalidad y macroeconomía',
        badge: 'En debate',
        claim:
          'El mandato fundó la democracia moderna argentina, pero terminó asfixiado por la crisis de deuda e hiperinflación.',
        shortDebunk:
          'Los registros históricos confirman ambos planos: logros institucionales irreversibles (Juicio a las Juntas, libertades civiles, paz con Chile) coexistieron con un deterioro económico severo (-14,2% de PBI per cápita e IPC de 3.079% en 1989).',
        deepAnalysis:
          'El gobierno enfrentó 13 paros generales de la CGT, tres levantamientos carapintadas (que derivaron en las leyes de Punto Final y Obediencia Debida) y la crisis de deuda latinoamericana. Tras fracasar el Plan Primavera en febrero de 1989 y agotarse las reservas del BCRA, la corrida cambiaria desencadenó la hiperinflación y el adelanto de la entrega del poder a Carlos Menem en julio de 1989.',
        dataPoints: [
          'IPC anual INDEC: 688% (1984), 385% (1985), 82% (1986, efecto Plan Austral), 175% (1987), 388% (1988), 3.079% (1989).',
          'Pobreza en Gran Buenos Aires (INDEC): pasó de ~16% (1983) a 47,3% (octubre 1989).',
        ],
        source: 'INDEC · Banco Mundial · Archivo CONADEP / CSJN',
      },
    ],
  },
  {
    id: '1976-1983',
    period: '1976–1983',
    president: 'Dictadura Militar (Proceso de Reorganización Nacional)',
    shortName: 'Dictadura (De facto)',
    title: 'Dictadura Militar · Gobierno de facto (1976–1983)',
    subtitle: 'Plan Martínez de Hoz, Tablita cambiaria, multiplicación ×6 de la deuda externa y terrorismo de Estado',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'El golpe de Estado del 24 de marzo de 1976 derrocó al gobierno constitucional en medio de una crisis inflacionaria (Rodrigazo) y violencia política, suspendiendo el Congreso, los partidos y las garantías constitucionales.',
    metrics: [
      {
        label: 'Deuda externa',
        value: 'US$ 45.100M',
        delta: 'vs. US$ 7.800M en 1975 (×5,8)',
        signal: 'alerta',
        note: 'Multiplicación histórica del endeudamiento, culminada con la estatización de deuda privada en 1982.',
        source: 'BCRA / FMI',
      },
      {
        label: 'Inflación anual (1983)',
        value: '433,7%',
        delta: 'Nunca perforó 100% tras 1978',
        signal: 'alerta',
        note: 'Pese a la apertura y la Tablita cambiaria, entregó una inflación superior a la de 1975.',
        source: 'INDEC',
      },
      {
        label: 'PBI per cápita (período)',
        value: '-10,8%',
        delta: 'Desindustrialización y crisis 1980',
        signal: 'alerta',
        note: 'La reforma financiera de 1977 y el atraso cambiario quebraron bancos e industrias locales.',
        source: 'Banco Mundial / Ferreres',
      },
      {
        label: 'Pobreza (GBA)',
        value: '~16%',
        delta: 'Más que triplicó el ~4,5% de 1974',
        signal: 'alerta',
        note: 'Fuerte retroceso de la participación salarial en el ingreso nacional.',
        source: 'INDEC / CEDLAS',
      },
    ],
    highlights: [
      {
        signal: 'alerta',
        text: 'Terrorismo de Estado: desapariciones forzadas, centros clandestinos y crímenes de lesa humanidad acreditados por la CONADEP y el Juicio a las Juntas (1985).',
      },
      {
        signal: 'alerta',
        text: 'Multiplicación de la deuda externa de US$ 7.800M a US$ 45.100M, reforma financiera de 1977, tablita cambiaria, estatización de deuda privada (1982) y guerra de Malvinas.',
      },
    ],
    analyses: [
      {
        id: '1976-1983-deuda-y-tablita',
        title: 'Tablita cambiaria, bicicleta financiera y multiplicación ×6 de la deuda externa',
        category: 'Deuda y desindustrialización',
        badge: 'Alerta',
        claim:
          'El plan económico de 1976–1981 prometía modernizar la estructura productiva y erradicar la inflación mediante apertura y desregulación financiera.',
        shortDebunk:
          'Los datos del BCRA e INDEC muestran lo contrario: la inflación cerró en 433,7% (1983), el PBI per cápita cayó 10,8%, el PBI industrial se contrajo ~15% y la deuda externa saltó de US$ 7.800M a US$ 45.100M.',
        deepAnalysis:
          'La combinación de tasas de interés locales libres con tipo de cambio pautado ("la Tablita", 1978–1981) incentivó el endeudamiento en dólares y la fuga de capitales. Al colapsar el esquema en 1981–1982, el BCRA absorbió buena parte de los pasivos externos privados mediante seguros de cambio, condicionando a toda la democracia posterior.',
        dataPoints: [
          'Deuda externa total (BCRA): US$ 7.875M (1975) → US$ 45.087M (1983).',
          'IPC anual INDEC: 444% (1976), 176% (1977), 175% (1978), 160% (1979), 101% (1980), 104% (1981), 165% (1982), 434% (1983).',
        ],
        source: 'BCRA · INDEC · Informe CONADEP · Ferreres',
      },
    ],
  },
  {
    id: '1973-1976',
    period: '1973–1976',
    president: 'Juan D. Perón / María Estela Martínez de Perón',
    shortName: 'Perón / Isabel',
    photoUrl: '/avatars/juan-domingo-peron.jpg',
    title: 'Tercer Peronismo (1973–1976)',
    subtitle: 'Pacto Social, muerte de Perón (1974), déficit fiscal del 12,5% PBI y Rodrigazo (1975)',
    isCurrent: false,
    status: 'active',
    heritageSummary:
      'Tras 18 años de proscripción del peronismo y gobiernos militares, el retorno democrático de 1973 partió con baja pobreza (~4,5% en GBA), industria activa, pero alta conflictividad política y puja distributiva.',
    metrics: [
      {
        label: 'Inflación anual (1975)',
        value: '335%',
        delta: 'vs. 24,2% en 1974 (Rodrigazo)',
        signal: 'alerta',
        note: 'El ajuste cambiario y tarifario de junio 1975 inauguró la era de inflación de tres dígitos.',
        source: 'INDEC',
      },
      {
        label: 'Resultado fiscal (1975)',
        value: '-12,5% PBI',
        delta: 'Financiado con emisión BCRA',
        signal: 'alerta',
        note: 'El agotamiento del Pacto Social y el congelamiento de precios dispararon el desequilibrio fiscal.',
        source: 'Min. Economía / Ferreres',
      },
      {
        label: 'Desocupación (1975)',
        value: '4,8%',
        delta: 'Pleno empleo relativo',
        signal: 'favorable',
        note: 'Baja desocupación urbana antes de la quiebra institucional de marzo de 1976.',
        source: 'INDEC EPH',
      },
      {
        label: 'Reservas BCRA (1975)',
        value: 'US$ 0,6B',
        delta: 'Crisis de balanza de pagos',
        signal: 'alerta',
        note: 'Atraso cambiario y cierre de mercados europeos de carne agotaron las divisas.',
        source: 'BCRA',
      },
    ],
    highlights: [
      {
        signal: 'favorable',
        text: 'El Pacto Social inicial (1973–1974) desaceleró transitoriamente la inflación al 24% anual, expandió salarios reales y sostuvo baja pobreza y desempleo.',
      },
      {
        signal: 'alerta',
        text: 'Tras la muerte de Perón (julio 1974), la escalada de violencia política, el déficit fiscal del 12,5% del PBI y el Rodrigazo (junio 1975) desataron inflación superior al 300% anual y la crisis que precedió al golpe de 1976.',
      },
    ],
    analyses: [
      {
        id: '1973-1976-pacto-social-rodrigazo',
        title: 'Del Pacto Social (1973) al Rodrigazo (1975): el inicio de la inflación de tres dígitos',
        category: 'Inflación y cuentas públicas',
        badge: 'Alerta',
        claim:
          'El congelamiento de precios, tarifas y tipo de cambio buscó sostener el salario real sin devaluar.',
        shortDebunk:
          'Al combinarse precios congelados con déficit fiscal creciente (-12,5% PBI en 1975) y shock petrolero externo, los desequilibrios acumulados estallaron en junio de 1975 con el "Rodrigazo" (devaluación >100% e IPC de 335%).',
        deepAnalysis:
          'El quiebre de 1975 marcó un punto de inflexión estructural en la economía argentina: a partir de ese año y durante los siguientes 16 años consecutivos, la inflación anual superó los tres dígitos, erosionando la moneda local y el ahorro doméstico.',
        dataPoints: [
          'IPC anual INDEC: 43,8% (1973), 24,2% (1974), 335% (1975).',
          'Déficit fiscal consolidado: pasó de ~4,5% del PBI (1973) a ~12,5% del PBI (1975).',
        ],
        source: 'INDEC · BCRA · O. Ferreres (Dos Siglos de Economía Argentina)',
      },
    ],
  },
];

export const GESTIONES = [
  ...BASE_GESTIONES,
  ...HISTORICAL_GESTIONES_1900,
];

export const CURRENT_GESTION = GESTIONES[0];
export const GESTION_BY_ID = Object.fromEntries(GESTIONES.map((g) => [g.id, g]));
