import { requireAdmin } from '@/lib/admin-auth';
import { UsersManager } from '@/components/admin/UsersManager';
import type { UserRole } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminUsuariosPage() {
  const { supabase, user } = await requireAdmin();

  const { data } = await supabase
    .from('profiles')
    .select('id, nome, role, created_at')
    .order('created_at', { ascending: false });

  return (
    <UsersManager
      users={(data ?? []) as { id: string; nome: string | null; role: UserRole; created_at: string }[]}
      currentUserId={user.id}
    />
  );
}
