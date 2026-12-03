import type { Metadata } from 'next';
import PaginaTexto from '@/components/PaginaTexto';
import { whatsappLink } from '@/lib/loja';
import { getLoja } from '@/lib/catalogo';

export const metadata: Metadata = {
  title: 'Trocas e devoluções',
  description: 'Como trocar ou devolver um produto comprado na loja.',
};

export default async function TrocasPage() {
  const loja = await getLoja();
  return (
    <PaginaTexto titulo="Trocas e devoluções" atualizado="30/11/2026">
      <p>
        Queremos que você fique satisfeito com a compra. Se algo não ficou bom, fale com a gente pelo{' '}
        <a href={whatsappLink(loja.whatsapp, 'Olá! Quero trocar ou devolver um produto.')} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>{' '}
        informando o número do pedido.
      </p>

      <h2>Arrependimento: 7 dias</h2>
      <p>
        Em compras feitas pelo site você pode desistir em até <strong>7 dias corridos após receber o produto</strong>,
        sem precisar explicar o motivo (Código de Defesa do Consumidor, art. 49). Devolvemos o valor pago, incluindo o
        frete de envio, pela mesma forma de pagamento.
      </p>

      <h2>Troca de tamanho ou modelo</h2>
      <ul>
        <li>Pedido em até 7 dias após o recebimento.</li>
        <li>Produto sem uso, com etiquetas e na embalagem original.</li>
        <li>Perfumes só podem ser trocados lacrados, por questão de higiene.</li>
        <li>A troca depende de termos o tamanho ou modelo desejado em estoque.</li>
      </ul>

      <h2>Produto com defeito</h2>
      <p>
        Avise em até 30 dias (produtos não duráveis) ou 90 dias (duráveis, como relógios) após o recebimento (CDC, art.
        26). Analisamos o produto e fazemos a troca, o conserto ou a devolução do valor.
      </p>

      <h2>Como devolver</h2>
      <ul>
        <li>Fale com a gente pelo WhatsApp com o número do pedido.</li>
        <li>Combinamos o envio ou a entrega na loja: {loja.endereco}.</li>
        <li>Recebido e conferido o produto, o reembolso é feito em até 7 dias úteis.</li>
        <li>No cartão de crédito, o estorno aparece na fatura conforme o prazo do banco emissor.</li>
      </ul>
    </PaginaTexto>
  );
}
