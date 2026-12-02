-- Migration 0002: Catálogo (mercados, categorias, marcas, produtos) e Promoções (ofertas e cupons)

-- Estabelecimentos (mercados e futuros tipos)
CREATE TABLE public.establishments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  type text NOT NULL DEFAULT 'supermarket' CHECK (type IN ('supermarket', 'restaurant', 'pharmacy', 'store', 'other')),
  nome text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_url text,
  descricao text,
  endereco text,
  bairro text,
  lat double precision,
  lng double precision,
  telefone text,
  whatsapp text,
  instagram text,
  site text,
  opening_hours jsonb DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  is_partner boolean NOT NULL DEFAULT true,
  partner_plan text NOT NULL DEFAULT 'free' CHECK (partner_plan IN ('free', 'basic', 'premium')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_establishments_updated_at
  BEFORE UPDATE ON public.establishments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_establishments_city_status ON public.establishments (city_id, status);
CREATE INDEX idx_establishments_nome_trgm ON public.establishments USING gin (nome gin_trgm_ops);

-- Fotos adicionais dos estabelecimentos
CREATE TABLE public.establishment_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
  url text NOT NULL,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_establishment_photos_updated_at
  BEFORE UPDATE ON public.establishment_photos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_establishment_photos_est_id ON public.establishment_photos (establishment_id, ordem);

-- Categorias
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  slug text NOT NULL UNIQUE,
  icone text,
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  vertical text NOT NULL DEFAULT 'market',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Marcas
CREATE TABLE public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_brands_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_brands_nome_trgm ON public.brands USING gin (nome gin_trgm_ops);

-- Produtos
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  brand_id uuid REFERENCES public.brands(id) ON DELETE SET NULL,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  tamanho text,
  foto_url text,
  search_text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger para manter search_text sempre normalizado (nome + marca + tamanho)
CREATE OR REPLACE FUNCTION public.update_product_search_text()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  brand_name text := '';
BEGIN
  IF NEW.brand_id IS NOT NULL THEN
    SELECT nome INTO brand_name FROM public.brands WHERE id = NEW.brand_id;
  END IF;

  NEW.search_text := public.normalize_search_text(
    coalesce(NEW.nome, '') || ' ' || coalesce(brand_name, '') || ' ' || coalesce(NEW.tamanho, '')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_products_search_text
  BEFORE INSERT OR UPDATE OF nome, brand_id, tamanho ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.update_product_search_text();

CREATE INDEX idx_products_category_id ON public.products (category_id);
CREATE INDEX idx_products_brand_id ON public.products (brand_id);
CREATE INDEX idx_products_search_text_trgm ON public.products USING gin (search_text gin_trgm_ops);

-- Ofertas
CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  establishment_id uuid NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  price_old_cents integer,
  price_promo_cents integer NOT NULL,
  discount_percent integer GENERATED ALWAYS AS (
    CASE
      WHEN price_old_cents IS NOT NULL AND price_old_cents > price_promo_cents
      THEN round(((price_old_cents - price_promo_cents)::numeric / price_old_cents) * 100)::integer
      ELSE 0
    END
  ) STORED,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'expired')),
  is_featured boolean NOT NULL DEFAULT false,
  is_sponsored boolean NOT NULL DEFAULT false,
  sponsor_priority integer NOT NULL DEFAULT 0,
  image_url text,
  descricao text,
  external_url text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_offers_price_promo_positive CHECK (price_promo_cents > 0),
  CONSTRAINT chk_offers_dates_valid CHECK (ends_at > starts_at),
  CONSTRAINT chk_offers_price_old_valid CHECK (price_old_cents IS NULL OR price_old_cents >= price_promo_cents)
);

CREATE TRIGGER trg_offers_updated_at
  BEFORE UPDATE ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_offers_city_status_ends ON public.offers (city_id, status, ends_at);
CREATE INDEX idx_offers_establishment_id ON public.offers (establishment_id);
CREATE INDEX idx_offers_product_id ON public.offers (product_id);

-- Cupons de desconto
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  establishment_id uuid NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
  code text,
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed', 'other')),
  discount_value integer,
  descricao text NOT NULL,
  regras text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  usage_limit integer,
  usage_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'expired')),
  is_sponsored boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_coupons_dates_valid CHECK (ends_at > starts_at),
  CONSTRAINT chk_coupons_usage_valid CHECK (usage_limit IS NULL OR usage_limit > 0)
);

CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_coupons_city_status_ends ON public.coupons (city_id, status, ends_at);
CREATE INDEX idx_coupons_establishment_id ON public.coupons (establishment_id);
