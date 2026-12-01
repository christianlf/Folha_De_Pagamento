import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient, temChaveSecreta } from '@/lib/supabase/admin';
import { VERSAO_BANCO } from '@/lib/versao-banco';

export const dynamic = 'force-dynamic';

// Saúde do site para o Painel Dev. Exige o token PAINEL_TOKEN e só responde
// SIM/NÃO sobre as configurações: nunca devolve chaves nem dados de clientes.
function tokenValido(recebido: string | null) {
  const esperado = process.env.PAINEL_TOKEN ?? '';
  if (!recebido || esperado.length < 32) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? null;
  if (!tokenValido(token)) return NextResponse.json({ erro: 'não autorizado' }, { status: 401 });

  let versaoBanco: number | null = null;
  if (temChaveSecreta()) {
    const { data, error } = await createAdminClient().rpc('versao_banco');
    versaoBanco = error ? null : Number(data);
  }

  return NextResponse.json(
    {
      versaoBanco,
      versaoEsperada: VERSAO_BANCO,
      chaves: {
        supabaseSecreta: temChaveSecreta(),
        mercadoPago: !!process.env.MP_ACCESS_TOKEN,
        webhook: !!process.env.MP_WEBHOOK_SECRET,
        avisoEmail: !!process.env.RESEND_API_KEY && !!process.env.AVISO_EMAIL,
        siteUrl: !!process.env.NEXT_PUBLIC_SITE_URL,
      },
      commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
