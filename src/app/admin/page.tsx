import Link from 'next/link';
import { requireAdmin } from '@/lib/admin-auth';
import { formatCents } from '@/lib/formatters';
import { Eye, Tag, Clock, Archive, Store, Ticket } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const { supabase } = await requireAdmin();

  const [
    activeRes,
    scheduledRes,
    expiredRes,
    marketsRes,
    couponsRes,
    eventsRes,
  ] = await Promise.all([
    supabase.from('offers').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('offers').select('id', { count: 'exact', head: true }).eq('status', 'scheduled'),
    supabase.from('offers').select('id', { count: 'exact', head: true }).eq('status', 'expired'),
    supabase
      .from('establishments')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active'),
    supabase.from('coupons').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase
      .from('offer_events')
      .select('offer_id')
      .eq('type', 'view')
      .order('created_at', { ascending: false })
      .limit(1000),
  ]);

  // Agrupa visualizações por oferta
  const viewCounts = new Map<string, number>();
  for (const ev of eventsRes.data ?? []) {
    viewCounts.set(ev.offer_id, (viewCounts.get(ev.offer_id) ?? 0) + 1);
  }

  const topIds = Array.from(viewCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id]) => id);

  const { data: topOffersRaw } =
    topIds.length > 0
      ? await supabase
          .from('offers')
          .select(
            'id, price_promo_cents, product:products(nome), establishment:establishments(nome)'
          )
          .in('id', topIds)
      : { data: [] };

  const topOffers = (topOffersRaw ?? [])
    .map((o) => {
      const prod = Array.isArray(o.product) ? o.product[0] : o.product;
      const est = Array.isArray(o.establishment) ? o.establishment[0] : o.establishment;
      return {
        id: o.id,
        price_promo_cents: o.price_promo_cents,
        productNome: prod?.nome ?? 'Produto',
        estNome: est?.nome ?? 'Mercado',
        views: viewCounts.get(o.id) ?? 0,
      };
    })
    .sort((a, b) => b.views - a.views);

  const STATS = [
    { label: 'Ofertas ativas', value: activeRes.count ?? 0, icon: Tag, color: 'text-brand-600 bg-brand-50' },
    { label: 'Ofertas agendadas', value: scheduledRes.count ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Ofertas expiradas', value: expiredRes.count ?? 0, icon: Archive, color: 'text-slate-600 bg-slate-100' },
    { label: 'Mercados ativos', value: marketsRes.count ?? 0, icon: Store, color: 'text-blue-600 bg-blue-50' },
    { label: 'Cupons ativos', value: couponsRes.count ?? 0, icon: Ticket, color: 'text-promo-600 bg-promo-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Dashboard Administrativo</h1>
        <p className="text-xs text-slate-500">Resumo geral das promoções e acessos.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STATS.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className={`inline-flex rounded-xl p-2 ${s.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{s.value}</p>
              <p className="text-xs font-semibold text-slate-500">{s.label}</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Eye className="h-5 w-5 text-brand-600" />
            Ofertas mais vistas
          </h2>
          <Link href="/admin/ofertas" className="text-xs font-bold text-brand-700 hover:underline">
            Gerenciar ofertas →
          </Link>
        </div>

        {topOffers.length === 0 ? (
          <p className="text-xs text-slate-500">
            Ainda não há visualizações registradas. Abra alguma oferta no app para testar!
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {topOffers.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-bold text-slate-900">{item.productNome}</p>
                  <p className="text-xs text-slate-500">
                    {item.estNome} • {formatCents(item.price_promo_cents)}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-extrabold text-slate-700">
                  {item.views} {item.views === 1 ? 'view' : 'views'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
