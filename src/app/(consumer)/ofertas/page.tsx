import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getCityContext } from '@/lib/city';
import { APP_CONFIG } from '@/config/app';
import { OfferCard } from '@/components/offers/OfferCard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ActiveOffer, Category, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

type TabKey = 'todas' | 'recentes' | 'terminando' | 'categoria' | 'mercado';

export default async function OfertasPage({
  searchParams,
}: {
  searchParams: Promise<{
    aba?: string;
    categoria?: string;
    mercado?: string;
    q?: string;
    pagina?: string;
  }>;
}) {
  const params = await searchParams;
  const aba = (['todas', 'recentes', 'terminando', 'categoria', 'mercado'].includes(
    params.aba ?? ''
  )
    ? params.aba
    : 'todas') as TabKey;
  const page = Math.max(1, Number.parseInt(params.pagina ?? '1', 10) || 1);
  const perPage = APP_CONFIG.pagination.offersPerPage;
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  const supabase = await createClient();
  const { selectedCity } = await getCityContext();

  if (!selectedCity) {
    return (
      <EmptyState
        title="Cidade não configurada"
        description="Selecione uma cidade ativa para visualizar as ofertas."
      />
    );
  }

  const [{ data: categoriesData }, { data: marketsData }] = await Promise.all([
    supabase.from('categories').select('id, nome, slug').order('nome', { ascending: true }),
    supabase
      .from('establishments')
      .select('id, nome, slug')
      .eq('city_id', selectedCity.id)
      .eq('status', 'active')
      .order('nome', { ascending: true }),
  ]);

  const categories = (categoriesData ?? []) as Pick<Category, 'id' | 'nome' | 'slug'>[];
  const markets = (marketsData ?? []) as Pick<Establishment, 'id' | 'nome' | 'slug'>[];

  let query = supabase
    .from('active_offers')
    .select('*', { count: 'exact' })
    .eq('city_id', selectedCity.id)
    .gt('discount_percent', 0);

  if (params.categoria) {
    query = query.eq('category_slug', params.categoria);
  }
  if (params.mercado) {
    query = query.eq('establishment_slug', params.mercado);
  }
  if (params.q && params.q.trim().length > 0) {
    query = query.ilike('product_search_text', `%${params.q.trim().toLowerCase()}%`);
  }

  if (aba === 'recentes') {
    query = query.order('created_at', { ascending: false });
  } else if (aba === 'terminando') {
    query = query.order('ends_at', { ascending: true });
  } else {
    query = query
      .order('is_sponsored', { ascending: false })
      .order('sponsor_priority', { ascending: false })
      .order('discount_percent', { ascending: false });
  }

  const { data: offersData, count } = await query.range(from, to);
  const offers = (offersData ?? []) as ActiveOffer[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / perPage));

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    const merged = {
      aba,
      categoria: params.categoria,
      mercado: params.mercado,
      q: params.q,
      pagina: '1',
      ...overrides,
    };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    return `/ofertas?${sp.toString()}`;
  };

  const TABS: { key: TabKey; label: string }[] = [
    { key: 'todas', label: 'Todas' },
    { key: 'recentes', label: 'Mais recentes' },
    { key: 'terminando', label: 'Terminando' },
    { key: 'categoria', label: 'Por categoria' },
    { key: 'mercado', label: 'Por mercado' },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Ofertas em {selectedCity.nome}</h1>
        <p className="text-xs text-slate-500">{count ?? 0} ofertas válidas encontradas</p>
      </div>

      {/* Abas */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={buildUrl({ aba: t.key, pagina: '1' })}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              aba === t.key
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Filtro rápido por categoria ou mercado */}
      {aba === 'categoria' ? (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <Link
            href={buildUrl({ categoria: undefined, pagina: '1' })}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              !params.categoria ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Todas
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={buildUrl({ categoria: cat.slug, pagina: '1' })}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                params.categoria === cat.slug
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {cat.nome}
            </Link>
          ))}
        </div>
      ) : null}

      {aba === 'mercado' ? (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <Link
            href={buildUrl({ mercado: undefined, pagina: '1' })}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              !params.mercado ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Todos
          </Link>
          {markets.map((m) => (
            <Link
              key={m.id}
              href={buildUrl({ mercado: m.slug, pagina: '1' })}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                params.mercado === m.slug
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              {m.nome}
            </Link>
          ))}
        </div>
      ) : null}

      {/* Busca inline */}
      <form action="/ofertas" method="GET" className="flex gap-2">
        <input type="hidden" name="aba" value={aba} />
        {params.categoria ? <input type="hidden" name="categoria" value={params.categoria} /> : null}
        {params.mercado ? <input type="hidden" name="mercado" value={params.mercado} /> : null}
        <input
          type="search"
          name="q"
          defaultValue={params.q ?? ''}
          placeholder="Filtrar ofertas por produto..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-600"
        />
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
        >
          Filtrar
        </button>
      </form>

      {offers.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-center gap-2 pt-2">
              {page > 1 ? (
                <Link
                  href={buildUrl({ pagina: String(page - 1) })}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Anterior
                </Link>
              ) : null}
              <span className="text-xs font-semibold text-slate-500">
                Página {page} de {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={buildUrl({ pagina: String(page + 1) })}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
                >
                  Próxima
                </Link>
              ) : null}
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          title="Nenhuma oferta encontrada"
          description="Tente limpar os filtros ou buscar outro termo."
          action={
            <Link
              href="/ofertas"
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white"
            >
              Limpar filtros
            </Link>
          }
        />
      )}
    </div>
  );
}
