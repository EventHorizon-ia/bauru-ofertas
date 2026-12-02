import type { ReactNode } from 'react';
import { Header } from '@/components/layout/Header';
import { BottomNav } from '@/components/layout/BottomNav';
import { getCityContext } from '@/lib/city';
import { APP_CONFIG } from '@/config/app';

export default async function ConsumerLayout({ children }: { children: ReactNode }) {
  const { cities, selectedCity } = await getCityContext();

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        cities={cities}
        selectedCitySlug={selectedCity?.slug ?? APP_CONFIG.defaultCitySlug}
      />
      <main className="mx-auto max-w-5xl px-4 pt-4 pb-bottom-nav">{children}</main>
      <BottomNav />
    </div>
  );
}
