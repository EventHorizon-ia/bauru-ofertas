import { APP_CONFIG } from '@/config/app';

export function formatCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: APP_CONFIG.currency,
  }).format(cents / 100);
}

export function formatDateBR(isoDate: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: APP_CONFIG.timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(isoDate));
}

export function formatDateTimeBR(isoDate: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: APP_CONFIG.timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoDate));
}

export function formatValidUntil(endsAt: string): string {
  const end = new Date(endsAt);
  const now = new Date();
  const diffMs = end.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffHours < 0) return 'Expirada';
  if (diffHours > 24 * 90) return 'Preço no mercado';
  if (diffHours < 24) {
    if (diffHours <= 1) return 'Termina em breve!';
    return `Termina em ${diffHours}h`;
  }
  return `Válido até ${formatDateBR(endsAt)}`;
}

export function parseCurrencyToCents(raw: string): number | null {
  const cleaned = raw.replace(/[^\d,.-]/g, '').replace(',', '.');
  const num = Number.parseFloat(cleaned);
  if (Number.isNaN(num) || num < 0) return null;
  return Math.round(num * 100);
}

export function whatsappUrl(phone: string | null | undefined, message?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('55') ? digits : `55${digits}`;
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

export function googleMapsUrl(params: {
  lat?: number | null;
  lng?: number | null;
  endereco?: string | null;
  nome?: string;
}): string {
  if (params.lat && params.lng) {
    return `https://www.google.com/maps/search/?api=1&query=${params.lat},${params.lng}`;
  }
  const query = [params.nome, params.endereco, 'Bauru, SP'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
