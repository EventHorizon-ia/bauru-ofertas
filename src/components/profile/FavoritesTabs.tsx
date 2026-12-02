'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, Store, Tag, Package } from 'lucide-react';
import { FavoriteButton } from '@/components/ui/FavoriteButton';
import { formatCents } from '@/lib/formatters';

interface FavOffer {
  id: string;
  product_nome: string;
  price_promo_cents: number;
  establishment_nome: string;
}

interface FavProduct {
  id: string;
  nome: string;
  tamanho: string | null;
}

interface FavMarket {
  id: string;
  nome: string;
  slug: string;
  bairro: string | null;
}

export function FavoritesTabs({
  offers,
  products,
  markets,
}: {
  offers: FavOffer[];
  products: FavProduct[];
  markets: FavMarket[];
}) {
  const [tab, setTab] = useState<'offers' | 'products' | 'markets'>('offers');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Heart className="h-5 w-5 text-red-500" />
        <h2 className="text-base font-extrabold text-slate-900">Meus favoritos</h2>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setTab('offers')}
          className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold ${
            tab === 'offers' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          Ofertas ({offers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold ${
            tab === 'products' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          Produtos ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('markets')}
          className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold ${
            tab === 'markets' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Store className="h-3.5 w-3.5" />
          Mercados ({markets.length})
        </button>
      </div>

      {tab === 'offers' ? (
        offers.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            Você ainda não favoritou nenhuma oferta.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {offers.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-2 py-2.5">
                <Link href={`/ofertas/${o.id}`} className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{o.product_nome}</p>
                  <p className="text-xs text-slate-500">
                    {o.establishment_nome} •{' '}
                    <span className="font-bold text-promo-600">
                      {formatCents(o.price_promo_cents)}
                    </span>
                  </p>
                </Link>
                <FavoriteButton kind="offer" itemId={o.id} initialActive isAuthenticated />
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === 'products' ? (
        products.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            Você ainda não acompanha nenhum produto.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {products.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                <Link
                  href={`/pesquisar?q=${encodeURIComponent(p.nome)}`}
                  className="min-w-0 flex-1"
                >
                  <p className="truncate text-sm font-bold text-slate-900">{p.nome}</p>
                  {p.tamanho ? <p className="text-xs text-slate-500">{p.tamanho}</p> : null}
                </Link>
                <FavoriteButton kind="product" itemId={p.id} initialActive isAuthenticated />
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === 'markets' ? (
        markets.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            Você ainda não favoritou nenhum mercado.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {markets.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 py-2.5">
                <Link href={`/mercados/${m.slug}`} className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{m.nome}</p>
                  {m.bairro ? <p className="text-xs text-slate-500">{m.bairro}</p> : null}
                </Link>
                <FavoriteButton
                  kind="establishment"
                  itemId={m.id}
                  initialActive
                  isAuthenticated
                />
              </div>
            ))}
          </div>
        )
      ) : null}
    </section>
  );
}
