import { createClient } from '@/lib/supabase/server';
import { getCityContext } from '@/lib/city';
import { SearchClient } from '@/components/search/SearchClient';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Brand, Category, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PesquisarPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ordem?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { selectedCity } = await getCityContext();

  if (!selectedCity) {
    return (
      <EmptyState
        title="Cidade não configurada"
        description="Selecione uma cidade ativa para pesquisar ofertas."
      />
    );
  }

  const [{ data: categoriesData }, { data: marketsData }, { data: brandsData }] = await Promise.all([
    supabase.from('categories').select('id, nome').order('nome', { ascending: true }),
    supabase
      .from('establishments')
      .select('id, nome')
      .eq('city_id', selectedCity.id)
      .eq('status', 'active')
      .order('nome', { ascending: true }),
    supabase.from('brands').select('id, nome').order('nome', { ascending: true }),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Pesquisar e comparar preços</h1>
        <p className="text-xs text-slate-500">
          Compare o mesmo produto entre os mercados de {selectedCity.nome}
        </p>
      </div>

      <SearchClient
        cityId={selectedCity.id}
        initialQuery={params.q ?? ''}
        initialSort={params.ordem ?? 'price_asc'}
        categories={(categoriesData ?? []) as Pick<Category, 'id' | 'nome'>[]}
        markets={(marketsData ?? []) as Pick<Establishment, 'id' | 'nome'>[]}
        brands={(brandsData ?? []) as Pick<Brand, 'id' | 'nome'>[]}
      />
    </div>
  );
}
