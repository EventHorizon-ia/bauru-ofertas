'use client';

import Link from 'next/link';
import { MapPin, ShoppingBag } from 'lucide-react';
import { APP_CONFIG } from '@/config/app';
import type { City } from '@/types/database';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  cities: City[];
  selectedCitySlug: string;
}

export function Header({ cities, selectedCitySlug }: HeaderProps) {
  const router = useRouter();

  const handleCityChange = (slug: string) => {
    document.cookie = `selected_city=${encodeURIComponent(slug)}; path=/; max-age=2592000; samesite=lax`;
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-slate-900">
              {APP_CONFIG.name}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {APP_CONFIG.tagline}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
          {cities.length > 1 ? (
            <select
              aria-label="Selecionar cidade"
              value={selectedCitySlug}
              onChange={(e) => handleCityChange(e.target.value)}
              className="bg-transparent pr-1 text-xs font-semibold text-slate-800 outline-none"
            >
              {cities.map((city) => (
                <option key={city.id} value={city.slug}>
                  {city.nome} - {city.uf}
                </option>
              ))}
            </select>
          ) : (
            <span>
              {cities[0] ? `${cities[0].nome} - ${cities[0].uf}` : APP_CONFIG.defaultCityName}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
