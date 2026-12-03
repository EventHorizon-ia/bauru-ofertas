'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, SlidersHorizontal, Trophy, Store } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCents, formatValidUntil } from '@/lib/formatters';
import { OfferCard } from '@/components/offers/OfferCard';
import { OfferCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import type { ActiveOffer, Brand, Category, Establishment } from '@/types/database';

interface SearchClientProps {
  cityId: string;
  initialQuery: string;
  initialSort: string;
  categories: Pick<Category, 'id' | 'nome'>[];
  markets: Pick<Establishment, 'id' | 'nome'>[];
  brands: Pick<Brand, 'id' | 'nome'>[];
}

export function SearchClient({
  cityId,
  initialQuery,
  initialSort,
  categories,
  markets,
  brands,
}: SearchClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort || 'price_asc');
  const [categoryId, setCategoryId] = useState('');
  const [establishmentId, setEstablishmentId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [onlyToday, setOnlyToday] = useState(false);
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [results, setResults] = useState<ActiveOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;

    async function runSearch() {
      setLoading(true);
      setError(false);
      const supabase = createClient();

      const { data, error: rpcError } = await supabase.rpc('search_active_offers', {
        p_city_id: cityId,
        p_query: debouncedQuery.trim(),
        p_category_id: categoryId || null,
        p_establishment_id: establishmentId || null,
        p_brand_id: brandId || null,
        p_only_today: onlyToday,
        p_sort: sort,
        p_limit: 40,
        p_offset: 0,
      });

      if (cancelled) return;
      if (rpcError) {
        setError(true);
        setResults([]);
      } else {
        setResults((data ?? []) as ActiveOffer[]);
      }
      setLoading(false);
    }

    runSearch();
    return () => {
      cancelled = true;
    };
  }, [cityId, debouncedQuery, categoryId, establishmentId, brandId, onlyToday, sort, reloadTick]);

  const displayedResults = useMemo(
    () => (onlyOffers ? results.filter((item) => item.discount_percent > 0) : results),
    [results, onlyOffers]
  );

  // Agrupa produtos que aparecem em 2+ mercados para o Comparador de Preços
  const comparableGroups = useMemo(() => {
    const map = new Map<string, ActiveOffer[]>();
    for (const item of displayedResults) {
      const list = map.get(item.product_id) ?? [];
      list.push(item);
      map.set(item.product_id, list);
    }
    return Array.from(map.values())
      .filter((group) => group.length > 1)
      .map((group) => [...group].sort((a, b) => a.price_promo_cents - b.price_promo_cents));
  }, [displayedResults]);

  const lowestOfferIds = useMemo(() => {
    const set = new Set<string>();
    for (const group of comparableGroups) {
      if (group[0]) set.add(group[0].id);
    }
    return set;
  }, [comparableGroups]);

  return (
    <div className="space-y-4">
      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 focus-within:border-brand-600 focus-within:bg-white">
          <Search className="h-5 w-5 shrink-0 text-brand-600" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busque produto, marca, categoria ou mercado..."
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto">
            <select
              aria-label="Ordenar por"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="price_asc">Menor preço</option>
              <option value="discount_desc">Maior desconto</option>
              <option value="ending_soon">Terminando</option>
              <option value="recent">Mais recentes</option>
            </select>

            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={onlyToday}
                onChange={(e) => setOnlyToday(e.target.checked)}
                className="accent-brand-600"
              />
              Válidas só hoje
            </label>

            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={onlyOffers}
                onChange={(e) => setOnlyOffers(e.target.checked)}
                className="accent-brand-600"
              />
              Só em oferta
            </label>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
              showFilters
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filtros
          </button>
        </div>

        {showFilters ? (
          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-2.5 sm:grid-cols-3">
            <select
              aria-label="Filtrar por mercado"
              value={establishmentId}
              onChange={(e) => setEstablishmentId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">Todos os mercados</option>
              {markets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por categoria"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por marca"
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">Todas as marcas</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <OfferCardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <ErrorState onRetry={() => setReloadTick((t) => t + 1)} />
      ) : displayedResults.length === 0 ? (
        <EmptyState
          title="Nenhum resultado encontrado"
          description="Tente buscar outro produto ou limpar os filtros aplicados."
        />
      ) : (
        <div className="space-y-6">
          {/* COMPARADOR DE PREÇOS */}
          {comparableGroups.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-brand-600" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Comparador de preços ({comparableGroups.length}{' '}
                  {comparableGroups.length === 1 ? 'produto' : 'produtos'})
                </h2>
              </div>

              <div className="space-y-3">
                {comparableGroups.map((group) => {
                  const first = group[0];
                  const maxPrice = group[group.length - 1].price_promo_cents;
                  const savings = maxPrice - first.price_promo_cents;

                  return (
                    <div
                      key={first.product_id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {first.product_nome}
                            {first.product_tamanho ? ` (${first.product_tamanho})` : ''}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {first.brand_nome ?? first.category_nome}
                          </p>
                        </div>
                        {savings > 0 ? (
                          <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-extrabold text-brand-800">
                            Economize até {formatCents(savings)}
                          </span>
                        ) : null}
                      </div>

                      <div className="divide-y divide-slate-100">
                        {group.map((item, idx) => {
                          const isBest = idx === 0;
                          return (
                            <Link
                              key={item.id}
                              href={`/ofertas/${item.id}`}
                              className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
                                isBest
                                  ? 'bg-brand-50/90 ring-1 ring-brand-300'
                                  : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <Store className="h-4 w-4 shrink-0 text-slate-500" />
                                  <span className="truncate text-sm font-bold text-slate-900">
                                    {item.establishment_nome}
                                  </span>
                                  {isBest ? (
                                    <span className="shrink-0 rounded-md bg-brand-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                      Menor preço
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-[11px] text-slate-500">
                                  {formatValidUntil(item.ends_at)}
                                </p>
                              </div>

                              <div className="shrink-0 text-right">
                                <p
                                  className={`text-base font-extrabold ${
                                    isBest ? 'text-brand-700' : 'text-slate-900'
                                  }`}
                                >
                                  {formatCents(item.price_promo_cents)}
                                </p>
                                {item.price_old_cents ? (
                                  <p className="text-[11px] text-slate-400 line-through">
                                    {formatCents(item.price_old_cents)}
                                  </p>
                                ) : null}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Lista completa de resultados */}
          <section className="space-y-3">
            <h2 className="text-sm font-extrabold text-slate-700">
              Todos os preços encontrados ({displayedResults.length})
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {displayedResults.map((offer) => (
                <OfferCard
                  key={offer.id}
                  offer={offer}
                  highlightLowest={lowestOfferIds.has(offer.id)}
                />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
