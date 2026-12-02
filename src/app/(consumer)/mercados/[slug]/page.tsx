import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Store,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { googleMapsUrl, whatsappUrl } from '@/lib/formatters';
import { OfferCard } from '@/components/offers/OfferCard';
import { CouponCard } from '@/components/coupons/CouponCard';
import { FavoriteButton } from '@/components/ui/FavoriteButton';
import type { ActiveCoupon, ActiveOffer, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function MercadoDetalhePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: marketData } = await supabase
    .from('establishments')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'active')
    .single();

  if (!marketData) {
    notFound();
  }

  const market = marketData as Establishment;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: photosData }, { data: offersData }, { data: couponsData }, favRes] =
    await Promise.all([
      supabase
        .from('establishment_photos')
        .select('id, url')
        .eq('establishment_id', market.id)
        .order('ordem', { ascending: true }),
      supabase
        .from('active_offers')
        .select('*')
        .eq('establishment_id', market.id)
        .order('is_featured', { ascending: false })
        .order('discount_percent', { ascending: false }),
      supabase
        .from('active_coupons')
        .select('*')
        .eq('establishment_id', market.id),
      user
        ? supabase
            .from('favorite_establishments')
            .select('id')
            .eq('user_id', user.id)
            .eq('establishment_id', market.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const photos = (photosData ?? []) as { id: string; url: string }[];
  const offers = (offersData ?? []) as ActiveOffer[];
  const coupons = (couponsData ?? []) as ActiveCoupon[];
  const wpp = whatsappUrl(market.whatsapp, `Olá! Vi as ofertas do ${market.nome} no app.`);
  const mapsLink = googleMapsUrl({
    lat: market.lat,
    lng: market.lng,
    endereco: market.endereco,
    nome: market.nome,
  });

  return (
    <div className="space-y-6">
      <Link
        href="/mercados"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Todos os mercados
      </Link>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-slate-100">
              {market.logo_url ? (
                <Image
                  src={market.logo_url}
                  alt={market.nome}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-slate-400">
                  <Store className="h-7 w-7" />
                </div>
              )}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">{market.nome}</h1>
              {market.bairro ? (
                <p className="text-xs font-semibold text-brand-700">{market.bairro}</p>
              ) : null}
            </div>
          </div>

          <FavoriteButton
            kind="establishment"
            itemId={market.id}
            initialActive={Boolean(favRes.data)}
            isAuthenticated={Boolean(user)}
            label="Favoritar"
          />
        </div>

        {market.descricao ? (
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{market.descricao}</p>
        ) : null}

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
          {market.endereco ? (
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-brand-600" />
              <span>{[market.endereco, market.bairro].filter(Boolean).join(' - ')}</span>
            </p>
          ) : null}

          {market.telefone ? (
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-brand-600" />
              <a href={`tel:${market.telefone}`} className="font-semibold hover:underline">
                {market.telefone}
              </a>
            </p>
          ) : null}

          {market.opening_hours && Object.keys(market.opening_hours).length > 0 ? (
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <div className="space-y-0.5">
                {Object.entries(market.opening_hours).map(([dia, horario]) => (
                  <p key={dia}>
                    <span className="font-bold uppercase">{dia.replace('_', ' a ')}:</span>{' '}
                    {horario}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white"
          >
            <MapPin className="h-3.5 w-3.5" />
            Abrir no Google Maps
          </a>

          {wpp ? (
            <a
              href={wpp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          ) : null}

          {market.instagram ? (
            <a
              href={`https://instagram.com/${market.instagram.replace('@', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
            >
              <Instagram className="h-3.5 w-3.5" />
              {market.instagram}
            </a>
          ) : null}

          {market.site ? (
            <a
              href={market.site}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Site
            </a>
          ) : null}

          <Link
            href={`/ofertas?aba=mercado&mercado=${market.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-promo-500 px-3.5 py-2 text-xs font-bold text-white"
          >
            Ver ofertas deste mercado
          </Link>
        </div>
      </section>

      {photos.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-base font-extrabold text-slate-900">Fotos do mercado</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="relative h-36 w-56 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
              >
                <Image src={photo.url} alt={market.nome} fill sizes="224px" className="object-cover" />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {coupons.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-base font-extrabold text-slate-900">Cupons deste mercado</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {coupons.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-2.5">
        <h2 className="text-base font-extrabold text-slate-900">
          Ofertas ativas ({offers.length})
        </h2>
        {offers.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
            Este mercado não possui ofertas ativas no momento.
          </p>
        )}
      </section>
    </div>
  );
}
