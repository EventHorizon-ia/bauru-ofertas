import { requireAdmin } from '@/lib/admin-auth';
import { CouponsManager } from '@/components/admin/CouponsManager';
import type { City, Establishment } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminCuponsPage() {
  const { supabase } = await requireAdmin();

  const [{ data: couponsRaw }, { data: eventsRaw }, { data: citiesData }, { data: marketsData }] =
    await Promise.all([
      supabase
        .from('coupons')
        .select('*, establishment:establishments(nome)')
        .order('created_at', { ascending: false }),
      supabase.from('coupon_events').select('coupon_id, type'),
      supabase.from('cities').select('*').order('nome', { ascending: true }),
      supabase.from('establishments').select('id, nome, city_id').order('nome', { ascending: true }),
    ]);

  const metricsMap = new Map<string, { views: number; copies: number; uses: number }>();
  for (const ev of eventsRaw ?? []) {
    const cur = metricsMap.get(ev.coupon_id) ?? { views: 0, copies: 0, uses: 0 };
    if (ev.type === 'view') cur.views += 1;
    if (ev.type === 'copy') cur.copies += 1;
    if (ev.type === 'use') cur.uses += 1;
    metricsMap.set(ev.coupon_id, cur);
  }

  const coupons = (couponsRaw ?? []).map((c) => {
    const est = Array.isArray(c.establishment) ? c.establishment[0] : c.establishment;
    const m = metricsMap.get(c.id) ?? { views: 0, copies: 0, uses: 0 };
    return {
      ...c,
      establishment_nome: est?.nome ?? 'Mercado',
      views: m.views,
      copies: m.copies,
      uses: m.uses,
    };
  });

  return (
    <CouponsManager
      coupons={coupons}
      cities={(citiesData ?? []) as City[]}
      markets={(marketsData ?? []) as Pick<Establishment, 'id' | 'nome' | 'city_id'>[]}
    />
  );
}
