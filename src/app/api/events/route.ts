import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const eventSchema = z.discriminatedUnion('target', [
  z.object({
    target: z.literal('offer'),
    id: z.string().uuid(),
    type: z.enum(['view', 'click']),
  }),
  z.object({
    target: z.literal('coupon'),
    id: z.string().uuid(),
    type: z.enum(['view', 'copy']),
  }),
]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = eventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (parsed.data.target === 'offer') {
      const { error } = await supabase.from('offer_events').insert({
        offer_id: parsed.data.id,
        user_id: user?.id ?? null,
        type: parsed.data.type,
      });
      if (error) {
        return NextResponse.json({ error: 'Erro ao registrar evento' }, { status: 500 });
      }
    } else {
      const { error } = await supabase.from('coupon_events').insert({
        coupon_id: parsed.data.id,
        user_id: user?.id ?? null,
        type: parsed.data.type,
      });
      if (error) {
        return NextResponse.json({ error: 'Erro ao registrar evento' }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Requisição inválida' }, { status: 400 });
  }
}
