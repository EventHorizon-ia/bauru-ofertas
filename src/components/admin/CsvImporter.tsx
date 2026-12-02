'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Download, FileSpreadsheet, Upload, XCircle } from 'lucide-react';
import { formatCents, parseCurrencyToCents } from '@/lib/formatters';
import { importOffersCsvAction } from '@/app/admin/actions';

interface MarketRef {
  id: string;
  city_id: string;
  slug: string;
  nome: string;
}

interface ProductRef {
  id: string;
  nome: string;
  search_text: string;
}

interface ParsedRow {
  line: number;
  rawProduct: string;
  rawMarket: string;
  valid: boolean;
  errors: string[];
  payload?: {
    city_id: string;
    establishment_id: string;
    product_id: string;
    price_old_cents: number | null;
    price_promo_cents: number;
    starts_at: string;
    ends_at: string;
    status: 'draft' | 'scheduled' | 'active';
    is_featured: boolean;
    is_sponsored: boolean;
    descricao: string | null;
  };
}

export function CsvImporter({
  markets,
  products,
}: {
  markets: MarketRef[];
  products: ProductRef[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const downloadTemplate = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const sampleSlug = markets[0]?.slug ?? 'supermercado-estoril';
    const sampleProd = products[0]?.nome ?? 'Arroz Branco Tipo 1';

    const csv = [
      'mercado_slug;produto_nome;preco_antigo;preco_promo;inicio;fim;status;destaque;patrocinada;descricao',
      `${sampleSlug};${sampleProd};32,90;24,90;${today}T08:00;${nextWeek}T22:00;active;nao;nao;Oferta importada via CSV`,
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo-ofertas.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResultMsg(null);

    const text = await file.text();
    const lines = text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      setRows([]);
      setResultMsg('O arquivo precisa ter cabeçalho e ao menos 1 linha de dados.');
      return;
    }

    const sep = lines[0].includes(';') ? ';' : ',';
    const parsed: ParsedRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(sep).map((c) => c.trim());
      const [
        mercadoSlug = '',
        produtoNome = '',
        precoAntigo = '',
        precoPromo = '',
        inicio = '',
        fim = '',
        statusRaw = 'draft',
        destaqueRaw = 'nao',
        patrocinadaRaw = 'nao',
        descricao = '',
      ] = cols;

      const errors: string[] = [];

      const market = markets.find(
        (m) => m.slug.toLowerCase() === mercadoSlug.toLowerCase()
      );
      if (!market) errors.push(`Mercado "${mercadoSlug}" não encontrado`);

      const product = products.find(
        (p) =>
          p.nome.toLowerCase() === produtoNome.toLowerCase() ||
          p.search_text === produtoNome.toLowerCase()
      );
      if (!product) errors.push(`Produto "${produtoNome}" não encontrado`);

      const promoCents = parseCurrencyToCents(precoPromo);
      if (!promoCents || promoCents <= 0) errors.push('Preço promocional inválido');

      const oldCents = precoAntigo ? parseCurrencyToCents(precoAntigo) : null;
      if (oldCents !== null && promoCents && oldCents < promoCents) {
        errors.push('Preço antigo menor que o promocional');
      }

      const startDate = new Date(inicio);
      const endDate = new Date(fim);
      if (Number.isNaN(startDate.getTime())) errors.push('Data início inválida');
      if (Number.isNaN(endDate.getTime())) errors.push('Data fim inválida');
      if (
        !Number.isNaN(startDate.getTime()) &&
        !Number.isNaN(endDate.getTime()) &&
        endDate <= startDate
      ) {
        errors.push('Data fim deve ser maior que início');
      }

      const status = (['draft', 'scheduled', 'active'].includes(statusRaw)
        ? statusRaw
        : 'draft') as 'draft' | 'scheduled' | 'active';

      const isFeatured = ['sim', 'true', '1', 's'].includes(destaqueRaw.toLowerCase());
      const isSponsored = ['sim', 'true', '1', 's'].includes(patrocinadaRaw.toLowerCase());

      parsed.push({
        line: i + 1,
        rawProduct: produtoNome,
        rawMarket: mercadoSlug,
        valid: errors.length === 0,
        errors,
        payload:
          errors.length === 0 && market && product && promoCents
            ? {
                city_id: market.city_id,
                establishment_id: market.id,
                product_id: product.id,
                price_old_cents: oldCents,
                price_promo_cents: promoCents,
                starts_at: startDate.toISOString(),
                ends_at: endDate.toISOString(),
                status,
                is_featured: isFeatured,
                is_sponsored: isSponsored,
                descricao: descricao || null,
              }
            : undefined,
      });
    }

    setRows(parsed);
    e.target.value = '';
  };

  const validRows = rows.filter((r) => r.valid && r.payload);

  const handleConfirmImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    setResultMsg(null);

    const res = await importOffersCsvAction(validRows.map((r) => r.payload!));
    setImporting(false);

    if (res.error) {
      setResultMsg(res.error);
      return;
    }

    setResultMsg(`${res.count} oferta(s) importada(s) com sucesso!`);
    setRows([]);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Importar Ofertas via CSV</h1>
          <p className="text-xs text-slate-500">
            Baixe o modelo, preencha no Excel/Google Sheets e confira a validação antes de salvar.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Baixar modelo CSV
        </button>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center transition hover:border-brand-500">
        <FileSpreadsheet className="h-9 w-9 text-brand-600" />
        <span className="mt-2 text-sm font-bold text-slate-800">
          Clique para selecionar sua planilha (.csv)
        </span>
        <span className="mt-1 text-xs text-slate-500">
          Aceita separador por ponto e vírgula (;) ou vírgula (,)
        </span>
        <input type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
      </label>

      {resultMsg ? (
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm font-bold text-brand-900">
          {resultMsg}
        </div>
      ) : null}

      {rows.length > 0 ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700">
              Pré-visualização: {validRows.length} válida(s) de {rows.length} linha(s)
            </p>
            <button
              type="button"
              disabled={validRows.length === 0 || importing}
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-40"
            >
              <Upload className="h-4 w-4" />
              {importing
                ? 'Importando...'
                : `Confirmar e importar ${validRows.length} oferta(s)`}
            </button>
          </div>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {rows.map((r) => (
              <div key={r.line} className="flex items-start justify-between gap-3 p-3.5 text-xs">
                <div className="flex items-start gap-2">
                  {r.valid ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  )}
                  <div>
                    <p className="font-bold text-slate-900">
                      Linha {r.line}: {r.rawProduct || '(sem produto)'} — {r.rawMarket || '(sem mercado)'}
                    </p>
                    {r.valid && r.payload ? (
                      <p className="text-slate-600">
                        Promo: {formatCents(r.payload.price_promo_cents)} • Status: {r.payload.status}
                      </p>
                    ) : (
                      <p className="font-semibold text-red-600">{r.errors.join(' | ')}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
