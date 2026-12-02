'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/pulso/Button';
import { formatNumber } from '@/utils/formatters';
import { KIND_LABELS } from '@/lib/portfolio/valuation';
import { track, isTouchDevice } from '@/lib/track';
import {
    BROKERS,
    ROLES,
    parseCsvText,
    buildPositions,
    classifyPositions,
    candidateSymbols,
} from '@/lib/portfolio/importCsv';
import { BROKER_HELP, brokerSteps } from '@/lib/portfolio/brokerHelp';
import BrokerPicker from './BrokerPicker';

const MAX_FILE_BYTES = 2 * 1024 * 1024;

const STATUS = {
    ok: { label: 'Listo', color: 'var(--ink-muted)' },
    'sin-precio': { label: 'Sin precio en vivo: usa el monto del archivo', color: 'var(--signal-text)' },
    'no-reconocido': { label: 'No reconocido: se omite', color: 'var(--down)' },
};

const selectStyle = { width: '100%', fontFamily: 'var(--font-display)', fontSize: '14px' };

function Labeled({ label, children }) {
    return (
        <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <span className="label" style={{ color: 'var(--ink-muted)' }}>{label}</span>
            {children}
        </label>
    );
}

const linkStyle = { color: 'var(--signal-text)', textDecoration: 'underline', textUnderlineOffset: '3px', background: 'none', border: 0, cursor: 'pointer', padding: 0, font: 'inherit' };
const tipStyle = { margin: 0, padding: 'var(--space-3) var(--space-4)', background: 'var(--surface-200)', borderLeft: '2px solid var(--signal)', borderRadius: 'var(--radius-sm)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', alignItems: 'flex-start' };

// Dónde está la tenencia en ese broker. Desde el celular casi ninguno deja bajar el archivo: se ofrece cargar a mano.
function HowTo({ broker, label, mobile, onManual }) {
    const help = BROKER_HELP[broker];
    return (
        <>
            {mobile && (
                <div role="note" className="body-sm" style={tipStyle}>
                    <span style={{ color: 'var(--ink)' }}>
                        {help?.appDownload ? (
                            <>
                                Desde el celular: la app de {label} también deja descargar la tenencia (
                                <a href={help.helpUrl} target="_blank" rel="noopener noreferrer" style={linkStyle}>te lo explican en su ayuda</a>
                                ). Si te resulta más fácil, cargá tus activos a mano: solo el ticker y la cantidad.
                            </>
                        ) : (
                            <>Desde el celular, la mayoría de los brokers no deja bajar el archivo. Lo más rápido es cargar tus activos a mano: solo el ticker y la cantidad.</>
                        )}
                    </span>
                    <Button size="sm" onClick={onManual}>Cargar a mano</Button>
                </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <h3 className="label" style={{ margin: 0, color: 'var(--ink-muted)' }}>Cómo bajar tu tenencia</h3>
                <ol className="body-sm" style={{ margin: 0, paddingLeft: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', color: 'var(--ink)' }}>
                    {brokerSteps(broker, label).map((step) => <li key={step}>{step}</li>)}
                </ol>
                {help?.helpUrl && (
                    <a href={help.helpUrl} target="_blank" rel="noopener noreferrer" className="body-sm" style={{ ...linkStyle, alignSelf: 'flex-start' }}>
                        Ver la ayuda de {label}
                    </a>
                )}
            </div>
        </>
    );
}

// Importación de un archivo CSV de un broker. Los archivos se leen en el navegador: no se suben a ningún servidor.
// Primero se elige el broker (salvo que venga elegido) y se muestra cómo bajar la tenencia en ese broker.
export default function ImportPanel({ existing, onImport, onClose, onManual, initialBroker = null }) {
    const [broker, setBroker] = useState(initialBroker);
    const [mobile] = useState(isTouchDevice);
    const [fileName, setFileName] = useState('');
    const [pasted, setPasted] = useState('');
    const [parsed, setParsed] = useState(null);
    const [mapping, setMapping] = useState({});
    const [error, setError] = useState('');
    const [quotes, setQuotes] = useState(null);
    const [quotesFailed, setQuotesFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showMapping, setShowMapping] = useState(false);
    const requestRef = useRef(0);

    // Se mide al abrir, aunque después no elija broker (así abrieron_importar sigue comparable con las semanas anteriores).
    useEffect(() => { track('import_open', { mobile }); }, [mobile]);
    useEffect(() => { if (initialBroker) track('import_broker', { broker: initialBroker, mobile }); }, [initialBroker, mobile]);

    function chooseBroker(id) {
        track('import_broker', { broker: id, mobile });
        setBroker(id);
        resetFile();
    }

    function resetFile() {
        setError('');
        setParsed(null);
        setPasted('');
        setQuotes(null);
        setQuotesFailed(false);
        setShowMapping(false);
    }

    const brokerLabel = BROKERS.find((b) => b.id === broker)?.label ?? broker;
    const manual = () => onManual?.(broker);

    const built = useMemo(() => (parsed && broker ? buildPositions(parsed, mapping, broker) : null), [parsed, mapping, broker]);
    const symbolsKey = built ? candidateSymbols(built.positions).join(',') : '';

    // Consulta las cotizaciones de los tickers del archivo para definir el tipo y la moneda de cada uno.
    useEffect(() => {
        if (!symbolsKey) return;
        const id = ++requestRef.current;
        fetch(`/api/prices?symbols=${encodeURIComponent(symbolsKey)}`)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error('precios'))))
            .then((data) => {
                if (requestRef.current !== id) return;
                setQuotes(data.quotes ?? {});
                setQuotesFailed(!data.sourceOk);
            })
            .catch(() => {
                if (requestRef.current !== id) return;
                setQuotes({});
                setQuotesFailed(true);
            });
    }, [symbolsKey]);

    const preview = useMemo(() => {
        if (!built) return [];
        return classifyPositions(built.positions, built.positions.some((p) => p.kind !== 'cash') ? quotes ?? {} : {});
    }, [built, quotes]);

    const waitingQuotes = Boolean(symbolsKey) && quotes === null;
    const importable = preview.filter((p) => p.status !== 'no-reconocido');
    const replacing = existing.filter((p) => p.broker === broker).length;
    const mappingMissing = ROLES.filter((r) => r.required && (mapping[r.id] === undefined || mapping[r.id] === ''));

    async function onFile(e) {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        resetFile();

        if (file.size > MAX_FILE_BYTES) {
            track('import_error', { reason: 'size' });
            setError('El archivo es muy grande (máximo 2 MB). Revisá que sea la tenencia y no un historial completo.');
            return;
        }
        if (/\.xlsx?$/i.test(file.name)) {
            track('import_error', { reason: 'excel' });
            setError('Por ahora se aceptan archivos CSV. En Excel: Archivo → Guardar como → CSV, y subí ese archivo.');
            return;
        }
        loadText(await file.text(), file.name);
    }

    // Sirve tanto para un archivo como para una tabla copiada y pegada desde la web del broker.
    function loadText(text, name) {
        const result = parseCsvText(text);
        if (result.error) {
            track('import_error', { reason: 'parse' });
            setError(result.error);
            return;
        }
        track('import_preview', { broker: result.detectedBroker ?? broker, rows: result.rows.length });
        setError('');
        setQuotes(null);
        setQuotesFailed(false);
        setFileName(name);
        setParsed(result);
        setMapping(result.mapping);
        // Eligió "Otro broker" pero el archivo tiene un formato conocido: se guarda con el broker correcto.
        if (broker === 'Otro' && result.detectedBroker) setBroker(result.detectedBroker);
        setShowMapping(ROLES.some((r) => r.required && result.mapping[r.id] === undefined));
    }

    async function confirm() {
        setSaving(true);
        const ok = await onImport(broker, importable.map(({ status, label, ...rest }) => rest));
        setSaving(false);
        if (ok) {
            track('import_success', { broker, count: importable.length });
            onClose();
        } else {
            track('import_error', { reason: 'save' });
            setError('No pudimos guardar la cartera en tu cuenta. Probá de nuevo.');
        }
    }

    const sectionStyle = { display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' };

    if (!broker) {
        return (
            <section className="pulso-card-lg" aria-label="Importar tenencia desde un broker" style={sectionStyle}>
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="h2" style={{ margin: 0 }}>¿Dónde invertís?</h2>
                        <p className="body-sm" style={{ color: 'var(--ink-muted)', margin: 'var(--space-1) 0 0 0' }}>
                            Elegí tu broker y te mostramos cómo traer tu tenencia. Si usás varios, empezá por uno: después sumás los otros.
                        </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button>
                </div>
                <BrokerPicker onPick={chooseBroker} />
                {onManual && (
                    <p className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>
                        ¿Preferís no descargar nada? <button type="button" style={linkStyle} onClick={manual}>Cargá tus activos a mano</button>.
                    </p>
                )}
            </section>
        );
    }

    return (
        <section className="pulso-card-lg" aria-label="Importar tenencia desde un broker" style={sectionStyle}>
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="h2" style={{ margin: 0 }}>Importar desde {brokerLabel}</h2>
                    <p className="body-sm" style={{ color: 'var(--ink-muted)', margin: 'var(--space-1) 0 0 0' }}>
                        Podés repetirlo con cada broker: las cantidades se suman y los porcentajes se calculan sobre el total.{' '}
                        <button type="button" style={linkStyle} onClick={() => { setBroker(null); resetFile(); }}>Cambiar de broker</button>
                    </p>
                </div>
                <Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button>
            </div>

            <HowTo broker={broker} label={brokerLabel} mobile={mobile} onManual={manual} />

            <div style={{ maxWidth: '420px' }}>
                <Labeled label="Archivo CSV">
                    <input type="file" accept=".csv,text/csv,text/plain" onChange={onFile} className="pulso-input" style={{ paddingTop: 'var(--space-2)' }} />
                </Labeled>
            </div>

            <details>
                <summary className="body-sm" style={{ cursor: 'pointer', color: 'var(--ink-muted)', minHeight: '44px', display: 'flex', alignItems: 'center' }}>
                    ¿Tu broker no deja descargar un archivo? Copiá la tabla y pegala acá
                </summary>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    <textarea
                        className="pulso-input"
                        rows={5}
                        aria-label="Tabla de tenencia copiada desde el broker"
                        placeholder={'Seleccioná la tabla de tu tenencia en la web del broker, copiala (Ctrl+C) y pegala acá. La primera fila tiene que ser la de los títulos (Ticker, Cantidad, etc.).'}
                        value={pasted}
                        onChange={(e) => setPasted(e.target.value)}
                        style={{ fontFamily: 'var(--font-mono)' }}
                    />
                    <div><Button size="sm" variant="secondary" disabled={!pasted.trim()} onClick={() => loadText(pasted, 'texto pegado')}>Usar este texto</Button></div>
                </div>
            </details>

            {onManual && !mobile && !parsed && (
                <p className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>
                    ¿Preferís no descargar nada? <button type="button" style={linkStyle} onClick={manual}>Cargá tus activos a mano</button>: solo el ticker y la cantidad.
                </p>
            )}

            {error && (
                <p role="alert" className="body-sm" style={{ margin: 0, padding: 'var(--space-3) var(--space-4)', background: 'var(--surface-200)', borderLeft: '2px solid var(--signal)', borderRadius: 'var(--radius-sm)', color: 'var(--ink)' }}>
                    {error}
                </p>
            )}

            {parsed && (
                <>
                    <p className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>
                        <span className="data" style={{ color: 'var(--ink)' }}>{fileName}</span>: {parsed.rows.length} filas.{' '}
                        <button type="button" onClick={() => setShowMapping((v) => !v)} style={{ color: 'var(--signal-text)', textDecoration: 'underline', textUnderlineOffset: '3px', background: 'none', border: 0, cursor: 'pointer', padding: 0, font: 'inherit' }}>
                            {showMapping ? 'Ocultar columnas' : 'Ver o corregir las columnas'}
                        </button>
                    </p>

                    {showMapping && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" style={{ gap: 'var(--space-3)' }}>
                            {ROLES.map((role) => (
                                <Labeled key={role.id} label={role.label}>
                                    <select
                                        className="pulso-input"
                                        style={selectStyle}
                                        value={mapping[role.id] ?? ''}
                                        onChange={(e) => setMapping((m) => ({ ...m, [role.id]: e.target.value === '' ? undefined : Number(e.target.value) }))}
                                    >
                                        <option value="">{role.required ? 'Elegí una columna' : 'No usar'}</option>
                                        {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Columna ${i + 1}`}</option>)}
                                    </select>
                                </Labeled>
                            ))}
                        </div>
                    )}

                    {mappingMissing.length > 0 ? (
                        <p className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>
                            No pudimos identificar {mappingMissing.map((r) => r.label.toLowerCase()).join(' ni ')}. Elegí la columna correcta arriba.
                        </p>
                    ) : (
                        <>
                            {quotesFailed && (
                                <p className="body-sm" style={{ margin: 0, color: 'var(--ink-muted)' }}>
                                    No pudimos consultar los precios de BYMA ahora. Podés importar igual: los activos se valúan con los montos del archivo y se actualizan después.
                                </p>
                            )}
                            <div className="overflow-x-auto" style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-sm)' }}>
                                <table className="w-full text-left" style={{ borderCollapse: 'collapse', minWidth: '560px' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--ink-subtle)' }}>
                                            <th scope="col" className="label" style={{ padding: 'var(--space-2) var(--space-3)' }}>Ticker</th>
                                            <th scope="col" className="label" style={{ padding: 'var(--space-2) var(--space-3)' }}>Tipo</th>
                                            <th scope="col" className="label text-right" style={{ padding: 'var(--space-2) var(--space-3)' }}>Cantidad</th>
                                            <th scope="col" className="label" style={{ padding: 'var(--space-2) var(--space-3)' }}>Estado</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {preview.slice(0, 100).map((p) => (
                                            <tr key={`${p.symbol}-${p.kind}`} style={{ borderBottom: '1px solid var(--line)' }}>
                                                <td className="data" style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--ink)' }}>{p.symbol}{p.currency === 'USD' && p.kind !== 'cash' ? ' (US$)' : ''}</td>
                                                <td className="body-sm" style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--ink-muted)' }}>{p.kind === 'pending' ? '…' : KIND_LABELS[p.kind]}</td>
                                                <td className="data text-right" style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--ink)' }}>{formatNumber(p.quantity, { minimumFractionDigits: 0, maximumFractionDigits: 4 })}</td>
                                                <td className="body-sm" style={{ padding: 'var(--space-2) var(--space-3)', color: (STATUS[p.status] ?? STATUS.ok).color }}>{waitingQuotes && p.kind !== 'cash' ? 'Consultando precios…' : (STATUS[p.status] ?? STATUS.ok).label}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {preview.length > 100 && <p className="body-sm" style={{ margin: 0, color: 'var(--ink-subtle)' }}>Se muestran las primeras 100 de {preview.length} posiciones.</p>}

                            {built.skipped.length > 0 && (
                                <details>
                                    <summary className="body-sm" style={{ cursor: 'pointer', color: 'var(--ink-muted)', minHeight: '44px', display: 'flex', alignItems: 'center' }}>
                                        {built.skipped.length} {built.skipped.length === 1 ? 'fila omitida' : 'filas omitidas'}
                                    </summary>
                                    <ul className="body-sm" style={{ margin: 0, paddingLeft: 'var(--space-6)', color: 'var(--ink-muted)' }}>
                                        {built.skipped.slice(0, 30).map((s, i) => <li key={i}>Fila {s.line}: “{s.raw}”. {s.reason}</li>)}
                                    </ul>
                                </details>
                            )}

                            <div className="flex flex-wrap items-center gap-3">
                                <Button onClick={confirm} loading={saving} loadingText="Guardando…" disabled={importable.length === 0 || waitingQuotes}>
                                    {replacing > 0 ? `Reemplazar las posiciones de ${broker}` : `Importar ${importable.length} ${importable.length === 1 ? 'posición' : 'posiciones'}`}
                                </Button>
                                {replacing > 0 && (
                                    <span className="body-sm" style={{ color: 'var(--ink-muted)' }}>
                                        Se reemplazan las {replacing} posiciones actuales de {broker}. Las de otros brokers no cambian.
                                    </span>
                                )}
                            </div>
                        </>
                    )}
                </>
            )}
        </section>
    );
}
