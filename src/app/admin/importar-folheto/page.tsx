import { requireAdmin } from '@/lib/admin-auth';
import { FlyerImporter } from '@/components/admin/FlyerImporter';
import type { Category, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminImportarFolhetoPage() {
  const { supabase } = await requireAdmin();

  const [{ data: marketsData }, { data: categoriesData }, { data: productsData }] =
    await Promise.all([
      supabase.from('establishments').select('id, nome, city_id').order('nome'),
      supabase.from('categories').select('id, nome').order('nome'),
      supabase.from('products').select('id, nome, tamanho').order('nome'),
    ]);

  return (
    <FlyerImporter
      markets={(marketsData ?? []) as Pick<Establishment, 'id' | 'nome' | 'city_id'>[]}
      categories={(categoriesData ?? []) as Pick<Category, 'id' | 'nome'>[]}
      products={(productsData ?? []) as { id: string; nome: string; tamanho: string | null }[]}
    />
  );
}
