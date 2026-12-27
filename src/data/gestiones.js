/**
 * Datos estructurados por gestión presidencial (independientes de los perfiles personales).
 * Permite auditar la actualidad nacional (Gestión Actual 2023–2027) y conservar archivos históricos
 * de gestiones anteriores (2019–2023, 2015–2019, 2007–2015) con la misma vara verificable.
 */

export const GESTIONES = [
  {
    id: '2023-2027',
    period: '2023–2027',
    title: 'Gestión Actual (2023–2027)',
    subtitle: 'Poder Ejecutivo Nacional · Análisis macroeconómico, institucional y social verificable',
    isCurrent: true,
    status: 'active',
    heritageSummary:
      'Al asumir en diciembre de 2023, la economía registraba una inflación interanual del 160,9% (nov. 2023), reservas netas negativas (~-US$ 11.200 millones), brecha cambiaria superior al 150%, deuda comercial con importadores cercana a US$ 50.000 millones y un elevado déficit financiero consolidado.',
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
    title: 'Gestión Anterior (2019–2023)',
    subtitle: 'Presidencia Alberto Fernández · Pandemia, acuerdo FMI, emisión e inflación de 211%',
    isCurrent: false,
    status: 'upcoming',
    heritageSummary:
      'En preparación: expediente completo de la gestión 2019–2023 con datos oficiales de INDEC, BCRA, FMI y auditorías públicas.',
    highlights: [],
    analyses: [],
  },
  {
    id: '2015-2019',
    period: '2015–2019',
    title: 'Gestión Anterior (2015–2019)',
    subtitle: 'Presidencia Mauricio Macri · Salida del cepo, deuda externa, acuerdo FMI 2018 y recesión',
    isCurrent: false,
    status: 'upcoming',
    heritageSummary:
      'En preparación: expediente completo de la gestión 2015–2019 con datos oficiales de INDEC, BCRA, FMI y auditorías públicas.',
    highlights: [],
    analyses: [],
  },
  {
    id: '2007-2015',
    period: '2007–2015',
    title: 'Gestiones Anteriores (2007–2015)',
    subtitle: 'Presidencias Cristina Fernández de Kirchner · AUH, YPF, cepo cambiario, INDEC y déficit energético',
    isCurrent: false,
    status: 'upcoming',
    heritageSummary:
      'En preparación: expediente completo de las gestiones 2007–2015 con series históricas oficiales y verificaciones académicas.',
    highlights: [],
    analyses: [],
  },
];

export const CURRENT_GESTION = GESTIONES[0];
export const GESTION_BY_ID = Object.fromEntries(GESTIONES.map((g) => [g.id, g]));
