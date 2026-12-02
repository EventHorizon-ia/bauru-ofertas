export type UserRole = 'user' | 'admin' | 'establishment_manager';
export type EstablishmentType = 'supermarket' | 'restaurant' | 'pharmacy' | 'store' | 'other';
export type EstablishmentStatus = 'active' | 'inactive';
export type PartnerPlan = 'free' | 'basic' | 'premium';
export type PromotionStatus = 'draft' | 'scheduled' | 'active' | 'expired';
export type CouponDiscountType = 'percent' | 'fixed' | 'other';

export interface City {
  id: string;
  nome: string;
  uf: string;
  slug: string;
  ativa: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  nome: string | null;
  role: UserRole;
  city_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Establishment {
  id: string;
  city_id: string;
  type: EstablishmentType;
  nome: string;
  slug: string;
  logo_url: string | null;
  descricao: string | null;
  endereco: string | null;
  bairro: string | null;
  lat: number | null;
  lng: number | null;
  telefone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  site: string | null;
  opening_hours: Record<string, string> | null;
  status: EstablishmentStatus;
  is_partner: boolean;
  partner_plan: PartnerPlan;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  nome: string;
  slug: string;
  icone: string | null;
  parent_id: string | null;
  vertical: string;
}

export interface Brand {
  id: string;
  nome: string;
}

export interface Product {
  id: string;
  nome: string;
  brand_id: string | null;
  category_id: string;
  tamanho: string | null;
  foto_url: string | null;
  search_text: string;
}

export interface ActiveOffer {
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
  created_at: string;
  product_nome: string;
  product_tamanho: string | null;
  category_id: string;
  category_nome: string;
  category_slug: string;
  brand_id: string | null;
  brand_nome: string | null;
  establishment_nome: string;
  establishment_slug: string;
  establishment_logo_url: string | null;
  establishment_bairro: string | null;
}

export interface ActiveCoupon {
  id: string;
  city_id: string;
  establishment_id: string;
  code: string | null;
  discount_type: CouponDiscountType;
  discount_value: number | null;
  descricao: string;
  regras: string | null;
  starts_at: string;
  ends_at: string;
  usage_limit: number | null;
  usage_count: number;
  status: PromotionStatus;
  is_sponsored: boolean;
  created_at: string;
  establishment_nome: string;
  establishment_slug: string;
  establishment_logo_url: string | null;
}
