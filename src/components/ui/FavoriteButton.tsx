'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';

interface FavoriteButtonProps {
  kind: 'offer' | 'product' | 'establishment';
  itemId: string;
  initialActive: boolean;
  isAuthenticated: boolean;
  label?: string;
}

export function FavoriteButton({
  kind,
  itemId,
  initialActive,
  isAuthenticated,
  label,
}: FavoriteButtonProps) {
  const router = useRouter();
  const [active, setActive] = useState(initialActive);
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    if (!isAuthenticated) {
      router.push(`/perfil?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    const nextState = !active;
    setActive(nextState);
    setLoading(true);

    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, itemId, active: nextState }),
      });

      if (res.status === 401) {
        setActive(!nextState);
        router.push(`/perfil?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }

      if (!res.ok) {
        setActive(!nextState);
      } else {
        router.refresh();
      }
    } catch {
      setActive(!nextState);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      aria-label={active ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
        active
          ? 'border-red-200 bg-red-50 text-red-600'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Heart className={`h-4 w-4 ${active ? 'fill-red-500 text-red-500' : ''}`} />
      {label ? <span>{active ? 'Favoritado' : label}</span> : null}
    </button>
  );
}
