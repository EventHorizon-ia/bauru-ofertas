-- Script de teste manual da expiração automática e ativação de ofertas/cupons
-- Execute no SQL Editor do Supabase e observe os resultados no retorno JSON.

-- 1. Inserir uma oferta 'active' já vencida e uma 'scheduled' já no horário de início (dentro de uma transação de teste que faz rollback ou limpa depois)
BEGIN;

DO $$
DECLARE
  v_city uuid := (SELECT id FROM public.cities WHERE slug = 'bauru-sp' LIMIT 1);
  v_est uuid := (SELECT id FROM public.establishments LIMIT 1);
  v_prod uuid := (SELECT id FROM public.products LIMIT 1);
  v_expired_id uuid;
  v_scheduled_id uuid;
  v_result jsonb;
  v_status_expired text;
  v_status_scheduled text;
BEGIN
  -- Cria oferta vencida mas ainda marcada como 'active'
  INSERT INTO public.offers (
    city_id, establishment_id, product_id, price_old_cents, price_promo_cents,
    starts_at, ends_at, status, descricao
  ) VALUES (
    v_city, v_est, v_prod, 1000, 500,
    now() - interval '5 days', now() - interval '1 hour', 'active', 'TESTE EXPIRACAO'
  ) RETURNING id INTO v_expired_id;

  -- Cria oferta agendada cujo starts_at já passou
  INSERT INTO public.offers (
    city_id, establishment_id, product_id, price_old_cents, price_promo_cents,
    starts_at, ends_at, status, descricao
  ) VALUES (
    v_city, v_est, v_prod, 1000, 700,
    now() - interval '10 minutes', now() + interval '2 days', 'scheduled', 'TESTE ATIVACAO'
  ) RETURNING id INTO v_scheduled_id;

  -- Verifica que a view active_offers NÃO mostra a oferta vencida mesmo antes do cron rodar
  IF EXISTS (SELECT 1 FROM public.active_offers WHERE id = v_expired_id) THEN
    RAISE EXCEPTION 'FALHA: active_offers exibiu oferta vencida!';
  END IF;

  -- Executa a rotina manual
  v_result := public.sync_promotions_status();
  RAISE NOTICE 'Resultado sync_promotions_status(): %', v_result;

  SELECT status INTO v_status_expired FROM public.offers WHERE id = v_expired_id;
  SELECT status INTO v_status_scheduled FROM public.offers WHERE id = v_scheduled_id;

  IF v_status_expired <> 'expired' THEN
    RAISE EXCEPTION 'FALHA: oferta vencida deveria virar expired, mas ficou %', v_status_expired;
  END IF;

  IF v_status_scheduled <> 'active' THEN
    RAISE EXCEPTION 'FALHA: oferta agendada deveria virar active, mas ficou %', v_status_scheduled;
  END IF;

  RAISE NOTICE 'SUCESSO: View bloqueou oferta vencida e sync_promotions_status() atualizou os status corretamente!';
END;
$$;

ROLLBACK;

-- Para rodar a rotina em produção manualmente a qualquer momento:
-- SELECT public.sync_promotions_status();
