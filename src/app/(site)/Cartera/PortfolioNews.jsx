'use client';

import { useMemo, useState } from 'react';
import { Delta } from '@/components/pulso/Delta';
import { MAX_NEWS_COMPANIES, isNewSince } from './usePortfolioNews';

// «Qué pasa con tus empresas»: noticias de los últimos 7 días de las empresas con más peso, justo debajo del total de
// la cartera. Cada noticia lleva la variación del día de su empresa, para leer la noticia junto al movimiento, y la
// marca «Nuevo» si salió después de la visita anterior. Las noticias las pide CarteraReal (usePortfolioNews) y el
// filtro vive allá, porque también lo abren las filas de «Tus activos».
//
// Sin filtro, primero va la nota más relevante de cada empresa en orden de peso y después el resto por fecha: así las
// empresas más grandes de la cartera no quedan tapadas por las que tienen más prensa. La primera va destacada.

const PAGE = 5;

const linkBtn = { color: 'var(--signal-text)', textDecoration: 'underline', textUnderlineOffset: '3px', background: 'none', border: 0, cursor: 'pointer', padding: 0, font: 'inherit' };

function timeAgo(iso) {
    const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diff < 3600) return `hace ${Math.max(1, Math.floor(diff / 60))} min`;
    if (diff < 86400) return `hace ${Math.floor(diff / 3600)} h`;
    const days = Math.floor(diff / 86400);
    return days === 1 ? 'ayer' : `hace ${days} días`;
}

// Ticker en tinta y, al lado, cuánto se mueve hoy (verde o rojo): el color lo pone la variación, no el ticker.
function Ticker({ symbol, pct }) {
    return (
        <span className="inline-flex items-center" style={{ gap: 'var(--space-2)' }}>
            <span className="source-badge" style={{ color: 'var(--ink)' }}>{symbol}</span>
            {Number.isFinite(pct) && <Delta value={pct} compact />}
        </span>
    );
}

function NewsItem({ item, featured, isNew, tickerOf, pctOf }) {
    return (
        <li style={{ borderBottom: '1px solid var(--line)' }}>
            <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:bg-[var(--surface-200)]"
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-2)',
                    padding: featured ? 'var(--space-4) var(--space-4) var(--space-5)' : 'var(--space-3) var(--space-4)',
                    color: 'inherit',
                    textDecoration: 'none',
                    minHeight: '56px',
                }}
            >
                <span className="flex flex-wrap items-center" style={{ gap: 'var(--space-2) var(--space-3)' }}>
                    {item.symbols.map((s) => <Ticker key={s} symbol={tickerOf.get(s) ?? s} pct={pctOf.get(s)} />)}
                    {isNew && <span className="source-badge" style={{ color: 'var(--signal-text)' }}>Nuevo</span>}
                </span>
                <span
                    style={{
                        color: 'var(--ink)',
                        fontFamily: 'var(--font-display)',
                        fontWeight: featured ? 700 : 600,
                        fontSize: featured ? '20px' : '16px',
                        lineHeight: featured ? 1.25 : 1.35,
                        letterSpacing: featured ? '-0.015em' : 0,
                    }}
                >
                    {item.title}<span className="sr-only"> (se abre en otra pestaña)</span>
                </span>
                <span className="body-sm" style={{ color: 'var(--ink-subtle)' }}>{item.source} · {timeAgo(item.date)}</span>
            </a>
        </li>
    );
}

// companies: empresas de la cartera ordenadas por peso ({ symbol, catalogSymbol, pct }).
// news: resultado de usePortfolioNews. filter: 'ALL' o el catalogSymbol de una empresa.
export default function PortfolioNews({ companies, news, filter, onFilter }) {
    const top = useMemo(() => companies.slice(0, MAX_NEWS_COMPANIES), [companies]);
    const { items, status, loading, newSince, retry } = news;
    const [expanded, setExpanded] = useState(false);

    // Si el filtro cambia desde afuera (una fila de «Tus activos»), la lista vuelve a mostrarse corta.
    const [shownFilter, setShownFilter] = useState(filter);
    if (filter !== shownFilter) {
        setShownFilter(filter);
        setExpanded(false);
    }

    const tickerOf = useMemo(() => new Map(top.map((c) => [c.catalogSymbol, c.symbol])), [top]);
    const pctOf = useMemo(() => new Map(top.map((c) => [c.catalogSymbol, c.pct])), [top]);

    const counts = useMemo(() => {
        const m = new Map();
        for (const n of items) for (const s of n.symbols) m.set(s, (m.get(s) ?? 0) + 1);
        return m;
    }, [items]);

    // Un filtro que ya no tiene noticias (por ejemplo, de una empresa que se quitó) vuelve a «Todas».
    const active = filter !== 'ALL' && counts.has(filter) ? filter : 'ALL';

    const ordered = useMemo(() => {
        // Con una empresa elegida, el orden de relevancia del servidor (negocios y en español primero).
        if (active !== 'ALL') return items.filter((n) => n.symbols.includes(active)).sort((a, b) => a.rank - b.rank);
        const used = new Set();
        const featured = [];
        for (const c of top) {
            const best = items
                .filter((n) => n.symbols.includes(c.catalogSymbol) && !used.has(n))
                .sort((a, b) => a.rank - b.rank || b.date.localeCompare(a.date))[0];
            if (best) { used.add(best); featured.push(best); }
        }
        return [...featured, ...items.filter((n) => !used.has(n))];
    }, [items, active, top]);

    const newCount = useMemo(() => items.filter((n) => isNewSince(n, newSince)).length, [items, newSince]);

    const shown = expanded ? ordered : ordered.slice(0, PAGE);
    const choose = (value) => { onFilter(value); setExpanded(false); };

    return (
        <section id="noticias" aria-labelledby="noticias-empresas" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', scrollMarginTop: '88px' }}>
            <div className="section-head" style={{ marginBottom: 0, flexWrap: 'wrap', gap: 'var(--space-2) var(--space-4)' }}>
                <h2 id="noticias-empresas" className="h2" style={{ margin: 0 }}>Qué pasa con tus empresas</h2>
                <span className="body-sm" style={{ color: 'var(--ink-subtle)' }}>
                    {newCount > 0 && (
                        <span style={{ color: 'var(--ink)' }}>{newCount} {newCount === 1 ? 'nueva' : 'nuevas'} desde tu última visita · </span>
                    )}
                    Últimos 7 días · Google News
                </span>
            </div>

            {!loading && items.length > 0 && (
                <div role="group" aria-label="Filtrar noticias por empresa" className="flex flex-wrap" style={{ gap: 'var(--space-2)' }}>
                    <button type="button" className={active === 'ALL' ? 'pill-active' : 'pill-inactive'} aria-pressed={active === 'ALL'} onClick={() => choose('ALL')}>
                        Todas <span className="data" style={{ marginLeft: '6px', color: 'var(--ink-subtle)' }}>{items.length}</span>
                    </button>
                    {top.filter((c) => counts.has(c.catalogSymbol)).map((c) => (
                        <button
                            key={c.catalogSymbol}
                            type="button"
                            className={active === c.catalogSymbol ? 'pill-active' : 'pill-inactive'}
                            aria-pressed={active === c.catalogSymbol}
                            onClick={() => choose(c.catalogSymbol)}
                        >
                            {c.symbol} <span className="data" style={{ marginLeft: '6px', color: 'var(--ink-subtle)' }}>{counts.get(c.catalogSymbol)}</span>
                        </button>
                    ))}
                </div>
            )}

            <div style={{ background: 'var(--surface-100)', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                {loading && (
                    <ul aria-busy="true" aria-label="Cargando noticias" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                        {[0, 1, 2].map((i) => (
                            <li key={i} style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                                <span className="skeleton" style={{ height: '12px', width: '120px' }} />
                                <span className="skeleton" style={{ height: i === 0 ? '22px' : '16px', width: `${75 - i * 10}%` }} />
                            </li>
                        ))}
                    </ul>
                )}

                {!loading && status === 'error' && items.length === 0 && (
                    <p role="status" className="body-sm" style={{ margin: 0, padding: 'var(--space-4)', color: 'var(--ink-muted)' }}>
                        No pudimos traer las noticias ahora.{' '}
                        <button type="button" style={linkBtn} onClick={retry}>Reintentar</button>
                    </p>
                )}

                {!loading && status === 'ok' && items.length === 0 && (
                    <p className="body-sm" style={{ margin: 0, padding: 'var(--space-4)', color: 'var(--ink-muted)' }}>
                        No encontramos noticias de tus empresas en los últimos 7 días.
                    </p>
                )}

                {!loading && shown.length > 0 && (
                    <ul className="pulso-fade-in" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                        {shown.map((n, i) => (
                            <NewsItem
                                key={n.link}
                                item={n}
                                featured={i === 0}
                                isNew={isNewSince(n, newSince)}
                                tickerOf={tickerOf}
                                pctOf={pctOf}
                            />
                        ))}
                    </ul>
                )}
            </div>

            {!loading && ordered.length > PAGE && (
                <div>
                    <button type="button" className="body-sm" style={linkBtn} onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
                        {expanded ? 'Ver menos noticias' : `Ver ${ordered.length - PAGE} noticias más`}
                    </button>
                </div>
            )}

            {companies.length > MAX_NEWS_COMPANIES && (
                <p className="body-sm" style={{ margin: 0, color: 'var(--ink-subtle)' }}>
                    Mostramos las {MAX_NEWS_COMPANIES} empresas con más peso en tu cartera.
                </p>
            )}
        </section>
    );
}
