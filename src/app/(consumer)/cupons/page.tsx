import { createClient } from '@/lib/supabase/server';
import { getCityContext } from '@/lib/city';
import { CouponCard } from '@/components/coupons/CouponCard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ActiveCoupon } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function CuponsPage() {
  const supabase = await createClient();
  const { selectedCity } = await getCityContext();

  if (!selectedCity) {
    return (
      <EmptyState
        title="Cidade não configurada"
        description="Selecione uma cidade ativa para visualizar os cupons."
      />
    );
  }

  const { data } = await supabase
    .from('active_coupons')
    .select('*')
    .eq('city_id', selectedCity.id)
    .order('is_sponsored', { ascending: false })
    .order('ends_at', { ascending: true });

  const coupons = (data ?? []) as ActiveCoupon[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Cupons de desconto em {selectedCity.nome}
        </h1>
        <p className="text-xs text-slate-500">
          Copie o código e apresente no caixa ou informe no pedido pelo WhatsApp.
        </p>
      </div>

      {coupons.length === 0 ? (
        <EmptyState
          title="Nenhum cupom disponível agora"
          description="Volte em breve para aproveitar novos cupons dos mercados parceiros."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {coupons.map((coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}
        </div>
      )}
    </div>
  );
}
