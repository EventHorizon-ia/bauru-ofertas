'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, User } from 'lucide-react';
import { updateUserRoleAction } from '@/app/admin/actions';
import type { UserRole } from '@/types/database';

interface UserRow {
  id: string;
  nome: string | null;
  role: UserRole;
  created_at: string;
}

export function UsersManager({
  users,
  currentUserId,
}: {
  users: UserRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const handleRoleChange = async (id: string, role: UserRole) => {
    setBusyId(id);
    setMsg(null);
    const res = await updateUserRoleAction(id, role);
    setBusyId(null);
    if (res.error) {
      setMsg(res.error);
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Usuários ({users.length})</h1>
        <p className="text-xs text-slate-500">
          Gerencie quem possui acesso administrativo ao painel.
        </p>
      </div>

      {msg ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{msg}</p>
      ) : null}

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {users.map((u) => {
          const isMe = u.id === currentUserId;
          return (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${
                    u.role === 'admin'
                      ? 'bg-brand-100 text-brand-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {u.role === 'admin' ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {u.nome || 'Sem nome'} {isMe ? '(Você)' : ''}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono">{u.id}</p>
                </div>
              </div>

              <select
                disabled={busyId === u.id || isMe}
                value={u.role}
                onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 disabled:bg-slate-100"
              >
                <option value="user">Usuário comum (user)</option>
                <option value="establishment_manager">Gerente de mercado</option>
                <option value="admin">Administrador (admin)</option>
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
