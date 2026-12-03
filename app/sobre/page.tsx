import type { Metadata } from 'next';
import PaginaTexto from '@/components/PaginaTexto';
import { mapsLink, telefoneFormatado, whatsappLink } from '@/lib/loja';
import { getLoja } from '@/lib/catalogo';

export async function generateMetadata(): Promise<Metadata> {
  const loja = await getLoja();
  return {
    title: 'Sobre e contato',
    description: `Endereço, horário e contato da ${loja.nome}${loja.cidade ? ` em ${loja.cidade}` : ''}.`,
  };
}

export default async function SobrePage() {
  const loja = await getLoja();
  return (
    <PaginaTexto titulo="Sobre e contato">
      <p>
        A <strong>{loja.nome}</strong> é uma loja{loja.cidade ? ` de ${loja.cidade}` : ''}{loja.slogan ? ` com ${loja.slogan.toLowerCase()}` : ''}. Atendemos na loja
        física e enviamos para todo o Brasil.
      </p>

      <h2>Atendimento</h2>
      <ul>
        <li>
          WhatsApp:{' '}
          <a href={whatsappLink(loja.whatsapp, loja.mensagem)} target="_blank" rel="noopener noreferrer">
            {telefoneFormatado(loja.whatsapp)}
          </a>
        </li>
        <li>
          Instagram:{' '}
          <a href={`https://instagram.com/${loja.instagram}`} target="_blank" rel="noopener noreferrer">
            @{loja.instagram}
          </a>
        </li>
        {loja.email && (
          <li>
            E-mail: <a href={`mailto:${loja.email}`}>{loja.email}</a>
          </li>
        )}
        <li>Horário: {loja.horario}</li>
      </ul>

      <h2>Loja física</h2>
      <p>
        <a href={mapsLink(loja)} target="_blank" rel="noopener noreferrer">
          {loja.endereco}
        </a>
      </p>

      {(loja.razaoSocial || loja.cnpj) && (
        <>
          <h2>Dados da empresa</h2>
          <p>
            {loja.razaoSocial}
            {loja.cnpj && ` · CNPJ ${loja.cnpj}`}
          </p>
        </>
      )}
    </PaginaTexto>
  );
}
