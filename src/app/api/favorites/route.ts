import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const favoriteSchema = z.object({
  kind: z.enum(['offer', 'product', 'establishment']),
  itemId: z.string().uuid(),
  active: z.boolean(),
});

const TABLE_MAP = {
  offer: { table: 'favorite_offers', column: 'offer_id' },
  product: { table: 'favorite_products', column: 'product_id' },
  establishment: { table: 'favorite_establishments', column: 'establishment_id' },
} as const;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Faça login para favoritar' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = favoriteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 });
    }

    const { table, column } = TABLE_MAP[parsed.data.kind];

    if (parsed.data.active) {
      const { error } = await supabase
        .from(table)
        .upsert({ user_id: user.id, [column]: parsed.data.itemId }, { onConflict: `user_id,${column}` });
      if (error) {
        return NextResponse.json({ error: 'Não foi possível salvar favorito' }, { status: 500 });
      }
    } else {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('user_id', user.id)
        .eq(column, parsed.data.itemId);
      if (error) {
        return NextResponse.json({ error: 'Não foi possível remover favorito' }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true, active: parsed.data.active });
  } catch {
    return NextResponse.json({ error: 'Requisição inválida' }, { status: 400 });
  }
}
