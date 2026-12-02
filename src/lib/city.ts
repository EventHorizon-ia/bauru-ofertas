import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { APP_CONFIG } from '@/config/app';
import type { City } from '@/types/database';

export async function getCityContext(): Promise<{
  cities: City[];
  selectedCity: City | null;
}> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const selectedSlug = cookieStore.get('selected_city')?.value ?? APP_CONFIG.defaultCitySlug;

  const { data: citiesData } = await supabase
    .from('cities')
    .select('id, nome, uf, slug, ativa, created_at, updated_at')
    .eq('ativa', true)
    .order('nome', { ascending: true });

  const cities = (citiesData ?? []) as City[];
  const selectedCity =
    cities.find((c) => c.slug === selectedSlug) ??
    cities.find((c) => c.slug === APP_CONFIG.defaultCitySlug) ??
    cities[0] ??
    null;

  return { cities, selectedCity };
}
