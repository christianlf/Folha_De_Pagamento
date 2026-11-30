import type { Metadata } from 'next';
import PaginaTexto from '@/components/PaginaTexto';
import { LOJA, mapsLink, telefoneFormatado, whatsappLink } from '@/lib/loja';

export const metadata: Metadata = {
  title: 'Sobre e contato',
  description: 'Endereço, horário e contato da Freitas Imports em Campinas - SP.',
};

export default function SobrePage() {
  return (
    <PaginaTexto titulo="Sobre e contato">
      <p>
        A <strong>{LOJA.nome}</strong> é uma loja de Campinas - SP com {LOJA.slogan.toLowerCase()}. Atendemos na loja
        física e enviamos para todo o Brasil.
      </p>

      <h2>Atendimento</h2>
      <ul>
        <li>
          WhatsApp:{' '}
          <a href={whatsappLink(LOJA.mensagem)} target="_blank" rel="noopener noreferrer">
            {telefoneFormatado()}
          </a>
        </li>
        <li>
          Instagram:{' '}
          <a href={`https://instagram.com/${LOJA.instagram}`} target="_blank" rel="noopener noreferrer">
            @{LOJA.instagram}
          </a>
        </li>
        {LOJA.email && (
          <li>
            E-mail: <a href={`mailto:${LOJA.email}`}>{LOJA.email}</a>
          </li>
        )}
        <li>Horário: {LOJA.horario}</li>
      </ul>

      <h2>Loja física</h2>
      <p>
        <a href={mapsLink()} target="_blank" rel="noopener noreferrer">
          {LOJA.endereco}
        </a>
      </p>

      {(LOJA.razaoSocial || LOJA.cnpj) && (
        <>
          <h2>Dados da empresa</h2>
          <p>
            {LOJA.razaoSocial}
            {LOJA.cnpj && ` · CNPJ ${LOJA.cnpj}`}
          </p>
        </>
      )}
    </PaginaTexto>
  );
}
