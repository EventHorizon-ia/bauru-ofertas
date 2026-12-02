import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, Store, Clock, Info } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { formatCents, formatDateBR, formatValidUntil } from '@/lib/formatters';
import { OfferDetailClient } from '@/components/offers/OfferDetailClient';
import { OfferCard } from '@/components/offers/OfferCard';
import type { ActiveOffer } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function OfferDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: offerData } = await supabase
    .from('active_offers')
    .select('*')
    .eq('id', id)
    .single();

  if (!offerData) {
    notFound();
  }

  const offer = offerData as ActiveOffer;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: otherOffersData }, favOfferRes, favProdRes] = await Promise.all([
    supabase
      .from('active_offers')
      .select('*')
      .eq('city_id', offer.city_id)
      .eq('product_id', offer.product_id)
      .neq('id', offer.id)
      .order('price_promo_cents', { ascending: true })
      .limit(6),
    user
      ? supabase
          .from('favorite_offers')
          .select('id')
          .eq('user_id', user.id)
          .eq('offer_id', offer.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from('favorite_products')
          .select('id')
          .eq('user_id', user.id)
          .eq('product_id', offer.product_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const otherOffers = (otherOffersData ?? []) as ActiveOffer[];

  return (
    <div className="space-y-5">
      <Link
        href="/ofertas"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para ofertas
      </Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative aspect-[4/3] w-full bg-slate-100 sm:aspect-[16/9]">
          {offer.image_url ? (
            <Image
              src={offer.image_url}
              alt={offer.product_nome}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 800px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Sem imagem
            </div>
          )}

          {offer.discount_percent > 0 ? (
            <span className="absolute left-3 top-3 rounded-xl bg-promo-500 px-3 py-1 text-sm font-extrabold text-white shadow">
              -{offer.discount_percent}% OFF
            </span>
          ) : null}

          {offer.is_sponsored ? (
            <span className="absolute right-3 top-3 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-bold uppercase text-white">
              Patrocinada
            </span>
          ) : null}
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/mercados/${offer.establishment_slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-extrabold text-brand-800 hover:bg-brand-100"
            >
              <Store className="h-3.5 w-3.5" />
              {offer.establishment_nome}
            </Link>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              {formatValidUntil(offer.ends_at)}
            </span>
          </div>

          <div>
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              {offer.product_nome}
              {offer.product_tamanho ? ` (${offer.product_tamanho})` : ''}
            </h1>
            <p className="mt-0.5 text-xs font-semibold text-slate-500">
              {[offer.brand_nome, offer.category_nome].filter(Boolean).join(' • ')}
            </p>
          </div>

          <div className="rounded-2xl bg-promo-50 p-4">
            {offer.price_old_cents && offer.price_old_cents > offer.price_promo_cents ? (
              <p className="text-sm font-medium text-slate-500 line-through">
                De {formatCents(offer.price_old_cents)}
              </p>
            ) : null}
            <p className="text-3xl font-extrabold tracking-tight text-promo-600">
              {formatCents(offer.price_promo_cents)}
            </p>
          </div>

          {offer.descricao ? (
            <p className="text-sm leading-relaxed text-slate-700">{offer.descricao}</p>
          ) : null}

          <OfferDetailClient
            offerId={offer.id}
            productId={offer.product_id}
            externalUrl={offer.external_url}
            isAuthenticated={Boolean(user)}
            isOfferFavorited={Boolean(favOfferRes.data)}
            isProductFavorited={Boolean(favProdRes.data)}
          />

          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Preço informado em {formatDateBR(offer.starts_at)}. Confirme no mercado.
            </span>
          </div>
        </div>
      </div>

      {otherOffers.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-slate-900">
            Compare este produto em outros mercados
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {otherOffers.map((other) => (
              <OfferCard
                key={other.id}
                offer={other}
                highlightLowest={other.price_promo_cents < offer.price_promo_cents}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
