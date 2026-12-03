'use client';

import Link from 'next/link';

// Mostrada se algo der errado ao abrir uma página (ex.: banco fora do ar).
// O cliente vê uma mensagem amigável em vez de uma tela de erro técnica.
export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 text-center">
      <div>
        <h1 className="font-display text-2xl text-texto">Ops, algo não carregou</h1>
        <p className="mt-2 text-suave">Tente de novo em alguns segundos.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={reset} className="botao-ouro rounded-full px-7 py-3 font-medium">
            Tentar de novo
          </button>
          <Link
            href="/loja"
            className="rounded-full border border-borda px-7 py-3 text-texto hover:border-ouro hover:text-ouro"
          >
            Ir para a loja
          </Link>
        </div>
      </div>
    </div>
  );
}
