import type { Metadata } from 'next';
import PaginaTexto from '@/components/PaginaTexto';
import { whatsappLink } from '@/lib/loja';
import { getLoja } from '@/lib/catalogo';

export const metadata: Metadata = {
  title: 'Política de privacidade',
  description: 'Como a loja trata seus dados pessoais (LGPD).',
};

export default async function PrivacidadePage() {
  const loja = await getLoja();
  const responsavel = loja.razaoSocial ? `${loja.razaoSocial}${loja.cnpj ? `, CNPJ ${loja.cnpj}` : ''}` : loja.nome;
  return (
    <PaginaTexto titulo="Política de privacidade" atualizado="30/11/2026">
      <p>
        Esta política explica quais dados pessoais a <strong>{responsavel}</strong> coleta, para quê e quais são os seus
        direitos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).
      </p>

      <h2>Dados que coletamos</h2>
      <ul>
        <li>No pedido: nome, e-mail, telefone e, se houver entrega, o endereço.</li>
        <li>Os itens comprados, valores e o status do pagamento.</li>
        <li>
          <strong>Não recebemos nem guardamos dados de cartão.</strong> O pagamento é feito na página do Mercado Pago.
        </li>
        <li>Sua sacola fica salva só no seu navegador, até você finalizar ou limpar.</li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Processar, entregar e dar suporte ao seu pedido (execução de contrato).</li>
        <li>Cumprir obrigações legais e fiscais, como emissão de nota e guarda de registros.</li>
        <li>Falar com você sobre o pedido pelo WhatsApp ou e-mail.</li>
      </ul>
      <p>Não vendemos seus dados e não enviamos propaganda sem o seu consentimento.</p>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>Mercado Pago: processamento do pagamento.</li>
        <li>Transportadora ou Correios: entrega do pedido.</li>
        <li>Supabase e Vercel: hospedagem do site e do banco de dados, com acesso restrito.</li>
      </ul>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Pelo tempo necessário para o pedido e pelos prazos exigidos em lei (por exemplo, 5 anos para registros
        fiscais). Depois disso, os dados são apagados ou anonimizados.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir a confirmação, o acesso, a correção ou a exclusão dos seus dados, além de informações sobre o
        compartilhamento (LGPD, art. 18). Basta falar com a gente pelo{' '}
        <a href={whatsappLink(loja.whatsapp, 'Olá! Quero fazer uma solicitação sobre meus dados pessoais.')} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>
        {loja.email ? (
          <>
            {' '}ou pelo e-mail <a href={`mailto:${loja.email}`}>{loja.email}</a>
          </>
        ) : null}
        .
      </p>

      <h2>Segurança</h2>
      <p>
        O site usa conexão criptografada (HTTPS). O acesso aos pedidos é restrito à administração da loja, e as
        credenciais de pagamento ficam só no servidor.
      </p>
    </PaginaTexto>
  );
}
