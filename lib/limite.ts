import { headers } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';

// IP de quem está acessando (a Vercel preenche estes cabeçalhos)
export async function ipDoCliente(): Promise<string> {
  const h = await headers();
  return h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'desconhecido';
}

// Limite de tentativas contra robôs, guardado no banco (vale para todos os
// servidores da Vercel ao mesmo tempo). Responde false quando passou do limite.
// Se o banco falhar, deixa passar: um problema no limite não pode parar as vendas.
export async function dentroDoLimite(acao: string, maximo: number, janelaSegundos: number): Promise<boolean> {
  try {
    const ip = await ipDoCliente();
    const { data, error } = await createAdminClient().rpc('consumir_limite', {
      p_chave: `${acao}:${ip}`,
      p_maximo: maximo,
      p_janela_segundos: janelaSegundos,
    });
    if (error) {
      console.error('Limite de tentativas indisponível (rode o supabase/schema.sql):', error.message);
      return true;
    }
    return data === true;
  } catch (e) {
    console.error(e);
    return true;
  }
}
