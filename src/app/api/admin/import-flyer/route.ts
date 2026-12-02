import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const extractedItemSchema = z.object({
  produto_nome: z.string().min(1),
  marca_nome: z.string().nullable().optional().default(null),
  tamanho: z.string().nullable().optional().default(null),
  preco_antigo: z.number().nullable().optional().default(null),
  preco_promo: z.number().positive(),
  categoria_sugerida: z.string().nullable().optional().default(null),
});

function normalizeStr(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlapScore(a: string, b: string): number {
  const tokensA = new Set(normalizeStr(a).split(' ').filter((t) => t.length > 1));
  const tokensB = new Set(normalizeStr(b).split(' ').filter((t) => t.length > 1));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let matches = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) matches++;
  }
  return matches / Math.max(tokensA.size, tokensB.size);
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Acesso restrito a administradores.' }, { status: 403 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'Chave GEMINI_API_KEY não configurada no servidor (.env.local ou Vercel). Crie gratuitamente em aistudio.google.com.',
        },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Envie uma imagem ou PDF do folheto.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Formato inválido. Envie JPG, PNG, WebP ou PDF.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'O arquivo deve ter no máximo 5 MB.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    const promptText = `Você é um extrator de dados de folhetos/encartes de supermercados brasileiros.
Analise este folheto e extraia TODOS os produtos em promoção visíveis.
Responda EXCLUSIVAMENTE com um JSON válido no formato de array:
[
  {
    "produto_nome": "Arroz Branco Tipo 1",
    "marca_nome": "Tio João",
    "tamanho": "5 kg",
    "preco_antigo": 32.90,
    "preco_promo": 24.90,
    "categoria_sugerida": "Mercearia"
  }
]
Regras:
- "preco_antigo" pode ser null se não estiver visível no folheto.
- "preco_promo" deve ser um número decimal positivo (em reais, ex.: 24.90).
- "marca_nome" e "tamanho" podem ser null se não informados.
- "categoria_sugerida" deve ser uma entre: Carnes, Bebidas, Mercearia, Hortifruti, Laticínios, Padaria, Higiene, Limpeza, Congelados, Bebês, Pet, Outros.`;

    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inline_data: {
                    mime_type: file.type,
                    data: base64,
                  },
                },
                { text: promptText },
              ],
            },
          ],
          generationConfig: {
            response_mime_type: 'application/json',
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errBody = await geminiRes.text();
      return NextResponse.json(
        { error: `Erro na API do Gemini: ${geminiRes.status} ${errBody.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const geminiData = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    const parsedJson = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);

    const validated = z.array(extractedItemSchema).safeParse(parsedJson);
    if (!validated.success) {
      return NextResponse.json(
        { error: 'Não foi possível estruturar os itens do folheto.' },
        { status: 422 }
      );
    }

    const { data: existingProducts } = await supabase
      .from('products')
      .select('id, nome, tamanho, search_text, category_id');

    const { data: categories } = await supabase.from('categories').select('id, nome');

    const items = validated.data.map((item) => {
      const queryText = [item.produto_nome, item.marca_nome, item.tamanho]
        .filter(Boolean)
        .join(' ');

      let bestProduct: { id: string; nome: string; tamanho: string | null } | null = null;
      let bestScore = 0;

      for (const prod of existingProducts ?? []) {
        const score = tokenOverlapScore(queryText, prod.search_text || prod.nome);
        if (score > bestScore) {
          bestScore = score;
          bestProduct = { id: prod.id, nome: prod.nome, tamanho: prod.tamanho };
        }
      }

      const matchedCat = (categories ?? []).find(
        (c) =>
          item.categoria_sugerida &&
          normalizeStr(c.nome) === normalizeStr(item.categoria_sugerida)
      );

      return {
        ...item,
        matched_product_id: bestScore >= 0.45 && bestProduct ? bestProduct.id : null,
        matched_product_label:
          bestScore >= 0.45 && bestProduct
            ? `${bestProduct.nome}${bestProduct.tamanho ? ` (${bestProduct.tamanho})` : ''}`
            : null,
        suggested_category_id: matchedCat?.id ?? categories?.[0]?.id ?? '',
      };
    });

    return NextResponse.json({ items });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro interno ao processar folheto.' },
      { status: 500 }
    );
  }
}
