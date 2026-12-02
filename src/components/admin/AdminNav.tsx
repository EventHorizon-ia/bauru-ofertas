'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  Package,
  Tag,
  Ticket,
  History,
  FileSpreadsheet,
  Users,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { APP_CONFIG } from '@/config/app';

const ADMIN_LINKS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/ofertas', label: 'Ofertas', icon: Tag },
  { href: '/admin/produtos', label: 'Produtos', icon: Package },
  { href: '/admin/mercados', label: 'Mercados', icon: Store },
  { href: '/admin/cupons', label: 'Cupons', icon: Ticket },
  { href: '/admin/historico', label: 'Histórico', icon: History },
  { href: '/admin/importar', label: 'Importar CSV', icon: FileSpreadsheet },
  { href: '/admin/importar-folheto', label: 'Importar Folheto (IA)', icon: Sparkles },
  { href: '/admin/usuarios', label: 'Usuários', icon: Users },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
            Admin • {APP_CONFIG.name}
          </span>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Ver app público
        </Link>
      </div>

      <nav className="no-scrollbar mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 pb-3">
        {ADMIN_LINKS.map(({ href, label, icon: Icon }) => {
          const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
