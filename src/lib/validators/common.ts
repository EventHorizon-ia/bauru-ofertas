import { z } from 'zod';

/**
 * Remove tags HTML simples para evitar XSS em textos armazenados no banco.
 */
export function stripHtml(value: string): string {
  return value.replace(/<[^>]*>?/gm, '').trim();
}

export const sanitizedText = (min = 1, max = 500) =>
  z
    .string()
    .transform((v) => stripHtml(v))
    .pipe(z.string().min(min, `Mínimo de ${min} caractere(s)`).max(max, `Máximo de ${max} caracteres`));

export const optionalSanitizedText = (max = 1000) =>
  z
    .string()
    .optional()
    .nullable()
    .transform((v) => {
      if (!v) return null;
      const clean = stripHtml(v);
      return clean.length > 0 ? clean : null;
    })
    .pipe(z.string().max(max).nullable());

export const optionalUrl = z
  .string()
  .optional()
  .nullable()
  .transform((v) => {
    if (!v) return null;
    const trimmed = v.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .pipe(z.string().url('URL inválida').nullable());
