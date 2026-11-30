'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin';

const voltar = (msg: string, tipo: 'ok' | 'erro' = 'ok') =>
  redirect(`/admin/cupons?${tipo}=${encodeURIComponent(msg)}`);

const vazioParaNulo = (v: unknown) => (v === '' || v == null ? null : v);

const CupomSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,30}$/, 'Código: 3 a 30 letras ou números, sem espaço.'),
  tipo: z.enum(['percentual', 'valor']),
  valor: z.coerce.number().positive('O desconto precisa ser maior que zero.'),
  minimo: z.preprocess(vazioParaNulo, z.coerce.number().min(0).nullable()),
  limite_usos: z.preprocess(vazioParaNulo, z.coerce.number().int().positive().nullable()),
  validade: z.preprocess(vazioParaNulo, z.string().nullable()),
});

export async function criarCupom(formData: FormData) {
  const { supabase } = await requireAdmin();
  const lido = CupomSchema.safeParse(Object.fromEntries(formData));
  if (!lido.success) voltar(lido.error.issues[0]?.message ?? 'Confira os dados.', 'erro');
  const c = lido.data!;
  if (c.tipo === 'percentual' && c.valor > 90) voltar('Desconto percentual máximo: 90%.', 'erro');

  // A data vem do campo "date" (dia). O cupom vale até 23:59 desse dia, horário de Brasília.
  const validade = c.validade ? new Date(`${c.validade}T23:59:59-03:00`).toISOString() : null;

  const { error } = await supabase.from('coupons').insert({ ...c, validade });
  if (error) voltar(error.code === '23505' ? 'Já existe um cupom com esse código.' : error.message, 'erro');
  voltar(`Cupom ${c.code} criado.`);
}

export async function alternarCupom(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const ativo = formData.get('ativo') === '1';
  const { error } = await supabase.from('coupons').update({ active: !ativo }).eq('id', id);
  if (error) voltar(error.message, 'erro');
  voltar(ativo ? 'Cupom desativado.' : 'Cupom ativado.');
}

export async function excluirCupom(formData: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('coupons').delete().eq('id', String(formData.get('id') ?? ''));
  if (error) voltar(error.message, 'erro');
  voltar('Cupom excluído.');
}
