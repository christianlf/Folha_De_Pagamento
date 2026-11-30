import type { Metadata } from 'next';
import { mpHabilitado } from '@/lib/pagamento/mercadopago';
import { temChaveSecreta } from '@/lib/supabase/admin';
import { FRETE } from '@/lib/loja';
import CheckoutForm from './CheckoutForm';

export const metadata: Metadata = { title: 'Finalizar compra', robots: { index: false } };
export const dynamic = 'force-dynamic';

// O formulário só coleta dados de contato e entrega. O pagamento com cartão
// ou Pix acontece na página do Mercado Pago: este site nunca recebe cartão.
export default function CheckoutPage() {
  return <CheckoutForm pagamentoOnline={mpHabilitado()} pedidosAtivos={temChaveSecreta()} frete={FRETE} />;
}
