import Link from 'next/link';
import Image from 'next/image';
import ProductCard from '@/components/ProductCard';
import Carrossel from '@/components/Carrossel';
import { IconeSeta, IconeWhatsapp } from '@/components/icones';
import { getBanners, getCategorias, getLoja, getProdutos } from '@/lib/catalogo';
import { whatsappLink, logoDa, type Loja } from '@/lib/loja';
import type { Product } from '@/types';

// A página fica em cache e é atualizada a cada 60 segundos
// (e na hora, quando algo for salvo no painel).
export const revalidate = 60;

export default async function Home() {
  const [loja, banners, categorias, destaques, promocoes, novidades] = await Promise.all([
    getLoja(),
    getBanners(),
    getCategorias(),
    getProdutos({ destaques: true, limite: 8 }), // ordenados pela prioridade
    getProdutos({ promocao: true, limite: 4 }),
    getProdutos({ ordem: 'recentes', limite: 8 }),
  ]);

  const vazio = destaques.length === 0 && novidades.length === 0;

  return (
    <>
      {/* Carrossel grande com os banners do painel; sem banners, mostra a logo */}
      {banners.length > 0 ? <Carrossel banners={banners} /> : <HeroMarca loja={loja} />}

      {categorias.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-14">
          <div className="sem-barra -mx-4 flex gap-3 overflow-x-auto px-4">
            {categorias.map((c) => (
              <Link
                key={c.id}
                href={`/produtos?categoria=${c.slug}`}
                className="flex-none rounded-full border border-borda bg-superficie px-5 py-2.5 text-sm text-texto transition-colors hover:border-ouro hover:text-ouro"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {vazio ? (
        <section className="mx-auto max-w-7xl px-4 py-24 text-center">
          <p className="font-display text-2xl text-ouro">Em breve, novidades por aqui</p>
          <p className="mt-2 text-suave">Enquanto isso, fale com a gente pelo WhatsApp.</p>
        </section>
      ) : (
        <>
          <Vitrine titulo="Destaques" produtos={destaques.length ? destaques : novidades} link="/produtos" prioridade />
          {promocoes.length > 0 && <Vitrine titulo="Promoções" produtos={promocoes} link="/produtos?promocao=1" />}
          {destaques.length > 0 && <Vitrine titulo="Novidades" produtos={novidades} link="/produtos?ordem=recentes" />}
        </>
      )}

      <section className="mx-auto max-w-7xl px-4 pt-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-borda bg-gradient-to-br from-elevado to-superficie p-8 md:flex-row md:items-center md:p-10">
          <div>
            <h2 className="font-display text-2xl text-texto md:text-3xl">Atendimento pelo WhatsApp</h2>
            <p className="mt-2 max-w-lg text-suave">
              Tire dúvidas sobre tamanhos, disponibilidade e formas de pagamento direto com a loja.
            </p>
          </div>
          <a
            href={whatsappLink(loja.whatsapp, loja.mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            className="botao-ouro inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-medium"
          >
            <IconeWhatsapp />
            Falar com a loja
          </a>
        </div>
      </section>
    </>
  );
}

function HeroMarca({ loja }: { loja: Loja }) {
  return (
    <section className="relative overflow-hidden border-b border-borda">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,#2a2113_0%,transparent_70%)]" />
      <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 py-16 text-center md:py-24">
        <Image
          src={logoDa(loja)}
          alt={loja.nome}
          width={220}
          height={220}
          priority
          className="h-40 w-40 md:h-56 md:w-56"
        />
        <h1 className="mt-8 max-w-2xl font-display text-3xl leading-tight text-texto md:text-5xl">
          {loja.chamada || loja.nome} {loja.chamadaDestaque && <span className="texto-ouro">{loja.chamadaDestaque}</span>}
        </h1>
        <p className="mt-4 max-w-xl text-suave md:text-lg">{loja.slogan}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/produtos"
            className="botao-ouro inline-flex items-center justify-center gap-2 rounded-full px-8 py-3.5 font-medium"
          >
            Ver produtos <IconeSeta />
          </Link>
          <a
            href={whatsappLink(loja.whatsapp, loja.mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-borda px-8 py-3.5 text-texto transition-colors hover:border-ouro hover:text-ouro"
          >
            <IconeWhatsapp /> WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

function Vitrine({
  titulo,
  produtos,
  link,
  prioridade = false,
}: {
  titulo: string;
  produtos: Product[];
  link: string;
  prioridade?: boolean;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-14">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="font-display text-2xl tracking-wide text-texto md:text-3xl">{titulo}</h2>
        <Link href={link} className="inline-flex items-center gap-1.5 text-sm text-ouro hover:text-ouro-claro">
          Ver todos <IconeSeta />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {produtos.map((p, i) => (
          <ProductCard key={p.id} product={p} prioridade={prioridade && i < 4} />
        ))}
      </div>
    </section>
  );
}
