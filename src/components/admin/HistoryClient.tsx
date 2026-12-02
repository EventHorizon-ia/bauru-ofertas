'use client';

import { useMemo, useState } from 'react';
import { formatCents, formatDateBR } from '@/lib/formatters';

interface HistoryItem {
  id: string;
  price_old_cents: number | null;
  price_promo_cents: number;
  discount_percent: number;
  starts_at: string;
  ends_at: string;
  product_nome: string;
  establishment_id: string;
  establishment_nome: string;
}

export function HistoryClient({
  items,
  markets,
}: {
  items: HistoryItem[];
  markets: { id: string; nome: string }[];
}) {
  const [search, setSearch] = useState('');
  const [marketId, setMarketId] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (marketId && item.establishment_id !== marketId) return false;
      if (term && !item.product_nome.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [items, search, marketId]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Histórico de Ofertas Expiradas ({filtered.length})
        </h1>
        <p className="text-xs text-slate-500">
          Consulte preços antigos para referência ou auditoria.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por produto..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
        />
        <select
          value={marketId}
          onChange={(e) => setMarketId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
        >
          <option value="">Todos os mercados</option>
          {markets.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </select>
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            Nenhuma oferta expirada encontrada.
          </p>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 p-4 text-xs">
              <div>
                <p className="text-sm font-bold text-slate-900">{item.product_nome}</p>
                <p className="text-slate-500">
                  {item.establishment_nome} • Período: {formatDateBR(item.starts_at)} até{' '}
                  {formatDateBR(item.ends_at)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-extrabold text-slate-800">
                  {formatCents(item.price_promo_cents)}
                </p>
                {item.price_old_cents ? (
                  <p className="text-slate-400 line-through">
                    {formatCents(item.price_old_cents)}
                  </p>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
