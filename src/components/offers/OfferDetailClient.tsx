'use client';

import { useEffect } from 'react';
import { ExternalLink } from 'lucide-react';
import { FavoriteButton } from '@/components/ui/FavoriteButton';

interface OfferDetailClientProps {
  offerId: string;
  productId: string;
  externalUrl: string | null;
  isAuthenticated: boolean;
  isOfferFavorited: boolean;
  isProductFavorited: boolean;
}

export function OfferDetailClient({
  offerId,
  productId,
  externalUrl,
  isAuthenticated,
  isOfferFavorited,
  isProductFavorited,
}: OfferDetailClientProps) {
  useEffect(() => {
    fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'offer', id: offerId, type: 'view' }),
    }).catch(() => undefined);
  }, [offerId]);

  const handleExternalClick = () => {
    fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'offer', id: offerId, type: 'click' }),
    }).catch(() => undefined);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-2">
        <FavoriteButton
          kind="offer"
          itemId={offerId}
          initialActive={isOfferFavorited}
          isAuthenticated={isAuthenticated}
          label="Favoritar oferta"
        />
        <FavoriteButton
          kind="product"
          itemId={productId}
          initialActive={isProductFavorited}
          isAuthenticated={isAuthenticated}
          label="Acompanhar produto"
        />
      </div>

      {externalUrl ? (
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleExternalClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-promo-500 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-promo-600"
        >
          <ExternalLink className="h-4 w-4" />
          Ver oferta no site do mercado
        </a>
      ) : null}
    </div>
  );
}
