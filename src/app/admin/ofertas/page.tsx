import { requireAdmin } from '@/lib/admin-auth';
import { OffersManager } from '@/components/admin/OffersManager';
import type { Category, City, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminOfertasPage() {
  const { supabase } = await requireAdmin();

  const [
    { data: offersRaw },
    { data: citiesData },
    { data: marketsData },
    { data: productsData },
    { data: categoriesData },
  ] = await Promise.all([
    supabase
      .from('offers')
      .select(
        '*, product:products(nome, tamanho, category_id), establishment:establishments(nome)'
      )
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('cities').select('*').order('nome', { ascending: true }),
    supabase.from('establishments').select('id, nome, city_id').order('nome', { ascending: true }),
    supabase.from('products').select('id, nome, tamanho, category_id').order('nome', { ascending: true }),
    supabase.from('categories').select('id, nome').order('nome', { ascending: true }),
  ]);

  const offers = (offersRaw ?? []).map((o) => {
    const prod = Array.isArray(o.product) ? o.product[0] : o.product;
    const est = Array.isArray(o.establishment) ? o.establishment[0] : o.establishment;
    return {
      ...o,
      product_nome: prod?.nome ?? 'Produto',
      product_tamanho: prod?.tamanho ?? null,
      category_id: prod?.category_id ?? '',
      establishment_nome: est?.nome ?? 'Mercado',
    };
  });

  return (
    <OffersManager
      offers={offers}
      cities={(citiesData ?? []) as City[]}
      markets={(marketsData ?? []) as Pick<Establishment, 'id' | 'nome' | 'city_id'>[]}
      products={(productsData ?? []) as { id: string; nome: string; tamanho: string | null; category_id: string }[]}
      categories={(categoriesData ?? []) as Pick<Category, 'id' | 'nome'>[]}
    />
  );
}
