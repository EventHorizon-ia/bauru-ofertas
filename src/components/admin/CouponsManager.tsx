'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { formatCents, formatDateBR, parseCurrencyToCents } from '@/lib/formatters';
import { deleteCouponAction, saveCouponAction } from '@/app/admin/actions';
import type { City, CouponDiscountType, Establishment, PromotionStatus } from '@/types/database';

interface CouponAdminRow {
  id: string;
  city_id: string;
  establishment_id: string;
  code: string | null;
  discount_type: CouponDiscountType;
  discount_value: number | null;
  descricao: string;
  regras: string | null;
  starts_at: string;
  ends_at: string;
  usage_limit: number | null;
  usage_count: number;
  status: PromotionStatus;
  is_sponsored: boolean;
  establishment_nome: string;
  views: number;
  copies: number;
  uses: number;
}

interface CouponsManagerProps {
  coupons: CouponAdminRow[];
  cities: City[];
  markets: Pick<Establishment, 'id' | 'nome' | 'city_id'>[];
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CouponsManager({ coupons, cities, markets }: CouponsManagerProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [cityId, setCityId] = useState(cities[0]?.id ?? '');
  const [establishmentId, setEstablishmentId] = useState(markets[0]?.id ?? '');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percent');
  const [discountValueRaw, setDiscountValueRaw] = useState('');
  const [descricao, setDescricao] = useState('');
  const [regras, setRegras] = useState('');
  const [startsAt, setStartsAt] = useState(() => toLocalInput(new Date().toISOString()));
  const [endsAt, setEndsAt] = useState(() =>
    toLocalInput(new Date(Date.now() + 14 * 86400000).toISOString())
  );
  const [usageLimit, setUsageLimit] = useState('');
  const [status, setStatus] = useState<PromotionStatus>('active');
  const [isSponsored, setIsSponsored] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCityId(cities[0]?.id ?? '');
    setEstablishmentId(markets[0]?.id ?? '');
    setCode('');
    setDiscountType('percent');
    setDiscountValueRaw('');
    setDescricao('');
    setRegras('');
    setStartsAt(toLocalInput(new Date().toISOString()));
    setEndsAt(toLocalInput(new Date(Date.now() + 14 * 86400000).toISOString()));
    setUsageLimit('');
    setStatus('active');
    setIsSponsored(false);
    setMsg(null);
  };

  const startEdit = (c: CouponAdminRow) => {
    setEditingId(c.id);
    setCityId(c.city_id);
    setEstablishmentId(c.establishment_id);
    setCode(c.code ?? '');
    setDiscountType(c.discount_type);
    setDiscountValueRaw(
      c.discount_type === 'fixed' && c.discount_value
        ? (c.discount_value / 100).toFixed(2).replace('.', ',')
        : c.discount_value
        ? String(c.discount_value)
        : ''
    );
    setDescricao(c.descricao);
    setRegras(c.regras ?? '');
    setStartsAt(toLocalInput(c.starts_at));
    setEndsAt(toLocalInput(c.ends_at));
    setUsageLimit(c.usage_limit ? String(c.usage_limit) : '');
    setStatus(c.status);
    setIsSponsored(c.is_sponsored);
    setShowForm(true);
    setMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);

    let parsedValue: number | null = null;
    if (discountType === 'percent' && discountValueRaw.trim()) {
      parsedValue = Number.parseInt(discountValueRaw, 10) || null;
    } else if (discountType === 'fixed' && discountValueRaw.trim()) {
      parsedValue = parseCurrencyToCents(discountValueRaw);
    }

    setSaving(true);
    const res = await saveCouponAction({
      id: editingId ?? undefined,
      city_id: cityId,
      establishment_id: establishmentId,
      code: code.trim().toUpperCase() || null,
      discount_type: discountType,
      discount_value: parsedValue,
      descricao,
      regras: regras || null,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      usage_limit: usageLimit.trim() ? Number.parseInt(usageLimit, 10) : null,
      status,
      is_sponsored: isSponsored,
    });
    setSaving(false);

    if (res.error) {
      setMsg(res.error);
      return;
    }

    setShowForm(false);
    resetForm();
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Cupons ({coupons.length})</h1>
          <p className="text-xs text-slate-500">
            Crie cupons e acompanhe visualizações, cópias e usos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Novo cupom
        </button>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-extrabold text-slate-900">
            {editingId ? 'Editar cupom' : 'Novo cupom'}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Mercado *</label>
              <select
                value={establishmentId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEstablishmentId(id);
                  const m = markets.find((x) => x.id === id);
                  if (m) setCityId(m.city_id);
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {markets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Código (opcional)</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Ex.: BAURU10"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Tipo *</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="percent">Percentual (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
                <option value="other">Outro benefício</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {discountType === 'percent'
                  ? 'Percentual (%)'
                  : discountType === 'fixed'
                  ? 'Valor (R$)'
                  : 'Valor (opcional)'}
              </label>
              <input
                type="text"
                disabled={discountType === 'other'}
                value={discountValueRaw}
                onChange={(e) => setDiscountValueRaw(e.target.value)}
                placeholder={discountType === 'percent' ? 'Ex.: 10' : 'Ex.: 15,00'}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Limite de usos (opcional)
              </label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="Ilimitado se vazio"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PromotionStatus)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="active">Ativo</option>
                <option value="scheduled">Agendado</option>
                <option value="draft">Rascunho</option>
                <option value="expired">Expirado</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Descrição *</label>
            <input
              type="text"
              required
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: 10% OFF no açougue acima de R$ 50"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Regras</label>
            <textarea
              rows={2}
              value={regras}
              onChange={(e) => setRegras(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Início *</label>
              <input
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Fim *</label>
              <input
                type="datetime-local"
                required
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={isSponsored}
              onChange={(e) => setIsSponsored(e.target.checked)}
              className="accent-promo-500"
            />
            Cupom patrocinado
          </label>

          {msg ? <p className="text-xs font-bold text-red-600">{msg}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white"
            >
              {saving ? 'Salvando...' : 'Salvar cupom'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {coupons.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-brand-700">{c.establishment_nome}</span>
                {c.code ? (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold">
                    {c.code}
                  </span>
                ) : null}
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                  {c.status}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{c.descricao}</p>
              <p className="text-xs text-slate-500">
                {c.discount_type === 'percent' && c.discount_value
                  ? `${c.discount_value}% OFF`
                  : c.discount_type === 'fixed' && c.discount_value
                  ? `${formatCents(c.discount_value)} OFF`
                  : 'Benefício'}{' '}
                • Até {formatDateBR(c.ends_at)} •{' '}
                <strong>
                  {c.views} views | {c.copies} cópias | {c.usage_count} usos
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => startEdit(c)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!confirm('Excluir este cupom?')) return;
                  await deleteCouponAction(c.id);
                  router.refresh();
                }}
                className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
