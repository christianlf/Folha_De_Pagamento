import Link from 'next/link';
import Image from 'next/image';
import { LOJA, whatsappLink, mapsLink, telefoneFormatado } from '@/lib/loja';
import { IconeInstagram, IconePino, IconeWhatsapp } from '@/components/icones';

interface Props {
  categorias: { name: string; slug: string }[];
}

export default function Footer({ categorias }: Props) {
  const ano = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-borda bg-superficie">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="" width={52} height={52} className="h-13 w-13" />
            <span className="font-display text-xl tracking-[0.18em] text-ouro">FREITAS IMPORTS</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-suave">{LOJA.slogan}</p>
          <div className="mt-5 flex gap-2">
            <a
              href={whatsappLink(LOJA.mensagem)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-borda p-2.5 text-texto transition-colors hover:border-ouro hover:text-ouro"
              aria-label="WhatsApp"
            >
              <IconeWhatsapp />
            </a>
            <a
              href={`https://instagram.com/${LOJA.instagram}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-borda p-2.5 text-texto transition-colors hover:border-ouro hover:text-ouro"
              aria-label="Instagram"
            >
              <IconeInstagram />
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-display text-sm tracking-widest text-ouro">CATEGORIAS</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categorias.map((c) => (
              <li key={c.slug}>
                <Link href={`/produtos?categoria=${c.slug}`} className="text-suave hover:text-texto">
                  {c.name}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/produtos?promocao=1" className="text-suave hover:text-texto">
                Promoções
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm tracking-widest text-ouro">A LOJA</h3>
          <ul className="mt-4 space-y-3 text-sm text-suave">
            <li>
              <a href={mapsLink()} target="_blank" rel="noopener noreferrer" className="flex gap-2 hover:text-texto">
                <IconePino className="mt-0.5 h-4 w-4 flex-none text-ouro" />
                {LOJA.endereco}
              </a>
            </li>
            <li>{LOJA.horario}</li>
            <li>
              <a href={whatsappLink(LOJA.mensagem)} target="_blank" rel="noopener noreferrer" className="hover:text-texto">
                WhatsApp {telefoneFormatado()}
              </a>
            </li>
            {LOJA.email && (
              <li>
                <a href={`mailto:${LOJA.email}`} className="hover:text-texto">
                  {LOJA.email}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm tracking-widest text-ouro">AJUDA</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/trocas" className="text-suave hover:text-texto">
                Trocas e devoluções
              </Link>
            </li>
            <li>
              <Link href="/privacidade" className="text-suave hover:text-texto">
                Política de privacidade
              </Link>
            </li>
            <li>
              <Link href="/sobre" className="text-suave hover:text-texto">
                Sobre e contato
              </Link>
            </li>
          </ul>
          <p className="mt-5 text-xs text-suave">Pague com</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-texto">
            {['Pix', 'Visa', 'Mastercard', 'Elo', 'Mercado Pago'].map((s) => (
              <span key={s} className="rounded border border-borda bg-fundo px-2 py-1">
                {s}
              </span>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-suave">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-ouro" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Site seguro · conexão criptografada
          </p>
        </div>
      </div>

      <div className="border-t border-borda">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-suave/70">
          © {ano} {LOJA.razaoSocial || LOJA.nome}
          {LOJA.cnpj && ` · CNPJ ${LOJA.cnpj}`} · {LOJA.endereco}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
