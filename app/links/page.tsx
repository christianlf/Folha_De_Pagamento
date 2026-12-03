import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { whatsappLink, mapsLink, logoDa } from '@/lib/loja';
import { getCategorias, getLoja } from '@/lib/catalogo';
import s from './links.module.css';

// Página do link da bio do Instagram. Atualiza sozinha a cada minuto
// (as categorias vêm do painel).
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const loja = await getLoja();
  return {
    title: `${loja.nome} — Links`,
    description: `${loja.nome}: ${loja.slogan}. Compre online ou fale com a gente no WhatsApp.`,
    alternates: { canonical: '/' }, // mesmo conteúdo da primeira tela do site
    openGraph: { title: loja.nome, description: loja.slogan, type: 'website', locale: 'pt_BR', images: [logoDa(loja)] },
  };
}

export default async function LinksPage() {
  const [loja, todas] = await Promise.all([getLoja(), getCategorias()]);
  const categorias = todas.slice(0, 6);
  const ano = new Date().getFullYear();

  return (
    <div className={s.page}>
      <div className={s.wrap}>
        <Image src={logoDa(loja)} alt={loja.nome} width={200} height={200} priority className={`${s.seal} ${s.in}`} />

        <h1 className={s.name}>{loja.nome}</h1>
        <p className={`${s.tag} ${s.in} ${s.d2}`}>{loja.slogan}</p>
        <div className={s.rule} aria-hidden="true">
          ✦
        </div>

        <nav className={`${s.links} ${s.in} ${s.d3}`} aria-label="Links principais">
          {/* Botão principal: abre a loja online */}
          <Link className={`${s.btn} ${s.main}`} href="/loja">
            <IconeSacola className={s.icon} />
            <span className={s.label}>
              Comprar na loja online<small>Produtos, preços e novidades</small>
            </span>
            <Seta />
          </Link>

          <a className={s.btn} href={whatsappLink(loja.whatsapp, loja.mensagem)} target="_blank" rel="noopener noreferrer">
            <IconeWhats className={s.icon} />
            <span className={s.label}>
              Falar no WhatsApp<small>Atendimento e encomendas</small>
            </span>
            <Seta />
          </a>

          <Link className={s.btn} href="/produtos?promocao=1">
            <IconeEtiqueta className={s.icon} />
            <span className={s.label}>
              Promoções<small>Ofertas por tempo limitado</small>
            </span>
            <Seta />
          </Link>

          <a
            className={s.btn}
            href={`https://instagram.com/${loja.instagram}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconeInsta className={s.icon} />
            <span className={s.label}>
              Instagram<small>@{loja.instagram}</small>
            </span>
            <Seta />
          </a>

          <a className={s.btn} href={mapsLink(loja)} target="_blank" rel="noopener noreferrer">
            <IconePino className={s.icon} />
            <span className={s.label}>
              Como chegar na loja<small>{loja.endereco}</small>
            </span>
            <Seta />
          </a>
        </nav>

        {categorias.length > 0 && (
          <>
            <h2 className={`${s.h2} ${s.in} ${s.d4}`}>Escolha o que procura</h2>
            <div className={`${s.cats} ${s.in} ${s.d4}`}>
              {categorias.map((c) => (
                <Link key={c.id} className={s.cat} href={`/produtos?categoria=${c.slug}`}>
                  <IconeCategoria slug={c.slug} />
                  <b>{c.name}</b>
                  {c.description && <em>{c.description}</em>}
                </Link>
              ))}
            </div>
          </>
        )}

        <section className={`${s.info} ${s.in} ${s.d5}`} aria-label="Informações da loja">
          <div className={s.row}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <div>
              <strong>Horário</strong>
              {loja.horario}
            </div>
          </div>
          <div className={s.row}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="6" width="18" height="13" rx="2" />
              <path d="M3 10h18M7 15h4" />
            </svg>
            <div>
              <strong>Pagamento</strong>
              {loja.pagamento}
            </div>
          </div>
        </section>

        <footer className={s.footer}>
          <div className={s.mono}>{loja.nome}</div>
          <div>© {ano} · Todos os direitos reservados</div>
        </footer>
      </div>
    </div>
  );
}

/* ---------- Ícones ---------- */

const traco = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, 'aria-hidden': true } as const;

function Seta() {
  return (
    <svg className={s.arr} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 3l5 5-5 5" />
    </svg>
  );
}
function IconeSacola({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...traco}>
      <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  );
}
function IconeEtiqueta({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...traco}>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" />
      <circle cx="8" cy="8" r="1.5" />
    </svg>
  );
}
function IconeInsta({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...traco}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" />
    </svg>
  );
}
function IconePino({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" {...traco}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}
function IconeWhats({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.1-1.2-.2-.2-.4-.3z" />
    </svg>
  );
}

// Escolhe o desenho pela categoria (as que não estão aqui usam a sacola)
function IconeCategoria({ slug }: { slug: string }) {
  const p = {
    viewBox: '0 0 48 48',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (/rel[oó]gio/.test(slug))
    return (
      <svg {...p}>
        <path d="M17 12l2-8h10l2 8M17 36l2 8h10l2-8" />
        <circle cx="24" cy="24" r="12" />
        <path d="M24 17v7l5 3" />
      </svg>
    );
  if (/perfume/.test(slug))
    return (
      <svg {...p}>
        <rect x="20" y="4" width="8" height="6" rx="1" />
        <path d="M22 10v4h4v-4" />
        <rect x="11" y="14" width="26" height="30" rx="5" />
        <path d="M17 26h14v10H17z" strokeWidth=".9" />
      </svg>
    );
  if (/camis|polo|conjunt|roupa/.test(slug))
    return (
      <svg {...p}>
        <path d="M18 6l6 5 6-5 10 5 4 10-6 3-2-4v22H12V20l-2 4-6-3 4-10z" />
        <path d="M18 6l6 9 6-9" />
      </svg>
    );
  if (/t[eê]nis|sapat|calcad|bota/.test(slug))
    return (
      <svg {...p}>
        <path d="M5 30c0-5 2-12 4-15h9l3 6c3 4 8 5 13 6 6 1 9 4 9 7v3H5z" />
        <path d="M5 35h38" />
        <path d="M17 20l3 3M20 17l3 3M15 24l3 2" strokeWidth="1.2" />
      </svg>
    );
  if (/cal[cç]a|bermuda|short/.test(slug))
    return (
      <svg {...p}>
        <path d="M14 6h20l2 38h-8l-4-24-4 24h-8z" />
        <path d="M14 11h20" />
      </svg>
    );
  return (
    <svg {...p}>
      <path d="M10 16h28l-2.4 24a3 3 0 0 1-3 2.7H15.4a3 3 0 0 1-3-2.7z" />
      <path d="M18 16v-4a6 6 0 0 1 12 0v4" />
    </svg>
  );
}
