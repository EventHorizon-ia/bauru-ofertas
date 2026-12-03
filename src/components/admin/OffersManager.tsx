'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, Edit3, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { formatCents, formatDateBR, parseCurrencyToCents } from '@/lib/formatters';
import {
  bulkOfferAction,
  deleteOfferAction,
  duplicateOfferAction,
  saveOfferAction,
} from '@/app/admin/actions';
import type { Category, City, Establishment, PromotionStatus } from '@/types/database';

interface ProductOption {
  id: string;
  nome: string;
  tamanho: string | null;
  category_id: string;
}

interface OfferRow {
  id: string;
  city_id: string;
  establishment_id: string;
  product_id: string;
  price_old_cents: number | null;
  price_promo_cents: number;
  discount_percent: number;
  starts_at: string;
  ends_at: string;
  status: PromotionStatus;
  is_featured: boolean;
  is_sponsored: boolean;
  sponsor_priority: number;
  image_url: string | null;
  descricao: string | null;
  external_url: string | null;
  product_nome: string;
  product_tamanho: string | null;
  category_id: string;
  establishment_nome: string;
}

interface OffersManagerProps {
  offers: OfferRow[];
  cities: City[];
  markets: Pick<Establishment, 'id' | 'nome' | 'city_id'>[];
  products: ProductOption[];
  categories: Pick<Category, 'id' | 'nome'>[];
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function OffersManager({
  offers,
  cities,
  markets,
  products,
  categories,
}: OffersManagerProps) {
  const router = useRouter();

  // Filtros
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterMarket, setFilterMarket] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  // Seleção em lote
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  // Formulário criar/editar
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [listingType, setListingType] = useState<'offer' | 'regular'>('offer');
  const [cityId, setCityId] = useState(cities[0]?.id ?? '');
  const [establishmentId, setEstablishmentId] = useState(markets[0]?.id ?? '');
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [productSearch, setProductSearch] = useState('');
  const [priceOldReais, setPriceOldReais] = useState('');
  const [pricePromoReais, setPricePromoReais] = useState('');
  const [startsAt, setStartsAt] = useState(() => toLocalInput(new Date().toISOString()));
  const [endsAt, setEndsAt] = useState(() =>
    toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString())
  );
  const [status, setStatus] = useState<'draft' | 'scheduled' | 'active'>('active');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSponsored, setIsSponsored] = useState(false);
  const [sponsorPriority, setSponsorPriority] = useState(0);
  const [imageUrl, setImageUrl] = useState('');
  const [descricao, setDescricao] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Modal Duplicar Oferta
  const [dupTarget, setDupTarget] = useState<OfferRow | null>(null);
  const [dupOldReais, setDupOldReais] = useState('');
  const [dupPromoReais, setDupPromoReais] = useState('');
  const [dupStart, setDupStart] = useState('');
  const [dupEnd, setDupEnd] = useState('');
  const [dupStatus, setDupStatus] = useState<'draft' | 'scheduled' | 'active'>('active');
  const [dupMsg, setDupMsg] = useState<string | null>(null);

  const previewDiscount = useMemo(() => {
    const oldC = parseCurrencyToCents(priceOldReais);
    const promoC = parseCurrencyToCents(pricePromoReais);
    if (!oldC || !promoC || oldC <= promoC) return 0;
    return Math.round(((oldC - promoC) / oldC) * 100);
  }, [priceOldReais, pricePromoReais]);

  const filteredProducts = useMemo(() => {
    const t = productSearch.trim().toLowerCase();
    if (!t) return products.slice(0, 60);
    return products.filter((p) => p.nome.toLowerCase().includes(t)).slice(0, 60);
  }, [products, productSearch]);

  const filteredOffers = useMemo(() => {
    return offers.filter((o) => {
      if (filterStatus && o.status !== filterStatus) return false;
      if (filterMarket && o.establishment_id !== filterMarket) return false;
      if (filterCategory && o.category_id !== filterCategory) return false;
      if (filterDateFrom && new Date(o.starts_at) < new Date(filterDateFrom)) return false;
      if (filterDateTo && new Date(o.ends_at) > new Date(`${filterDateTo}T23:59:59`)) return false;
      return true;
    });
  }, [offers, filterStatus, filterMarket, filterCategory, filterDateFrom, filterDateTo]);

  const resetForm = () => {
    setEditingId(null);
    setListingType('offer');
    setCityId(cities[0]?.id ?? '');
    setEstablishmentId(markets[0]?.id ?? '');
    setProductId(products[0]?.id ?? '');
    setProductSearch('');
    setPriceOldReais('');
    setPricePromoReais('');
    setStartsAt(toLocalInput(new Date().toISOString()));
    setEndsAt(toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString()));
    setStatus('active');
    setIsFeatured(false);
    setIsSponsored(false);
    setSponsorPriority(0);
    setImageUrl('');
    setDescricao('');
    setExternalUrl('');
    setMsg(null);
  };

  const startEdit = (o: OfferRow) => {
    setEditingId(o.id);
    setListingType(o.discount_percent > 0 ? 'offer' : 'regular');
    setCityId(o.city_id);
    setEstablishmentId(o.establishment_id);
    setProductId(o.product_id);
    setPriceOldReais(o.price_old_cents ? (o.price_old_cents / 100).toFixed(2).replace('.', ',') : '');
    setPricePromoReais((o.price_promo_cents / 100).toFixed(2).replace('.', ','));
    setStartsAt(toLocalInput(o.starts_at));
    setEndsAt(toLocalInput(o.ends_at));
    setStatus(o.status === 'expired' ? 'draft' : o.status);
    setIsFeatured(o.is_featured);
    setIsSponsored(o.is_sponsored);
    setSponsorPriority(o.sponsor_priority);
    setImageUrl(o.image_url ?? '');
    setDescricao(o.descricao ?? '');
    setExternalUrl(o.external_url ?? '');
    setShowForm(true);
    setMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);

    const promoCents = parseCurrencyToCents(pricePromoReais);
    const oldCents =
      listingType === 'offer' && priceOldReais.trim()
        ? parseCurrencyToCents(priceOldReais)
        : null;

    if (!promoCents || promoCents <= 0) {
      setMsg('Informe um preço promocional válido (ex.: 19,90).');
      return;
    }

    setSaving(true);
    const res = await saveOfferAction({
      id: editingId ?? undefined,
      city_id: cityId,
      establishment_id: establishmentId,
      product_id: productId,
      price_old_cents: oldCents,
      price_promo_cents: promoCents,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      status,
      is_featured: isFeatured,
      is_sponsored: isSponsored,
      sponsor_priority: Number(sponsorPriority) || 0,
      image_url: imageUrl || null,
      descricao: descricao || null,
      external_url: externalUrl || null,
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

  const openDuplicate = (o: OfferRow) => {
    setDupTarget(o);
    setDupOldReais(o.price_old_cents ? (o.price_old_cents / 100).toFixed(2).replace('.', ',') : '');
    setDupPromoReais((o.price_promo_cents / 100).toFixed(2).replace('.', ','));
    setDupStart(toLocalInput(new Date().toISOString()));
    setDupEnd(toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString()));
    setDupStatus('active');
    setDupMsg(null);
  };

  const handleDuplicateConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dupTarget) return;

    const promoCents = parseCurrencyToCents(dupPromoReais);
    const oldCents = dupOldReais.trim() ? parseCurrencyToCents(dupOldReais) : null;
    if (!promoCents || promoCents <= 0) {
      setDupMsg('Informe o novo preço promocional.');
      return;
    }

    const res = await duplicateOfferAction({
      sourceId: dupTarget.id,
      price_old_cents: oldCents,
      price_promo_cents: promoCents,
      starts_at: new Date(dupStart).toISOString(),
      ends_at: new Date(dupEnd).toISOString(),
      status: dupStatus,
    });

    if (res.error) {
      setDupMsg(res.error);
      return;
    }

    setDupTarget(null);
    router.refresh();
  };

  const handleBulk = async (action: 'activate' | 'duplicate' | 'expire' | 'delete') => {
    if (selectedIds.length === 0) return;
    if (action === 'delete' && !confirm(`Excluir ${selectedIds.length} oferta(s) selecionada(s)?`)) {
      return;
    }
    setBulkBusy(true);
    await bulkOfferAction(selectedIds, action);
    setBulkBusy(false);
    setSelectedIds([]);
    router.refresh();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Ofertas ({filteredOffers.length})</h1>
          <p className="text-xs text-slate-500">
            Crie, edite, duplique ou gerencie várias ofertas em lote.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/importar-folheto"
            className="inline-flex items-center gap-1.5 rounded-xl border border-promo-300 bg-promo-50 px-3.5 py-2 text-xs font-bold text-promo-700 hover:bg-promo-100"
          >
            <Sparkles className="h-4 w-4" />
            Importar folheto
          </Link>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Nova oferta
          </button>
        </div>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-extrabold text-slate-900">
            {editingId ? 'Editar oferta' : 'Cadastrar nova oferta'}
          </h2>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setListingType('offer');
                setEndsAt(toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString()));
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                listingType === 'offer'
                  ? 'bg-promo-500 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              Oferta promocional (com desconto)
            </button>
            <button
              type="button"
              onClick={() => {
                setListingType('regular');
                setPriceOldReais('');
                setEndsAt(toLocalInput(new Date(Date.now() + 365 * 86400000).toISOString()));
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                listingType === 'regular'
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              Preço normal (sem promoção)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Produto * (busque abaixo para filtrar)
              </label>
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filtrar lista de produtos..."
                className="mb-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
              />
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {filteredProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} {p.tamanho ? `(${p.tamanho})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {listingType === 'offer' ? (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Preço antigo (R$)
                </label>
                <input
                  type="text"
                  value={priceOldReais}
                  onChange={(e) => setPriceOldReais(e.target.value)}
                  placeholder="Ex.: 29,90"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            ) : null}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {listingType === 'offer' ? 'Preço promocional (R$) *' : 'Preço no mercado (R$) *'}
              </label>
              <input
                type="text"
                required
                value={pricePromoReais}
                onChange={(e) => setPricePromoReais(e.target.value)}
                placeholder="Ex.: 19,90"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {listingType === 'offer' ? (
              <div className="flex items-end">
                <div className="w-full rounded-xl bg-promo-50 px-3 py-2 text-center">
                  <span className="block text-[11px] font-bold text-slate-500">
                    Desconto calculado
                  </span>
                  <span className="text-lg font-extrabold text-promo-600">{previewDiscount}%</span>
                </div>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'scheduled' | 'active')}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="active">Ativa</option>
                <option value="scheduled">Agendada</option>
                <option value="draft">Rascunho</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-brand-600"
              />
              Oferta em destaque (carrossel)
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={isSponsored}
                onChange={(e) => setIsSponsored(e.target.checked)}
                className="accent-promo-500"
              />
              Patrocinada
            </label>

            {isSponsored ? (
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600">Prioridade:</label>
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={sponsorPriority}
                  onChange={(e) => setSponsorPriority(Number(e.target.value))}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                />
              </div>
            ) : null}
          </div>

          <ImageUploadField
            bucket="offers"
            label="Imagem específica da oferta (opcional — usa a do produto se vazio)"
            value={imageUrl}
            onChange={setImageUrl}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setListingType('offer');
                setEndsAt(toLocalInput(new Date(Date.now() + 7 * 86400000).toISOString()));
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                listingType === 'offer'
                  ? 'bg-promo-500 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              Oferta promocional (com desconto)
            </button>
            <button
              type="button"
              onClick={() => {
                setListingType('regular');
                setPriceOldReais('');
                setEndsAt(toLocalInput(new Date(Date.now() + 365 * 86400000).toISOString()));
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                listingType === 'regular'
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              Preço normal (sem promoção)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Descrição</label>
              <textarea
                rows={2}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Link externo (opcional)
              </label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {msg ? <p className="text-xs font-bold text-red-600">{msg}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar oferta'}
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

      {/* Filtros */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-5">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
        >
          <option value="">Todos os status</option>
          <option value="active">Ativa</option>
          <option value="scheduled">Agendada</option>
          <option value="draft">Rascunho</option>
          <option value="expired">Expirada</option>
        </select>

        <select
          value={filterMarket}
          onChange={(e) => setFilterMarket(e.target.value)}
          className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
        >
          <option value="">Todos os mercados</option>
          {markets.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
        >
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={filterDateFrom}
          onChange={(e) => setFilterDateFrom(e.target.value)}
          aria-label="Período inicial"
          className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
        />

        <input
          type="date"
          value={filterDateTo}
          onChange={(e) => setFilterDateTo(e.target.value)}
          aria-label="Período final"
          className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
        />
      </div>

      {/* Barra de ação em lote */}
      {selectedIds.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white">
          <span className="text-xs font-bold">
            {selectedIds.length} oferta(s) selecionada(s)
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulk('activate')}
              className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700"
            >
              Publicar agora
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulk('duplicate')}
              className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25"
            >
              Duplicar como rascunho
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulk('expire')}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
            >
              Expirar agora
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulk('delete')}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
            >
              Excluir
            </button>
          </div>
        </div>
      ) : null}

      {/* Tabela */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3">
                <input
                  type="checkbox"
                  checked={
                    filteredOffers.length > 0 && selectedIds.length === filteredOffers.length
                  }
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filteredOffers.map((o) => o.id) : [])
                  }
                />
              </th>
              <th className="p-3 font-bold">Produto</th>
              <th className="p-3 font-bold">Mercado</th>
              <th className="p-3 font-bold">Preço</th>
              <th className="p-3 font-bold">Validade</th>
              <th className="p-3 font-bold">Status</th>
              <th className="p-3 font-bold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredOffers.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(o.id)}
                    onChange={() => toggleSelect(o.id)}
                  />
                </td>
                <td className="p-3">
                  <p className="font-bold text-slate-900">
                    {o.product_nome} {o.product_tamanho ? `(${o.product_tamanho})` : ''}
                  </p>
                  <div className="mt-0.5 flex gap-1">
                    {o.is_featured ? (
                      <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-800">
                        Destaque
                      </span>
                    ) : null}
                    {o.is_sponsored ? (
                      <span className="rounded bg-promo-100 px-1.5 py-0.5 text-[10px] font-bold text-promo-600">
                        Patrocinada
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="p-3 text-slate-700">{o.establishment_nome}</td>
                <td className="p-3">
                  <span className="font-extrabold text-promo-600">
                    {formatCents(o.price_promo_cents)}
                  </span>
                  {o.discount_percent > 0 ? (
                    <span className="ml-1 text-[11px] font-bold text-brand-700">
                      (-{o.discount_percent}%)
                    </span>
                  ) : null}
                </td>
                <td className="p-3 text-slate-600">
                  {formatDateBR(o.starts_at)} – {formatDateBR(o.ends_at)}
                </td>
                <td className="p-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold uppercase text-[10px] text-slate-700">
                    {o.status}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => openDuplicate(o)}
                      title="Duplicar oferta"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(o)}
                      title="Editar"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm('Excluir esta oferta?')) return;
                        await deleteOfferAction(o.id);
                        router.refresh();
                      }}
                      title="Excluir"
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Duplicar Oferta */}
      {dupTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleDuplicateConfirm}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">Duplicar oferta</h3>
            <p className="text-xs text-slate-600">
              {dupTarget.product_nome} — {dupTarget.establishment_nome}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Preço antigo (R$)
                </label>
                <input
                  type="text"
                  value={dupOldReais}
                  onChange={(e) => setDupOldReais(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Novo preço promo *
                </label>
                <input
                  type="text"
                  required
                  value={dupPromoReais}
                  onChange={(e) => setDupPromoReais(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Início *</label>
                <input
                  type="datetime-local"
                  required
                  value={dupStart}
                  onChange={(e) => setDupStart(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Fim *</label>
                <input
                  type="datetime-local"
                  required
                  value={dupEnd}
                  onChange={(e) => setDupEnd(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Status</label>
              <select
                value={dupStatus}
                onChange={(e) => setDupStatus(e.target.value as 'draft' | 'scheduled' | 'active')}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="active">Ativa</option>
                <option value="scheduled">Agendada</option>
                <option value="draft">Rascunho</option>
              </select>
            </div>

            {dupMsg ? <p className="text-xs font-bold text-red-600">{dupMsg}</p> : null}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDupTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white"
              >
                Confirmar duplicação
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
