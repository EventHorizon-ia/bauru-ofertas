-- Migration 0005: Views públicas de ofertas/cupons ativos, RPC de cupom, rotina de expiração e pg_cron

-- View de ofertas ativas (respeita RLS com security_invoker = true)
CREATE OR REPLACE VIEW public.active_offers
WITH (security_invoker = true) AS
SELECT
  o.id,
  o.city_id,
  o.establishment_id,
  o.product_id,
  o.price_old_cents,
  o.price_promo_cents,
  o.discount_percent,
  o.starts_at,
  o.ends_at,
  o.status,
  o.is_featured,
  o.is_sponsored,
  o.sponsor_priority,
  coalesce(o.image_url, p.foto_url) AS image_url,
  o.descricao,
  o.external_url,
  o.created_at,
  p.nome AS product_nome,
  p.tamanho AS product_tamanho,
  p.search_text AS product_search_text,
  p.category_id,
  c.nome AS category_nome,
  c.slug AS category_slug,
  b.id AS brand_id,
  b.nome AS brand_nome,
  e.nome AS establishment_nome,
  e.slug AS establishment_slug,
  e.logo_url AS establishment_logo_url,
  e.bairro AS establishment_bairro
FROM public.offers o
JOIN public.products p ON p.id = o.product_id
JOIN public.categories c ON c.id = p.category_id
LEFT JOIN public.brands b ON b.id = p.brand_id
JOIN public.establishments e ON e.id = o.establishment_id
WHERE o.status = 'active'
  AND o.starts_at <= now()
  AND o.ends_at > now()
  AND e.status = 'active';

-- View de cupons ativos (respeita RLS com security_invoker = true)
CREATE OR REPLACE VIEW public.active_coupons
WITH (security_invoker = true) AS
SELECT
  cp.id,
  cp.city_id,
  cp.establishment_id,
  cp.code,
  cp.discount_type,
  cp.discount_value,
  cp.descricao,
  cp.regras,
  cp.starts_at,
  cp.ends_at,
  cp.usage_limit,
  cp.usage_count,
  cp.status,
  cp.is_sponsored,
  cp.created_at,
  e.nome AS establishment_nome,
  e.slug AS establishment_slug,
  e.logo_url AS establishment_logo_url
FROM public.coupons cp
JOIN public.establishments e ON e.id = cp.establishment_id
WHERE cp.status = 'active'
  AND cp.starts_at <= now()
  AND cp.ends_at > now()
  AND (cp.usage_limit IS NULL OR cp.usage_count < cp.usage_limit)
  AND e.status = 'active';

-- Função RPC para registrar uso do cupom com segurança (incrementa usage_count respeitando usage_limit)
CREATE OR REPLACE FUNCTION public.use_coupon(p_coupon_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_rows integer;
BEGIN
  UPDATE public.coupons
  SET
    usage_count = usage_count + 1,
    status = CASE
      WHEN usage_limit IS NOT NULL AND (usage_count + 1) >= usage_limit THEN 'expired'
      ELSE status
    END
  WHERE id = p_coupon_id
    AND status = 'active'
    AND starts_at <= now()
    AND ends_at > now()
    AND (usage_limit IS NULL OR usage_count < usage_limit);

  GET DIAGNOSTICS updated_rows = ROW_COUNT;

  IF updated_rows > 0 THEN
    INSERT INTO public.coupon_events (coupon_id, user_id, type)
    VALUES (p_coupon_id, auth.uid(), 'use');
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- Função de busca tolerante a acento e erro de digitação (usa pg_trgm + unaccent)
CREATE OR REPLACE FUNCTION public.search_active_offers(
  p_city_id uuid,
  p_query text DEFAULT '',
  p_category_id uuid DEFAULT NULL,
  p_establishment_id uuid DEFAULT NULL,
  p_brand_id uuid DEFAULT NULL,
  p_only_today boolean DEFAULT false,
  p_sort text DEFAULT 'price_asc',
  p_limit integer DEFAULT 40,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  city_id uuid,
  establishment_id uuid,
  product_id uuid,
  price_old_cents integer,
  price_promo_cents integer,
  discount_percent integer,
  starts_at timestamptz,
  ends_at timestamptz,
  is_featured boolean,
  is_sponsored boolean,
  sponsor_priority integer,
  image_url text,
  descricao text,
  external_url text,
  product_nome text,
  product_tamanho text,
  category_id uuid,
  category_nome text,
  category_slug text,
  brand_id uuid,
  brand_nome text,
  establishment_nome text,
  establishment_slug text,
  establishment_logo_url text,
  establishment_bairro text,
  relevance real
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH q AS (
    SELECT public.normalize_search_text(p_query) AS term
  )
  SELECT
    ao.id,
    ao.city_id,
    ao.establishment_id,
    ao.product_id,
    ao.price_old_cents,
    ao.price_promo_cents,
    ao.discount_percent,
    ao.starts_at,
    ao.ends_at,
    ao.is_featured,
    ao.is_sponsored,
    ao.sponsor_priority,
    ao.image_url,
    ao.descricao,
    ao.external_url,
    ao.product_nome,
    ao.product_tamanho,
    ao.category_id,
    ao.category_nome,
    ao.category_slug,
    ao.brand_id,
    ao.brand_nome,
    ao.establishment_nome,
    ao.establishment_slug,
    ao.establishment_logo_url,
    ao.establishment_bairro,
    CASE
      WHEN q.term = '' THEN 1.0::real
      ELSE greatest(
        similarity(ao.product_search_text, q.term),
        similarity(public.normalize_search_text(ao.establishment_nome), q.term),
        similarity(public.normalize_search_text(ao.category_nome), q.term)
      )
    END AS relevance
  FROM public.active_offers ao, q
  WHERE ao.city_id = p_city_id
    AND (p_category_id IS NULL OR ao.category_id = p_category_id)
    AND (p_establishment_id IS NULL OR ao.establishment_id = p_establishment_id)
    AND (p_brand_id IS NULL OR ao.brand_id = p_brand_id)
    AND (
      NOT p_only_today
      OR ao.ends_at::date <= (now() AT TIME ZONE 'America/Sao_Paulo')::date
    )
    AND (
      q.term = ''
      OR ao.product_search_text LIKE '%' || q.term || '%'
      OR public.normalize_search_text(ao.establishment_nome) LIKE '%' || q.term || '%'
      OR public.normalize_search_text(ao.category_nome) LIKE '%' || q.term || '%'
      OR ao.product_search_text % q.term
      OR public.normalize_search_text(ao.establishment_nome) % q.term
    )
  ORDER BY
    CASE WHEN p_sort = 'price_asc' THEN ao.price_promo_cents END ASC,
    CASE WHEN p_sort = 'discount_desc' THEN ao.discount_percent END DESC,
    CASE WHEN p_sort = 'ending_soon' THEN extract(epoch FROM ao.ends_at) END ASC,
    CASE WHEN p_sort = 'recent' THEN extract(epoch FROM ao.created_at) END DESC,
    ao.is_sponsored DESC,
    ao.sponsor_priority DESC,
    relevance DESC,
    ao.price_promo_cents ASC
  LIMIT p_limit
  OFFSET p_offset;
$$;

-- Rotina automática de ativação (scheduled -> active) e expiração (active -> expired)
CREATE OR REPLACE FUNCTION public.sync_promotions_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activated_offers integer := 0;
  expired_offers integer := 0;
  activated_coupons integer := 0;
  expired_coupons integer := 0;
BEGIN
  -- 1. Ofertas agendadas que já entraram no período viram 'active'
  UPDATE public.offers
  SET status = 'active'
  WHERE status = 'scheduled'
    AND starts_at <= now()
    AND ends_at > now();
  GET DIAGNOSTICS activated_offers = ROW_COUNT;

  -- 2. Ofertas ativas ou agendadas que já passaram do fim viram 'expired'
  UPDATE public.offers
  SET status = 'expired'
  WHERE status IN ('active', 'scheduled')
    AND ends_at <= now();
  GET DIAGNOSTICS expired_offers = ROW_COUNT;

  -- 3. Cupons agendados que já entraram no período viram 'active'
  UPDATE public.coupons
  SET status = 'active'
  WHERE status = 'scheduled'
    AND starts_at <= now()
    AND ends_at > now()
    AND (usage_limit IS NULL OR usage_count < usage_limit);
  GET DIAGNOSTICS activated_coupons = ROW_COUNT;

  -- 4. Cupons vencidos por data ou por limite de uso viram 'expired'
  UPDATE public.coupons
  SET status = 'expired'
  WHERE status IN ('active', 'scheduled')
    AND (
      ends_at <= now()
      OR (usage_limit IS NOT NULL AND usage_count >= usage_limit)
    );
  GET DIAGNOSTICS expired_coupons = ROW_COUNT;

  RETURN jsonb_build_object(
    'executed_at', now(),
    'activated_offers', activated_offers,
    'expired_offers', expired_offers,
    'activated_coupons', activated_coupons,
    'expired_coupons', expired_coupons
  );
END;
$$;

-- Agendamento diário às 03:00 da madrugada (America/Sao_Paulo = 06:00 UTC)
-- Caso pg_cron ainda não esteja habilitado, este bloco avisa sem quebrar a migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('sync-promotions-daily')
    WHERE EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'sync-promotions-daily'
    );

    PERFORM cron.schedule(
      'sync-promotions-daily',
      '0 6 * * *',
      'SELECT public.sync_promotions_status();'
    );
  END IF;
END;
$$;
