import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseEnv } from './env';

// Renova o login do administrador a cada acesso ao /admin e manda para a
// tela de login quem não estiver logado. A checagem de "é admin?" de verdade
// acontece de novo no servidor (lib/admin.ts), isto aqui é só a primeira porta.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url: supabaseUrl, key } = supabaseEnv();

  const supabase = createServerClient(supabaseUrl, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getClaims confere a assinatura do login no próprio servidor (com a chave
  // pública do Supabase), sem ir até o servidor de autenticação a cada página.
  // A checagem completa (getUser + é admin?) continua em lib/admin.ts.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  // Login e o link de redefinição de senha (que cria a sessão) abrem sem estar logado
  const isLogin =
    request.nextUrl.pathname.startsWith('/admin/login') || request.nextUrl.pathname.startsWith('/admin/redefinir-senha');
  if (!user && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return response;
}
