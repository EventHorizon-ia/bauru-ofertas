export const APP_CONFIG = {
  name: 'Bauru Ofertas',
  shortName: 'Bauru Ofertas',
  tagline: 'Economize todo dia nos mercados de Bauru',
  defaultCitySlug: 'bauru-sp',
  defaultCityName: 'Bauru - SP',
  timezone: 'America/Sao_Paulo',
  currency: 'BRL',
  upload: {
    maxBytes: 5 * 1024 * 1024, // 5 MB
    maxWidthPx: 1200,
    webpQuality: 0.82,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  pagination: {
    offersPerPage: 20,
    adminPerPage: 25,
  },
} as const;
