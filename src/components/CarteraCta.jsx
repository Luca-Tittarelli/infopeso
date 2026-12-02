import Link from 'next/link';

// Llamado a la Cartera desde las páginas relacionadas (guías, bonos, renta fija, mercado, dólar MEP y CCL).
// Cada página escribe su propio texto: tiene que decir qué gana el lector con lo que vino a buscar.
// Los enlaces pueden llevar las intenciones que atiende CarteraApp (#agregar=AL30, #ejemplo, #simulador=YPFD.BA).
// El título no es un encabezado: así no se mete en la estructura de títulos de cada página.
export default function CarteraCta({ title, text, href = '/Cartera', label = 'Cargar mi cartera', secondary = null, style }) {
    return (
        <aside
            aria-label="Tu cartera en Infopeso"
            className="pulso-card flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            style={{ margin: 'var(--space-10) 0', ...style }}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', maxWidth: '60ch' }}>
                <p className="label" style={{ color: 'var(--signal-text)', margin: 0 }}>
                    Tu cartera · Gratis
                </p>
                <p className="h2" style={{ color: 'var(--ink)', margin: 0 }}>
                    {title}
                </p>
                <p className="body-sm" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                    {text}
                </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link href={href} className="pulso-btn pulso-btn--primary">
                    {label}
                </Link>
                {secondary && (
                    <Link href={secondary.href} className="pulso-btn pulso-btn--secondary">
                        {secondary.label}
                    </Link>
                )}
            </div>
        </aside>
    );
}
