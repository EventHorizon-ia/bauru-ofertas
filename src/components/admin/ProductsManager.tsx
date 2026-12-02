'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { AlertCircle, Edit3, Package, Plus } from 'lucide-react';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { createBrandAction, saveProductAction } from '@/app/admin/actions';
import type { Brand, Category } from '@/types/database';

interface ProductRow {
  id: string;
  nome: string;
  brand_id: string | null;
  category_id: string;
  tamanho: string | null;
  foto_url: string | null;
  search_text: string;
  brand_nome?: string | null;
  category_nome?: string | null;
}

interface ProductsManagerProps {
  products: ProductRow[];
  categories: Pick<Category, 'id' | 'nome'>[];
  brands: Brand[];
}

export function ProductsManager({
  products,
  categories,
  brands: initialBrands,
}: ProductsManagerProps) {
  const router = useRouter();
  const [brands, setBrands] = useState(initialBrands);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [brandId, setBrandId] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [tamanho, setTamanho] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');

  const [newBrandName, setNewBrandName] = useState('');
  const [creatingBrand, setCreatingBrand] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setNome('');
    setBrandId('');
    setCategoryId(categories[0]?.id ?? '');
    setTamanho('');
    setFotoUrl('');
    setMsg(null);
  };

  // Autocomplete para detectar produtos parecidos e evitar duplicatas
  const similarProducts = useMemo(() => {
    const term = nome.trim().toLowerCase();
    if (term.length < 3 || editingId) return [];
    return products
      .filter((p) => p.nome.toLowerCase().includes(term) || p.search_text.includes(term))
      .slice(0, 5);
  }, [nome, products, editingId]);

  const filteredList = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (p) =>
        p.nome.toLowerCase().includes(term) ||
        (p.brand_nome ?? '').toLowerCase().includes(term) ||
        (p.category_nome ?? '').toLowerCase().includes(term)
    );
  }, [products, search]);

  const handleQuickBrand = async () => {
    if (!newBrandName.trim()) return;
    setCreatingBrand(true);
    const res = await createBrandAction(newBrandName);
    setCreatingBrand(false);
    if (res.ok && res.brand) {
      setBrands((prev) => [...prev, res.brand!].sort((a, b) => a.nome.localeCompare(b.nome)));
      setBrandId(res.brand.id);
      setNewBrandName('');
    } else if (res.error) {
      setMsg(res.error);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);

    const res = await saveProductAction({
      id: editingId ?? undefined,
      nome,
      brand_id: brandId || null,
      category_id: categoryId,
      tamanho: tamanho || null,
      foto_url: fotoUrl || null,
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

  const startEdit = (p: ProductRow) => {
    setEditingId(p.id);
    setNome(p.nome);
    setBrandId(p.brand_id ?? '');
    setCategoryId(p.category_id);
    setTamanho(p.tamanho ?? '');
    setFotoUrl(p.foto_url ?? '');
    setShowForm(true);
    setMsg(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Produtos ({products.length})</h1>
          <p className="text-xs text-slate-500">
            Use o autocomplete ao cadastrar para evitar duplicatas e manter o comparador preciso.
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
          Novo produto
        </button>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-extrabold text-slate-900">
            {editingId ? 'Editar produto' : 'Cadastrar produto'}
          </h2>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nome do produto *</label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Arroz Branco Tipo 1"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />

            {similarProducts.length > 0 ? (
              <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <AlertCircle className="h-4 w-4" />
                  Produtos parecidos já cadastrados (clique para editar em vez de duplicar):
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {similarProducts.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => startEdit(sp)}
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-amber-100"
                    >
                      {sp.nome} {sp.tamanho ? `(${sp.tamanho})` : ''}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Categoria *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Marca</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Sem marca</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tamanho / Peso
              </label>
              <input
                type="text"
                value={tamanho}
                onChange={(e) => setTamanho(e.target.value)}
                placeholder="Ex.: 5 kg, 1 L, 500 g"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Criação rápida de marca */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3">
            <span className="text-xs font-bold text-slate-600">Marca não está na lista?</span>
            <input
              type="text"
              value={newBrandName}
              onChange={(e) => setNewBrandName(e.target.value)}
              placeholder="Nome da nova marca"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={handleQuickBrand}
              disabled={creatingBrand || !newBrandName.trim()}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
            >
              {creatingBrand ? 'Criando...' : '+ Criar marca'}
            </button>
          </div>

          <ImageUploadField
            bucket="products"
            label="Foto do produto"
            value={fotoUrl}
            onChange={setFotoUrl}
          />

          {msg ? <p className="text-xs font-bold text-red-600">{msg}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar produto'}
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

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar produto cadastrado por nome, marca ou categoria..."
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm outline-none focus:border-brand-600"
      />

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filteredList.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 p-3.5">
            <div className="flex items-center gap-3">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                {p.foto_url ? (
                  <Image src={p.foto_url} alt={p.nome} fill sizes="44px" className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-400">
                    <Package className="h-5 w-5" />
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {p.nome} {p.tamanho ? `(${p.tamanho})` : ''}
                </p>
                <p className="text-xs text-slate-500">
                  {[p.brand_nome, p.category_nome].filter(Boolean).join(' • ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startEdit(p)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Editar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
