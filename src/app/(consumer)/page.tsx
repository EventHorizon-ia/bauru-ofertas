import Link from 'next/link';
import Image from 'next/image';
import { Search, MapPin, Tag, Percent, Ticket, Store, ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCityContext } from '@/lib/city';
import { FeaturedCarousel } from '@/components/offers/FeaturedCarousel';
import { OfferCard } from '@/components/offers/OfferCard';
import { CouponCard } from '@/components/coupons/CouponCard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ActiveCoupon, ActiveOffer, Category, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabase = await createClient();
  const { selectedCity } = await getCityContext();

  if (!selectedCity) {
    return (
      <EmptyState
        title="Nenhuma cidade ativa encontrada"
        description="Execute o seed do banco de dados para carregar Bauru e suas ofertas."
      />
    );
  }

  const [
    { data: featuredData },
    { data: todayOffersData },
    { data: bestDiscountsData },
    { data: couponsData },
    { data: marketsData },
    { data: categoriesData },
  ] = await Promise.all([
    supabase
      .from('active_offers')
      .select('*')
      .eq('city_id', selectedCity.id)
      .eq('is_featured', true)
      .order('is_sponsored', { ascending: false })
      .order('sponsor_priority', { ascending: false })
      .limit(8),
    supabase
      .from('active_offers')
      .select('*')
      .eq('city_id', selectedCity.id)
      .gt('discount_percent', 0)
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('active_offers')
      .select('*')
      .eq('city_id', selectedCity.id)
      .order('price_promo_cents', { ascending: true })
      .order('discount_percent', { ascending: false })
      .limit(6),
    supabase
      .from('active_coupons')
      .select('*')
      .eq('city_id', selectedCity.id)
      .order('is_sponsored', { ascending: false })
      .limit(4),
    supabase
      .from('establishments')
      .select('id, nome, slug, logo_url, bairro, is_partner')
      .eq('city_id', selectedCity.id)
      .eq('status', 'active')
      .order('is_partner', { ascending: false })
      .order('nome', { ascending: true })
      .limit(8),
    supabase.from('categories').select('id, nome, slug, icone, vertical').order('nome', { ascending: true }),
  ]);

  const featured = (featuredData ?? []) as ActiveOffer[];
  const todayOffers = (todayOffersData ?? []) as ActiveOffer[];
  const bestDiscounts = (bestDiscountsData ?? []) as ActiveOffer[];
  const coupons = (couponsData ?? []) as ActiveCoupon[];
  const markets = (marketsData ?? []) as Pick<
    Establishment,
    'id' | 'nome' | 'slug' | 'logo_url' | 'bairro' | 'is_partner'
  >[];
  const categories = (categoriesData ?? []) as Category[];

  return (
    <div className="space-y-7">
      {/* Banner + Busca */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white shadow-sm">
        <h1 className="text-xl font-extrabold leading-tight sm:text-2xl">
          As melhores ofertas de {selectedCity.nome} em um só lugar
        </h1>
        <p className="mt-1 text-xs text-brand-100 sm:text-sm">
          Pesquise um produto, compare preços entre mercados e economize hoje mesmo.
        </p>

        <form action="/pesquisar" method="GET" className="mt-4">
          <div className="flex items-center gap-2 rounded-2xl bg-white p-1.5 shadow-sm">
            <Search className="ml-2.5 h-5 w-5 shrink-0 text-brand-600" />
            <input
              type="search"
              name="q"
              placeholder="O que você está procurando?"
              className="w-full bg-transparent py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-promo-500 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-promo-600"
            >
              Buscar
            </button>
          </div>
        </form>
      </section>

      {/* Destaques */}
      <FeaturedCarousel offers={featured} />

      {/* Categorias */}
      {categories.length > 0 ? (
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Categorias</h2>
            <Link href="/ofertas?aba=categoria" className="text-xs font-bold text-brand-700">
              Ver todas
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/ofertas?aba=categoria&categoria=${cat.slug}`}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-2 py-3 text-center text-xs font-bold text-slate-700 shadow-sm transition hover:border-brand-400 hover:text-brand-700"
              >
                <span className="mb-1 flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Tag className="h-4 w-4" />
                </span>
                <span className="line-clamp-1">{cat.nome}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Ofertas de hoje */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
            <Tag className="h-5 w-5 text-brand-600" />
            Ofertas de hoje
          </h2>
          <Link href="/ofertas" className="text-xs font-bold text-brand-700 hover:underline">
            Ver todas
          </Link>
        </div>

        {todayOffers.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {todayOffers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nenhuma oferta ativa hoje"
            description="Volte em breve para conferir novas promoções."
          />
        )}
      </section>

      {/* Melhores preços / maiores descontos */}
      {bestDiscounts.length > 0 ? (
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              <Percent className="h-5 w-5 text-promo-500" />
              Melhores preços
            </h2>
            <Link href="/pesquisar?ordem=price_asc" className="text-xs font-bold text-brand-700">
              Comparar →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {bestDiscounts.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Cupons disponíveis */}
      {coupons.length > 0 ? (
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              <Ticket className="h-5 w-5 text-brand-600" />
              Cupons disponíveis
            </h2>
            <Link href="/cupons" className="text-xs font-bold text-brand-700">
              Ver todos
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {coupons.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Mercados parceiros */}
      {markets.length > 0 ? (
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
              <Store className="h-5 w-5 text-brand-600" />
              Mercados parceiros
            </h2>
            <Link href="/mercados" className="text-xs font-bold text-brand-700">
              Ver todos
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {markets.map((market) => (
              <Link
                key={market.id}
                href={`/mercados/${market.slug}`}
                className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm transition hover:border-brand-400"
              >
                <div className="relative h-14 w-14 overflow-hidden rounded-full border border-slate-100 bg-slate-100">
                  {market.logo_url ? (
                    <Image
                      src={market.logo_url}
                      alt={market.nome}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <Store className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <p className="mt-2 line-clamp-1 text-sm font-bold text-slate-900">{market.nome}</p>
                {market.bairro ? (
                  <p className="text-[11px] text-slate-500">{market.bairro}</p>
                ) : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Espaço preparado para Fase 2: Ofertas perto de você */}
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-slate-800">Ofertas perto de você</h2>
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                  Em breve
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Em breve você poderá ordenar promoções pela distância do seu bairro.
              </p>
            </div>
          </div>
          <Link
            href="/mercados"
            className="hidden shrink-0 items-center gap-1 text-xs font-bold text-brand-700 sm:inline-flex"
          >
            Ver mercados <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
