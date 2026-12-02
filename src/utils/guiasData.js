export const GUIAS = [
    {
        slug: 'armar-cartera-inversiones-argentina',
        title: 'Cómo Estructurar una Cartera de Inversiones en Argentina (Guía Educativa 2026)',
        metaTitle: 'Cómo Armar una Cartera de Inversiones en Argentina: Conceptos y Diversificación',
        description: 'Metodología conceptual para estructurar un portafolio diversificado en Argentina con acciones locales, CEDEARs, bonos soberanos e instrumentos de renta fija.',
        category: 'Inversiones y Portafolio',
        readTime: '7 min',
        publishedAt: '2026-08-15',
        updatedAt: '2026-12-01',
        author: 'Equipo de Contenido Financiero — Infopeso',
        directAnswer: 'A nivel metodológico y teórico, la teoría de portafolios sugiere diversificar el riesgo combinando diferentes clases de activos: CEDEARs de empresas globales para cobertura frente a fluctuaciones del tipo de cambio, acciones del mercado local vinculadas a sectores productivos clave y títulos de renta fija soberana o corporativa según el horizonte temporal del inversor.',
        sections: [
            {
                heading: '1. Perfiles de Riesgo y Horizontes Temporales Teóricos',
                content: `En la literatura financiera, la distribución de activos se analiza en base a la tolerancia a la volatilidad:
                
- **Enfoque Conservador:** Prioriza la preservación del capital y flujos predecibles. Suele estudiar activos de renta fija de corto plazo y CEDEARs de sectores defensivos de consumo masivo.
- **Enfoque Moderado:** Busca equilibrio entre crecimiento patrimonial y variabilidad. Combina títulos públicos, empresas energéticas y tecnológicas consolidadas.
- **Enfoque Agresivo:** Tolera mayores fluctuaciones de precios en el corto plazo a cambio de potencial de apreciación a largo plazo en empresas de crecimiento o sectores cíclicos.`
            },
            {
                heading: '2. Clases de Activos: Acciones Locales vs. CEDEARs',
                content: `En el mercado de capitales argentino (BYMA) conviven diversos instrumentos:

1. **Acciones Argentinas (Panel Líder / General):** Renta variable de compañías con operaciones locales (ej: YPF, Pampa Energía, Grupo Galicia, Vista Energy), cuya valuación suele reflejar el ciclo macroeconómico doméstico y los marcos regulatorios sectoriales.
2. **CEDEARs (Certificados de Depósito Argentinos):** Certificados negociables representativos de acciones extranjeras (como Apple, Microsoft o Coca-Cola). Cotizan en pesos pero arbitran contra la cotización del Dólar CCL y el valor del activo en el mercado estadounidense, permitiendo una diversificación geográfica.`
            },
            {
                heading: '3. Principios de Diversificación y Múltiplos Financieros',
                content: `La diversificación busca mitigar el riesgo no sistemático de los activos individuales. 

Para analizar la composición de un portafolio de estudio, los analistas observan múltiplos ponderados:
- **Price-to-Earnings (P/E):** Relaciona la capitalización de mercado con las ganancias netas de la empresa.
- **Return on Equity (ROE):** Mide la rentabilidad generada sobre el patrimonio neto de los accionistas.
- **Beta:** Mide la correlación y volatilidad histórica del activo en comparación con un índice de referencia.`
            },
            {
                heading: '4. Cómo Hacer el Seguimiento de tu Cartera',
                content: `Una vez armada, la cartera se revisa mirando tres cosas: cuánto vale en total (en pesos y en dólares), cómo está repartida entre clases de activos y monedas, y si algún activo concentra demasiado peso.

En la **Cartera de Infopeso** podés cargar tu tenencia gratis, con el archivo de tu broker (Cocos Capital, IOL, Balanz, Bull Market u otro) o activo por activo, y ver esos datos actualizados con precios de BYMA y el dólar MEP, sin una planilla. El simulador **Probar ideas** calcula los múltiplos ponderados de una cartera hipotética. Los cálculos son automáticos y tienen fines informativos.`
            }
        ],
        faqs: [
            {
                question: '¿Qué es una cuenta comitente?',
                answer: 'Es la cuenta habilitada en un Agente de Liquidación y Compensación (ALyC) o banco registrado ante la Comisión Nacional de Valores (CNV) que permite la custodia y operación de valores negociables.'
            },
            {
                question: '¿Cómo influye la diversificación en el riesgo?',
                answer: 'La diversificación distribuye el capital entre activos de diferentes sectores y geografías, reduciendo el impacto negativo que la caída de una empresa específica pueda tener sobre el total.'
            }
        ],
        cartera: {
            title: '¿Ya tenés una cartera armada?',
            text: 'Cargala gratis y mirá cuánto vale hoy en pesos y en dólares, cómo está repartida entre acciones, CEDEARs, bonos y efectivo, y si algún activo pesa demasiado.',
            secondary: { href: '/Cartera#ejemplo', label: 'Ver una cartera de ejemplo' },
        }
    },
    {
        slug: 'que-son-cedears-como-invertir',
        title: 'Qué son los CEDEARs: Conceptos, Ratios y Funcionamiento en Argentina',
        metaTitle: 'Qué son los CEDEARs: Guía Explicativa de Funcionamiento',
        description: 'Explicación conceptual de qué es un CEDEAR, cómo se calcula su precio en pesos en función del Dólar CCL y el ratio de conversión.',
        category: 'CEDEARs y Renta Variable',
        readTime: '6 min',
        publishedAt: '2026-08-18',
        updatedAt: '2026-09-08',
        author: 'Equipo de Contenido Financiero — Infopeso',
        directAnswer: 'Un CEDEAR (Certificado de Depósito Argentino) es un valor negociable emitido en Argentina que representa acciones de empresas extranjeras (como Apple, Microsoft, Coca-Cola o Tesla). Permite acceder a activos globales mediante pesos o dólares en el mercado local, con un precio que arbitra contra la variación del Dólar CCL (Contado con Liquidación).',
        sections: [
            {
                heading: '1. Mecánica de Cotización de un CEDEAR',
                content: `El precio teórico en pesos de un CEDEAR se deduce mediante la siguiente relación matemática:
                
**Fórmula:** Precio CEDEAR (ARS) = (Precio de la acción en EE. UU. en USD × Dólar CCL) ÷ Ratio de conversión

- **Precio en EE.UU.:** El valor al que opera la acción subyacente en NYSE o NASDAQ.
- **Dólar CCL:** Tipo de cambio financiero implícito de arbitraje de divisas.
- **Ratio de Conversión:** Proporción de certificados necesarios para equivaler a una acción ordinaria extranjera.`
            },
            {
                heading: '2. Características Principales de los CEDEARs',
                content: `Entre las propiedades informativas del instrumento se destacan:

1. **Exposición Cambiaria y de Negocio:** La cotización en pesos responde tanto a las variaciones del tipo de cambio financiero como a los resultados operativos de la empresa en el exterior.
2. **Distribución de Dividendos:** En caso de que la compañía extranjera declare y distribuya dividendos, estos se acreditan a través del agente depositario en la moneda de emisión (habitualmente dólares).
3. **Diversificación Internacional:** Facilita la distribución geográfica de carteras de estudio hacia mercados desarrollados y emergentes.`
            }
        ],
        faqs: [
            {
                question: '¿Qué es el ratio de conversión en un CEDEAR?',
                answer: 'Es la relación matemática fija que indica cuántos certificados equivalen a una acción de la empresa en su mercado de origen (por ejemplo, un ratio 10:1 significa que 10 CEDEARs representan 1 acción ordinaria).'
            },
            {
                question: '¿Los CEDEARs tienen los mismos derechos que las acciones ordinarias?',
                answer: 'Otorgan derechos económicos plenos (como el cobro de dividendos proporcionales) sobre los títulos subyacentes depositados en custodia.'
            }
        ],
        cartera: {
            title: '¿Tenés CEDEARs?',
            text: 'Sumalos a tu cartera y mirá cuánto valen hoy en pesos y en dólares MEP, junto con tus acciones y bonos.',
            href: '/Cartera#agregar',
            label: 'Agregar mis CEDEARs',
            secondary: { href: '/Cartera#simulador', label: 'Probar una cartera de CEDEARs' },
        }
    },
    {
        slug: 'dolar-mep-vs-ccl-vs-blue',
        title: 'Dólar MEP vs CCL vs Blue: Diferencias y Mecanismos de Operación',
        metaTitle: 'Dólar MEP vs CCL vs Blue: Comparativa y Conceptos 2026',
        description: 'Explicación técnica y comparativa entre el Dólar MEP (Bolsa), Dólar CCL (Contado con Liquidación) y el Dólar Blue en Argentina.',
        category: 'Divisas y Tipo de Cambio',
        readTime: '5 min',
        publishedAt: '2026-08-20',
        updatedAt: '2026-09-08',
        author: 'Mesa de Divisas — Infopeso',
        directAnswer: 'La distinción técnica radica en el marco regulatorio y el circuito de liquidación: el Dólar Blue opera en el mercado informal en efectivo sin regulación oficial. El Dólar MEP es una operatoria bursátil regulada por la CNV que liquida divisas en cuentas bancarias locales. El Dólar CCL (Contado con Liqui) liquida fondos en cuentas en el exterior.',
        sections: [
            {
                heading: '1. Cuadro Comparativo de Tipos de Cambio Financieros',
                content: `| Parámetro | Dólar Blue | Dólar MEP (Bolsa) | Dólar CCL (Cable) |
| :--- | :--- | :--- | :--- |
| **Marco Regulatorio** | Informal (No regulado) | Regulado (CNV / BCRA) | Regulado (CNV / BCRA) |
| **Canal de Liquidación** | Efectivo billete | Bancarizado en Argentina | Bancarizado internacional / Broker |
| **Mecanismo Operativo** | Compraventa informal | Compraventa de bonos/títulos locales | Compraventa de títulos con transferencia externa |
| **Plazo de Parking** | No aplica | Determinado por la CNV | Determinado por la CNV |`
            },
            {
                heading: '2. Concepto de Parking y Normativa',
                content: `El plazo de permanencia mínima obligatoria (parking) es una medida regulatoria establecida por la Comisión Nacional de Valores (CNV) que obliga a mantener en cartera los títulos adquiridos durante un plazo determinado antes de su liquidación en moneda extranjera, con el objetivo de mitigar la volatilidad intradiaria.`
            }
        ],
        faqs: [
            {
                question: '¿Qué normativa regula el Dólar MEP y CCL?',
                answer: 'Las operaciones de valores negociables con liquidación en moneda extranjera están sujetas a las resoluciones generales y circulares de la Comisión Nacional de Valores (CNV) y las comunicaciones del BCRA.'
            }
        ],
        ctaLink: '/Cambios/dolar-mep',
        ctaText: 'Ver Cotizaciones en Vivo de Divisas',
        cartera: {
            title: 'Tu cartera, en dólares MEP',
            text: 'Cargá lo que tenés en tu broker y mirá cuánto vale hoy al dólar MEP, sin hacer la cuenta a mano.',
            label: 'Ver mi cartera en dólares',
        }
    },
    {
        slug: 'como-calcular-dolar-tarjeta',
        title: 'Cómo se Calcula el Dólar Tarjeta: Estructura Impositiva y Recargos',
        metaTitle: 'Cálculo del Dólar Tarjeta: Fórmula y Percepciones Vigentes',
        description: 'Conoce la estructura tributaria del Dólar Tarjeta y Turista para consumos en moneda extranjera, servicios digitales y pasajes.',
        category: 'Divisas y Tipo de Cambio',
        readTime: '5 min',
        publishedAt: '2026-08-22',
        updatedAt: '2026-09-08',
        author: 'Mesa de Divisas — Infopeso',
        directAnswer: 'El Dólar Tarjeta se calcula tomando el tipo de cambio oficial minorista de venta del Banco de la Nación Argentina (BNA) y adicionando las percepciones impositivas reglamentadas por la Agencia de Recaudación y Control Aduanero (ARCA, ex AFIP), computables a cuenta de impuestos anuales.',
        sections: [
            {
                heading: '1. Componentes del Tipo de Cambio Tarjeta',
                content: `La liquidación de consumos en moneda extranjera efectuados con tarjetas emitidas en Argentina se rige por:

**Fórmula:** Dólar tarjeta = Dólar oficial venta (BNA) + Percepción impositiva (ARCA)

- **Cotización Base:** Tipo de cambio vendedor del BNA al cierre del día hábil anterior a la fecha de liquidación del resumen.
- **Percepción Impositiva:** Pago a cuenta de tributos directos (Ganancias / Bienes Personales).`
            }
        ],
        faqs: [
            {
                question: '¿Qué consumos quedan alcanzados por esta alícuota?',
                answer: 'Aplica a consumos con tarjeta en el exterior, plataformas digitales de streaming o software con facturación en el extranjero y compras internacionales.'
            }
        ],
        ctaLink: '/Cambios/calculadora-dolar-tarjeta',
        ctaText: 'Usar Calculadora de Dólar Tarjeta'
    },
    {
        slug: 'bonos-argentinos-al30-vs-gd30',
        title: 'Bonos Soberanos AL30 vs GD30: Análisis Comparativo y Jurisdicción Legal',
        metaTitle: 'AL30 vs GD30: Diferencias de Legislación, Paridad y Rendimiento',
        description: 'Análisis técnico de los bonos soberanos reestructurados: Bonar 2030 (AL30) bajo Ley Argentina y Global 2030 (GD30) bajo Ley Nueva York.',
        category: 'Renta Fija y Bonos',
        readTime: '6 min',
        publishedAt: '2026-08-25',
        updatedAt: '2026-09-08',
        author: 'Equipo de Renta Fija — Infopeso',
        directAnswer: 'La diferencia técnica primordial entre el Bonar 2030 (AL30) y el Global 2030 (GD30) es la ley aplicable en sus prospectos de emisión: el AL30 se encuentra regido por la legislación y tribunales de la República Argentina, mientras que el GD30 se rige bajo ley del Estado de Nueva York con Cláusulas de Acción Colectiva (CACs) internacionales.',
        sections: [
            {
                heading: '1. Comparación de Condiciones de Emisión',
                content: `Ambas especies comparten el mismo cronograma de amortización y cupones de interés, pero operan bajo marcos legales diferentes:

| Parámetro | Bonar 2030 (AL30) | Global 2030 (GD30) |
| :--- | :--- | :--- |
| **Jurisdicción** | Tribunales Argentinos (Comodoro Py) | Tribunales de Nueva York (EE.UU.) |
| **Cláusulas de Acción Colectiva** | Prospecto Local | CACs Estándar ICMA / NY |
| **Moneda de Pago** | Dólares Estadounidenses | Dólares Estadounidenses |
| **Mercado Principal** | Mercado local (MEP) | Mercado local y externo (CCL) |`
            },
            {
                heading: '2. Concepto de Spread de Legislación',
                content: `En la teoría de finanzas públicas, la brecha de rendimiento entre bonos idénticos emitidos bajo diferentes jurisdicciones se denomina spread de legislación, reflejando las distintas garantías procesales e institucionales percibidas por los inversores globales.`
            }
        ],
        faqs: [
            {
                question: '¿Con qué frecuencia pagan renta y amortización?',
                answer: 'Ambos títulos amortizan capital y abonan intereses semestralmente en los meses de enero y julio según sus respectivos prospectos de emisión.'
            }
        ],
        ctaLink: '/RentaFija/AL30',
        ctaText: 'Ver Calculadora y Cronograma de AL30',
        cartera: {
            title: '¿Tenés AL30 o GD30?',
            text: 'Sumalos a tu cartera y mirá cuánto valen hoy en pesos y en dólares MEP, junto con tus acciones y CEDEARs.',
            href: '/Cartera#agregar=AL30',
            label: 'Agregar AL30 a mi cartera',
            secondary: { href: '/Cartera#agregar=GD30', label: 'Agregar GD30' },
        }
    },
    {
        slug: 'que-es-la-tir-de-un-bono',
        title: 'Qué es la TIR (Tasa Interna de Retorno) de un Bono y Cómo se Interpreta',
        metaTitle: 'TIR de un Bono: Concepto, Supuestos y Metodología de Cálculo',
        description: 'Explicación teórica de la Tasa Interna de Retorno (TIR) y la Tasa Interna de Rendimiento en instrumentos de renta fija soberana y privada.',
        category: 'Renta Fija y Bonos',
        readTime: '5 min',
        publishedAt: '2026-08-28',
        updatedAt: '2026-09-08',
        author: 'Equipo de Renta Fija — Infopeso',
        directAnswer: 'La TIR (Tasa Interna de Retorno) de un bono es la tasa de descuento teórica que iguala el valor presente de todos los flujos de fondos futuros prometidos (amortizaciones de capital e intereses) con el precio de mercado actual del título, bajo el supuesto de cobro en tiempo y forma y reinversión a la misma tasa.',
        sections: [
            {
                heading: '1. Supuestos Matemáticos de la TIR',
                content: `Para que la TIR represente el retorno efectivo final de una inversión deben cumplirse dos condiciones teóricas:
1. Mantener el bono en cartera hasta su vencimiento final.
2. Reinvertir cada cupón cobrado exactamente a la misma tasa TIR original.`
            }
        ],
        faqs: [
            {
                question: '¿Qué indica una TIR significativamente alta?',
                answer: 'En el análisis de renta fija, un rendimiento o TIR inusualmente elevado refleja una prima de riesgo crediticio mayor asignada por el mercado al emisor.'
            }
        ],
        ctaLink: '/RentaFija',
        ctaText: 'Consultar Calculadoras de Renta Fija',
        cartera: {
            title: '¿Tenés bonos en tu cartera?',
            text: 'Cargalos junto con tus acciones y CEDEARs y mirá el total en pesos y en dólares, con precios de BYMA.',
            href: '/Cartera#agregar',
            label: 'Agregar mis bonos',
        }
    },
    {
        slug: 'acciones-vaca-muerta-ypf-vista-pampa',
        title: 'Empresas del Sector Energético en Vaca Muerta: Análisis de YPF, Vista, Pampa y TGS',
        metaTitle: 'Sector Energético y Vaca Muerta: Análisis de Empresas 2026',
        description: 'Revisión informativa de los modelos de negocio y características operativas de las principales compañías del sector energético en Argentina.',
        category: 'Inversiones y Portafolio',
        readTime: '7 min',
        publishedAt: '2026-08-30',
        updatedAt: '2026-09-08',
        author: 'Equipo de Contenido Financiero — Infopeso',
        directAnswer: 'El desarrollo de hidrocarburos no convencionales en la Cuenca Neuquina involucra a diversas empresas con perfiles operativos diferenciados: operadores integrados (YPF), productores independientes con foco exportador (Vista Energy), generadoras de electricidad diversificadas (Pampa Energía) y transportistas de gas e hidrocarburos líquidos (TGS).',
        sections: [
            {
                heading: '1. Modelos Operativos en la Cuenca Neuquina',
                content: `El sector energético argentino presenta distintas modalidades de participación:
- **Productores de Hidrocarburos (Upstream):** Empresas dedicadas a la exploración y perforación no convencional de petróleo y gas.
- **Transporte e Infraestructura (Midstream):** Compañías a cargo de gasoductos, oleoductos y plantas de acondicionamiento de fluidos.
- **Generación Eléctrica (Downstream / Power):** Plantas térmicas, hidroeléctricas y parques renovables que transforman el combustible en energía de red.`
            }
        ],
        faqs: [
            {
                question: '¿Dónde se publican los balances de estas compañías?',
                answer: 'Las empresas cotizantes presentan sus estados contables trimestrales y anuales en la Autopista de la Información Financiera (AIF) de la Comisión Nacional de Valores (CNV) y en Bolsas y Mercados Argentinos (BYMA).'
            }
        ],
        cartera: {
            title: '¿Tenés YPF, Vista o Pampa?',
            text: 'Agregalas a tu cartera y seguí cuánto pesan, cuánto se mueven en el día y cuándo presentan resultados.',
            href: '/Cartera#agregar',
            label: 'Agregar mis acciones',
            secondary: { href: '/Cartera#simulador=YPFD.BA', label: 'Probar YPF en el simulador' },
        }
    },
    {
        slug: 'riesgo-pais-argentina-que-es-como-se-calcula',
        title: 'Riesgo País Argentina: Metodología del EMBI+ de JP Morgan y Conceptos',
        metaTitle: 'Riesgo País Argentina: Definición y Metodología EMBI+',
        description: 'Aprende qué mide el índice de Riesgo País (EMBI+), cómo se construye el diferencial de tasas y qué relación guarda con los bonos soberanos.',
        category: 'Macroeconomía',
        readTime: '5 min',
        publishedAt: '2026-09-02',
        updatedAt: '2026-09-08',
        author: 'Departamento de Macroeconomía — Infopeso',
        directAnswer: 'El índice de Riesgo País (EMBI+) es un indicador financiero calculado por JP Morgan Chase que mide el diferencial de rendimiento (spread en puntos básicos) entre los bonos soberanos denominados en dólares emitidos por un país emergente y los bonos del Tesoro de los Estados Unidos con vencimientos comparables.',
        sections: [
            {
                heading: '1. Puntos Básicos y Equivalencias',
                content: `En la jerga financiera internacional, 100 puntos básicos (bps) equivalen a un 1% de tasa nominal anual adicional exigida por los inversores para adquirir títulos de deuda de un emisor determinado frente al benchmark libre de riesgo del Tesoro norteamericano.`
            }
        ],
        faqs: [
            {
                question: '¿Quién elabora el índice EMBI+?',
                answer: 'El índice es elaborado y publicado de forma diaria por la división de research del banco de inversión JP Morgan Chase.'
            }
        ],
        ctaLink: '/Economia/riesgo-pais',
        ctaText: 'Ver Gráfico del Riesgo País en Infopeso'
    },
    {
        slug: 'que-es-el-pe-ratio-price-to-earnings',
        title: 'Qué es el P/E Ratio (Price-to-Earnings): Definición, Fórmula y Aplicación',
        metaTitle: 'P/E Ratio en Finanzas: Definición y Metodología de Valuación',
        description: 'Explicación del múltiplo Precio/Ganancia (Price-to-Earnings Ratio) utilizado en el análisis fundamental de acciones y carteras.',
        category: 'Inversiones y Portafolio',
        readTime: '6 min',
        publishedAt: '2026-09-04',
        updatedAt: '2026-09-08',
        author: 'Equipo de Contenido Financiero — Infopeso',
        directAnswer: 'El ratio P/E (Price to Earnings o Precio sobre Ganancias) es un múltiplo de valuación bursátil que compara la cotización de mercado de una acción con el beneficio neto por acción (EPS) reportado por la empresa, indicando teóricamente cuánto se paga en el mercado por cada unidad de beneficio anual.',
        sections: [
            {
                heading: '1. Fórmula y Enfoque Metodológico',
                content: `**Fórmula:** P/E = Precio por acción ÷ Beneficio por acción (EPS)

Permite comparar de forma estandarizada empresas de un mismo sector industrial independientemente del valor nominal de su acción en el mercado.`
            }
        ],
        faqs: [
            {
                question: '¿Qué diferencia hay entre Trailing P/E y Forward P/E?',
                answer: 'El Trailing P/E utiliza las ganancias históricas de los últimos cuatro trimestres, mientras que el Forward P/E se calcula sobre las estimaciones de beneficios futuros recopiladas por analistas.'
            }
        ],
        cartera: {
            title: 'Calculá el P/E de tu cartera',
            text: 'Cargá tus acciones y CEDEARs y mirá el P/E, el ROE y los dividendos ponderados por lo que pesa cada empresa.',
            secondary: { href: '/Cartera#simulador', label: 'Probar en el simulador' },
        }
    },
    {
        slug: 'brecha-cambiaria-argentina',
        title: 'Brecha Cambiaria en Argentina: Concepto, Medición e Indicadores',
        metaTitle: 'Brecha Cambiaria Argentina: Definición y Metodología',
        description: 'Análisis de la brecha porcentual entre el tipo de cambio oficial mayorista/minorista y las cotizaciones bursátiles e informales.',
        category: 'Macroeconomía',
        readTime: '5 min',
        publishedAt: '2026-09-06',
        updatedAt: '2026-09-08',
        author: 'Departamento de Macroeconomía — Infopeso',
        directAnswer: 'La brecha cambiaria representa la diferencia porcentual entre el tipo de cambio oficial de referencia del BCRA y los tipos de cambio libres bursátiles (Dólar MEP, CCL) o del mercado informal (Blue), constituyendo un indicador sobre la dispersión de precios relativos en la economía.',
        sections: [
            {
                heading: '1. Fórmula de Medición de la Brecha',
                content: `**Fórmula:** Brecha cambiaria (%) = (Dólar financiero o libre − Dólar oficial) ÷ Dólar oficial × 100`
            }
        ],
        faqs: [
            {
                question: '¿Por qué existen diferentes cotizaciones de dólar en Argentina?',
                answer: 'La coexistencia de múltiples tipos de cambio se origina en la aplicación de regulaciones, límites de acceso bancario, impuestos y mecanismos de arbitraje bursátil a través de valores negociables.'
            }
        ],
        ctaLink: '/Cambios',
        ctaText: 'Ver Monitor de Cotizaciones en Infopeso'
    }
];

export function getGuiaBySlug(slug) {
    return GUIAS.find(g => g.slug === slug) || null;
}

export function getAllGuiaSlugs() {
    return GUIAS.map(g => g.slug);
}
