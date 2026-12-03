import Link from 'next/link';

// Página mostrada quando o endereço não existe (ex.: produto apagado)
export default function NaoEncontrado() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 text-center">
      <div>
        <p className="font-display text-6xl text-ouro">404</p>
        <h1 className="mt-4 font-display text-2xl text-texto">Página não encontrada</h1>
        <p className="mt-2 text-suave">O produto pode ter saído da loja ou o endereço está errado.</p>
        <Link href="/produtos" className="botao-ouro mt-8 inline-block rounded-full px-8 py-3.5 font-medium">
          Ver produtos
        </Link>
      </div>
    </div>
  );
}
