import Link from 'next/link';
import Image from 'next/image';
import { Store, Clock } from 'lucide-react';
import { formatCents, formatValidUntil } from '@/lib/formatters';
import type { ActiveOffer } from '@/types/database';

interface OfferCardProps {
  offer: ActiveOffer;
  highlightLowest?: boolean;
}

export function OfferCard({ offer, highlightLowest = false }: OfferCardProps) {
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md ${
        highlightLowest ? 'border-brand-500 ring-2 ring-brand-100' : 'border-slate-200'
      }`}
    >
      <Link href={`/ofertas/${offer.id}`} className="relative block aspect-[4/3] w-full bg-slate-100">
        {offer.image_url ? (
          <Image
            src={offer.image_url}
            alt={offer.product_nome}
            fill
            sizes="(max-width: 640px) 50vw, 25vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-semibold text-slate-400">
            Sem imagem
          </div>
        )}

        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {offer.discount_percent > 0 ? (
            <span className="rounded-lg bg-promo-500 px-2 py-0.5 text-xs font-extrabold text-white shadow-sm">
              -{offer.discount_percent}%
            </span>
          ) : null}
          {highlightLowest ? (
            <span className="rounded-lg bg-brand-600 px-2 py-0.5 text-xs font-extrabold text-white shadow-sm">
              Menor preço
            </span>
          ) : null}
        </div>

        {offer.is_sponsored ? (
          <span className="absolute right-2 top-2 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
            Patrocinada
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-brand-700">
          <Store className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{offer.establishment_nome}</span>
        </div>

        <Link href={`/ofertas/${offer.id}`} className="line-clamp-2 text-sm font-bold text-slate-900">
          {offer.product_nome}
          {offer.product_tamanho ? ` (${offer.product_tamanho})` : ''}
        </Link>

        {offer.brand_nome ? (
          <p className="mt-0.5 text-xs font-medium text-slate-500">{offer.brand_nome}</p>
        ) : null}

        <div className="mt-auto pt-3">
          {offer.price_old_cents && offer.price_old_cents > offer.price_promo_cents ? (
            <p className="text-xs font-medium text-slate-400 line-through">
              De {formatCents(offer.price_old_cents)}
            </p>
          ) : null}

          <p
            className={`text-xl font-extrabold tracking-tight ${
              offer.discount_percent > 0 ? 'text-promo-600' : 'text-brand-700'
            }`}
          >
            {formatCents(offer.price_promo_cents)}
          </p>

          <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <Clock className="h-3 w-3 shrink-0" />
            <span>{formatValidUntil(offer.ends_at)}</span>
          </div>

          <Link
            href={`/ofertas/${offer.id}`}
            className="mt-3 block w-full rounded-xl bg-brand-600 py-2 text-center text-xs font-bold text-white transition hover:bg-brand-700"
          >
            {offer.discount_percent > 0 ? 'Ver oferta' : 'Ver preço'}
          </Link>
        </div>
      </div>
    </article>
  );
}
