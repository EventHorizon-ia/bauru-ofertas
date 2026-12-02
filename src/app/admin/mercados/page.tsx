import { requireAdmin } from '@/lib/admin-auth';
import { MarketsManager } from '@/components/admin/MarketsManager';
import type { City, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminMercadosPage() {
  const { supabase } = await requireAdmin();

  const [{ data: citiesData }, { data: estData }, { data: photosData }] = await Promise.all([
    supabase.from('cities').select('*').order('nome', { ascending: true }),
    supabase.from('establishments').select('*').order('nome', { ascending: true }),
    supabase.from('establishment_photos').select('id, establishment_id, url').order('ordem'),
  ]);

  return (
    <MarketsManager
      cities={(citiesData ?? []) as City[]}
      establishments={(estData ?? []) as Establishment[]}
      photos={(photosData ?? []) as { id: string; establishment_id: string; url: string }[]}
    />
  );
}
