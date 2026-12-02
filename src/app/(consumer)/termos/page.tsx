import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { APP_CONFIG } from '@/config/app';

export default function TermosPage() {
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
        <h1 className="text-xl font-extrabold text-slate-900">Termos de Uso</h1>
        <p>
          Bem-vindo ao <strong>{APP_CONFIG.name}</strong>. Ao utilizar o aplicativo, você concorda
          com as regras abaixo:
        </p>
        <h2 className="font-bold text-slate-900">1. Natureza informativa das ofertas</h2>
        <p>
          Divulgamos ofertas e cupons informados pelos estabelecimentos parceiros ou cadastrados pela
          nossa equipe. Os preços, estoques e regras podem mudar sem aviso prévio no ponto de
          venda. Sempre confirme o valor final no caixa do mercado.
        </p>
        <h2 className="font-bold text-slate-900">2. Cupons de desconto</h2>
        <p>
          Cada cupom possui validade, regras e limite de uso definidos pelo estabelecimento
          emissor.
        </p>
        <h2 className="font-bold text-slate-900">3. Uso adequado</h2>
        <p>
          É proibido tentar burlar mecanismos de segurança, sobrecarregar o sistema ou usar os dados
          de forma automatizada sem autorização.
        </p>
      </article>
    </div>
  );
}
