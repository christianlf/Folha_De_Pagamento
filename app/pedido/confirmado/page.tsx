import { redirect } from 'next/navigation';

// Endereço antigo. Hoje cada pedido tem a própria página: /pedido/<código>.
export default function PedidoConfirmadoPage() {
  redirect('/');
}
