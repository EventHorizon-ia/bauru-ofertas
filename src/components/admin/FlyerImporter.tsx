'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles, Upload, CheckSquare } from 'lucide-react';
import { parseCurrencyToCents } from '@/lib/formatters';
import { saveFlyerDraftsAction } from '@/app/admin/importar-folheto/actions';
import type { Category, Establishment } from '@/types/database';

interface ExtractedItem {
  selected: boolean;
  produto_nome: string;
  marca_nome: string;
  tamanho: string;
  preco_antigo: string;
  preco_promo: string;
  category_id: string;
  matched_product_id: string | null;
  matched_product_label: string | null;
}

interface ProductOption {
  id: string;
  nome: string;
  tamanho: string | null;
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function FlyerImporter({
  markets,
  categories,
  products,
}: {
  markets: Pick<Establishment, 'id' | 'nome' | 'city_id'>[];
  categories: Pick<Category, 'id' | 'nome'>[];
  products: ProductOption[];
}) {
  const router = useRouter();
  const [establishmentId, setEstablishmentId] = useState(markets[0]?.id ?? '');
  const [startsAt, setStartsAt] = useState(() => toLocalInput(new Date().toISOString()));
  const [endsAt, setEndsAt] = useState(() =>
    toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString())
  );

  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [items, setItems] = useState<ExtractedItem[]>([]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setAnalyzing(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/import-flyer', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? 'Falha ao analisar folheto.');
        return;
      }

      const mapped: ExtractedItem[] = (data.items ?? []).map(
        (it: {
          produto_nome: string;
          marca_nome: string | null;
          tamanho: string | null;
          preco_antigo: number | null;
          preco_promo: number;
          suggested_category_id: string;
          matched_product_id: string | null;
          matched_product_label: string | null;
        }) => ({
          selected: true,
          produto_nome: it.produto_nome,
          marca_nome: it.marca_nome ?? '',
          tamanho: it.tamanho ?? '',
          preco_antigo: it.preco_antigo ? it.preco_antigo.toFixed(2).replace('.', ',') : '',
          preco_promo: it.preco_promo.toFixed(2).replace('.', ','),
          category_id: it.suggested_category_id || categories[0]?.id || '',
          matched_product_id: it.matched_product_id,
          matched_product_label: it.matched_product_label,
        })
      );

      setItems(mapped);
    } catch {
      setErrorMsg('Erro de rede ao enviar folheto.');
    } finally {
      setAnalyzing(false);
      e.target.value = '';
    }
  };

  const updateItem = (idx: number, patch: Partial<ExtractedItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleSaveDrafts = async () => {
    const selected = items.filter((i) => i.selected);
    if (selected.length === 0) {
      setErrorMsg('Selecione ao menos 1 item para salvar como rascunho.');
      return;
    }

    const market = markets.find((m) => m.id === establishmentId);
    if (!market) {
      setErrorMsg('Selecione um mercado.');
      return;
    }

    const payloadItems = [];
    for (const it of selected) {
      const promoCents = parseCurrencyToCents(it.preco_promo);
      if (!promoCents || promoCents <= 0) {
        setErrorMsg(`Preço promocional inválido em "${it.produto_nome}".`);
        return;
      }
      const oldCents = it.preco_antigo.trim() ? parseCurrencyToCents(it.preco_antigo) : null;

      payloadItems.push({
        matched_product_id: it.matched_product_id,
        produto_nome: it.produto_nome,
        marca_nome: it.marca_nome || null,
        tamanho: it.tamanho || null,
        category_id: it.category_id,
        price_old_cents: oldCents,
        price_promo_cents: promoCents,
      });
    }

    setSaving(true);
    setErrorMsg(null);
    const res = await saveFlyerDraftsAction({
      city_id: market.city_id,
      establishment_id: market.id,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      items: payloadItems,
    });
    setSaving(false);

    if (res.error) {
      setErrorMsg(res.error);
      return;
    }

    setSuccessMsg(
      `${res.count} oferta(s) salva(s) como RASCUNHO! Revise e publique na aba Ofertas.`
    );
    setItems([]);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <Sparkles className="h-5 w-5 text-promo-500" />
          Importar Folheto com IA
        </h1>
        <p className="text-xs text-slate-500">
          Envie uma foto ou PDF do encarte. Tudo entra como <strong>rascunho</strong> para sua
          revisão antes de ir ao ar.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Mercado do folheto</label>
          <select
            value={establishmentId}
            onChange={(e) => setEstablishmentId(e.target.value)}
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
          <label className="mb-1 block text-xs font-bold text-slate-700">Início padrão</label>
          <input
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Fim padrão</label>
          <input
            type="datetime-local"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center transition hover:border-brand-500">
        {analyzing ? (
          <>
            <Loader2 className="h-9 w-9 animate-spin text-brand-600" />
            <span className="mt-2 text-sm font-bold text-slate-800">
              Lendo folheto com IA... aguarde alguns segundos
            </span>
          </>
        ) : (
          <>
            <Upload className="h-9 w-9 text-brand-600" />
            <span className="mt-2 text-sm font-bold text-slate-800">
              Clique para enviar imagem (JPG, PNG, WebP) ou PDF do folheto
            </span>
            <span className="mt-1 text-xs text-slate-500">Tamanho máximo: 5 MB</span>
          </>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={handleFile}
          disabled={analyzing}
          className="hidden"
        />
      </label>

      {errorMsg ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {successMsg ? (
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm font-bold text-brand-900">
          {successMsg}
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700">
              {items.filter((i) => i.selected).length} de {items.length} itens selecionados para
              rascunho
            </p>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDrafts}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              <CheckSquare className="h-4 w-4" />
              {saving ? 'Salvando rascunhos...' : 'Salvar selecionados como Rascunho'}
            </button>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={(e) => updateItem(idx, { selected: e.target.checked })}
                      className="accent-brand-600"
                    />
                    Item #{idx + 1}
                  </label>

                  <select
                    value={item.matched_product_id ?? ''}
                    onChange={(e) =>
                      updateItem(idx, {
                        matched_product_id: e.target.value || null,
                      })
                    }
                    className={`rounded-xl border px-2.5 py-1 text-xs font-bold ${
                      item.matched_product_id
                        ? 'border-brand-300 bg-brand-50 text-brand-800'
                        : 'border-amber-300 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <option value="">+ Criar produto novo</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        Vincular a: {p.nome} {p.tamanho ? `(${p.tamanho})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                  <input
                    type="text"
                    value={item.produto_nome}
                    onChange={(e) => updateItem(idx, { produto_nome: e.target.value })}
                    placeholder="Produto"
                    className="col-span-2 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={item.marca_nome}
                    onChange={(e) => updateItem(idx, { marca_nome: e.target.value })}
                    placeholder="Marca"
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={item.tamanho}
                    onChange={(e) => updateItem(idx, { tamanho: e.target.value })}
                    placeholder="Tamanho"
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={item.preco_antigo}
                    onChange={(e) => updateItem(idx, { preco_antigo: e.target.value })}
                    placeholder="De (R$)"
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={item.preco_promo}
                    onChange={(e) => updateItem(idx, { preco_promo: e.target.value })}
                    placeholder="Por (R$) *"
                    className="rounded-xl border border-promo-400 bg-promo-50 px-3 py-1.5 text-xs font-bold text-promo-700"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
