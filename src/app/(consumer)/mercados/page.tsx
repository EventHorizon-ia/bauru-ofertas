import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Store, ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCityContext } from '@/lib/city';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function MercadosPage() {
  const supabase = await createClient();
  const { selectedCity } = await getCityContext();

  if (!selectedCity) {
    return (
      <EmptyState
        title="Cidade não encontrada"
        description="Selecione uma cidade ativa para visualizar os mercados."
      />
    );
  }

  const { data } = await supabase
    .from('establishments')
    .select('id, nome, slug, logo_url, descricao, endereco, bairro, is_partner')
    .eq('city_id', selectedCity.id)
    .eq('status', 'active')
    .order('is_partner', { ascending: false })
    .order('nome', { ascending: true });

  const markets = (data ?? []) as Pick<
    Establishment,
    'id' | 'nome' | 'slug' | 'logo_url' | 'descricao' | 'endereco' | 'bairro' | 'is_partner'
  >[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Mercados parceiros em {selectedCity.nome}
        </h1>
        <p className="text-xs text-slate-500">
          Confira endereços, horários, WhatsApp e todas as ofertas de cada mercado.
        </p>
      </div>

      {markets.length === 0 ? (
        <EmptyState
          title="Nenhum mercado cadastrado"
          description="Ainda não há mercados ativos nesta cidade."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {markets.map((market) => (
            <Link
              key={market.id}
              href={`/mercados/${market.slug}`}
              className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-400"
            >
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

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-extrabold text-slate-900">{market.nome}</h2>
                {market.endereco || market.bairro ? (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <span>{[market.endereco, market.bairro].filter(Boolean).join(' - ')}</span>
                  </p>
                ) : null}
                {market.descricao ? (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{market.descricao}</p>
                ) : null}
              </div>

              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
