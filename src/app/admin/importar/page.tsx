import { requireAdmin } from '@/lib/admin-auth';
import { CsvImporter } from '@/components/admin/CsvImporter';

export const dynamic = 'force-dynamic';

export default async function AdminImportarPage() {
  const { supabase } = await requireAdmin();

  const [{ data: marketsData }, { data: productsData }] = await Promise.all([
    supabase.from('establishments').select('id, city_id, slug, nome').order('nome'),
    supabase.from('products').select('id, nome, search_text').order('nome'),
  ]);

  return (
    <CsvImporter
      markets={(marketsData ?? []) as { id: string; city_id: string; slug: string; nome: string }[]}
      products={(productsData ?? []) as { id: string; nome: string; search_text: string }[]}
    />
  );
}
