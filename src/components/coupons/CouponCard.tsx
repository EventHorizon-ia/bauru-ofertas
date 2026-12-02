'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Sparkles, Ticket } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatCents, formatDateBR } from '@/lib/formatters';
import type { ActiveCoupon } from '@/types/database';

export function CouponCard({ coupon }: { coupon: ActiveCoupon }) {
  const [copied, setCopied] = useState(false);
  const [used, setUsed] = useState(false);
  const [usageCount, setUsageCount] = useState(coupon.usage_count);
  const [loadingUse, setLoadingUse] = useState(false);

  useEffect(() => {
    fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'coupon', id: coupon.id, type: 'view' }),
    }).catch(() => undefined);
  }, [coupon.id]);

  const benefitLabel =
    coupon.discount_type === 'percent' && coupon.discount_value
      ? `${coupon.discount_value}% OFF`
      : coupon.discount_type === 'fixed' && coupon.discount_value
      ? `${formatCents(coupon.discount_value)} OFF`
      : 'Benefício especial';

  const handleCopy = async () => {
    if (!coupon.code) return;
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'coupon', id: coupon.id, type: 'copy' }),
      }).catch(() => undefined);
    } catch {
      // Clipboard indisponível
    }
  };

  const handleUse = async () => {
    if (used || loadingUse) return;
    setLoadingUse(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('use_coupon', {
        p_coupon_id: coupon.id,
      });

      if (!error && data === true) {
        setUsed(true);
        setUsageCount((prev) => prev + 1);
      }
    } finally {
      setLoadingUse(false);
    }
  };

  const exhausted =
    coupon.usage_limit !== null && usageCount >= coupon.usage_limit;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-brand-700">{coupon.establishment_nome}</span>
            <h3 className="mt-0.5 text-base font-extrabold text-slate-900">{coupon.descricao}</h3>
          </div>
          <span className="shrink-0 rounded-xl bg-promo-100 px-2.5 py-1 text-xs font-extrabold text-promo-600">
            {benefitLabel}
          </span>
        </div>

        {coupon.is_sponsored ? (
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
            <Sparkles className="h-3 w-3" />
            Patrocinado
          </span>
        ) : null}

        {coupon.regras ? (
          <p className="mt-2 text-xs leading-relaxed text-slate-600">{coupon.regras}</p>
        ) : null}
      </div>

      <div className="mt-4 space-y-2.5 border-t border-dashed border-slate-200 pt-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Válido até {formatDateBR(coupon.ends_at)}</span>
          {coupon.usage_limit ? (
            <span>
              {usageCount}/{coupon.usage_limit} usos
            </span>
          ) : null}
        </div>

        {coupon.code ? (
          <div className="flex items-center justify-between rounded-xl border border-dashed border-brand-400 bg-brand-50 px-3 py-2">
            <span className="font-mono text-sm font-extrabold tracking-wider text-brand-800">
              {coupon.code}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-brand-700 shadow-sm transition hover:bg-brand-100"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar cupom
                </>
              )}
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleUse}
          disabled={used || exhausted || loadingUse}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700 disabled:bg-slate-300"
        >
          <Ticket className="h-4 w-4" />
          {exhausted
            ? 'Cupom esgotado'
            : used
            ? 'Uso registrado!'
            : loadingUse
            ? 'Registrando...'
            : 'Usar cupom'}
        </button>
      </div>
    </article>
  );
}
