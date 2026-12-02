import { CATALOG_BY_TICKER } from '@/utils/carteraData';

// Sugerencias para el campo Ticker de la carga manual: efectivo, bonos soberanos más operados y las 210 empresas
// analizadas (acciones del Merval y CEDEARs). Cualquier otro ticker de BYMA se puede escribir igual.

const CASH = [
    { ticker: 'ARS', name: 'Pesos en efectivo' },
    { ticker: 'USD', name: 'Dólares en efectivo' },
];

const BONDS = [
    { ticker: 'AL29', name: 'Bonar 2029 (bono soberano)' },
    { ticker: 'AL30', name: 'Bonar 2030 (bono soberano)' },
    { ticker: 'AL35', name: 'Bonar 2035 (bono soberano)' },
    { ticker: 'AE38', name: 'Bonar 2038 (bono soberano)' },
    { ticker: 'AL41', name: 'Bonar 2041 (bono soberano)' },
    { ticker: 'GD29', name: 'Global 2029 (bono soberano)' },
    { ticker: 'GD30', name: 'Global 2030 (bono soberano)' },
    { ticker: 'GD35', name: 'Global 2035 (bono soberano)' },
    { ticker: 'GD38', name: 'Global 2038 (bono soberano)' },
    { ticker: 'GD41', name: 'Global 2041 (bono soberano)' },
    { ticker: 'GD46', name: 'Global 2046 (bono soberano)' },
];

const COMPANIES = [...CATALOG_BY_TICKER.entries()]
    .map(([ticker, company]) => ({ ticker, name: company.symbol.endsWith('.BA') ? company.name : `${company.name} (CEDEAR)` }))
    .sort((a, b) => a.ticker.localeCompare(b.ticker));

export const TICKER_OPTIONS = [...CASH, ...BONDS, ...COMPANIES];

const BY_TICKER = new Map(TICKER_OPTIONS.map((o) => [o.ticker, o.name]));

export function tickerName(ticker) {
    return BY_TICKER.get(String(ticker).trim().toUpperCase().replace(/\.BA$/, '')) ?? null;
}
