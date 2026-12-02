# Bauru Ofertas — MVP Fase 1

Aplicativo PWA mobile-first de ofertas, promoções, comparador de preços e cupons de supermercados parceiros de **Bauru - SP** (com arquitetura preparada para expansão multi-cidade e novas verticais).

---

## Stack Utilizada

- **Frontend e Rotas:** Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Backend, Banco, Auth, Storage e Agendamento:** Supabase (Postgres, Auth, Storage, RLS, `pg_cron`)
- **Busca tolerante a acento e erro de digitação:** Extensões `pg_trgm` + `unaccent` no Postgres
- **Validação:** Zod (cliente e servidor)
- **PWA:** `manifest.webmanifest` + Service Worker nativo (`public/sw.js`)
- **Hospedagem alvo:** Vercel + Supabase (planos gratuitos)

---

## Decisões Técnicas Registradas

1. **Preços em centavos (inteiros):** Todas as colunas de preço usam `integer` em centavos para evitar erros de arredondamento e facilitar o cálculo automático de `discount_percent` no Postgres.
2. **Busca nativa no Postgres (`pg_trgm` + `unaccent`):** Evita serviços pagos de busca externos no MVP, mantendo busca rápida e tolerante a erros diretamente no banco gratuito do Supabase.
3. **Expiração em dupla camada:**
   - Views `active_offers` e `active_coupons` garantem que nenhuma oferta vencida apareça ao público em tempo real.
   - Rotina `sync_promotions_status()` agendada diariamente via `pg_cron` (`0 6 * * *` UTC = `03:00` horário de Brasília) atualiza status (`scheduled` → `active` e `active` → `expired`) sem apagar histórico.
4. **Compressão de imagens no navegador:** `src/lib/image-compress.ts` redimensiona para no máximo `1200px` de largura e converte para `WebP` antes do upload, economizando banda 4G e espaço no Supabase Storage.
5. **Segurança em camadas:** RLS habilitada em todas as 19 tabelas, função `is_admin()` `SECURITY DEFINER`, trigger impedindo alteração de `role` por usuários comuns, `src/middleware.ts` protegendo `/admin` e checagem extra em `requireAdmin()` nas Server Actions.
6. **Identidade configurável:** Nome do app, cidade padrão e limites ficam centralizados em `src/config/app.ts`.

---

## Estrutura de Pastas

```text
app/
├── public/                     # Manifest PWA, Service Worker e ícones
├── supabase/
│   ├── migrations/             # 0001 a 0005 (schema, RLS, views e pg_cron)
│   ├── seed.sql                # Bauru-SP, 12 categorias, 4 mercados, 30 produtos, 40 ofertas, 6 cupons
│   └── tests/                  # test_rls.sql e test_expiration.sql
└── src/
    ├── app/
    │   ├── (consumer)/         # Telas públicas: Início, Ofertas, Pesquisar, Mercados, Cupons, Perfil
    │   ├── admin/              # Painel administrativo protegido
    │   └── api/                # Endpoints de eventos e favoritos
    ├── components/             # Cards, comparador, layout, formulários admin
    ├── config/app.ts           # Configurações globais do app
    ├── lib/                    # Supabase clients, formatters, validators Zod, compressão WebP
    └── types/database.ts       # Tipagem TypeScript
```

---

## Como Rodar Localmente

1. **Banco de Dados (Supabase):**
   - Crie um projeto no [supabase.com](https://supabase.com) na região **São Paulo**.
   - Em **Database > Extensions**, ative `pg_cron`.
   - No **SQL Editor**, execute na ordem:
     1. `supabase/migrations/0001_extensions_and_core.sql`
     2. `supabase/migrations/0002_catalog_and_promotions.sql`
     3. `supabase/migrations/0003_user_metrics_audit.sql`
     4. `supabase/migrations/0004_rls_policies.sql`
     5. `supabase/migrations/0005_views_and_cron.sql`
     6. `supabase/seed.sql`

2. **Variáveis de Ambiente:**
   - Copie `.env.example` para `.env.local` e preencha com as chaves em **Project Settings > API** no Supabase:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=...
     NEXT_PUBLIC_SUPABASE_ANON_KEY=...
     SUPABASE_SERVICE_ROLE_KEY=...
     NEXT_PUBLIC_APP_URL=http://localhost:3000
     ```

3. **Iniciar o Next.js:**
   ```bash
   npm install
   npm run dev
   ```
   Acesse `http://localhost:3000`.

4. **Promover seu usuário a Administrador:**
   - Crie uma conta em `/perfil` e depois rode no **SQL Editor** do Supabase:
     ```sql
     UPDATE public.profiles
     SET role = 'admin'
     WHERE id = (SELECT id FROM auth.users WHERE email = 'seu@email.com');
     ```

---

## Testes de Segurança e Expiração

No **SQL Editor** do Supabase, execute:
- `supabase/tests/test_rls.sql` — valida que anônimos e usuários comuns não conseguem alterar ofertas, mercados ou promover o próprio `role`.
- `supabase/tests/test_expiration.sql` — valida que ofertas vencidas somem da view `active_offers` imediatamente e que `sync_promotions_status()` atualiza os status corretamente.

---

## Guia de Deploy (Vercel + Supabase)

### Checklist de Variáveis de Ambiente na Vercel
Configure exatamente estas variáveis em **Project Settings > Environment Variables** na Vercel:
- [ ] `NEXT_PUBLIC_SUPABASE_URL` — URL do seu projeto Supabase
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Chave `anon public` do Supabase
- [ ] `SUPABASE_SERVICE_ROLE_KEY` — Chave `service_role` (marcar apenas para servidor; nunca exposta no cliente)
- [ ] `NEXT_PUBLIC_APP_URL` — URL final do app na Vercel (ex.: `https://bauru-ofertas.vercel.app`)

### Passo a passo do Deploy
1. Suba esta pasta `app/` para um repositório privado no **GitHub**.
2. Acesse [vercel.com](https://vercel.com), clique em **Add New > Project** e importe o repositório.
3. Adicione as 4 variáveis de ambiente da checklist acima e clique em **Deploy**.
4. Após o deploy gerar sua URL (ex.: `https://bauru-ofertas.vercel.app`), volte ao painel do **Supabase**:
   - Vá em **Authentication > URL Configuration**.
   - Em **Site URL**, coloque `https://bauru-ofertas.vercel.app`.
   - Em **Redirect URLs**, adicione `https://bauru-ofertas.vercel.app/auth/callback`.
5. (Opcional, para login com Google): configure o provedor Google em **Authentication > Providers > Google** no Supabase com suas credenciais do Google Cloud.
