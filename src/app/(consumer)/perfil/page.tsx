import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCityContext } from '@/lib/city';
import { AuthForm } from '@/components/auth/AuthForm';
import { FavoritesTabs } from '@/components/profile/FavoritesTabs';
import { ShieldCheck, LogOut, UserCircle2, MapPin, FileText } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { selectedCity } = await getCityContext();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  async function handleSignOut() {
    'use server';
    const serverSupabase = await createClient();
    await serverSupabase.auth.signOut();
    redirect('/perfil');
  }

  if (!user) {
    return (
      <div className="space-y-5 py-2">
        <div className="text-center">
          <h1 className="text-xl font-extrabold text-slate-900">Sua conta</h1>
          <p className="mt-1 text-sm text-slate-600">
            Entre para salvar suas ofertas, produtos e mercados favoritos.
          </p>
        </div>

        <AuthForm nextPath={params.next} />

        <div className="flex justify-center gap-4 text-xs font-semibold text-slate-500">
          <Link href="/privacidade" className="hover:underline">
            Política de Privacidade
          </Link>
          <Link href="/termos" className="hover:underline">
            Termos de Uso
          </Link>
        </div>
      </div>
    );
  }

  const [{ data: profile }, { data: favOffersRaw }, { data: favProdsRaw }, { data: favMarketsRaw }] =
    await Promise.all([
      supabase.from('profiles').select('nome, role').eq('id', user.id).single(),
      supabase.from('favorite_offers').select('offer_id').eq('user_id', user.id),
      supabase
        .from('favorite_products')
        .select('product:products(id, nome, tamanho)')
        .eq('user_id', user.id),
      supabase
        .from('favorite_establishments')
        .select('establishment:establishments(id, nome, slug, bairro)')
        .eq('user_id', user.id),
    ]);

  const offerIds = (favOffersRaw ?? []).map((f) => f.offer_id);
  const { data: activeFavOffers } =
    offerIds.length > 0
      ? await supabase
          .from('active_offers')
          .select('id, product_nome, price_promo_cents, establishment_nome')
          .in('id', offerIds)
      : { data: [] };

  const favProducts = (favProdsRaw ?? [])
    .map((r) => (Array.isArray(r.product) ? r.product[0] : r.product))
    .filter((p): p is { id: string; nome: string; tamanho: string | null } => Boolean(p));

  const favMarkets = (favMarketsRaw ?? [])
    .map((r) => (Array.isArray(r.establishment) ? r.establishment[0] : r.establishment))
    .filter(
      (m): m is { id: string; nome: string; slug: string; bairro: string | null } => Boolean(m)
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <UserCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900">
              {profile?.nome || 'Usuário'}
            </h1>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
        </div>

        <form action={handleSignOut}>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </form>
      </div>

      {profile?.role === 'admin' ? (
        <Link
          href="/admin"
          className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50 p-4 text-brand-900 transition hover:bg-brand-100"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-brand-700" />
            <div>
              <p className="text-sm font-extrabold">Painel Administrativo</p>
              <p className="text-xs text-brand-700">Gerenciar ofertas, mercados, produtos e cupons</p>
            </div>
          </div>
          <span className="text-xs font-extrabold">Abrir →</span>
        </Link>
      ) : null}

      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-sm">
        <span className="flex items-center gap-2 font-bold text-slate-700">
          <MapPin className="h-4 w-4 text-brand-600" />
          Cidade selecionada
        </span>
        <span className="font-semibold text-slate-600">
          {selectedCity ? `${selectedCity.nome} - ${selectedCity.uf}` : 'Bauru - SP'}
        </span>
      </div>

      <FavoritesTabs
        offers={(activeFavOffers ?? []) as { id: string; product_nome: string; price_promo_cents: number; establishment_nome: string }[]}
        products={favProducts}
        markets={favMarkets}
      />

      <div className="flex items-center justify-center gap-5 pt-2 text-xs font-semibold text-slate-500">
        <Link href="/privacidade" className="inline-flex items-center gap-1 hover:underline">
          <FileText className="h-3.5 w-3.5" />
          Política de Privacidade
        </Link>
        <Link href="/termos" className="inline-flex items-center gap-1 hover:underline">
          <FileText className="h-3.5 w-3.5" />
          Termos de Uso
        </Link>
      </div>
    </div>
  );
}
