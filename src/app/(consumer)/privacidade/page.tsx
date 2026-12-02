import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { APP_CONFIG } from '@/config/app';

export default function PrivacidadePage() {
  return (
    <div className="space-y-4">
      <Link
        href="/perfil"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </Link>

      <article className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700 shadow-sm">
        <h1 className="text-xl font-extrabold text-slate-900">Política de Privacidade (LGPD)</h1>
        <p>
          O <strong>{APP_CONFIG.name}</strong> respeita a sua privacidade e segue a Lei Geral de
          Proteção de Dados (LGPD - Lei nº 13.709/2018), coletando apenas o mínimo necessário para
          o funcionamento do serviço.
        </p>
        <h2 className="font-bold text-slate-900">1. Quais dados coletamos</h2>
        <p>
          Você pode navegar e comparar preços sem criar conta. Quando opta por se cadastrar para
          salvar favoritos, coletamos apenas seu <strong>nome</strong> e <strong>e-mail</strong>.
        </p>
        <h2 className="font-bold text-slate-900">2. Como usamos esses dados</h2>
        <p>
          Seu nome e e-mail servem exclusivamente para autenticar sua conta e manter seus produtos,
          ofertas e mercados favoritos sincronizados. Não vendemos nem compartilhamos seus dados
          pessoais com terceiros.
        </p>
        <h2 className="font-bold text-slate-900">3. Seus direitos</h2>
        <p>
          Você pode solicitar a atualização ou exclusão da sua conta e dos seus dados a qualquer
          momento pelos canais de contato do aplicativo.
        </p>
      </article>
    </div>
  );
}
