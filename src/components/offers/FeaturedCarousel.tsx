import Link from 'next/link';
import Image from 'next/image';
import { formatCents } from '@/lib/formatters';
import type { ActiveOffer } from '@/types/database';
import { Flame } from 'lucide-react';

export function FeaturedCarousel({ offers }: { offers: ActiveOffer[] }) {
  if (offers.length === 0) return null;

  return (
    <section aria-label="Ofertas em destaque">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
          <Flame className="h-5 w-5 text-promo-500" />
          Destaques da semana
        </h2>
        <Link href="/ofertas" className="text-xs font-bold text-brand-700 hover:underline">
          Ver todas
        </Link>
      </div>

      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
        {offers.map((offer) => (
          <Link
            key={offer.id}
            href={`/ofertas/${offer.id}`}
            className="relative flex w-[82%] shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:w-[46%]"
          >
            <div className="relative h-32 w-32 shrink-0 bg-slate-100">
              {offer.image_url ? (
                <Image
                  src={offer.image_url}
                  alt={offer.product_nome}
                  fill
                  sizes="128px"
                  className="object-cover"
                />
              ) : null}
              {offer.discount_percent > 0 ? (
                <span className="absolute left-2 top-2 rounded-lg bg-promo-500 px-2 py-0.5 text-xs font-extrabold text-white">
                  -{offer.discount_percent}%
                </span>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col justify-between p-3">
              <div>
                <span className="text-[11px] font-bold text-brand-700">
                  {offer.establishment_nome}
                </span>
                <h3 className="line-clamp-2 text-sm font-bold text-slate-900">
                  {offer.product_nome}
                  {offer.product_tamanho ? ` (${offer.product_tamanho})` : ''}
                </h3>
              </div>

              <div>
                {offer.price_old_cents ? (
                  <span className="block text-[11px] text-slate-400 line-through">
                    {formatCents(offer.price_old_cents)}
                  </span>
                ) : null}
                <span className="text-lg font-extrabold text-promo-600">
                  {formatCents(offer.price_promo_cents)}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
