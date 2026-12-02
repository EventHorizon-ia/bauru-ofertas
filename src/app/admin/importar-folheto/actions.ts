'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';
import { optionalSanitizedText, sanitizedText } from '@/lib/validators/common';

const flyerDraftItemSchema = z.object({
  matched_product_id: z.string().uuid().nullable(),
  produto_nome: sanitizedText(2, 160),
  marca_nome: optionalSanitizedText(80),
  tamanho: optionalSanitizedText(60),
  category_id: z.string().uuid(),
  price_old_cents: z.number().int().positive().nullable(),
  price_promo_cents: z.number().int().positive(),
});

const saveFlyerSchema = z
  .object({
    city_id: z.string().uuid(),
    establishment_id: z.string().uuid(),
    starts_at: z.string().min(1),
    ends_at: z.string().min(1),
    items: z.array(flyerDraftItemSchema).min(1).max(150),
  })
  .refine((d) => new Date(d.ends_at) > new Date(d.starts_at), {
    message: 'A data final deve ser maior que a data inicial.',
  });

export async function saveFlyerDraftsAction(input: unknown) {
  const { supabase, user } = await requireAdmin();
  const parsed = saveFlyerSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Dados inválidos para salvar rascunhos.' };
  }

  const { city_id, establishment_id, starts_at, ends_at, items } = parsed.data;
  const offersToInsert = [];

  for (const item of items) {
    let productId = item.matched_product_id;

    if (!productId) {
      let brandId: string | null = null;
      if (item.marca_nome) {
        const { data: existingBrand } = await supabase
          .from('brands')
          .select('id')
          .ilike('nome', item.marca_nome)
          .maybeSingle();

        if (existingBrand) {
          brandId = existingBrand.id;
        } else {
          const { data: newBrand } = await supabase
            .from('brands')
            .insert({ nome: item.marca_nome })
            .select('id')
            .single();
          brandId = newBrand?.id ?? null;
        }
      }

      const { data: newProduct, error: prodErr } = await supabase
        .from('products')
        .insert({
          nome: item.produto_nome,
          brand_id: brandId,
          category_id: item.category_id,
          tamanho: item.tamanho,
        })
        .select('id')
        .single();

      if (prodErr || !newProduct) {
        return { error: `Erro ao criar produto "${item.produto_nome}": ${prodErr?.message}` };
      }
      productId = newProduct.id;
    }

    offersToInsert.push({
      city_id,
      establishment_id,
      product_id: productId,
      price_old_cents:
        item.price_old_cents && item.price_old_cents >= item.price_promo_cents
          ? item.price_old_cents
          : null,
      price_promo_cents: item.price_promo_cents,
      starts_at,
      ends_at,
      status: 'draft' as const, // NUNCA publica automaticamente
      is_featured: false,
      is_sponsored: false,
      sponsor_priority: 0,
      created_by: user.id,
    });
  }

  const { error: insertErr } = await supabase.from('offers').insert(offersToInsert);
  if (insertErr) {
    return { error: insertErr.message };
  }

  revalidatePath('/admin/ofertas');
  revalidatePath('/admin/produtos');
  return { ok: true, count: offersToInsert.length };
}
