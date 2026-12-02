'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';
import {
  couponSchema,
  establishmentSchema,
  offerSchema,
  productSchema,
} from '@/lib/validators/admin';
import { sanitizedText } from '@/lib/validators/common';

export async function saveEstablishmentAction(input: unknown) {
  const { supabase } = await requireAdmin();
  const parsed = establishmentSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos do mercado.' };
  }

  const { id, ...payload } = parsed.data;

  if (id) {
    const { error } = await supabase.from('establishments').update(payload).eq('id', id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from('establishments').insert(payload);
    if (error) return { error: error.message };
  }

  revalidatePath('/admin/mercados');
  revalidatePath('/mercados');
  revalidatePath('/');
  return { ok: true };
}

export async function toggleEstablishmentStatusAction(id: string, nextStatus: 'active' | 'inactive') {
  const { supabase } = await requireAdmin();
  const validId = z.string().uuid().safeParse(id);
  if (!validId.success) return { error: 'ID inválido' };

  const { error } = await supabase
    .from('establishments')
    .update({ status: nextStatus })
    .eq('id', id);

  if (error) return { error: error.message };
  revalidatePath('/admin/mercados');
  revalidatePath('/mercados');
  return { ok: true };
}

export async function addEstablishmentPhotoAction(establishmentId: string, url: string) {
  const { supabase } = await requireAdmin();
  const schema = z.object({
    establishmentId: z.string().uuid(),
    url: z.string().url(),
  });
  const parsed = schema.safeParse({ establishmentId, url });
  if (!parsed.success) return { error: 'Foto inválida.' };

  const { error } = await supabase.from('establishment_photos').insert({
    establishment_id: parsed.data.establishmentId,
    url: parsed.data.url,
    ordem: 0,
  });

  if (error) return { error: error.message };
  revalidatePath('/admin/mercados');
  return { ok: true };
}

export async function deleteEstablishmentPhotoAction(photoId: string) {
  const { supabase } = await requireAdmin();
  const validId = z.string().uuid().safeParse(photoId);
  if (!validId.success) return { error: 'ID inválido' };

  const { error } = await supabase.from('establishment_photos').delete().eq('id', photoId);
  if (error) return { error: error.message };
  revalidatePath('/admin/mercados');
  return { ok: true };
}

export async function createBrandAction(nome: string) {
  const { supabase } = await requireAdmin();
  const parsed = sanitizedText(1, 80).safeParse(nome);
  if (!parsed.success) return { error: 'Nome da marca inválido.' };

  const { data, error } = await supabase
    .from('brands')
    .insert({ nome: parsed.data })
    .select('id, nome')
    .single();

  if (error) return { error: 'Marca já existe ou não pôde ser criada.' };
  revalidatePath('/admin/produtos');
  return { ok: true, brand: data };
}

export async function saveProductAction(input: unknown) {
  const { supabase } = await requireAdmin();
  const parsed = productSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos do produto.' };
  }

  const { id, ...payload } = parsed.data;
  if (id) {
    const { error } = await supabase.from('products').update(payload).eq('id', id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from('products').insert(payload);
    if (error) return { error: error.message };
  }

  revalidatePath('/admin/produtos');
  revalidatePath('/admin/ofertas');
  return { ok: true };
}

export async function saveOfferAction(input: unknown) {
  const { supabase, user } = await requireAdmin();
  const parsed = offerSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos da oferta.' };
  }

  const { id, ...payload } = parsed.data;
  if (id) {
    const { error } = await supabase.from('offers').update(payload).eq('id', id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from('offers')
      .insert({ ...payload, created_by: user.id });
    if (error) return { error: error.message };
  }

  revalidatePath('/admin/ofertas');
  revalidatePath('/admin/historico');
  revalidatePath('/ofertas');
  revalidatePath('/');
  return { ok: true };
}

export async function duplicateOfferAction(input: {
  sourceId: string;
  price_old_cents: number | null;
  price_promo_cents: number;
  starts_at: string;
  ends_at: string;
  status: 'draft' | 'scheduled' | 'active';
}) {
  const { supabase, user } = await requireAdmin();
  const { data: source, error: fetchError } = await supabase
    .from('offers')
    .select('*')
    .eq('id', input.sourceId)
    .single();

  if (fetchError || !source) {
    return { error: 'Oferta original não encontrada.' };
  }

  const parsed = offerSchema.safeParse({
    city_id: source.city_id,
    establishment_id: source.establishment_id,
    product_id: source.product_id,
    price_old_cents: input.price_old_cents,
    price_promo_cents: input.price_promo_cents,
    starts_at: input.starts_at,
    ends_at: input.ends_at,
    status: input.status,
    is_featured: source.is_featured,
    is_sponsored: source.is_sponsored,
    sponsor_priority: source.sponsor_priority,
    image_url: source.image_url,
    descricao: source.descricao,
    external_url: source.external_url,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos para duplicação.' };
  }

  const { error } = await supabase
    .from('offers')
    .insert({ ...parsed.data, created_by: user.id });
  if (error) return { error: error.message };

  revalidatePath('/admin/ofertas');
  revalidatePath('/ofertas');
  revalidatePath('/');
  return { ok: true };
}

export async function bulkOfferAction(
  ids: string[],
  action: 'activate' | 'duplicate' | 'expire' | 'delete'
) {
  const { supabase, user } = await requireAdmin();
  const validIds = z.array(z.string().uuid()).min(1).safeParse(ids);
  if (!validIds.success) return { error: 'Selecione ao menos uma oferta.' };

  if (action === 'activate') {
    const { error } = await supabase
      .from('offers')
      .update({ status: 'active' })
      .in('id', validIds.data);
    if (error) return { error: error.message };
  } else if (action === 'expire') {
    const { error } = await supabase
      .from('offers')
      .update({ status: 'expired', ends_at: new Date().toISOString() })
      .in('id', validIds.data);
    if (error) return { error: error.message };
  } else if (action === 'delete') {
    const { error } = await supabase.from('offers').delete().in('id', validIds.data);
    if (error) return { error: error.message };
  } else if (action === 'duplicate') {
    const { data: originals, error: fetchErr } = await supabase
      .from('offers')
      .select('*')
      .in('id', validIds.data);
    if (fetchErr || !originals) return { error: 'Erro ao buscar ofertas para duplicar.' };

    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const copies = originals.map((o) => ({
      city_id: o.city_id,
      establishment_id: o.establishment_id,
      product_id: o.product_id,
      price_old_cents: o.price_old_cents,
      price_promo_cents: o.price_promo_cents,
      starts_at: now.toISOString(),
      ends_at: nextWeek.toISOString(),
      status: 'draft',
      is_featured: o.is_featured,
      is_sponsored: o.is_sponsored,
      sponsor_priority: o.sponsor_priority,
      image_url: o.image_url,
      descricao: o.descricao,
      external_url: o.external_url,
      created_by: user.id,
    }));

    const { error } = await supabase.from('offers').insert(copies);
    if (error) return { error: error.message };
  }

  revalidatePath('/admin/ofertas');
  revalidatePath('/admin/historico');
  revalidatePath('/ofertas');
  revalidatePath('/');
  return { ok: true };
}

export async function deleteOfferAction(id: string) {
  const { supabase } = await requireAdmin();
  const validId = z.string().uuid().safeParse(id);
  if (!validId.success) return { error: 'ID inválido' };

  const { error } = await supabase.from('offers').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/admin/ofertas');
  revalidatePath('/ofertas');
  revalidatePath('/');
  return { ok: true };
}

export async function saveCouponAction(input: unknown) {
  const { supabase } = await requireAdmin();
  const parsed = couponSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos do cupom.' };
  }

  const { id, ...payload } = parsed.data;
  if (id) {
    const { error } = await supabase.from('coupons').update(payload).eq('id', id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from('coupons').insert(payload);
    if (error) return { error: error.message };
  }

  revalidatePath('/admin/cupons');
  revalidatePath('/cupons');
  return { ok: true };
}

export async function deleteCouponAction(id: string) {
  const { supabase } = await requireAdmin();
  const validId = z.string().uuid().safeParse(id);
  if (!validId.success) return { error: 'ID inválido' };

  const { error } = await supabase.from('coupons').delete().eq('id', id);
  if (error) return { error: error.message };

  revalidatePath('/admin/cupons');
  revalidatePath('/cupons');
  return { ok: true };
}

export async function updateUserRoleAction(
  targetUserId: string,
  role: 'user' | 'admin' | 'establishment_manager'
) {
  const { supabase, user } = await requireAdmin();
  if (targetUserId === user.id && role !== 'admin') {
    return { error: 'Você não pode remover seu próprio acesso de administrador.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', targetUserId);

  if (error) return { error: error.message };
  revalidatePath('/admin/usuarios');
  return { ok: true };
}

const csvRowImportSchema = z.object({
  city_id: z.string().uuid(),
  establishment_id: z.string().uuid(),
  product_id: z.string().uuid(),
  price_old_cents: z.number().int().positive().nullable(),
  price_promo_cents: z.number().int().positive(),
  starts_at: z.string(),
  ends_at: z.string(),
  status: z.enum(['draft', 'scheduled', 'active']),
  is_featured: z.boolean(),
  is_sponsored: z.boolean(),
  descricao: z.string().max(1000).nullable(),
});

export async function importOffersCsvAction(rows: unknown[]) {
  const { supabase, user } = await requireAdmin();
  const parsed = z.array(csvRowImportSchema).min(1).max(200).safeParse(rows);
  if (!parsed.success) {
    return { error: 'Dados da importação inválidos. Verifique os erros da planilha.' };
  }

  const payload = parsed.data.map((r) => ({
    ...r,
    sponsor_priority: 0,
    created_by: user.id,
  }));

  const { error } = await supabase.from('offers').insert(payload);
  if (error) return { error: error.message };

  revalidatePath('/admin/ofertas');
  revalidatePath('/ofertas');
  revalidatePath('/');
  return { ok: true, count: payload.length };
}
