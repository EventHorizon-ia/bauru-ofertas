import { z } from 'zod';
import { optionalSanitizedText, optionalUrl, sanitizedText } from '@/lib/validators/common';

export const establishmentSchema = z.object({
  id: z.string().uuid().optional(),
  city_id: z.string().uuid('Cidade obrigatória'),
  type: z.enum(['supermarket', 'restaurant', 'pharmacy', 'store', 'other']).default('supermarket'),
  nome: sanitizedText(2, 120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífen'),
  logo_url: optionalUrl,
  descricao: optionalSanitizedText(1000),
  endereco: optionalSanitizedText(250),
  bairro: optionalSanitizedText(120),
  telefone: optionalSanitizedText(40),
  whatsapp: optionalSanitizedText(40),
  instagram: optionalSanitizedText(80),
  site: optionalUrl,
  opening_hours: z.record(z.string()).optional().default({}),
  status: z.enum(['active', 'inactive']).default('active'),
  is_partner: z.boolean().default(true),
  partner_plan: z.enum(['free', 'basic', 'premium']).default('free'),
});

export const productSchema = z.object({
  id: z.string().uuid().optional(),
  nome: sanitizedText(2, 160),
  brand_id: z.string().uuid().nullable().optional(),
  category_id: z.string().uuid('Categoria obrigatória'),
  tamanho: optionalSanitizedText(60),
  foto_url: optionalUrl,
});

export const offerSchema = z
  .object({
    id: z.string().uuid().optional(),
    city_id: z.string().uuid('Cidade obrigatória'),
    establishment_id: z.string().uuid('Mercado obrigatório'),
    product_id: z.string().uuid('Produto obrigatório'),
    price_old_cents: z.number().int().positive().nullable().optional(),
    price_promo_cents: z.number().int().positive('Preço promocional deve ser maior que zero'),
    starts_at: z.string().min(1, 'Data inicial obrigatória'),
    ends_at: z.string().min(1, 'Data final obrigatória'),
    status: z.enum(['draft', 'scheduled', 'active', 'expired']),
    is_featured: z.boolean().default(false),
    is_sponsored: z.boolean().default(false),
    sponsor_priority: z.number().int().min(0).max(999).default(0),
    image_url: optionalUrl,
    descricao: optionalSanitizedText(1000),
    external_url: optionalUrl,
  })
  .refine((data) => new Date(data.ends_at) > new Date(data.starts_at), {
    message: 'A data final deve ser maior que a data inicial',
    path: ['ends_at'],
  })
  .refine(
    (data) =>
      data.price_old_cents === null ||
      data.price_old_cents === undefined ||
      data.price_old_cents >= data.price_promo_cents,
    {
      message: 'O preço antigo deve ser maior ou igual ao preço promocional',
      path: ['price_old_cents'],
    }
  );

export const couponSchema = z
  .object({
    id: z.string().uuid().optional(),
    city_id: z.string().uuid('Cidade obrigatória'),
    establishment_id: z.string().uuid('Mercado obrigatório'),
    code: optionalSanitizedText(40),
    discount_type: z.enum(['percent', 'fixed', 'other']),
    discount_value: z.number().int().positive().nullable().optional(),
    descricao: sanitizedText(3, 300),
    regras: optionalSanitizedText(1000),
    starts_at: z.string().min(1, 'Data inicial obrigatória'),
    ends_at: z.string().min(1, 'Data final obrigatória'),
    usage_limit: z.number().int().positive().nullable().optional(),
    status: z.enum(['draft', 'scheduled', 'active', 'expired']),
    is_sponsored: z.boolean().default(false),
  })
  .refine((data) => new Date(data.ends_at) > new Date(data.starts_at), {
    message: 'A data final deve ser maior que a data inicial',
    path: ['ends_at'],
  });
