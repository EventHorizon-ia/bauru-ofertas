'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Edit3, Plus, Power, Store, Trash2 } from 'lucide-react';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import {
  addEstablishmentPhotoAction,
  deleteEstablishmentPhotoAction,
  saveEstablishmentAction,
  toggleEstablishmentStatusAction,
} from '@/app/admin/actions';
import type { City, Establishment } from '@/types/database';

interface PhotoItem {
  id: string;
  establishment_id: string;
  url: string;
}

interface MarketsManagerProps {
  cities: City[];
  establishments: Establishment[];
  photos: PhotoItem[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function MarketsManager({ cities, establishments, photos }: MarketsManagerProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [cityId, setCityId] = useState(cities[0]?.id ?? '');
  const [type, setType] = useState<Establishment['type']>('supermarket');
  const [nome, setNome] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [descricao, setDescricao] = useState('');
  const [endereco, setEndereco] = useState('');
  const [bairro, setBairro] = useState('');
  const [telefone, setTelefone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [site, setSite] = useState('');
  const [hoursSegSab, setHoursSegSab] = useState('07:30 - 21:00');
  const [hoursDom, setHoursDom] = useState('08:00 - 13:00');
  const [partnerPlan, setPartnerPlan] = useState<Establishment['partner_plan']>('free');
  const [extraPhotoUrl, setExtraPhotoUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCityId(cities[0]?.id ?? '');
    setType('supermarket');
    setNome('');
    setSlug('');
    setLogoUrl('');
    setDescricao('');
    setEndereco('');
    setBairro('');
    setTelefone('');
    setWhatsapp('');
    setInstagram('');
    setSite('');
    setHoursSegSab('07:30 - 21:00');
    setHoursDom('08:00 - 13:00');
    setPartnerPlan('free');
    setExtraPhotoUrl('');
    setMsg(null);
  };

  const startEdit = (est: Establishment) => {
    setEditingId(est.id);
    setCityId(est.city_id);
    setType(est.type);
    setNome(est.nome);
    setSlug(est.slug);
    setLogoUrl(est.logo_url ?? '');
    setDescricao(est.descricao ?? '');
    setEndereco(est.endereco ?? '');
    setBairro(est.bairro ?? '');
    setTelefone(est.telefone ?? '');
    setWhatsapp(est.whatsapp ?? '');
    setInstagram(est.instagram ?? '');
    setSite(est.site ?? '');
    setHoursSegSab(est.opening_hours?.seg_sab ?? '');
    setHoursDom(est.opening_hours?.dom ?? '');
    setPartnerPlan(est.partner_plan);
    setShowForm(true);
    setMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);

    const res = await saveEstablishmentAction({
      id: editingId ?? undefined,
      city_id: cityId,
      type,
      nome,
      slug: slug || slugify(nome),
      logo_url: logoUrl || null,
      descricao: descricao || null,
      endereco: endereco || null,
      bairro: bairro || null,
      telefone: telefone || null,
      whatsapp: whatsapp || null,
      instagram: instagram || null,
      site: site || null,
      opening_hours: {
        ...(hoursSegSab ? { seg_sab: hoursSegSab } : {}),
        ...(hoursDom ? { dom: hoursDom } : {}),
      },
      status: 'active',
      is_partner: true,
      partner_plan: partnerPlan,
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

  const handleToggleStatus = async (est: Establishment) => {
    const next = est.status === 'active' ? 'inactive' : 'active';
    await toggleEstablishmentStatusAction(est.id, next);
    router.refresh();
  };

  const handleAddPhoto = async () => {
    if (!editingId || !extraPhotoUrl) return;
    await addEstablishmentPhotoAction(editingId, extraPhotoUrl);
    setExtraPhotoUrl('');
    router.refresh();
  };

  const currentPhotos = editingId
    ? photos.filter((p) => p.establishment_id === editingId)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Mercados Parceiros</h1>
          <p className="text-xs text-slate-500">
            Cadastre, edite ou desative mercados (sem exclusão definitiva).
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
          Novo mercado
        </button>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-extrabold text-slate-900">
            {editingId ? 'Editar mercado' : 'Cadastrar mercado'}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Nome *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  if (!editingId) setSlug(slugify(e.target.value));
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Slug (URL) *</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Cidade *</label>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} - {c.uf}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ImageUploadField
            bucket="establishments"
            label="Logo do mercado"
            value={logoUrl}
            onChange={setLogoUrl}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Endereço</label>
              <input
                type="text"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Bairro</label>
              <input
                type="text"
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Plano</label>
              <select
                value={partnerPlan}
                onChange={(e) => setPartnerPlan(e.target.value as Establishment['partner_plan'])}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="free">Gratuito</option>
                <option value="basic">Básico</option>
                <option value="premium">Premium</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Telefone</label>
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">WhatsApp</label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="5514999999999"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Instagram</label>
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@mercado"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Site</label>
              <input
                type="url"
                value={site}
                onChange={(e) => setSite(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Horário Seg a Sáb</label>
              <input
                type="text"
                value={hoursSegSab}
                onChange={(e) => setHoursSegSab(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Horário Domingo</label>
              <input
                type="text"
                value={hoursDom}
                onChange={(e) => setHoursDom(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Descrição</label>
            <textarea
              rows={2}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {editingId ? (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold text-slate-700">Fotos adicionais do mercado</p>
              <div className="flex flex-wrap gap-2">
                {currentPhotos.map((ph) => (
                  <div key={ph.id} className="relative h-16 w-24 overflow-hidden rounded-lg border">
                    <Image src={ph.url} alt="Foto" fill sizes="96px" className="object-cover" />
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteEstablishmentPhotoAction(ph.id);
                        router.refresh();
                      }}
                      className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <ImageUploadField
                    bucket="establishments"
                    label="Adicionar foto"
                    value={extraPhotoUrl}
                    onChange={setExtraPhotoUrl}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddPhoto}
                  disabled={!extraPhotoUrl}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                >
                  Anexar
                </button>
              </div>
            </div>
          ) : null}

          {msg ? <p className="text-xs font-bold text-red-600">{msg}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar mercado'}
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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="divide-y divide-slate-100">
          {establishments.map((est) => (
            <div key={est.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 overflow-hidden rounded-xl bg-slate-100">
                  {est.logo_url ? (
                    <Image src={est.logo_url} alt={est.nome} fill sizes="48px" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <Store className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-extrabold text-slate-900">{est.nome}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        est.status === 'active'
                          ? 'bg-brand-100 text-brand-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {est.status === 'active' ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {[est.endereco, est.bairro].filter(Boolean).join(' - ')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(est)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(est)}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    est.status === 'active'
                      ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'bg-brand-50 text-brand-800 hover:bg-brand-100'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {est.status === 'active' ? 'Desativar' : 'Reativar'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
