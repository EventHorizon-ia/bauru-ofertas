-- Seed realista para Bauru - SP
-- Contém: 1 cidade, 12 categorias, 4 mercados fictícios, 18 marcas, 30 produtos, 40 ofertas e 6 cupons.

-- 1. Cidade
INSERT INTO public.cities (nome, uf, slug, ativa)
VALUES ('Bauru', 'SP', 'bauru-sp', true)
ON CONFLICT (slug) DO NOTHING;

-- 2. Categorias (12 categorias obrigatórias)
INSERT INTO public.categories (nome, slug, icone, vertical)
VALUES
  ('Carnes', 'carnes', 'beef', 'market'),
  ('Bebidas', 'bebidas', 'cup-soda', 'market'),
  ('Mercearia', 'mercearia', 'shopping-basket', 'market'),
  ('Hortifruti', 'hortifruti', 'apple', 'market'),
  ('Laticínios', 'laticinios', 'milk', 'market'),
  ('Padaria', 'padaria', 'croissant', 'market'),
  ('Higiene', 'higiene', 'sparkles', 'market'),
  ('Limpeza', 'limpeza', 'spray-can', 'market'),
  ('Congelados', 'congelados', 'snowflake', 'market'),
  ('Bebês', 'bebes', 'baby', 'market'),
  ('Pet', 'pet', 'paw-print', 'market'),
  ('Outros', 'outros', 'package', 'market')
ON CONFLICT (slug) DO NOTHING;

-- 3. Mercados fictícios em Bauru - SP
WITH city AS (SELECT id FROM public.cities WHERE slug = 'bauru-sp' LIMIT 1)
INSERT INTO public.establishments (
  city_id, type, nome, slug, logo_url, descricao, endereco, bairro, lat, lng,
  telefone, whatsapp, instagram, site, opening_hours, status, is_partner, partner_plan
)
SELECT
  city.id, 'supermarket', v.nome, v.slug, v.logo_url, v.descricao, v.endereco, v.bairro,
  v.lat, v.lng, v.telefone, v.whatsapp, v.instagram, v.site, v.opening_hours::jsonb,
  'active', true, v.partner_plan
FROM city, (VALUES
  (
    'Supermercado Estoril',
    'supermercado-estoril',
    'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=400&q=80',
    'Tradição no Jardim Estoril com açougue selecionado, padaria artesanal e ofertas semanais.',
    'Av. Getúlio Vargas, 12-40',
    'Jardim Estoril',
    -22.3338, -49.0542,
    '(14) 3201-1010', '5514991011010', '@superestorilbauru', 'https://exemplo-estoril.com.br',
    '{"seg_sab":"07:30 - 21:30","dom":"08:00 - 14:00"}',
    'premium'
  ),
  (
    'Mercado Vila Falcão',
    'mercado-vila-falcao',
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
    'Economia perto de você na Vila Falcão. Hortifruti fresco todos os dias.',
    'Rua Bernardino de Campos, 8-55',
    'Vila Falcão',
    -22.3175, -49.0821,
    '(14) 3202-2020', '5514992022020', '@mercadovilafalcao', NULL,
    '{"seg_sab":"07:00 - 20:30","dom":"08:00 - 13:00"}',
    'basic'
  ),
  (
    'Atacadão Nações',
    'atacadao-nacoes',
    'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=400&q=80',
    'Preços de atacado e varejo na Av. Nações Unidas para encher o carrinho gastando menos.',
    'Av. Nações Unidas, 25-10',
    'Centro',
    -22.3219, -49.0695,
    '(14) 3203-3030', '5514993033030', '@atacadaonacoes', 'https://exemplo-nacoes.com.br',
    '{"seg_sab":"07:00 - 22:00","dom":"08:00 - 18:00"}',
    'premium'
  ),
  (
    'Empório Mary Dota',
    'emporio-mary-dota',
    'https://images.unsplash.com/photo-1534723452862-4c874018d66d?auto=format&fit=crop&w=400&q=80',
    'Supermercado completo no Mary Dota com promoções relâmpago de fim de semana.',
    'Av. Marcos de Paula Raphael, 15-20',
    'Mary Dota',
    -22.2932, -49.0268,
    '(14) 3204-4040', '5514994044040', '@emporiomarydota', NULL,
    '{"seg_sab":"08:00 - 21:00","dom":"08:00 - 13:00"}',
    'free'
  )
) AS v(nome, slug, logo_url, descricao, endereco, bairro, lat, lng, telefone, whatsapp, instagram, site, opening_hours, partner_plan)
ON CONFLICT (slug) DO NOTHING;

-- 4. Marcas
INSERT INTO public.brands (nome)
VALUES
  ('Tio João'), ('Camil'), ('Sadia'), ('Perdigão'), ('Friboi'),
  ('Coca-Cola'), ('Brahma'), ('Guaraná Antarctica'), ('Pilão'),
  ('Italac'), ('Nestlé'), ('Ypê'), ('Omo'), ('Colgate'),
  ('Pampers'), ('Pedigree'), ('Bauducco'), ('Seara')
ON CONFLICT (nome) DO NOTHING;

-- 5. Produtos (30 produtos realistas)
DO $$
DECLARE
  cat_carnes uuid := (SELECT id FROM public.categories WHERE slug = 'carnes');
  cat_bebidas uuid := (SELECT id FROM public.categories WHERE slug = 'bebidas');
  cat_mercearia uuid := (SELECT id FROM public.categories WHERE slug = 'mercearia');
  cat_horti uuid := (SELECT id FROM public.categories WHERE slug = 'hortifruti');
  cat_laticinios uuid := (SELECT id FROM public.categories WHERE slug = 'laticinios');
  cat_padaria uuid := (SELECT id FROM public.categories WHERE slug = 'padaria');
  cat_higiene uuid := (SELECT id FROM public.categories WHERE slug = 'higiene');
  cat_limpeza uuid := (SELECT id FROM public.categories WHERE slug = 'limpeza');
  cat_congelados uuid := (SELECT id FROM public.categories WHERE slug = 'congelados');
  cat_bebes uuid := (SELECT id FROM public.categories WHERE slug = 'bebes');
  cat_pet uuid := (SELECT id FROM public.categories WHERE slug = 'pet');
  cat_outros uuid := (SELECT id FROM public.categories WHERE slug = 'outros');

  b_tio_joao uuid := (SELECT id FROM public.brands WHERE nome = 'Tio João');
  b_camil uuid := (SELECT id FROM public.brands WHERE nome = 'Camil');
  b_sadia uuid := (SELECT id FROM public.brands WHERE nome = 'Sadia');
  b_perdigao uuid := (SELECT id FROM public.brands WHERE nome = 'Perdigão');
  b_friboi uuid := (SELECT id FROM public.brands WHERE nome = 'Friboi');
  b_coca uuid := (SELECT id FROM public.brands WHERE nome = 'Coca-Cola');
  b_brahma uuid := (SELECT id FROM public.brands WHERE nome = 'Brahma');
  b_guarana uuid := (SELECT id FROM public.brands WHERE nome = 'Guaraná Antarctica');
  b_pilao uuid := (SELECT id FROM public.brands WHERE nome = 'Pilão');
  b_italac uuid := (SELECT id FROM public.brands WHERE nome = 'Italac');
  b_nestle uuid := (SELECT id FROM public.brands WHERE nome = 'Nestlé');
  b_ype uuid := (SELECT id FROM public.brands WHERE nome = 'Ypê');
  b_omo uuid := (SELECT id FROM public.brands WHERE nome = 'Omo');
  b_colgate uuid := (SELECT id FROM public.brands WHERE nome = 'Colgate');
  b_pampers uuid := (SELECT id FROM public.brands WHERE nome = 'Pampers');
  b_pedigree uuid := (SELECT id FROM public.brands WHERE nome = 'Pedigree');
  b_bauducco uuid := (SELECT id FROM public.brands WHERE nome = 'Bauducco');
  b_seara uuid := (SELECT id FROM public.brands WHERE nome = 'Seara');
BEGIN
  IF (SELECT count(*) FROM public.products) = 0 THEN
    INSERT INTO public.products (nome, brand_id, category_id, tamanho, foto_url) VALUES
      ('Arroz Branco Tipo 1', b_tio_joao, cat_mercearia, '5 kg', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80'),
      ('Feijão Carioca Tipo 1', b_camil, cat_mercearia, '1 kg', 'https://images.unsplash.com/photo-1551462147-ff29053bfc14?auto=format&fit=crop&w=600&q=80'),
      ('Café Torrado e Moído Tradicional', b_pilao, cat_mercearia, '500 g', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80'),
      ('Óleo de Soja Refinado', b_camil, cat_mercearia, '900 ml', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80'),
      ('Açúcar Refinado Especial', b_camil, cat_mercearia, '1 kg', 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?auto=format&fit=crop&w=600&q=80'),
      ('Macarrão Espaguete Sêmola', b_bauducco, cat_mercearia, '500 g', 'https://images.unsplash.com/photo-1551462147-37885acc36f1?auto=format&fit=crop&w=600&q=80'),
      ('Contra Filé Bovino Resfriado', b_friboi, cat_carnes, '1 kg', 'https://images.unsplash.com/photo-1603048297172-c92544798d5a?auto=format&fit=crop&w=600&q=80'),
      ('Filé de Peito de Frango', b_sadia, cat_carnes, '1 kg', 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=600&q=80'),
      ('Linguiça Toscana para Churrasco', b_perdigao, cat_carnes, '800 g', 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=600&q=80'),
      ('Alcatra Bovina Peça', b_friboi, cat_carnes, '1 kg', 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?auto=format&fit=crop&w=600&q=80'),
      ('Refrigerante Cola Pet', b_coca, cat_bebidas, '2 L', 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&q=80'),
      ('Cerveja Duplo Malte Lata', b_brahma, cat_bebidas, '350 ml', 'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=600&q=80'),
      ('Guaraná Pet', b_guarana, cat_bebidas, '2 L', 'https://images.unsplash.com/photo-1581006852262-e4307cf6283a?auto=format&fit=crop&w=600&q=80'),
      ('Leite Integral UHT', b_italac, cat_laticinios, '1 L', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=600&q=80'),
      ('Leite Condensado Integral', b_nestle, cat_laticinios, '395 g', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80'),
      ('Mussarela Fatiada', b_sadia, cat_laticinios, '200 g', 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?auto=format&fit=crop&w=600&q=80'),
      ('Banana Nanica Selecionada', NULL, cat_horti, '1 kg', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80'),
      ('Tomate Italiano Maduro', NULL, cat_horti, '1 kg', 'https://images.unsplash.com/photo-1546470427-e26264be0b0d?auto=format&fit=crop&w=600&q=80'),
      ('Batata Inglesa Lavada', NULL, cat_horti, '1 kg', 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80'),
      ('Pão de Forma Tradicional', b_bauducco, cat_padaria, '400 g', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80'),
      ('Biscoito Recheado Chocolate', b_nestle, cat_padaria, '140 g', 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=600&q=80'),
      ('Sabão em Pó Lavagem Perfeita', b_omo, cat_limpeza, '1,6 kg', 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=600&q=80'),
      ('Detergente Líquido Neutro', b_ype, cat_limpeza, '500 ml', 'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=600&q=80'),
      ('Água Sanitária Tradicional', b_ype, cat_limpeza, '2 L', 'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&w=600&q=80'),
      ('Creme Dental Total 12', b_colgate, cat_higiene, '90 g', 'https://images.unsplash.com/photo-1559591937-abc567477519?auto=format&fit=crop&w=600&q=80'),
      ('Lasanha Bolonhesa Congelada', b_seara, cat_congelados, '600 g', 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=600&q=80'),
      ('Pizza Mussarela Congelada', b_sadia, cat_congelados, '460 g', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80'),
      ('Fralda Confort Sec G', b_pampers, cat_bebes, '34 un', 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=600&q=80'),
      ('Ração Cães Adultos Carne', b_pedigree, cat_pet, '10,1 kg', 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80'),
      ('Carvão Vegetal para Churrasco', NULL, cat_outros, '4 kg', 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80');
  END IF;
END;
$$;

-- 6. Ofertas (40 ofertas realistas, incluindo comparação do mesmo produto entre mercados)
DO $$
DECLARE
  c_bauru uuid := (SELECT id FROM public.cities WHERE slug = 'bauru-sp');
  e_estoril uuid := (SELECT id FROM public.establishments WHERE slug = 'supermercado-estoril');
  e_falcao uuid := (SELECT id FROM public.establishments WHERE slug = 'mercado-vila-falcao');
  e_nacoes uuid := (SELECT id FROM public.establishments WHERE slug = 'atacadao-nacoes');
  e_mary uuid := (SELECT id FROM public.establishments WHERE slug = 'emporio-mary-dota');

  p_arroz uuid := (SELECT id FROM public.products WHERE nome = 'Arroz Branco Tipo 1' LIMIT 1);
  p_feijao uuid := (SELECT id FROM public.products WHERE nome = 'Feijão Carioca Tipo 1' LIMIT 1);
  p_cafe uuid := (SELECT id FROM public.products WHERE nome = 'Café Torrado e Moído Tradicional' LIMIT 1);
  p_oleo uuid := (SELECT id FROM public.products WHERE nome = 'Óleo de Soja Refinado' LIMIT 1);
  p_acucar uuid := (SELECT id FROM public.products WHERE nome = 'Açúcar Refinado Especial' LIMIT 1);
  p_macarrao uuid := (SELECT id FROM public.products WHERE nome = 'Macarrão Espaguete Sêmola' LIMIT 1);
  p_contra uuid := (SELECT id FROM public.products WHERE nome = 'Contra Filé Bovino Resfriado' LIMIT 1);
  p_frango uuid := (SELECT id FROM public.products WHERE nome = 'Filé de Peito de Frango' LIMIT 1);
  p_linguica uuid := (SELECT id FROM public.products WHERE nome = 'Linguiça Toscana para Churrasco' LIMIT 1);
  p_alcatra uuid := (SELECT id FROM public.products WHERE nome = 'Alcatra Bovina Peça' LIMIT 1);
  p_coca uuid := (SELECT id FROM public.products WHERE nome = 'Refrigerante Cola Pet' LIMIT 1);
  p_brahma uuid := (SELECT id FROM public.products WHERE nome = 'Cerveja Duplo Malte Lata' LIMIT 1);
  p_guarana uuid := (SELECT id FROM public.products WHERE nome = 'Guaraná Pet' LIMIT 1);
  p_leite uuid := (SELECT id FROM public.products WHERE nome = 'Leite Integral UHT' LIMIT 1);
  p_condensado uuid := (SELECT id FROM public.products WHERE nome = 'Leite Condensado Integral' LIMIT 1);
  p_mussarela uuid := (SELECT id FROM public.products WHERE nome = 'Mussarela Fatiada' LIMIT 1);
  p_banana uuid := (SELECT id FROM public.products WHERE nome = 'Banana Nanica Selecionada' LIMIT 1);
  p_tomate uuid := (SELECT id FROM public.products WHERE nome = 'Tomate Italiano Maduro' LIMIT 1);
  p_batata uuid := (SELECT id FROM public.products WHERE nome = 'Batata Inglesa Lavada' LIMIT 1);
  p_pao uuid := (SELECT id FROM public.products WHERE nome = 'Pão de Forma Tradicional' LIMIT 1);
  p_biscoito uuid := (SELECT id FROM public.products WHERE nome = 'Biscoito Recheado Chocolate' LIMIT 1);
  p_omo uuid := (SELECT id FROM public.products WHERE nome = 'Sabão em Pó Lavagem Perfeita' LIMIT 1);
  p_detergente uuid := (SELECT id FROM public.products WHERE nome = 'Detergente Líquido Neutro' LIMIT 1);
  p_sanitaria uuid := (SELECT id FROM public.products WHERE nome = 'Água Sanitária Tradicional' LIMIT 1);
  p_colgate uuid := (SELECT id FROM public.products WHERE nome = 'Creme Dental Total 12' LIMIT 1);
  p_lasanha uuid := (SELECT id FROM public.products WHERE nome = 'Lasanha Bolonhesa Congelada' LIMIT 1);
  p_pizza uuid := (SELECT id FROM public.products WHERE nome = 'Pizza Mussarela Congelada' LIMIT 1);
  p_fralda uuid := (SELECT id FROM public.products WHERE nome = 'Fralda Confort Sec G' LIMIT 1);
  p_racao uuid := (SELECT id FROM public.products WHERE nome = 'Ração Cães Adultos Carne' LIMIT 1);
  p_carvao uuid := (SELECT id FROM public.products WHERE nome = 'Carvão Vegetal para Churrasco' LIMIT 1);
BEGIN
  IF (SELECT count(*) FROM public.offers) = 0 THEN
    INSERT INTO public.offers (
      city_id, establishment_id, product_id, price_old_cents, price_promo_cents,
      starts_at, ends_at, status, is_featured, is_sponsored, sponsor_priority, descricao
    ) VALUES
      -- Arroz em 3 mercados (comparador!)
      (c_bauru, e_nacoes, p_arroz, 3290, 2490, now() - interval '1 day', now() + interval '4 days', 'active', true, true, 10, 'Oferta imbatível de Arroz Tio João 5 kg no Atacadão Nações.'),
      (c_bauru, e_estoril, p_arroz, 3190, 2690, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, 'Válido enquanto durarem os estoques.'),
      (c_bauru, e_falcao, p_arroz, 3090, 2750, now() - interval '1 day', now() + interval '3 days', 'active', false, false, 0, 'Limite de 4 pacotes por CPF.'),

      -- Leite em 3 mercados (comparador!)
      (c_bauru, e_falcao, p_leite, 599, 429, now() - interval '1 day', now() + interval '2 days', 'active', true, false, 0, 'Leite Integral Italac caixa 1L.'),
      (c_bauru, e_nacoes, p_leite, 589, 449, now() - interval '1 day', now() + interval '6 days', 'active', false, true, 5, 'Caixa fechada ou unidade.'),
      (c_bauru, e_mary, p_leite, 620, 479, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),

      -- Café em 2 mercados (comparador!)
      (c_bauru, e_estoril, p_cafe, 2190, 1590, now() - interval '2 days', now() + interval '3 days', 'active', true, true, 9, 'Café Pilão 500g tradicional ou extra forte.'),
      (c_bauru, e_mary, p_cafe, 2090, 1690, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, NULL),

      -- Contra Filé em 2 mercados (comparador!)
      (c_bauru, e_estoril, p_contra, 5290, 3990, now() - interval '1 day', now() + interval '2 days', 'active', true, false, 0, 'Peça ou bifes cortados na hora no açougue.'),
      (c_bauru, e_nacoes, p_contra, 4990, 4190, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),

      -- Coca-Cola em 3 mercados (comparador!)
      (c_bauru, e_mary, p_coca, 1149, 849, now() - interval '1 day', now() + interval '10 hours', 'active', true, false, 0, 'Oferta relâmpago só hoje!'),
      (c_bauru, e_nacoes, p_coca, 1099, 899, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, NULL),
      (c_bauru, e_estoril, p_coca, 1199, 949, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),

      -- Demais ofertas ativas variadas
      (c_bauru, e_falcao, p_feijao, 990, 699, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, 'Feijão novo safra selecionada.'),
      (c_bauru, e_nacoes, p_oleo, 849, 599, now() - interval '1 day', now() + interval '6 days', 'active', false, false, 0, NULL),
      (c_bauru, e_mary, p_acucar, 549, 399, now() - interval '1 day', now() + interval '3 days', 'active', false, false, 0, NULL),
      (c_bauru, e_falcao, p_macarrao, 499, 349, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, NULL),
      (c_bauru, e_estoril, p_frango, 2390, 1790, now() - interval '1 day', now() + interval '3 days', 'active', true, false, 0, 'Bandeja congelada IQF 1 kg.'),
      (c_bauru, e_nacoes, p_linguica, 2290, 1690, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, 'Ideal para churrasco de fim de semana.'),
      (c_bauru, e_estoril, p_alcatra, 4990, 3890, now() - interval '1 day', now() + interval '2 days', 'active', false, true, 7, 'Carne fresca selecionada.'),
      (c_bauru, e_nacoes, p_brahma, 449, 329, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, 'Pack ou unidade gelada.'),
      (c_bauru, e_falcao, p_guarana, 949, 699, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),
      (c_bauru, e_estoril, p_condensado, 799, 599, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, NULL),
      (c_bauru, e_mary, p_mussarela, 1190, 890, now() - interval '1 day', now() + interval '3 days', 'active', false, false, 0, NULL),
      (c_bauru, e_falcao, p_banana, 699, 449, now() - interval '1 day', now() + interval '8 hours', 'active', false, false, 0, 'Quarta e quinta do hortifruti.'),
      (c_bauru, e_falcao, p_tomate, 899, 599, now() - interval '1 day', now() + interval '12 hours', 'active', false, false, 0, 'Tomate selecionado.'),
      (c_bauru, e_mary, p_batata, 749, 499, now() - interval '1 day', now() + interval '2 days', 'active', false, false, 0, NULL),
      (c_bauru, e_estoril, p_pao, 899, 649, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),
      (c_bauru, e_mary, p_biscoito, 399, 249, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, NULL),
      (c_bauru, e_nacoes, p_omo, 2690, 1890, now() - interval '1 day', now() + interval '7 days', 'active', true, true, 8, 'Embalagem econômica 1,6 kg.'),
      (c_bauru, e_falcao, p_detergente, 299, 199, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),
      (c_bauru, e_nacoes, p_sanitaria, 699, 499, now() - interval '1 day', now() + interval '6 days', 'active', false, false, 0, NULL),
      (c_bauru, e_estoril, p_colgate, 749, 499, now() - interval '1 day', now() + interval '5 days', 'active', false, false, 0, NULL),
      (c_bauru, e_mary, p_lasanha, 1690, 1190, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),
      (c_bauru, e_estoril, p_pizza, 1890, 1290, now() - interval '1 day', now() + interval '3 days', 'active', false, false, 0, NULL),
      (c_bauru, e_nacoes, p_fralda, 5490, 3990, now() - interval '1 day', now() + interval '7 days', 'active', false, false, 0, 'Pacote jumbinho Pampers.'),
      (c_bauru, e_nacoes, p_racao, 14990, 10990, now() - interval '1 day', now() + interval '6 days', 'active', false, false, 0, 'Saco 10,1 kg sabor carne e vegetais.'),
      (c_bauru, e_mary, p_carvao, 1990, 1490, now() - interval '1 day', now() + interval '4 days', 'active', false, false, 0, NULL),

      -- 2 ofertas agendadas (para testar rotina de ativação e painel admin)
      (c_bauru, e_estoril, p_arroz, 3190, 2390, now() + interval '2 days', now() + interval '9 days', 'scheduled', false, false, 0, 'Oferta agendada para a próxima semana.'),
      -- 1 oferta expirada (para testar histórico no painel admin)
      (c_bauru, e_falcao, p_cafe, 2190, 1490, now() - interval '10 days', now() - interval '2 days', 'expired', false, false, 0, 'Oferta encerrada da semana passada.');
  END IF;
END;
$$;

-- 7. Cupons (6 cupons realistas)
DO $$
DECLARE
  c_bauru uuid := (SELECT id FROM public.cities WHERE slug = 'bauru-sp');
  e_estoril uuid := (SELECT id FROM public.establishments WHERE slug = 'supermercado-estoril');
  e_falcao uuid := (SELECT id FROM public.establishments WHERE slug = 'mercado-vila-falcao');
  e_nacoes uuid := (SELECT id FROM public.establishments WHERE slug = 'atacadao-nacoes');
  e_mary uuid := (SELECT id FROM public.establishments WHERE slug = 'emporio-mary-dota');
BEGIN
  IF (SELECT count(*) FROM public.coupons) = 0 THEN
    INSERT INTO public.coupons (
      city_id, establishment_id, code, discount_type, discount_value,
      descricao, regras, starts_at, ends_at, usage_limit, usage_count, status, is_sponsored
    ) VALUES
      (
        c_bauru, e_estoril, 'ESTORIL10', 'percent', 10,
        '10% de desconto na padaria e rotisseria',
        'Válido para compras acima de R$ 40,00 no setor de padaria. Apresentar no caixa.',
        now() - interval '1 day', now() + interval '15 days', 200, 12, 'active', true
      ),
      (
        c_bauru, e_nacoes, 'NACOES20', 'fixed', 2000,
        'R$ 20,00 OFF em compras acima de R$ 200',
        'Não cumulativo com bebidas alcoólicas. 1 uso por CPF.',
        now() - interval '1 day', now() + interval '10 days', 500, 45, 'active', true
      ),
      (
        c_bauru, e_falcao, 'HORTI15', 'percent', 15,
        '15% OFF no setor de Hortifruti',
        'Válido às quartas e quintas-feiras apresentando este cupom.',
        now() - interval '1 day', now() + interval '7 days', 150, 8, 'active', false
      ),
      (
        c_bauru, e_mary, 'MARY10', 'fixed', 1000,
        'R$ 10,00 de desconto na primeira compra no app',
        'Compras a partir de R$ 80,00.',
        now() - interval '1 day', now() + interval '20 days', 100, 3, 'active', false
      ),
      (
        c_bauru, e_estoril, 'CHURRAS5', 'percent', 5,
        '5% OFF no açougue para churrasco de fim de semana',
        'Válido sexta, sábado e domingo.',
        now() - interval '1 day', now() + interval '12 days', NULL, 19, 'active', false
      ),
      (
        c_bauru, e_nacoes, 'ENTREGAGRATIS', 'other', NULL,
        'Entrega grátis em Bauru nas compras acima de R$ 150',
        'Válido para pedidos feitos pelo WhatsApp informando o código.',
        now() - interval '1 day', now() + interval '30 days', 300, 27, 'active', false
      );
  END IF;
END;
$$;
