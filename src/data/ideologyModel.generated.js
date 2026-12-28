// ARCHIVO GENERADO AUTOMÁTICAMENTE por scripts/calibrate-ideology.mjs
// Combina votos reales (legislativeVotes.js) + expedientes verificados (public/seed/top9-candidates.json).

export const IDEOLOGY_MODEL = {
  "javier-milei": {
    "id": "javier-milei",
    "sourcesCount": 50,
    "confidence": "Alta",
    "scores": {
      "estado": 1.66,
      "industria": 1.78,
      "trabajo": 1.7,
      "tarifas": 1.66,
      "educacion": 1.66,
      "seguridad": 2,
      "exterior": 2,
      "deuda": 1.81,
      "soberania": -1.1
    },
    "breakdown": {
      "estado": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "El ajuste tenía que hacerlo la política.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó y promulgó la ley como Presidente de la Nación."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "favor",
            "badge": "A favor",
            "note": "Firmó el DNU 70/2023 en diciembre de 2023."
          }
        ],
        "excerpt": "Redujo ministerios de 18 a 8, recortó 29,7% real el gasto público y dictó 807 normas desregulatorias, incluyendo el DNU 70/2023 y la Ley Bases."
      },
      "industria": {
        "score": 1.78,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Sorprende la defensa encendida de los populistas en favor de la protección de la industria nacional subsidiada.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó y promulgó la ley como Presidente de la Nación."
          }
        ],
        "excerpt": "Eliminó las SIRA y retenciones a 4.400 bienes industriales, bajó aranceles a insumos y creó el RIGI y el RIMI, rechazando el proteccionismo subsidiado."
      },
      "trabajo": {
        "score": 1.7,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Aprobamos la ley de modernización laboral.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó y promulgó la ley como Presidente de la Nación."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó la restitución en 2024 (en 2023 había votado eliminarla como diputado)."
          }
        ],
        "excerpt": "Sancionó la reforma laboral 2026 y el RIMI, mientras se perdieron 274.000 empleos privados registrados y el salario mínimo cayó 40,8% real."
      },
      "tarifas": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Eliminar los subsidios económicos recalibrando la ecuación económica financiera del contrato.",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "contra",
            "badge": "En contra",
            "note": "Vetó la ley (Decreto 782/2024) alegando impacto fiscal."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "favor",
            "badge": "A favor",
            "note": "Firmó el DNU 70/2023 en diciembre de 2023."
          }
        ],
        "excerpt": "Redujo 53,5% real los subsidios energéticos desde 2023, derivando en alzas del 661% en servicios públicos frente a 344% de inflación acumulada."
      },
      "educacion": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Ambigua",
        "quote": "El gasto en educación también aumenta un 8% por encima de la inflación.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "contra",
            "badge": "En contra",
            "note": "Vetó la ley (Decreto 879/2024) por equilibrio fiscal."
          }
        ],
        "excerpt": "Impulsó el Plan Nacional de Alfabetización y vouchers, pero el Presupuesto 2026 cayó 47,7% real en Educación frente a 2023 y derogó el piso del 6% del PBI."
      },
      "seguridad": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Hemos terminado con los piquetes de una vez por todas.",
        "voteEvidence": [],
        "excerpt": "Implementó el protocolo antipiquetes (luego anulado judicialmente), el Plan Bandera y leyes antimafia y de reincidencia, con baja del 17% en homicidios."
      },
      "exterior": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Somos un eslabón natural de la cadena de valor estratégica de Occidente.",
        "voteEvidence": [],
        "excerpt": "Alineó la política exterior con Estados Unidos y Occidente, ratificó el acuerdo Mercosur-UE, incorporó cazas F-16 y rechazó ingresar a los BRICS."
      },
      "deuda": {
        "score": 1.81,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Nosotros bajamos 30.000 millones de dólares la deuda.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó y promulgó la ley como Presidente de la Nación."
          }
        ],
        "excerpt": "Cumplió vencimientos y redujo deuda con privados y organismos de 85% a 41% del PBI, aunque la deuda bruta total subió 32% hasta USD 489.634 millones."
      },
      "soberania": {
        "score": -1.1,
        "voteScore": null,
        "dossierScore": -1.1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La Agenda 2030 es un programa de gobierno supranacional de corte socialista.",
        "voteEvidence": [],
        "excerpt": "Rechazó frontalmente la Agenda 2030 en la ONU y retiró a Argentina de pactos multilaterales globales, aunque promueve plena apertura comercial y financiera con EE. UU."
      }
    }
  },
  "cristina-fernandez-de-kirchner": {
    "id": "cristina-fernandez-de-kirchner",
    "sourcesCount": 50,
    "confidence": "Alta",
    "scores": {
      "estado": -1.28,
      "industria": -1.07,
      "trabajo": -1.3,
      "tarifas": -1.28,
      "educacion": -1.33,
      "seguridad": -0.7,
      "exterior": -1,
      "deuda": -1.23,
      "soberania": 1.4
    },
    "breakdown": {
      "estado": {
        "score": -1.28,
        "voteScore": -1,
        "dossierScore": -1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "No basta con la consigna del \"Estado presente\" para resolver los problemas del país.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazo público; su bloque (UxP) votó en contra en ambas cámaras."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazo público; su bloque votó por el rechazo en el Senado."
          }
        ],
        "excerpt": "Estatizó AFJP (2008) e YPF (2012), pero en 2024 planteó revisar la eficiencia estatal y abrir empresas públicas a participación de capital privado."
      },
      "industria": {
        "score": -1.07,
        "voteScore": -1,
        "dossierScore": -1.1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "No podemos seguir atados a una economía primarizada.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazo público; su bloque (UxP) votó en contra en ambas cámaras."
          }
        ],
        "excerpt": "Impulsa un modelo industrialista con valor agregado, exige transferencia tecnológica al RIGI y recibió un plan industrial de 400 páginas del PJ."
      },
      "trabajo": {
        "score": -1.3,
        "voteScore": -1,
        "dossierScore": -1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Resulta ineludible discutir seriamente un plan de actualización laboral.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazo público; su bloque (UxP) votó en contra en ambas cámaras."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "UxP votó en contra de restituir la 4ta categoría."
          }
        ],
        "excerpt": "Alcanzó 53,2% de participación salarial en el PBI (2015) y avaló en 2025 la contrarreforma laboral del PJ: jornada de 42 horas y salario mínimo vital."
      },
      "tarifas": {
        "score": -1.28,
        "voteScore": -1,
        "dossierScore": -1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Subsidios a los servicios públicos que eran salarios directos.",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó la recomposición jubilatoria; UxP votó a favor e insistió contra el veto."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazo público; su bloque votó por el rechazo en el Senado."
          }
        ],
        "excerpt": "Sostuvo subsidios a servicios públicos como salario indirecto (generando déficit energético) y cuestionó aumentos tarifarios de hasta 1.000%."
      },
      "educacion": {
        "score": -1.33,
        "voteScore": -1,
        "dossierScore": -1.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Tenemos que ir a una escuela de jornada completa en serio.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó la ley universitaria y la marcha federal."
          }
        ],
        "excerpt": "Elevó el gasto educativo consolidado al 6,4% del PBI (Ley 26.075), creó 19 universidades nacionales y propuso jornada completa en barrios vulnerables."
      },
      "seguridad": {
        "score": -0.7,
        "voteScore": null,
        "dossierScore": -0.7,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Se debe desarrollar más inteligencia para desarmar la criminalidad organizada y policía de proximidad.",
        "voteEvidence": [],
        "excerpt": "Creó el Ministerio de Seguridad (2010) con operativos federales y en 2024 propuso inteligencia criminal, policía de proximidad y cámaras con IA."
      },
      "exterior": {
        "score": -1,
        "voteScore": null,
        "dossierScore": -1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Recuperando para el país una autonomía en materia de diseño y ejecución de políticas públicas.",
        "voteEvidence": [],
        "excerpt": "Defiende la soberanía en Malvinas ante la ONU, rechaza la tutela del FMI y propuso alianzas estratégicas multipolares para industrializar litio y energía."
      },
      "deuda": {
        "score": -1.23,
        "voteScore": -1,
        "dossierScore": -1.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El endeudamiento desmedido en dólares es veneno para nuestra economía bimonetaria.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazo público; su bloque (UxP) votó en contra en ambas cámaras."
          }
        ],
        "excerpt": "Bajó la deuda pública del 62,1% al 52,6% del PBI (2007–2015) y exige respetar la Ley 27.612 de Sostenibilidad de la Deuda frente a Milei y el FMI."
      },
      "soberania": {
        "score": 1.4,
        "voteScore": null,
        "dossierScore": 1.4,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Recuperando para el país una autonomía en materia de diseño y ejecución de políticas públicas.",
        "voteEvidence": [],
        "excerpt": "Impulsa el multilateralismo, la integración con BRICS y acuerdos estratégicos con China, combinando soberanía en Malvinas con adhesión a foros y agendas multilaterales."
      }
    }
  },
  "mauricio-macri": {
    "id": "mauricio-macri",
    "sourcesCount": 44,
    "confidence": "Media",
    "scores": {
      "estado": 1.28,
      "industria": 1.35,
      "trabajo": 1.3,
      "tarifas": 1.28,
      "educacion": 1,
      "seguridad": 1.5,
      "exterior": 1.5,
      "deuda": 1.38,
      "soberania": 1.2
    },
    "breakdown": {
      "estado": {
        "score": 1.28,
        "voteScore": 1,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Un Estado plagado de clientelismo, de despilfarro y corrupción.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó públicamente la ley; el bloque PRO votó a favor."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó el paquete de desregulación."
          }
        ],
        "excerpt": "Impulsó el Compromiso Federal para la Modernización del Estado con expediente electrónico y bajó el déficit primario de 3,8% a 0,4% del PBI en 2019."
      },
      "industria": {
        "score": 1.35,
        "voteScore": 1,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó públicamente la ley; el bloque PRO votó a favor."
          }
        ],
        "excerpt": "Eliminó las DJAI, impulsó la apertura comercial y la competitividad exportadora (2015–2019), en un período marcado por caídas del consumo y cierre de PyMEs industriales."
      },
      "trabajo": {
        "score": 1.3,
        "voteScore": 1,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Camuflaron el desempleo con empleo público, nos mintieron.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó públicamente la ley; el bloque PRO votó a favor."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "El bloque PRO votó a favor del paquete fiscal."
          }
        ],
        "excerpt": "Entre 2015 y 2019 el desempleo subió de 5,9% a 8,9%, se perdieron 230.000 empleos privados registrados y el salario real cayó entre 20% y 22%."
      },
      "tarifas": {
        "score": 1.28,
        "voteScore": 1,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Apoyó públicamente el veto presidencial; el PRO blindó el veto en Diputados."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó el paquete de desregulación."
          }
        ],
        "excerpt": "Redujo subsidios energéticos del 85% al 35%–40% del costo (2016–2019) con subas acumuladas de 1.300%–1.500% en gas y más de 3.400% en luz en AMBA."
      },
      "educacion": {
        "score": 1,
        "voteScore": 1,
        "dossierScore": 1,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Pese a que hubo más recursos, no hubo mejoras en escuelas ni en la seguridad.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "El PRO acompañó el veto presidencial en Diputados."
          }
        ],
        "excerpt": "Promovió la escolaridad desde los 3 años en 2016, cerró 2019 con 1,1% del PBI nacional en Educación y en 2024 el PRO impulsó declararla servicio esencial."
      },
      "seguridad": {
        "score": 1.5,
        "voteScore": null,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Estimamos en 3.400 homicidios por año, lo que representa un aumento de 40 por ciento.",
        "voteEvidence": [],
        "excerpt": "Reconstruyó el SNIC y entre 2015 y 2019 los homicidios dolosos bajaron 22,7% en el país (6,6 a 5,1) y 29,4% en Rosario, aunque subieron robos bonaerenses."
      },
      "exterior": {
        "score": 1.5,
        "voteScore": null,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Sin el apoyo de Estados Unidos, primero, que es el principal accionista.",
        "voteEvidence": [],
        "excerpt": "Articuló el respaldo diplomático de EE. UU., Europa y China ante el FMI en 2018, firmó el principio de acuerdo Mercosur-UE y revirtió la balanza a +USD 16.000M en 2019."
      },
      "deuda": {
        "score": 1.38,
        "voteScore": 1,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "En nuestro gobierno la deuda creció el 26% del PBI, en el gobierno kirchnerista creció el 38% del PBI.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó públicamente la ley; el bloque PRO votó a favor."
          }
        ],
        "excerpt": "La deuda pública bruta subió de 52,6% (2015) a 89,8% del PBI (2019) tras el acuerdo Stand-By con el FMI por USD 57.100 millones (USD 45.000M desembolsados)."
      },
      "soberania": {
        "score": 1.2,
        "voteScore": null,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Durante su presidencia (2015–2019) ratificó e integró los 17 ODS de la Agenda 2030 ante la ONU y hoy defiende el multilateralismo y la agenda ambiental frente a Milei."
      }
    }
  },
  "axel-kicillof": {
    "id": "axel-kicillof",
    "sourcesCount": 42,
    "confidence": "Media",
    "scores": {
      "estado": -1.33,
      "industria": -1,
      "trabajo": -1.36,
      "tarifas": -1.33,
      "educacion": -1.44,
      "seguridad": -0.8,
      "exterior": -0.8,
      "deuda": -1.37,
      "soberania": 1.8
    },
    "breakdown": {
      "estado": {
        "score": -1.33,
        "voteScore": -1,
        "dossierScore": -1.6,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Debe actuar como escudo y red ante la ausencia del Estado nacional.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Como Gobernador de PBA rechazó la ley y cuestionó el RIGI."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Se opuso públicamente e impulsó presentaciones judiciales desde PBA."
          }
        ],
        "excerpt": "Defiende un Estado presente como escudo y red ante el ajuste nacional, aunque en el 3T 2026 logró superávit primario (6,8%) recortando gastos de capital (-34% real)."
      },
      "industria": {
        "score": -1,
        "voteScore": -1,
        "dossierScore": -1,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Están destruyendo producción y trabajo nacional.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Como Gobernador de PBA rechazó la ley y cuestionó el RIGI."
          }
        ],
        "excerpt": "Rechazó el RIGI nacional y promulgó el RPIE bonaerense (Ley 15.510) con créditos productivos del Banco Provincia para PyMEs industriales."
      },
      "trabajo": {
        "score": -1.36,
        "voteScore": -1,
        "dossierScore": -1.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Sellamos el acuerdo paritario y salarial con prácticamente todos los trabajadores de la provincia.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Como Gobernador de PBA rechazó la ley y cuestionó el RIGI."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Se opuso a la restitución sobre trabajadores en relación de dependencia."
          }
        ],
        "excerpt": "Sostiene paritarias estatales y una planta provincial baja (37,6 cargos cada 1.000 habitantes), mientras denuncia el cierre de 9.452 empleadores en PBA (2023–2026)."
      },
      "tarifas": {
        "score": -1.33,
        "voteScore": -1,
        "dossierScore": -1.6,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Dejó de subir sin control la tarifa de luz y gas porque fue una decisión del gobierno provincial.",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó la recomposición y criticó el veto presidencial."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Se opuso públicamente e impulsó presentaciones judiciales desde PBA."
          }
        ],
        "excerpt": "Mediante la Ley 15.165 congeló tarifas de luz, gas y peajes por 180 días en 2020 y criticó en 2026 el recorte nacional de subsidios al transporte y zona fría."
      },
      "educacion": {
        "score": -1.44,
        "voteScore": -1,
        "dossierScore": -1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Sin Estado no hay educación.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó las marchas universitarias y la ley de financiamiento."
          }
        ],
        "excerpt": "Destinó $14,47 billones a la DGCyE e inauguró 148 escuelas hasta 2023, pero los salarios docentes cayeron 22,7% real desde 2019 al no compensar el FONID."
      },
      "seguridad": {
        "score": -0.8,
        "voteScore": null,
        "dossierScore": -0.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "En los seis años de gestión, la Provincia registró niveles de homicidios inferiores a los 25 años anteriores.",
        "voteEvidence": [],
        "excerpt": "Creó un fondo municipal de $71.500 millones tras la baja del FOFOFI y redujo los homicidios en PBA a 4,34 en 2024 y 4,2 preliminar en 2025, la menor tasa en 25 años."
      },
      "exterior": {
        "score": -0.8,
        "voteScore": null,
        "dossierScore": -0.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "No podemos tener una política que responda a intereses que no son los nuestros.",
        "voteEvidence": [],
        "excerpt": "Cultiva una agenda provincial directa con China (acuerdos con Sichuan, proyectos energéticos con Huawei y BRICS), respalda el multilateralismo y rechaza el alineamiento con EE. UU."
      },
      "deuda": {
        "score": -1.37,
        "voteScore": -1,
        "dossierScore": -1.5,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Hoy tenemos una deuda insostenible en la provincia y en la Nación; como la dejaron es impagable.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Como Gobernador de PBA rechazó la ley y cuestionó el RIGI."
          }
        ],
        "excerpt": "Reestructuró el 98% de los bonos externos bonaerenses en 2021 y cerró litigios en 2025, dejando el stock provincial en USD 12.112 millones (5,0% del PBG)."
      },
      "soberania": {
        "score": 1.8,
        "voteScore": null,
        "dossierScore": 1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Defiende el multilateralismo, alinea metas verdes y de desarrollo bonaerenses con créditos del BID y la CAF, y promueve vínculos estrechos con China y los BRICS."
      }
    }
  },
  "victoria-villarruel": {
    "id": "victoria-villarruel",
    "sourcesCount": 46,
    "confidence": "Alta",
    "scores": {
      "estado": 1.17,
      "industria": 0.73,
      "trabajo": 1.19,
      "tarifas": 1.11,
      "educacion": 0.89,
      "seguridad": 2,
      "exterior": 1.2,
      "deuda": 1.21,
      "soberania": -1.4
    },
    "breakdown": {
      "estado": {
        "score": 1.17,
        "voteScore": 1.13,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Desempató con su voto positivo en el Senado el 12 de junio de 2024."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Habilitó la sesión del Senado (donde fue rechazado) y defendió el decreto del Ejecutivo."
          }
        ],
        "excerpt": "Desempató la Ley Bases (37 a 36) y facultades delegadas, pero bajo su presidencia el Senado rechazó el DNU 70/2023 (42 a 25) y el DNU 656/2024 de la SIDE."
      },
      "industria": {
        "score": 0.73,
        "voteScore": 1.25,
        "dossierScore": 0.5,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Desempató con su voto positivo en el Senado el 12 de junio de 2024."
          }
        ],
        "excerpt": "No registra definiciones ni propuestas programáticas propias sobre política industrial en las fuentes consultadas."
      },
      "trabajo": {
        "score": 1.19,
        "voteScore": 1.17,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Desempató con su voto positivo en el Senado el 12 de junio de 2024."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Presidió la sesión donde se trató el paquete fiscal del oficialismo."
          }
        ],
        "excerpt": "Presidió la media sanción de la reforma laboral (42 a 30) en 2026 y defendió actualizaciones de dietas en el Senado."
      },
      "tarifas": {
        "score": 1.11,
        "voteScore": 1,
        "dossierScore": 1.2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Acompañó la postura del Poder Ejecutivo por equilibrio fiscal."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Habilitó la sesión del Senado (donde fue rechazado) y defendió el decreto del Ejecutivo."
          }
        ],
        "excerpt": "No registra declaraciones, votos diferenciados ni propuestas propias sobre tarifas de servicios públicos o subsidios."
      },
      "educacion": {
        "score": 0.89,
        "voteScore": 1,
        "dossierScore": 0.8,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Defendió la auditoría y el veto del Ejecutivo."
          }
        ],
        "excerpt": "Sin definiciones programáticas propias en educación o salud; su rol se limitó a presidir las sesiones del Senado."
      },
      "seguridad": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La función de las Fuerzas Armadas no es combatir a civiles.",
        "voteEvidence": [],
        "excerpt": "Rechaza reformar la Ley de Seguridad Interior para enviar militares contra narcos en Rosario y advierte que el gasto de Defensa cayó a 0,4% del PBI (SIPRI)."
      },
      "exterior": {
        "score": 1.2,
        "voteScore": null,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Ningún país colonialista nos va a amedrentar por una canción de cancha.",
        "voteEvidence": [],
        "excerpt": "Tildó de \"colonialista\" a Francia en 2024 y objetó en 2026 votar sin estudio suficiente el acuerdo ARTI con Estados Unidos."
      },
      "deuda": {
        "score": 1.21,
        "voteScore": 1.25,
        "dossierScore": 1.2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Desempató con su voto positivo en el Senado el 12 de junio de 2024."
          }
        ],
        "excerpt": "No registra definiciones, propuestas ni votos específicos propios sobre deuda pública o financiamiento externo."
      },
      "soberania": {
        "score": -1.4,
        "voteScore": null,
        "dossierScore": -1.4,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Ningún país colonialista nos va a amedrentar por una canción de cancha.",
        "voteEvidence": [],
        "excerpt": "Enfatiza la soberanía territorial (Malvinas), la defensa nacional y la cautela frente a imposiciones supranacionales o acuerdos externos sin estudio parlamentario."
      }
    }
  },
  "patricia-bullrich": {
    "id": "patricia-bullrich",
    "sourcesCount": 64,
    "confidence": "Alta",
    "scores": {
      "estado": 1.66,
      "industria": 1.42,
      "trabajo": 1.7,
      "tarifas": 1.66,
      "educacion": 1.39,
      "seguridad": 2,
      "exterior": 2,
      "deuda": 1.44,
      "soberania": -1
    },
    "breakdown": {
      "estado": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "El Estado no va a pagar por el uso de la fuerza de seguridad.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó la ley como Ministra de Seguridad del gabinete nacional."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "favor",
            "badge": "A favor",
            "note": "Refrendó el DNU 70/2023 como integrante del Poder Ejecutivo."
          }
        ],
        "excerpt": "En la Res. 943/2023 dispuso cobrar operativos en piquetes, pidió a CABA bajar el gasto público y respaldó el recorte del Estado nacional."
      },
      "industria": {
        "score": 1.42,
        "voteScore": 1.25,
        "dossierScore": 1.5,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó la ley como Ministra de Seguridad del gabinete nacional."
          }
        ],
        "excerpt": "No registra definiciones programáticas ni proyectos propios sobre política industrial o arancelaria en las fuentes."
      },
      "trabajo": {
        "score": 1.7,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "El empleo privado formal no crece desde hace casi 15 años.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó la ley como Ministra de Seguridad del gabinete nacional."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "favor",
            "badge": "A favor",
            "note": "Acompañó el paquete fiscal del Ejecutivo."
          }
        ],
        "excerpt": "Respaldó la reforma laboral citando la caída del empleo privado formal desde 2010 y relanzó el Servicio Cívico voluntario para jóvenes fuera de escuela y trabajo."
      },
      "tarifas": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "contra",
            "badge": "En contra",
            "note": "Respaldó el veto presidencial y criticó la fórmula opositora."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "favor",
            "badge": "A favor",
            "note": "Refrendó el DNU 70/2023 como integrante del Poder Ejecutivo."
          }
        ],
        "excerpt": "No registra propuestas, declaraciones ni medidas propias sobre tarifas de servicios públicos o subsidios en las fuentes."
      },
      "educacion": {
        "score": 1.39,
        "voteScore": 1.25,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Ambigua",
        "quote": "Se procederá a sancionar a aquellos que lleven niños que deben estar en la escuela.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "contra",
            "badge": "En contra",
            "note": "Respaldó el veto presidencial y exigió auditorías."
          }
        ],
        "excerpt": "En octubre de 2023 rechazó privatizar la educación pública por insostenible y en Seguridad ordenó sancionar a quienes lleven niños en edad escolar a piquetes."
      },
      "seguridad": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La ley no se cumple a medias. Se cumple o no se cumple y nosotros la vamos a cumplir.",
        "voteEvidence": [],
        "excerpt": "Implementó el Protocolo Antipiquetes (Res. 943/2023) y el Plan Bandera (1.800 efectivos en Rosario); los homicidios rosarinos cayeron 56% entre 2023 y 2025."
      },
      "exterior": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Rechazó en el Council of the Americas (2023) el ingreso argentino a los BRICS por Rusia e Irán, y promueve alineamiento occidental con EE. UU. sin romper el Mercosur."
      },
      "deuda": {
        "score": 1.44,
        "voteScore": 1.25,
        "dossierScore": 1.5,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó la ley como Ministra de Seguridad del gabinete nacional."
          }
        ],
        "excerpt": "No registra propuestas ni gestiones propias documentadas sobre renegociación de deuda pública o acuerdos con el FMI."
      },
      "soberania": {
        "score": -1,
        "voteScore": null,
        "dossierScore": -1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Acompaña el rechazo oficialista a la Agenda 2030 y a los BRICS, priorizando el alineamiento estratégico occidental con EE. UU. e Israel y acuerdos bilaterales."
      }
    }
  },
  "guillermo-moreno": {
    "id": "guillermo-moreno",
    "sourcesCount": 50,
    "confidence": "Alta",
    "scores": {
      "estado": -0.83,
      "industria": -1.7,
      "trabajo": -1.06,
      "tarifas": -1.11,
      "educacion": -1,
      "seguridad": 1.1,
      "exterior": -1.7,
      "deuda": -1.08,
      "soberania": -2
    },
    "breakdown": {
      "estado": {
        "score": -0.83,
        "voteScore": -1,
        "dossierScore": -0.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El peronismo es la comunidad organizada: un gobierno esclavo de un pueblo libre.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por considerarlos desindustrializantes."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Cuestionó la legalidad y el impacto económico del DNU."
          }
        ],
        "excerpt": "Propone un Estado planificador y comunidad organizada con superávits gemelos (fiscal y comercial) y primacía del Congreso frente a los DNU."
      },
      "industria": {
        "score": -1.7,
        "voteScore": -1,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El objetivo central tiene que ser reindustrializar la Argentina.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por considerarlos desindustrializantes."
          }
        ],
        "excerpt": "Impulsa la reindustrialización urbana, administración del comercio exterior frente a importaciones chinas y sustitución selectiva con mercados de referencia."
      },
      "trabajo": {
        "score": -1.06,
        "voteScore": -1,
        "dossierScore": -1.1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La sociedad que nosotros tenemos que construir es con trabajo; el trabajo es el ordenador.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por considerarlos desindustrializantes."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó el aumento de presión impositiva sobre salarios."
          }
        ],
        "excerpt": "Defiende un modelo trabajo-céntrico con paritarias libres, meta distributiva 60/40, desocupación menor al 3% y rechazo a la precarización en aplicaciones."
      },
      "tarifas": {
        "score": -1.11,
        "voteScore": -1,
        "dossierScore": -1.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Las tarifas son las que terminan definiendo la rentabilidad empresaria.",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Defendió recomponer ingresos previsionales."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Cuestionó la legalidad y el impacto económico del DNU."
          }
        ],
        "excerpt": "Plantea tarifas energéticas y alimentos ordenados por costos primos de producción, criticando aumentos tarifarios sin auditoría de costos empresariales."
      },
      "educacion": {
        "score": -1,
        "voteScore": -1,
        "dossierScore": -1,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Vamos a presentar un libro sobre la cátedra de economía peronista.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó el presupuesto universitario público."
          }
        ],
        "excerpt": "Cuestiona la hegemonía de la escuela austríaca en las facultades, promueve cátedras de economía peronista y su espacio rechaza el veto al financiamiento universitario."
      },
      "seguridad": {
        "score": 1.1,
        "voteScore": null,
        "dossierScore": 1.1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Hay que declarar la emergencia en seguridad.",
        "voteEvidence": [],
        "excerpt": "Propone declarar la emergencia en seguridad con policías provinciales bajo mando presidencial, combatir el narcotráfico en barrios cerrados y reequipar a las FF. AA."
      },
      "exterior": {
        "score": -1.7,
        "voteScore": null,
        "dossierScore": -1.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Gobernamos con balanza comercial favorable; por lo tanto hay equilibrio en el sector externo.",
        "voteEvidence": [],
        "excerpt": "Denuncia déficit de cuenta corriente cambiaria (-USD 1.122M en 1T 2026) y plantea una política comercial soberana con balanza comercial superavitaria."
      },
      "deuda": {
        "score": -1.08,
        "voteScore": -1,
        "dossierScore": -1.1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El alquiler anual no puede ser más del 2% del valor de la hectárea.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por considerarlos desindustrializantes."
          }
        ],
        "excerpt": "Rechaza el superávit oficial por capitalizar intereses de LECAPs y propone pagar deuda con Ley de Arrendamientos (tope 2%), retenciones núcleo y bono a 25 años."
      },
      "soberania": {
        "score": -2,
        "voteScore": null,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Si sos chinófilo, te olvidás de la industria.",
        "voteEvidence": [],
        "excerpt": "Declara agotado el globalismo liberal, rechaza la Agenda 2030 y critica frontalmente el vínculo comercial con China por destruir el empleo industrial argentino."
      }
    }
  },
  "juan-grabois": {
    "id": "juan-grabois",
    "sourcesCount": 61,
    "confidence": "Alta",
    "scores": {
      "estado": -1.44,
      "industria": -1.42,
      "trabajo": -1.48,
      "tarifas": -1.44,
      "educacion": -1.49,
      "seguridad": -1.3,
      "exterior": -1.7,
      "deuda": -1.6,
      "soberania": 1.3
    },
    "breakdown": {
      "estado": {
        "score": -1.44,
        "voteScore": -1,
        "dossierScore": -1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Lograr que toda familia tenga un techo, todo campesino tierra, todo trabajador sus derechos.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó la ley y el RIGI; sus diputados en UxP votaron en contra."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Impulsó amparos judiciales contra el DNU."
          }
        ],
        "excerpt": "Defiende un Estado activo y redistributivo: impulsó la Ley 27.453 de Barrios Populares, defendió el FISU (1.278 obras) y propuso un plan habitacional de USD 24.000M."
      },
      "industria": {
        "score": -1.42,
        "voteScore": -1,
        "dossierScore": -1.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Para que la IA no nos tenga de enclave como un data center.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó la ley y el RIGI; sus diputados en UxP votaron en contra."
          }
        ],
        "excerpt": "Propone convertir a Buenos Aires en polo informático frente a enclaves de IA, impulsar la Ley de Envases y revisar beneficios impositivos a grandes plataformas."
      },
      "trabajo": {
        "score": -1.48,
        "voteScore": -1,
        "dossierScore": -1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Planteamos la adopción del salario básico universal como una medida para mitigar los daños del acuerdo.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó la ley y el RIGI; sus diputados en UxP votaron en contra."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Se opuso a restituir Ganancias mientras se bajaba Bienes Personales."
          }
        ],
        "excerpt": "Coautor de la Ley 27.345 de Emergencia Social, litiga por el monotributo social e impulsó el Salario Básico Universal para 7,5 millones de trabajadores informales."
      },
      "tarifas": {
        "score": -1.44,
        "voteScore": -1,
        "dossierScore": -1.8,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó el aumento jubilatorio y repudió el veto."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Impulsó amparos judiciales contra el DNU."
          }
        ],
        "excerpt": "No registra definiciones programáticas propias sobre cuadros tarifarios en las fuentes consultadas, más allá de reclamos generales por acceso a gas natural."
      },
      "educacion": {
        "score": -1.49,
        "voteScore": -1,
        "dossierScore": -1.9,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Se puede hacer una transformación sideral.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Participó y apoyó la ley y marchas universitarias."
          }
        ],
        "excerpt": "Docente de la UBA, encabezó clases públicas universitarias y reclamó una transformación educativa bonaerense contra programas obsoletos."
      },
      "seguridad": {
        "score": -1.3,
        "voteScore": null,
        "dossierScore": -1.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Implacables contra el narcotráfico, contra el crimen organizado y contra el dinero sucio.",
        "voteEvidence": [],
        "excerpt": "Prometió mano dura contra el narcotráfico y el dinero sucio rumbo a 2027, tras criticar en 2024 el uso de gendarmes en protestas sociales."
      },
      "exterior": {
        "score": -1.7,
        "voteScore": null,
        "dossierScore": -1.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "En un contexto de integración latinoamericana y justicia social.",
        "voteEvidence": [],
        "excerpt": "Promueve la integración latinoamericana frente a la hegemonía de EE. UU. y defiende lazos comerciales y financieros con China y el sur global."
      },
      "deuda": {
        "score": -1.6,
        "voteScore": -1,
        "dossierScore": -1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Al FMI no le van a faltar excusas para enviarnos al default. Es una pistola sobre las sienes de la Argentina.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó la ley y el RIGI; sus diputados en UxP votaron en contra."
          }
        ],
        "excerpt": "Rechazó el acuerdo con el FMI de 2022 (sus tres diputados no lo votaron) y exigió investigar la fuga de capitales y el préstamo de 2018 en el Congreso."
      },
      "soberania": {
        "score": 1.3,
        "voteScore": null,
        "dossierScore": 1.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "En un contexto de integración latinoamericana y justicia social.",
        "voteEvidence": [],
        "excerpt": "Adhiere a la agenda ambiental y de derechos globales, promueve la integración latinoamericana y su espacio impulsa acuerdos comerciales y financieros con China."
      }
    }
  },
  "myriam-bregman": {
    "id": "myriam-bregman",
    "sourcesCount": 71,
    "confidence": "Alta",
    "scores": {
      "estado": -1.6,
      "industria": -1.42,
      "trabajo": -1.7,
      "tarifas": -1.62,
      "educacion": -1.55,
      "seguridad": -2,
      "exterior": -2,
      "deuda": -1.81,
      "soberania": 1.1
    },
    "breakdown": {
      "estado": {
        "score": -1.6,
        "voteScore": -1.12,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Le están dando a Milei ese poder de monarca.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputada nacional (FIT-U) en abril de 2024."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Exigió su rechazo inmediato en el Congreso y la Justicia."
          }
        ],
        "excerpt": "Rechazó facultades delegadas en la Ley Bases y el DNU 70/23, impulsó equiparar dietas políticas al salario docente (3609-D-2026) y defendió empresas estatales."
      },
      "industria": {
        "score": -1.42,
        "voteScore": -1.25,
        "dossierScore": -1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Esta fábrica tiene que preservar los puestos de trabajo.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputada nacional (FIT-U) en abril de 2024."
          }
        ],
        "excerpt": "Respaldó a 900 obreros de FATE para sostener la producción local, rechazó derogar la Ley 25.542 del libro y propone estatizar la industria energética."
      },
      "trabajo": {
        "score": -1.7,
        "voteScore": -1.25,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "A este gobierno hay que derrotarlo empezando por tirar abajo la nefasta reforma laboral.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputada nacional (FIT-U) en abril de 2024."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra de restituir Ganancias sobre salarios."
          }
        ],
        "excerpt": "Presentó el proyecto 6561-D-2026 para derogar la Ley 27.802 laboral y propone reducir la jornada a 6 horas y 5 días sin rebaja salarial."
      },
      "tarifas": {
        "score": -1.62,
        "voteScore": -1.16,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La ley indica que la tarifa se tiene que establecer en base al salario mínimo, vital y móvil.",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "favor",
            "badge": "A favor",
            "note": "Su bloque (FIT-U) impulsó aumento mayor y votó contra el veto."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Exigió su rechazo inmediato en el Congreso y la Justicia."
          }
        ],
        "excerpt": "Presentó un amparo judicial contra la suba de más de 500% del subte porteño y exige atar las tarifas de servicios públicos al salario mínimo."
      },
      "educacion": {
        "score": -1.55,
        "voteScore": -1,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Se propone poner a la educación como servicio esencial, pero no como derecho.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó las marchas; FIT-U votó a favor e insistió contra el veto."
          }
        ],
        "excerpt": "Rechazó declarar esencial la educación en la Ley Bases para resguardar el derecho a huelga y exigió blindar el presupuesto universitario y docente."
      },
      "seguridad": {
        "score": -2,
        "voteScore": null,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El derecho a la protesta es el primero de los derechos.",
        "voteEvidence": [],
        "excerpt": "Impugnó el protocolo antipiquetes (Res. 943/23, anulado en 2025), rechaza bajar la imputabilidad a 14 años y cuestiona la militarización de la seguridad."
      },
      "exterior": {
        "score": -2,
        "voteScore": null,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Somos una fuerza política que cuestiona la injerencia económica y política de su país en el nuestro.",
        "voteEvidence": [],
        "excerpt": "Rechazó reunirse con el embajador de EE. UU. por injerencia, cuestionó el respaldo a Gran Bretaña en Malvinas y pidió romper relaciones con Israel."
      },
      "deuda": {
        "score": -1.81,
        "voteScore": -1.25,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Por pagarle al FMI una deuda fraudulenta que contrajeron los ahora socios de Milei.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputada nacional (FIT-U) en abril de 2024."
          }
        ],
        "excerpt": "Califica de fraudulenta e ilegítima la deuda con el FMI, rechaza los acuerdos de ajuste y exige desconocer su pago para priorizar salarios y salud."
      },
      "soberania": {
        "score": 1.1,
        "voteScore": null,
        "dossierScore": 1.1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Desde el internacionalismo socialista rechaza la injerencia del FMI y EE. UU., pero adhiere a agendas internacionales de derechos humanos, género y ambiente."
      }
    }
  },
  "karina-milei": {
    "id": "karina-milei",
    "sourcesCount": 49,
    "confidence": "Alta",
    "scores": {
      "estado": 1.66,
      "industria": 1.78,
      "trabajo": 1.7,
      "tarifas": 1.66,
      "educacion": 1.66,
      "seguridad": 2,
      "exterior": 2,
      "deuda": 1.81,
      "soberania": -1
    },
    "breakdown": {
      "estado": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Articuló políticamente la sanción como Secretaria General de la Presidencia."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "favor",
            "badge": "A favor",
            "note": "Integrante del núcleo ejecutivo impulsor del decreto."
          }
        ],
        "excerpt": "Asumió por Decreto 12/2023 tras limitar la norma antinepotismo y elevó 219% el presupuesto de su Secretaría al absorber Cultura, Marca País e Inversiones."
      },
      "industria": {
        "score": 1.78,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Articuló políticamente la sanción como Secretaria General de la Presidencia."
          }
        ],
        "excerpt": "No registra definiciones, proyectos ni medidas propias sobre política industrial o apertura comercial en las fuentes."
      },
      "trabajo": {
        "score": 1.7,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Ambigua",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Articuló políticamente la sanción como Secretaria General de la Presidencia."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "favor",
            "badge": "A favor",
            "note": "Impulsó el paquete fiscal del oficialismo."
          }
        ],
        "excerpt": "Pese al recorte estatal general de La Libertad Avanza, su Secretaría incorporó 269 trabajadores en ocho meses y designó allegados partidarios."
      },
      "tarifas": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "contra",
            "badge": "En contra",
            "note": "Respaldó el veto presidencial y la estrategia parlamentaria de LLA."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "favor",
            "badge": "A favor",
            "note": "Integrante del núcleo ejecutivo impulsor del decreto."
          }
        ],
        "excerpt": "No registra declaraciones, iniciativas ni intervenciones propias en materia de tarifas de servicios públicos o subsidios."
      },
      "educacion": {
        "score": 1.66,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "contra",
            "badge": "En contra",
            "note": "Respaldó el veto presidencial."
          }
        ],
        "excerpt": "Sin definiciones sobre presupuesto universitario ni paritarias; su única intervención registrada fue lanzar en 2025 la agrupación estudiantil secundaria Bases."
      },
      "seguridad": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "No registra declaraciones ni planes propios de seguridad ciudadana; su rol documentado fue la disputa interna por el control político de áreas de Defensa e Inteligencia."
      },
      "exterior": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "No representan la posición del Gobierno.",
        "voteEvidence": [],
        "excerpt": "Absorbió Marca País y la Agencia de Inversiones desde Cancillería e intervino ante la embajada de Francia en julio de 2024 para desautorizar a Villarruel."
      },
      "deuda": {
        "score": 1.81,
        "voteScore": 1.25,
        "dossierScore": 2,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Articuló políticamente la sanción como Secretaria General de la Presidencia."
          }
        ],
        "excerpt": "No registra posturas, declaraciones ni gestiones propias respecto de la deuda pública o acuerdos con el FMI."
      },
      "soberania": {
        "score": -1,
        "voteScore": null,
        "dossierScore": -1,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "No registra declaraciones programáticas propias sobre Agenda 2030, globalismo o organismos multilaterales en las fuentes consultadas."
      }
    }
  },
  "nicolas-del-cano": {
    "id": "nicolas-del-cano",
    "sourcesCount": 50,
    "confidence": "Alta",
    "scores": {
      "estado": -1.6,
      "industria": -1.42,
      "trabajo": -1.7,
      "tarifas": -1.62,
      "educacion": -1.66,
      "seguridad": -2,
      "exterior": -2,
      "deuda": -1.81,
      "soberania": 1.1
    },
    "breakdown": {
      "estado": {
        "score": -1.6,
        "voteScore": -1.12,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Un legislador no tiene que ser un privilegiado.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputado nacional (FIT-U)."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Impulsó sesiones especiales para rechazar el DNU en Diputados."
          }
        ],
        "excerpt": "Propone nacionalizar la banca, el comercio exterior y empresas privatizadas bajo control obrero, y que todo funcionario cobre igual que un docente."
      },
      "industria": {
        "score": -1.42,
        "voteScore": -1.25,
        "dossierScore": -1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La falta de dólares para los insumos de la industria nacional; la sangría de recursos es enorme.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputado nacional (FIT-U)."
          }
        ],
        "excerpt": "Denuncia la falta de dólares para insumos de la industria nacional por fuga de capitales y plantea expropiar grandes mineras y anular el pacto YPF-Chevron."
      },
      "trabajo": {
        "score": -1.7,
        "voteScore": -1.25,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Queremos hacer un gran movimiento de lucha histórica similar al que conquistó las 8 horas.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputado nacional (FIT-U)."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputado nacional."
          }
        ],
        "excerpt": "Impulsa reducir la jornada a 6 horas sin rebaja salarial en las 12.000 grandes empresas para crear un millón de empleos; votó contra la reforma laboral 2026."
      },
      "tarifas": {
        "score": -1.62,
        "voteScore": -1.16,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Este acuerdo no solamente va a traer mayor inflación, sino además los tarifazos.",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor de la insistencia contra el veto presidencial."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Impulsó sesiones especiales para rechazar el DNU en Diputados."
          }
        ],
        "excerpt": "Propone reestatizar luz, gas y agua bajo control de trabajadores y usuarios para frenar tarifazos, y presentó en 2026 el proyecto 3445-D-2026 de emergencia crediticia."
      },
      "educacion": {
        "score": -1.66,
        "voteScore": -1.25,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Que a los docentes y al resto de los trabajadores se les reponga lo perdido en sus salarios.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor de la ley y de rechazar el veto en Diputados."
          }
        ],
        "excerpt": "Reclama recomposición salarial docente con cláusula gatillo y restitución del FONID; votó a favor del financiamiento universitario y contra el Presupuesto 2027."
      },
      "seguridad": {
        "score": -2,
        "voteScore": null,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Vamos a manifestarnos y a marchar por las calles porque no estamos en estado de sitio. Esto es inconstitucional.",
        "voteEvidence": [],
        "excerpt": "Rechaza el protocolo antipiquetes de Bullrich por inconstitucional y denuncia criminalización de la protesta social."
      },
      "exterior": {
        "score": -2,
        "voteScore": null,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Las Malvinas son argentinas. Y nuestras tierras también.",
        "voteEvidence": [],
        "excerpt": "Plantea el monopolio estatal del comercio exterior, rechaza la injerencia del FMI y defendió en 2026 la soberanía sobre Malvinas y la ley de tierras."
      },
      "deuda": {
        "score": -1.81,
        "voteScore": -1.25,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Para invertir las prioridades, proponemos romper con el FMI y decirle no al pago de la deuda.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra como diputado nacional (FIT-U)."
          }
        ],
        "excerpt": "Propone romper con el FMI y desconocer la deuda externa para financiar salarios y jubilaciones; votó en contra del acuerdo de USD 45.000 millones en 2022."
      },
      "soberania": {
        "score": 1.1,
        "voteScore": null,
        "dossierScore": 1.1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Sostiene una perspectiva internacionalista antiimperialista que rechaza el FMI y el alineamiento con EE. UU., defendiendo agendas globales de derechos y ambiente."
      }
    }
  },
  "sergio-massa": {
    "id": "sergio-massa",
    "sourcesCount": 47,
    "confidence": "Alta",
    "scores": {
      "estado": -0.67,
      "industria": -0.72,
      "trabajo": -0.7,
      "tarifas": -0.61,
      "educacion": -1,
      "seguridad": 0.8,
      "exterior": -0.2,
      "deuda": -0.4,
      "soberania": 1.2
    },
    "breakdown": {
      "estado": {
        "score": -0.67,
        "voteScore": -1,
        "dossierScore": -0.4,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "¿Sabés qué es el GDE? ¿Cómo vas a presidir si no conocés el Estado?",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "El Frente Renovador (UxP) votó en contra en Diputados y Senado."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Su espacio rechazó el decreto."
          }
        ],
        "excerpt": "Defiende un Estado presente y articulador: impulsó orden fiscal gradual (2,4% de déficit primario en 2022), lotes en tierras fiscales y un Gobierno de Unidad Nacional."
      },
      "industria": {
        "score": -0.72,
        "voteScore": -1,
        "dossierScore": -0.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Milei propone abrir la economía. No quiero volver a la etapa de la Argentina en que cerraron las PyMEs.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "El Frente Renovador (UxP) votó en contra en Diputados y Senado."
          }
        ],
        "excerpt": "Rechaza la apertura irrestricta para proteger PyMEs; eliminó retenciones a economías regionales en 2023 y propuso alivio impositivo a la producción local."
      },
      "trabajo": {
        "score": -0.7,
        "voteScore": -1,
        "dossierScore": -0.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "He propuesto transformar los planes sociales en puestos de trabajo.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "El Frente Renovador (UxP) votó en contra en Diputados y Senado."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Había impulsado la eliminación de la 4ta categoría en 2023; su bloque votó en contra."
          }
        ],
        "excerpt": "Sancionó la Ley 27.725 que eliminó Ganancias de cuarta categoría, defendió paritarias libres y propuso convertir planes sociales en empleo registrado."
      },
      "tarifas": {
        "score": -0.61,
        "voteScore": -1,
        "dossierScore": -0.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "El bloque de UxP impulsó la recomposición y votó contra el veto."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Su espacio rechazó el decreto."
          }
        ],
        "excerpt": "Aplicó desde agosto de 2022 la segmentación tarifaria de luz, gas y agua con tope de 400 kWh/mes, ahorrando 0,2 puntos del PBI en subsidios energéticos."
      },
      "educacion": {
        "score": -1,
        "voteScore": -1,
        "dossierScore": -1,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "8 puntos del PBI van a estar asignados a la inversión educativa.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó públicamente la marcha federal universitaria."
          }
        ],
        "excerpt": "Defiende la universidad pública gratuita; propuso destinar 8% del PBI a educación, abrir 700 jardines maternales, duplicar escuelas técnicas y sumar robótica."
      },
      "seguridad": {
        "score": 0.8,
        "voteScore": null,
        "dossierScore": 0.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La seguridad no es de jurisdicciones, la seguridad es un derecho a que vos seas dueño de la calle.",
        "voteEvidence": [],
        "excerpt": "Reivindica el COT de Tigre (800 cámaras y baja del 69,8% en robo automotor según CESVI) y propuso replicarlo en 140 ciudades con una agencia federal en Rosario."
      },
      "exterior": {
        "score": -0.2,
        "voteScore": null,
        "dossierScore": -0.2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "No se debe regir por ideologías y caprichos.",
        "voteEvidence": [],
        "excerpt": "Promueve relaciones comerciales pragmáticas con Brasil, China y el Mercosur, renovó el swap chino, reivindicó Malvinas y cobró peaje en la hidrovía."
      },
      "deuda": {
        "score": -0.4,
        "voteScore": -1,
        "dossierScore": -0.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "No se utilizará el saldo de adelantos del Tesoro en lo que resta del año.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "El Frente Renovador (UxP) votó en contra en Diputados y Senado."
          }
        ],
        "excerpt": "Renegoció con el FMI usando yuanes del swap chino y DEGs de Qatar, cuestionó los sobrecargos del Fondo en el G20 e incumplió la meta fiscal 2023 (2,9% vs 1,9%)."
      },
      "soberania": {
        "score": 1.2,
        "voteScore": null,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "No se debe regir por ideologías y caprichos.",
        "voteEvidence": [],
        "excerpt": "Promueve un multilateralismo pragmático: renovó el swap con China, integró el G20 y gestionó financiamiento con organismos internacionales (BID, CAF y FMI)."
      }
    }
  },
  "jorge-macri": {
    "id": "jorge-macri",
    "sourcesCount": 40,
    "confidence": "Media",
    "scores": {
      "estado": 1.11,
      "industria": 1.14,
      "trabajo": 1.18,
      "tarifas": 1.17,
      "educacion": -0.01,
      "seguridad": 1.6,
      "exterior": 1.3,
      "deuda": 1.15,
      "soberania": 0.8
    },
    "breakdown": {
      "estado": {
        "score": 1.11,
        "voteScore": 1,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "En esta Ciudad se bajan impuestos.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Jefe de Gobierno de CABA respaldó la sanción de la ley."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó el rumbo desregulador con matices locales."
          }
        ],
        "excerpt": "Eliminó más de 20 áreas ministeriales en acuerdo con LLA y sancionó el Presupuesto 2027 porteño de $24,09 billones con equilibrio fiscal y rebajas de ABL y patentes."
      },
      "industria": {
        "score": 1.14,
        "voteScore": 1,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "En 2027 subimos el tope para que más PyMEs industriales dejen de pagar Ingresos Brutos.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Jefe de Gobierno de CABA respaldó la sanción de la ley."
          }
        ],
        "excerpt": "Elevó 25% el tope de exención de Ingresos Brutos para PyMEs industriales porteñas hasta $3.110 millones anuales (90% del sector) y fijó alícuota industrial del 1%."
      },
      "trabajo": {
        "score": 1.18,
        "voteScore": 1,
        "dossierScore": 1.3,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Buenos Aires no se hizo grande poniéndole la pata encima a los que trabajan, invierten y producen.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Jefe de Gobierno de CABA respaldó la sanción de la ley."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Beneficiaba la recaudación coparticipable de jurisdicciones."
          }
        ],
        "excerpt": "Digitalizó el presentismo docente por huella dactilar, aplicó recortes de contratos y gestiona una brecha de precariedad del 69,3% en villas frente al 19,2% formal."
      },
      "tarifas": {
        "score": 1.17,
        "voteScore": 1,
        "dossierScore": 1.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Alineado con la postura fiscal del PRO."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó el rumbo desregulador con matices locales."
          }
        ],
        "excerpt": "Aplicó ajustes mensuales en subte, colectivos y peajes de IPC más 2% en 2026 (subte a $1.684) y propuso llevar el boleto a $2.104 en 2027 por Decreto 390/26."
      },
      "educacion": {
        "score": -0.01,
        "voteScore": -1,
        "dossierScore": 0.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Expresó apoyo a la UBA pidiendo diálogo y auditorías."
          }
        ],
        "excerpt": "Destinó 19,7% del Presupuesto 2027 a Educación e implementó Gemini desde 5° grado bajo Buenos Aires Aprende, con fusión de escuelas y cierre de 50 cursos de adultos."
      },
      "seguridad": {
        "score": 1.6,
        "voteScore": null,
        "dossierScore": 1.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La seguridad de los porteños es nuestra prioridad máxima.",
        "voteEvidence": [],
        "excerpt": "Redujo el delito casi 30% en 2025 con 36.512 detenciones y mínimo de robos en 25 años, aunque las alcaidías porteñas duplican su capacidad de alojamiento."
      },
      "exterior": {
        "score": 1.3,
        "voteScore": null,
        "dossierScore": 1.3,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "No registra definiciones programáticas propias sobre política exterior nacional en las fuentes consultadas."
      },
      "deuda": {
        "score": 1.15,
        "voteScore": 1,
        "dossierScore": 1.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Después de meses de trabajo conjunto, diálogo permanente con el ministro de Economía, Luis Caputo.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Jefe de Gobierno de CABA respaldó la sanción de la ley."
          }
        ],
        "excerpt": "Acordó con Nación saldar $813.000 millones de deuda de coparticipación 2025 en bonos a 7 meses, manteniendo el reclamo judicial por USD 6.000 millones (2020–2023)."
      },
      "soberania": {
        "score": 0.8,
        "voteScore": null,
        "dossierScore": 0.8,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "No registra definiciones programáticas propias sobre Agenda 2030 o arquitectura multilateral global en las fuentes consultadas."
      }
    }
  },
  "martin-lousteau": {
    "id": "martin-lousteau",
    "sourcesCount": 46,
    "confidence": "Alta",
    "scores": {
      "estado": -0.89,
      "industria": -0.72,
      "trabajo": -0.26,
      "tarifas": -0.95,
      "educacion": -1.39,
      "seguridad": -0.2,
      "exterior": 0.9,
      "deuda": 0.14,
      "soberania": 1.4
    },
    "breakdown": {
      "estado": {
        "score": -0.89,
        "voteScore": -1.25,
        "dossierScore": -0.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El Estado tiene que demostrar que puede bajar impuestos y mejorar la calidad de los bienes y servicios.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra en el Senado (presentó dictamen propio de minoría)."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó por el rechazo del DNU 70/2023 en el Senado en marzo de 2024."
          }
        ],
        "excerpt": "Excluyó a Aerolíneas, Correo y RTA de privatizaciones en su dictamen propio de Ley Bases y exigió terminar obras públicas con más del 75% de avance."
      },
      "industria": {
        "score": -0.72,
        "voteScore": -1.25,
        "dossierScore": -0.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Mi primera pelea fue para que no intervinieran en el precio de la leche en polvo.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra en el Senado (presentó dictamen propio de minoría)."
          }
        ],
        "excerpt": "En su dictamen de Ley Bases disolvió el RIGI por considerarlo excesivamente generoso para grandes capitales frente a las PyMEs e impulsó proyectos de GNL y minería."
      },
      "trabajo": {
        "score": -0.26,
        "voteScore": -1.25,
        "dossierScore": 0.4,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra en el Senado (presentó dictamen propio de minoría)."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra del paquete fiscal del Ejecutivo en el Senado."
          }
        ],
        "excerpt": "Propuso en su dictamen laboral estandarizar multas, incentivar la formalización de PyMEs y actualizar la ultraactividad de convenios colectivos."
      },
      "tarifas": {
        "score": -0.95,
        "voteScore": -1.25,
        "dossierScore": -0.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor de la recomposición jubilatoria en el Senado."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó por el rechazo del DNU 70/2023 en el Senado en marzo de 2024."
          }
        ],
        "excerpt": "En el Senado (2022) advirtió contra el atraso tarifario por su impacto en el déficit fiscal, proponiendo esquemas sostenibles sin subsidios regresivos."
      },
      "educacion": {
        "score": -1.39,
        "voteScore": -1.25,
        "dossierScore": -1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor de la ley universitaria en el Senado."
          }
        ],
        "excerpt": "Votó a favor del financiamiento universitario, presentó el Expediente 1092/24 de emergencia universitaria y propuso actualizar partidas bimestralmente por inflación."
      },
      "seguridad": {
        "score": -0.2,
        "voteScore": null,
        "dossierScore": -0.2,
        "hasEvidence": true,
        "clarity": "Ambigua",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Preside desde agosto de 2024 la Bicameral de Inteligencia, votó contra el DNU de fondos reservados de la SIDE y exigió control estatal sobre Nucleoeléctrica."
      },
      "exterior": {
        "score": 0.9,
        "voteScore": null,
        "dossierScore": 0.9,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "No registra una plataforma propia de política exterior en el archivo consultado, más allá de críticas puntuales a los viajes presidenciales."
      },
      "deuda": {
        "score": 0.14,
        "voteScore": -1.25,
        "dossierScore": 0.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Evitarle mayores dolores al pueblo argentino.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "contra",
            "badge": "En contra",
            "note": "Votó en contra en el Senado (presentó dictamen propio de minoría)."
          }
        ],
        "excerpt": "Votó a favor del acuerdo con el FMI en el Senado (2022) para evitar el default, reclamando reducir déficit fiscal, emisión monetaria y acumular reservas."
      },
      "soberania": {
        "score": 1.4,
        "voteScore": null,
        "dossierScore": 1.4,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Defiende la cooperación multilateral, los estándares de la OCDE y organismos internacionales, marcando distancia del aislacionismo libertario."
      }
    }
  },
  "maximiliano-pullaro": {
    "id": "maximiliano-pullaro",
    "sourcesCount": 52,
    "confidence": "Alta",
    "scores": {
      "estado": 0.73,
      "industria": 0.51,
      "trabajo": 0.82,
      "tarifas": 0.22,
      "educacion": -0.61,
      "seguridad": 1.8,
      "exterior": 0.8,
      "deuda": 0.77,
      "soberania": 0.8
    },
    "breakdown": {
      "estado": {
        "score": 0.73,
        "voteScore": 1,
        "dossierScore": 0.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Cuando el Estado no ejerce su rol, alguien ocupa ese lugar y nunca es para cuidar a la sociedad.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Gobernador de Santa Fe acompañó la sanción tras negociar retenciones."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó el orden fiscal con reclamos por industria y biodiesel."
          }
        ],
        "excerpt": "Impulsó la reforma constitucional santafesina 2025, la Ley 14.283 para bajar el déficit previsional y sostuvo obra pública provincial frente al recorte nacional."
      },
      "industria": {
        "score": 0.51,
        "voteScore": 1,
        "dossierScore": 0.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "No le vamos a permitir a ningún gobierno nacional que venga por más retenciones al campo y a la industria.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Gobernador de Santa Fe acompañó la sanción tras negociar retenciones."
          }
        ],
        "excerpt": "Lanzó el programa Genera (hasta $300 millones para energía productiva) y créditos con el CFI, rechazando cualquier suba de retenciones al campo y la industria."
      },
      "trabajo": {
        "score": 0.82,
        "voteScore": 1,
        "dossierScore": 0.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Nosotros somos gente de trabajo en cada pueblo y en cada ciudad.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Gobernador de Santa Fe acompañó la sanción tras negociar retenciones."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó el paquete fiscal por su impacto coparticipable en provincias."
          }
        ],
        "excerpt": "Aplicó el plus Asistencia Perfecta a docentes, subió aportes estatales al 21% con la Ley 14.283 y fijó piso salarial policial de $1.350.000 en 2026."
      },
      "tarifas": {
        "score": 0.22,
        "voteScore": -0.25,
        "dossierScore": 0.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Nos vamos a arreglar, vamos a readecuar las tarifas y vamos a salir adelante.",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó la necesidad de recomponer haberes sin romper el equilibrio fiscal."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó el orden fiscal con reclamos por industria y biodiesel."
          }
        ],
        "excerpt": "Ante el corte nacional de $1.500 millones mensuales al transporte, mantuvo $2.000 millones provinciales y advirtió que readecuaría tarifas de forma gradual."
      },
      "educacion": {
        "score": -0.61,
        "voteScore": -1,
        "dossierScore": -0.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El futuro de Santa Fe está en sus escuelas, con los niños aprendiendo.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Defendió el presupuesto de las universidades públicas (UNR/UNL)."
          }
        ],
        "excerpt": "Eliminó la no repitencia secundaria el 11/12/2023, escaló el Plan Raíz de alfabetización a 104.827 alumnos e inauguró 25 edificios escolares en Santa Fe."
      },
      "seguridad": {
        "score": 1.8,
        "voteScore": null,
        "dossierScore": 1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "No hay seguridad en la calle si no hay control en las cárceles.",
        "voteEvidence": [],
        "excerpt": "Articuló el Plan Bandera, sumó 2.000 policías y 7.000 cámaras, invirtió $119.000 millones en cárceles de alto perfil y bajó homicidios provinciales a 210 en 2025."
      },
      "exterior": {
        "score": 0.8,
        "voteScore": null,
        "dossierScore": 0.8,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "No registra definiciones programáticas propias sobre política exterior nacional, más allá de misiones comerciales provinciales."
      },
      "deuda": {
        "score": 0.77,
        "voteScore": 1,
        "dossierScore": 0.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Firmamos un acuerdo para que se reconozca y se empiece a saldar lo que le corresponde a los santafesinos.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Como Gobernador de Santa Fe acompañó la sanción tras negociar retenciones."
          }
        ],
        "excerpt": "Judicializó ante la Corte una deuda previsional nacional de $1,5–$2 billones y en 2026 firmó acuerdos de cobro con ANSES ($120.000M) y el REOR."
      },
      "soberania": {
        "score": 0.8,
        "voteScore": null,
        "dossierScore": 0.8,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "No registra definiciones propias sobre Agenda 2030 o globalismo, enfocándose en misiones exportadoras provinciales."
      }
    }
  },
  "martin-llaryora": {
    "id": "martin-llaryora",
    "sourcesCount": 43,
    "confidence": "Media",
    "scores": {
      "estado": 0.73,
      "industria": 0.16,
      "trabajo": 0.82,
      "tarifas": 0.16,
      "educacion": -0.61,
      "seguridad": 1,
      "exterior": 0.8,
      "deuda": 0.7,
      "soberania": 1.8
    },
    "breakdown": {
      "estado": {
        "score": 0.73,
        "voteScore": 1,
        "dossierScore": 0.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Es hora de darle instrumentos al gobierno; por más que uno no esté de acuerdo es momento de acompañar.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Los diputados cordobeses que responden a su gestión votaron a favor en general."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó con reparos sobre biocombustibles y retenciones."
          }
        ],
        "excerpt": "Administra Córdoba con Presupuesto 2025 superior a $9 billones, superávit fiscal, $935.398 millones en obra pública y apoyo legislativo inicial a la Ley Bases."
      },
      "industria": {
        "score": 0.16,
        "voteScore": 1,
        "dossierScore": -0.2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Los biocombustibles industrializan y generan miles de puestos de trabajo, además de mejorar la competitividad.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Los diputados cordobeses que responden a su gestión votaron a favor en general."
          }
        ],
        "excerpt": "Impulsó la nueva Ley de Biocombustibles junto a Pullaro y Frigerio, defendió la cadena del maní y reclamó eliminar retenciones y ampliar gasoductos productivos."
      },
      "trabajo": {
        "score": 0.82,
        "voteScore": 1,
        "dossierScore": 0.7,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Sigamos defendiendo la producción, porque gobernar es generar trabajo y ustedes son parte de eso.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Los diputados cordobeses que responden a su gestión votaron a favor en general."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó la recomposición de recursos coparticipables."
          }
        ],
        "excerpt": "Atribuye al parate nacional el salto del desempleo en Gran Córdoba al 10,9% y 47,7% de informalidad en 2026, mientras el sindicato estatal alerta por contratos."
      },
      "tarifas": {
        "score": 0.16,
        "voteScore": -0.25,
        "dossierScore": 0.5,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Sus legisladores acompañaron la fórmula y votaron contra el veto."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Acompañó con reparos sobre biocombustibles y retenciones."
          }
        ],
        "excerpt": "No registra definiciones programáticas propias sobre tarifas nacionales en las fuentes consultadas, más allá de reportes fiscales acordados con Nación."
      },
      "educacion": {
        "score": -0.61,
        "voteScore": -1,
        "dossierScore": -0.3,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Defendió el financiamiento de la UNC y las universidades nacionales."
          }
        ],
        "excerpt": "Asigna 47% de la inversión social provincial a Educación, creó la Red de Educación Superior con 185 institutos en la UPC y reclamó por el FONID y universidades."
      },
      "seguridad": {
        "score": 1,
        "voteScore": null,
        "dossierScore": 1,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "",
        "voteEvidence": [],
        "excerpt": "Destina 21% de la inversión social 2025 a Seguridad y el 98% del impuesto inmobiliario rural ($251.000 millones) a infraestructura, conectividad y patrullas rurales."
      },
      "exterior": {
        "score": 0.8,
        "voteScore": null,
        "dossierScore": 0.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Nuestro país niega el cambio climático. En Córdoba no y además seguimos la Agenda 2030.",
        "voteEvidence": [],
        "excerpt": "Alinea la producción exportadora cordobesa con la Agenda 2030, compara el corte de biocombustibles con Brasil y EE. UU. y rechaza castigar exportaciones."
      },
      "deuda": {
        "score": 0.7,
        "voteScore": 1,
        "dossierScore": 0.6,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Ahora es momento de que el gobierno nacional cumpla con la ley.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Los diputados cordobeses que responden a su gestión votaron a favor en general."
          }
        ],
        "excerpt": "Pactó con ANSES $60.000 millones ante la Corte y compensó $142.959 millones con Nación, dejando un saldo de $295.746 millones a pagar hasta diciembre de 2027."
      },
      "soberania": {
        "score": 1.8,
        "voteScore": null,
        "dossierScore": 1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Nuestro país niega el cambio climático. En Córdoba no y además seguimos la Agenda 2030.",
        "voteEvidence": [],
        "excerpt": "Adhiere explícitamente a la Agenda 2030 y a la agenda climática global en la gestión cordobesa, diferenciándose del rechazo del Gobierno nacional."
      }
    }
  },
  "miguel-angel-pichetto": {
    "id": "miguel-angel-pichetto",
    "sourcesCount": 51,
    "confidence": "Alta",
    "scores": {
      "estado": 0.67,
      "industria": -0.11,
      "trabajo": 1.1,
      "tarifas": 0.09,
      "educacion": -0.4,
      "seguridad": 1.5,
      "exterior": 1,
      "deuda": 0.91,
      "soberania": -1.1
    },
    "breakdown": {
      "estado": {
        "score": 0.67,
        "voteScore": 0.63,
        "dossierScore": 0.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Se puede avanzar a un modelo de empresas mixtas, con participación del Estado y capital privado.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor en general como jefe del bloque Hacemos/Encuentro Federal en Diputados."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "abstencion",
            "badge": "Abstención / Ausente",
            "note": "Planteó reformas vía leyes en lugar de mega-DNU."
          }
        ],
        "excerpt": "Votó facultades delegadas en la Ley Bases y propuso empresas mixtas ante déficits públicos, pero luego defendió al INTA y al INTI frente a la demolición estatal."
      },
      "industria": {
        "score": -0.11,
        "voteScore": 1.25,
        "dossierScore": -0.7,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "El Estado tiene la responsabilidad de defender el entramado productivo.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor en general como jefe del bloque Hacemos/Encuentro Federal en Diputados."
          }
        ],
        "excerpt": "Impulsó aranceles al acero chino, objetó el Decreto 1366/2026 del RIGI y criticó la apertura importadora irrestricta ante la crisis de fábricas nacionales."
      },
      "trabajo": {
        "score": 1.1,
        "voteScore": 1.25,
        "dossierScore": 1,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "El proyecto de reforma laboral que presentó la diputada Diez es aberrante.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor en general como jefe del bloque Hacemos/Encuentro Federal en Diputados."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "favor",
            "badge": "A favor",
            "note": "Acompañó el restablecimiento en el paquete fiscal."
          }
        ],
        "excerpt": "Acotó la reforma laboral de Ley Bases de 60 a 14 artículos sin tocar sindicatos, retomó tres puntos del DNU 70/2023 y rechazó reformas laborales extremas."
      },
      "tarifas": {
        "score": 0.09,
        "voteScore": -0.78,
        "dossierScore": 0.8,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor de la fórmula jubilatoria y rechazó el veto presidencial."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "abstencion",
            "badge": "Abstención / Ausente",
            "note": "Planteó reformas vía leyes en lugar de mega-DNU."
          }
        ],
        "excerpt": "No registra definiciones programáticas propias sobre cuadros tarifarios, salvo menciones a zonas frías en la Ley Bases y auditorías a CAMMESA."
      },
      "educacion": {
        "score": -0.4,
        "voteScore": -1.25,
        "dossierScore": 0.3,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "La propuesta no es ir a buscar si alguien se robó una partida, es ver cómo están las universidades.",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor de la ley universitaria y de rechazar el veto en Diputados."
          }
        ],
        "excerpt": "Votó a favor del financiamiento universitario citando su costo de 0,14% del PBI según la OPC e impulsó auditorías de la AGN sobre la UBA."
      },
      "seguridad": {
        "score": 1.5,
        "voteScore": null,
        "dossierScore": 1.5,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Debemos recuperar el sentido de la patria y fortalecer las Fuerzas Armadas para que cuiden la frontera.",
        "voteEvidence": [],
        "excerpt": "Propuso una Agencia Federal antinarco, delegar el narcomenudeo a provincias, desplegar militares en fronteras y expulsar a extranjeros que cometan delitos."
      },
      "exterior": {
        "score": 1,
        "voteScore": null,
        "dossierScore": 1,
        "hasEvidence": true,
        "clarity": "Ambigua",
        "quote": "Mientras la Justicia demora, se pueden concretar esas ventas, con grave riesgo para el patrimonio nacional.",
        "voteEvidence": [],
        "excerpt": "Criticó la apertura importadora desde China, relativizó el impacto económico de la cercanía con Trump y judicializó la venta de tierras a extranjeros del DNU 70/23."
      },
      "deuda": {
        "score": 0.91,
        "voteScore": 1.25,
        "dossierScore": 0.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "En la medida que haya una propuesta seria que se eleve al Congreso la acompañaremos para evitar el default.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "favor",
            "badge": "A favor",
            "note": "Votó a favor en general como jefe del bloque Hacemos/Encuentro Federal en Diputados."
          }
        ],
        "excerpt": "Apoyó acordar con el FMI en 2022 para evitar el default y exigió en 2025 que toda nueva deuda o swap pase por el Congreso nacional."
      },
      "soberania": {
        "score": -1.1,
        "voteScore": null,
        "dossierScore": -1.1,
        "hasEvidence": true,
        "clarity": "Ambigua",
        "quote": "Mientras la Justicia demora, se pueden concretar esas ventas, con grave riesgo para el patrimonio nacional.",
        "voteEvidence": [],
        "excerpt": "Combina defensa del interés nacional (aranceles al acero chino, límites a venta de tierras a extranjeros) con rechazo a agendas progresistas globales."
      }
    }
  },
  "cesar-biondini": {
    "id": "cesar-biondini",
    "sourcesCount": 38,
    "confidence": "Media",
    "scores": {
      "estado": -0.89,
      "industria": -1.56,
      "trabajo": -0.88,
      "tarifas": -1,
      "educacion": -0.73,
      "seguridad": 2,
      "exterior": -1.8,
      "deuda": -1.23,
      "soberania": -2
    },
    "breakdown": {
      "estado": {
        "score": -0.89,
        "voteScore": -1,
        "dossierScore": -0.8,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por postura nacionalista-proteccionista."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Criticó la desregulación y apertura de tierras/empresas estratégicas."
          }
        ],
        "excerpt": "Propone ampliar capacidades estatales locales con policía judicial, microredes energéticas y control soberano sobre recursos estratégicos."
      },
      "industria": {
        "score": -1.56,
        "voteScore": -1,
        "dossierScore": -1.8,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Lo peor de los argentinos es mejor que cualquier extranjero.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por postura nacionalista-proteccionista."
          }
        ],
        "excerpt": "Defiende al empresariado nacional frente al capital extranjero en Vaca Muerta y criticó la disputa del gobierno de Milei con Techint en febrero de 2026."
      },
      "trabajo": {
        "score": -0.88,
        "voteScore": -1,
        "dossierScore": -0.8,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "Una de ellas busca generar en cuatro años unos 150 mil puestos de empleo.",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por postura nacionalista-proteccionista."
          },
          {
            "lawId": "ganancias-2024",
            "lawTitle": "Restitución de Ganancias",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Se manifestó contra impuestos al salario."
          }
        ],
        "excerpt": "Señaló la falta de empleo como problema central en CABA y prometió un plan local para generar 150.000 puestos de trabajo en cuatro años (La Ciudad Debate 2025)."
      },
      "tarifas": {
        "score": -1,
        "voteScore": -1,
        "dossierScore": -1,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "movilidad-jubilatoria-2024",
            "lawTitle": "Aumento de Movilidad Jubilatoria y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Respaldó el aumento a jubilados."
          },
          {
            "lawId": "dnu-70-2023",
            "lawTitle": "DNU 70/2023",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Criticó la desregulación y apertura de tierras/empresas estratégicas."
          }
        ],
        "excerpt": "No registra definiciones ni propuestas propias sobre tarifas o subsidios de servicios públicos en las fuentes consultadas."
      },
      "educacion": {
        "score": -0.73,
        "voteScore": -1,
        "dossierScore": -0.5,
        "hasEvidence": false,
        "clarity": "Sin definiciones",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "financiamiento-universitario-2024",
            "lawTitle": "Financiamiento Universitario y Veto",
            "code": "apoyo",
            "badge": "Apoyó (sin banca)",
            "note": "Defendió la universidad pública con arancelamiento a extranjeros."
          }
        ],
        "excerpt": "No registra propuestas ni declaraciones propias sobre presupuesto escolar, universidades o política educativa en el archivo."
      },
      "seguridad": {
        "score": 2,
        "voteScore": null,
        "dossierScore": 2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Planteamos la reforma de la policía de la Ciudad.",
        "voteEvidence": [],
        "excerpt": "Plantea reformar la Policía de la Ciudad y crear una policía judicial especializada en CABA bajo la doctrina de tolerancia cero del Frente Patriota Federal."
      },
      "exterior": {
        "score": -1.8,
        "voteScore": null,
        "dossierScore": -1.8,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Milei quiere convertir a la Argentina en un protectorado de Estados Unidos.",
        "voteEvidence": [],
        "excerpt": "Sostiene una postura nacionalista contraria al alineamiento con Estados Unidos y acusó en octubre de 2025 a Milei de buscar un protectorado."
      },
      "deuda": {
        "score": -1.23,
        "voteScore": -1,
        "dossierScore": -1.3,
        "hasEvidence": true,
        "clarity": "Parcial",
        "quote": "",
        "voteEvidence": [
          {
            "lawId": "ley-bases-2024",
            "lawTitle": "Ley Bases y Paquete Fiscal",
            "code": "rechazo",
            "badge": "Rechazó (sin banca)",
            "note": "Rechazó públicamente la ley y el RIGI por postura nacionalista-proteccionista."
          }
        ],
        "excerpt": "Como precandidato presidencial en agosto de 2023 (Crónica TV), manifestó su rechazo frontal a los acuerdos con el Fondo Monetario Internacional."
      },
      "soberania": {
        "score": -2,
        "voteScore": null,
        "dossierScore": -2,
        "hasEvidence": true,
        "clarity": "Definida",
        "quote": "Milei quiere convertir a la Argentina en un protectorado de Estados Unidos.",
        "voteEvidence": [],
        "excerpt": "Sostiene un nacionalismo soberanista frontal contrario al globalismo, la Agenda 2030 y el alineamiento subordinado con potencias extranjeras."
      }
    }
  }
};
