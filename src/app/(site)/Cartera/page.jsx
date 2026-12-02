import CarteraApp from './CarteraApp';
import { CarteraHero, CarteraPresentacion } from './CarteraLanding';
import Link from 'next/link';
import { jsonLd } from '@/utils/site';

// Se muestran en la página y alimentan el schema FAQPage: siempre el mismo texto en los dos lugares.
const FAQ = [
    {
        q: '¿Cómo hago el seguimiento de mi cartera de inversiones?',
        a: 'Cargás tu tenencia una vez, con el archivo de tu broker, pegando la tabla o activo por activo, y la valuamos con precios de BYMA y el dólar MEP. Cada vez que entrás ves el total en pesos y en dólares, cuánto se movió en el día y cómo está repartida, sin copiar cotizaciones a una planilla.',
    },
    {
        q: '¿Qué brokers puedo usar?',
        a: 'Cocos Capital, IOL InvertirOnline, Balanz y Bull Market: subís el CSV de tu tenencia o pegás la tabla que ves en la web del broker. Con cualquier otro broker podés pegar la tabla o cargar cada activo a mano. Si usás varios, las cantidades se suman.',
    },
    {
        q: '¿Cómo descargo la tenencia de Cocos Capital?',
        a: 'En la web de Cocos, entrá a tu portfolio, hacé clic en «Descargar Portfolio» (arriba a la derecha), elegí la fecha de hoy y bajá el reporte en CSV, no en PDF. Después tocá Cargar mi cartera, elegí Cocos y subí el archivo.',
    },
    {
        q: '¿Puedo ver mi cartera en dólares?',
        a: 'Sí. El total aparece en pesos y en dólares al dólar MEP del momento, y también ves qué parte de tu plata está en pesos y qué parte en dólares. Si el archivo de tu broker trae el precio de compra, ves además la ganancia o pérdida de tus acciones y CEDEARs.',
    },
    {
        q: '¿Puedo cargar bonos como AL30 o GD30?',
        a: 'Sí. Podés sumar bonos soberanos, acciones argentinas, CEDEARs y efectivo en pesos o dólares. Los bonos se valúan con su precio en BYMA, que cotiza cada 100 de valor nominal.',
    },
    {
        q: '¿Necesito crear una cuenta?',
        a: 'No. Sin cuenta, tu cartera se guarda en este navegador. Con una cuenta gratis se guarda en tu cuenta y la ves desde cualquier dispositivo. En ningún caso pedimos datos bancarios ni las claves de tu broker.',
    },
    {
        q: '¿De dónde salen los precios?',
        a: 'De las cotizaciones de BYMA, que pueden tener demora, y del dólar MEP para pasar el total a dólares. Lo que no cotiza en BYMA, como un fondo, se valúa con el monto de tu archivo o el que cargues.',
    },
    {
        q: '¿Para qué sirve Probar ideas?',
        a: 'Es un simulador: elegís acciones argentinas y CEDEARs, les asignás porcentajes y calcula los múltiplos ponderados (P/E, ROE, beta, dividendos) y la concentración de esa cartera hipotética. No modifica tu cartera real.',
    },
    {
        q: '¿Cómo se calculan los múltiplos ponderados?',
        a: 'Cada ratio se pondera según el peso de la empresa en la cartera. El P/E usa un promedio armónico, y los ROE, ROA o márgenes superiores al 100 % se excluyen porque distorsionan el promedio.',
    },
    {
        q: '¿Los avisos son recomendaciones de compra o venta?',
        a: 'No. Los avisos, diagnósticos y múltiplos son cálculos automáticos con fines informativos y educativos. No constituyen asesoramiento financiero ni recomendaciones de inversión en los términos de la Ley N° 26.831 de la CNV.',
    },
];

// Palabras tomadas de cómo se busca (autocompletado de Google, 01/12/2026): "seguimiento de cartera de inversiones",
// "planilla de inversiones", "cartera de cedears". "Tracker" y "simulador" casi no se usan en Argentina.
const TITLE = 'Seguimiento de cartera de inversiones en pesos y dólares';
const DESCRIPTION = 'Seguí tu cartera de inversiones gratis: sumá Cocos, IOL, Balanz y Bull Market y mirá cuánto vale hoy en pesos y dólares MEP. Sin planillas ni claves.';

export const metadata = {
    title: TITLE,
    description: DESCRIPTION,
    keywords: [
        'seguimiento de cartera de inversiones',
        'planilla de inversiones',
        'cartera de inversiones en dolares',
        'cartera de cedears',
        'tenencia cocos capital',
        'tenencia invertironline',
        'simulador de cartera de inversiones',
    ],
    openGraph: {
        title: TITLE,
        description: 'Juntá lo que tenés en uno o varios brokers y mirá en un minuto cuánto vale hoy, cuánto se movió y qué pasa con tus empresas. Gratis, sin claves.',
        url: 'https://www.infopeso.com.ar/Cartera',
        siteName: 'Infopeso',
        locale: 'es_AR',
        type: 'website',
        images: [{ url: 'https://www.infopeso.com.ar/brand/icono-app-1024.png', width: 1024, height: 1024, alt: 'Infopeso' }],
    },
    alternates: {
        canonical: 'https://www.infopeso.com.ar/Cartera',
    }
};

export default function Page() {
    const softwareSchema = {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": "Cartera de inversiones de Infopeso",
        "alternateName": "Seguimiento de cartera Infopeso",
        "url": "https://www.infopeso.com.ar/Cartera",
        "applicationCategory": "FinanceApplication",
        "operatingSystem": "Web",
        "browserRequirements": "Requiere JavaScript",
        "inLanguage": "es-AR",
        "isAccessibleForFree": true,
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "ARS"
        },
        "featureList": [
            "Importación de la tenencia de Cocos Capital, IOL InvertirOnline, Balanz y Bull Market (CSV o tabla pegada)",
            "Carga manual de acciones argentinas, CEDEARs, bonos soberanos y efectivo",
            "Valuación con precios de BYMA y total en pesos y en dólares MEP",
            "Variación diaria de la cartera y de cada activo",
            "Distribución por tipo de activo y por moneda, con aviso de concentración",
            "Avisos de resultados y noticias de las empresas de la cartera",
            "Múltiplos ponderados (P/E, ROE, beta, dividendos) y simulador de carteras por porcentajes"
        ],
        "description": DESCRIPTION,
        "publisher": { "@type": "Organization", "name": "Infopeso", "url": "https://www.infopeso.com.ar" }
    };

    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": FAQ.map(({ q, a }) => ({
            "@type": "Question",
            "name": q,
            "acceptedAnswer": { "@type": "Answer", "text": a },
        })),
    };

    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://www.infopeso.com.ar" },
            { "@type": "ListItem", "position": 2, "name": "Mi cartera", "item": "https://www.infopeso.com.ar/Cartera" }
        ]
    };

    return (
        <div className="min-h-screen">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd(softwareSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}
            />

            {/* Presentación renderizada en el servidor: tiene el único H1 de la página (indexable sin JavaScript).
                Para quien ya cargó su cartera se reduce al título y el tablero queda arriba. */}
            <CarteraHero />

            {/* Vistas interactivas: Mi cartera (real) y Probar ideas (simulador) */}
            <CarteraApp />

            <CarteraPresentacion />

            {/* Preguntas frecuentes y descargo renderizados en el servidor (las mismas preguntas que el schema FAQPage) */}
            <section
                className="pulso-container"
                style={{
                    marginTop: 'var(--space-16)',
                    paddingTop: 'var(--space-12)',
                    paddingBottom: 'var(--space-16)',
                    borderTop: '1px solid var(--line)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-6)',
                }}
            >
                <h2 className="h2" style={{ margin: 0 }}>
                    Preguntas frecuentes
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: 'var(--space-4)' }}>
                    {FAQ.map(({ q, a }) => (
                        <article key={q} className="pulso-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                            <h3 className="body" style={{ fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
                                {q}
                            </h3>
                            <p className="body-sm" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                                {a}
                            </p>
                        </article>
                    ))}
                </div>
                <div>
                    <Link href="/guias/armar-cartera-inversiones-argentina" className="pulso-btn pulso-btn-secondary pulso-btn-sm">
                        Guía para armar una cartera
                    </Link>
                </div>
                <p
                    role="note"
                    className="body-sm"
                    style={{
                        margin: 0,
                        padding: 'var(--space-3) var(--space-4)',
                        background: 'var(--surface-100)',
                        border: '1px solid var(--line)',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--ink-muted)',
                    }}
                >
                    <strong style={{ color: 'var(--ink)' }}>Descargo de responsabilidad. </strong>
                    Esta herramienta tiene fines informativos y educativos. No brinda asesoramiento financiero, recomendaciones de compra o venta ni gestión de carteras reguladas por la Ley N° 26.831 de la CNV. Los avisos, los diagnósticos y los consensos son cálculos automáticos y no garantizan rentabilidad futura.
                </p>
            </section>
        </div>
    );
}
