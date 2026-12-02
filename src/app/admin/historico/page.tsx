import { requireAdmin } from '@/lib/admin-auth';
import { HistoryClient } from '@/components/admin/HistoryClient';

export const dynamic = 'force-dynamic';

export default async function AdminHistoricoPage() {
  const { supabase } = await requireAdmin();

  const [{ data: expiredRaw }, { data: marketsData }] = await Promise.all([
    supabase
      .from('offers')
      .select(
        'id, price_old_cents, price_promo_cents, discount_percent, starts_at, ends_at, establishment_id, product:products(nome), establishment:establishments(nome)'
      )
      .eq('status', 'expired')
      .order('ends_at', { ascending: false })
      .limit(200),
    supabase.from('establishments').select('id, nome').order('nome', { ascending: true }),
  ]);

  const items = (expiredRaw ?? []).map((o) => {
    const prod = Array.isArray(o.product) ? o.product[0] : o.product;
    const est = Array.isArray(o.establishment) ? o.establishment[0] : o.establishment;
    return {
      id: o.id,
      price_old_cents: o.price_old_cents,
      price_promo_cents: o.price_promo_cents,
      discount_percent: o.discount_percent,
      starts_at: o.starts_at,
      ends_at: o.ends_at,
      establishment_id: o.establishment_id,
      product_nome: prod?.nome ?? 'Produto',
      establishment_nome: est?.nome ?? 'Mercado',
    };
  });

  return (
    <HistoryClient
      items={items}
      markets={(marketsData ?? []) as { id: string; nome: string }[]}
    />
  );
}
