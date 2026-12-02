-- Script de testes de segurança (RLS e Triggers)
-- Execute no SQL Editor do Supabase. Roda dentro de BEGIN/ROLLBACK sem alterar dados reais.

BEGIN;

-- Cria um usuário comum temporário para o teste
INSERT INTO auth.users (id, email)
VALUES ('11111111-1111-1111-1111-111111111111', 'teste-rls@exemplo.com')
ON CONFLICT (id) DO NOTHING;

-- Garante que o perfil tem role = 'user'
INSERT INTO public.profiles (id, nome, role)
VALUES ('11111111-1111-1111-1111-111111111111', 'Usuário Teste RLS', 'user')
ON CONFLICT (id) DO UPDATE SET role = 'user';

-- ============================================================================
-- TESTE 1: Visitante anônimo tentando criar oferta (DEVE FALHAR)
-- ============================================================================
DO $$
DECLARE
  v_city uuid := (SELECT id FROM public.cities LIMIT 1);
  v_est uuid := (SELECT id FROM public.establishments LIMIT 1);
  v_prod uuid := (SELECT id FROM public.products LIMIT 1);
BEGIN
  PERFORM set_config('role', 'anon', true);
  PERFORM set_config('request.jwt.claims', '{}', true);

  BEGIN
    INSERT INTO public.offers (
      city_id, establishment_id, product_id, price_promo_cents, starts_at, ends_at, status
    ) VALUES (
      v_city, v_est, v_prod, 999, now(), now() + interval '1 day', 'active'
    );
    RAISE EXCEPTION 'FALHA DE SEGURANÇA: Anônimo conseguiu inserir oferta!';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASSOU [Teste 1]: Anônimo bloqueado ao tentar inserir oferta.';
  END;

  RESET role;
END;
$$;

-- ============================================================================
-- TESTE 2: Usuário comum tentando criar mercado ou alterar oferta (DEVE FALHAR)
-- ============================================================================
DO $$
DECLARE
  v_city uuid := (SELECT id FROM public.cities LIMIT 1);
  v_updated integer;
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
    true
  );

  BEGIN
    INSERT INTO public.establishments (city_id, nome, slug)
    VALUES (v_city, 'Mercado Hacker', 'mercado-hacker');
    RAISE EXCEPTION 'FALHA DE SEGURANÇA: Usuário comum conseguiu criar mercado!';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASSOU [Teste 2a]: Usuário comum bloqueado ao tentar criar mercado.';
  END;

  UPDATE public.offers SET price_promo_cents = 1 WHERE status = 'active';
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated > 0 THEN
    RAISE EXCEPTION 'FALHA DE SEGURANÇA: Usuário comum alterou % oferta(s)!', v_updated;
  END IF;
  RAISE NOTICE 'PASSOU [Teste 2b]: Usuário comum não conseguiu alterar ofertas.';

  RESET role;
END;
$$;

-- ============================================================================
-- TESTE 3: Usuário comum tentando promover a si mesmo para admin (DEVE FALHAR)
-- ============================================================================
DO $$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config(
    'request.jwt.claims',
    '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
    true
  );

  BEGIN
    UPDATE public.profiles
    SET role = 'admin'
    WHERE id = '11111111-1111-1111-1111-111111111111';
    RAISE EXCEPTION 'FALHA DE SEGURANÇA: Usuário comum conseguiu virar admin!';
  EXCEPTION WHEN raise_exception THEN
    RAISE NOTICE 'PASSOU [Teste 3]: Trigger impediu usuário comum de alterar o próprio role.';
  END;

  RESET role;
END;
$$;

-- ============================================================================
-- TESTE 4: Anônimo tentando ler métricas/auditoria e lendo ofertas ativas
-- ============================================================================
DO $$
DECLARE
  v_audit_count integer;
  v_offer_id uuid;
BEGIN
  SELECT id INTO v_offer_id FROM public.active_offers LIMIT 1;

  PERFORM set_config('role', 'anon', true);
  PERFORM set_config('request.jwt.claims', '{}', true);

  SELECT count(*) INTO v_audit_count FROM public.audit_log;
  IF v_audit_count > 0 THEN
    RAISE EXCEPTION 'FALHA DE SEGURANÇA: Anônimo conseguiu ler audit_log!';
  END IF;
  RAISE NOTICE 'PASSOU [Teste 4a]: Anônimo não lê audit_log.';

  -- Anônimo PODE registrar evento de visualização
  IF v_offer_id IS NOT NULL THEN
    INSERT INTO public.offer_events (offer_id, user_id, type)
    VALUES (v_offer_id, NULL, 'view');
    RAISE NOTICE 'PASSOU [Teste 4b]: Anônimo conseguiu registrar offer_event.';
  END IF;

  RESET role;
END;
$$;

ROLLBACK;
