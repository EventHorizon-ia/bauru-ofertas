-- Migration 0004: Row Level Security (RLS) em TODAS as tabelas e Storage

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.establishment_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_establishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- CITIES
CREATE POLICY "Público lê cidades ativas ou admin lê todas"
  ON public.cities FOR SELECT
  USING (ativa = true OR public.is_admin());

CREATE POLICY "Admin gerencia cidades"
  ON public.cities FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PROFILES
CREATE POLICY "Usuário lê próprio perfil ou admin lê todos"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Usuário atualiza próprio perfil ou admin atualiza qualquer perfil"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- ESTABLISHMENTS
CREATE POLICY "Público lê mercados ativos ou admin lê todos"
  ON public.establishments FOR SELECT
  USING (status = 'active' OR public.is_admin());

CREATE POLICY "Admin cria mercados"
  ON public.establishments FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin atualiza mercados"
  ON public.establishments FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin exclui mercados"
  ON public.establishments FOR DELETE
  USING (public.is_admin());

-- ESTABLISHMENT PHOTOS
CREATE POLICY "Público lê fotos de mercados ativos ou admin lê todas"
  ON public.establishment_photos FOR SELECT
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.establishments e
      WHERE e.id = establishment_photos.establishment_id AND e.status = 'active'
    )
  );

CREATE POLICY "Admin gerencia fotos de mercados"
  ON public.establishment_photos FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- CATEGORIES
CREATE POLICY "Público lê categorias"
  ON public.categories FOR SELECT
  USING (true);

CREATE POLICY "Admin gerencia categorias"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- BRANDS
CREATE POLICY "Público lê marcas"
  ON public.brands FOR SELECT
  USING (true);

CREATE POLICY "Admin gerencia marcas"
  ON public.brands FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PRODUCTS
CREATE POLICY "Público lê produtos"
  ON public.products FOR SELECT
  USING (true);

CREATE POLICY "Admin gerencia produtos"
  ON public.products FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- OFFERS
CREATE POLICY "Público lê apenas ofertas ativas no período ou admin lê todas"
  ON public.offers FOR SELECT
  USING (
    public.is_admin() OR (
      status = 'active'
      AND starts_at <= now()
      AND ends_at > now()
      AND EXISTS (
        SELECT 1 FROM public.establishments e
        WHERE e.id = offers.establishment_id AND e.status = 'active'
      )
    )
  );

CREATE POLICY "Admin gerencia ofertas"
  ON public.offers FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- COUPONS
CREATE POLICY "Público lê apenas cupons válidos no período ou admin lê todos"
  ON public.coupons FOR SELECT
  USING (
    public.is_admin() OR (
      status = 'active'
      AND starts_at <= now()
      AND ends_at > now()
      AND (usage_limit IS NULL OR usage_count < usage_limit)
      AND EXISTS (
        SELECT 1 FROM public.establishments e
        WHERE e.id = coupons.establishment_id AND e.status = 'active'
      )
    )
  );

CREATE POLICY "Admin gerencia cupons"
  ON public.coupons FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- FAVORITOS (cada usuário gerencia apenas os próprios)
CREATE POLICY "Usuário gerencia próprios produtos favoritos"
  ON public.favorite_products FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuário gerencia próprios mercados favoritos"
  ON public.favorite_establishments FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuário gerencia próprias ofertas favoritas"
  ON public.favorite_offers FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- NOTIFICAÇÕES E PREFERÊNCIAS (cada usuário gerencia apenas os próprios)
CREATE POLICY "Usuário gerencia próprias preferências de notificação"
  ON public.notification_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuário lê e atualiza próprias notificações"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuário gerencia próprias inscrições push"
  ON public.push_subscriptions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- MÉTRICAS (INSERT livre, SELECT somente admin)
CREATE POLICY "Qualquer visitante registra eventos de oferta"
  ON public.offer_events FOR INSERT
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Admin lê eventos de oferta"
  ON public.offer_events FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Qualquer visitante registra eventos de cupom"
  ON public.coupon_events FOR INSERT
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Admin lê eventos de cupom"
  ON public.coupon_events FOR SELECT
  USING (public.is_admin());

-- SPONSORSHIPS e AUDIT_LOG (somente admin)
CREATE POLICY "Admin gerencia patrocínios"
  ON public.sponsorships FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin lê log de auditoria"
  ON public.audit_log FOR SELECT
  USING (public.is_admin());

-- STORAGE BUCKETS (públicos para leitura, escrita apenas admin, máx 5MB e apenas imagens)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('establishments', 'establishments', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png']),
  ('products', 'products', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png']),
  ('offers', 'offers', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Leitura pública das imagens do catálogo"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('establishments', 'products', 'offers'));

CREATE POLICY "Admin faz upload de imagens"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('establishments', 'products', 'offers')
    AND public.is_admin()
  );

CREATE POLICY "Admin atualiza imagens"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('establishments', 'products', 'offers')
    AND public.is_admin()
  );

CREATE POLICY "Admin exclui imagens"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('establishments', 'products', 'offers')
    AND public.is_admin()
  );
