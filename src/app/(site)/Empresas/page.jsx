import EmpresasClient from './EmpresasClient';
import Link from 'next/link';
import { CATEGORIES } from '@/utils/carteraData';
import { EXTENDED_COMPANIES } from '@/utils/carteraExtended';
import { getQuote } from '@/lib/yahoo';

// Con las palabras que se buscan ("acciones argentinas", "cedears", "cotización"): "terminal" no la usa nadie.
const TITLE = 'Acciones argentinas y CEDEARs: cotización hoy';
const DESCRIPTION = 'Cotización y fundamentales de 210 acciones del Merval y CEDEARs, de YPF y Galicia a Tesla y NVIDIA: P/E, dividendos y precio objetivo. Sumalas a tu cartera.';

export const metadata = {
    title: TITLE,
    description: DESCRIPTION,
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: 'https://www.infopeso.com.ar/Empresas',
        siteName: 'Infopeso',
        locale: 'es_AR',
        type: 'website',
        images: [{ url: 'https://www.infopeso.com.ar/logo.png' }],
    },
    alternates: {
        canonical: 'https://www.infopeso.com.ar/Empresas',
    }
};

export default async function Page() {
    const companies = CATEGORIES.flatMap((cat) => cat.companies);
    const quotes = await Promise.all(companies.map((c) => getQuote(c.symbol)));

    return (
        <>
            <EmpresasClient />
            <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-12">
                <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)', fontStyle: 'italic' }}>
                    Fichas por empresa
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {companies.map((c, i) => {
                        const q = quotes[i];
                        return (
                            <li key={c.symbol}>
                                <Link href={`/Empresas/${encodeURIComponent(c.symbol)}`}
                                      className="flex items-center justify-between gap-3 p-3 rounded-xl text-sm hover:underline"
                                      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}>
                                    <span>{c.name} <span style={{ color: 'var(--text-tertiary)' }}>({c.symbol.replace('.BA', '')})</span></span>
                                    {q?.price && (
                                        <span className="text-xs" style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                                            {q.price.toLocaleString('es-AR', { maximumFractionDigits: 2 })} {q.currency}
                                        </span>
                                    )}
                                </Link>
                            </li>
                        );
                    })}
                </ul>

                {[
                    { title: 'Más acciones argentinas', list: EXTENDED_COMPANIES.filter((c) => c.symbol.endsWith('.BA')) },
                    { title: 'Más CEDEARs', list: EXTENDED_COMPANIES.filter((c) => !c.symbol.endsWith('.BA')) },
                ].map(({ title, list }) => (
                    <div key={title} className="mt-8">
                        <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)', fontStyle: 'italic' }}>
                            {title}
                        </h2>
                        <ul className="flex flex-wrap gap-2">
                            {list.map((c) => (
                                <li key={c.symbol}>
                                    <Link href={`/Empresas/${encodeURIComponent(c.symbol)}`}
                                          className="inline-block px-3 py-1.5 rounded-lg text-xs hover:underline"
                                          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}>
                                        {c.name} <span style={{ color: 'var(--text-tertiary)' }}>({c.ticker})</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </section>
        </>
    );
}
