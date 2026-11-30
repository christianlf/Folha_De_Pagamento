// Dados da loja usados no site inteiro (rodapé, /links, WhatsApp, frete).
// Tudo que estiver marcado com "CONFIRMAR" precisa ser conferido com o dono.
export const LOJA = {
  nome: 'Freitas Imports',
  slogan: 'Moda masculina · Relógios · Perfumes importados',
  whatsapp: '5519982604577', // DDI + DDD + número, só dígitos
  instagram: 'freitas__imports', // usuário sem @
  email: '', // e-mail de atendimento — CONFIRMAR (aparece no rodapé e nas políticas)
  endereco: 'Av. Carlos Stella Neto, 844 — Jardim Monte Cristo, Campinas - SP',
  maps: '', // link do Google Maps; vazio = busca pelo endereço
  horario: 'Seg a Sex 9h–19h · Sáb 9h–14h', // CONFIRMAR
  pagamento: 'Pix, cartão de crédito e débito, dinheiro',
  mensagem: 'Olá! Vim pelo site da Freitas Imports e gostaria de mais informações.',

  // Exigidos por lei em loja online (Decreto 7.962/2013). Vazio = não aparece.
  razaoSocial: '', // CONFIRMAR
  cnpj: '', // CONFIRMAR, ex.: 00.000.000/0001-00
};

// Regras de frete (valores em reais). CONFIRMAR com o dono.
// Retirada na loja é sempre grátis.
export const FRETE = {
  campinasRegiao: 15, // CEP 13000-000 a 13149-999
  estadoSP: 25, // demais CEPs de São Paulo (01000-000 a 19999-999)
  outrosEstados: 40,
  gratisAcima: 499, // frete grátis para pedidos a partir deste valor (0 = desligado)
};

export const whatsappLink = (texto: string) => `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(texto)}`;

export const mapsLink = () =>
  LOJA.maps || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LOJA.endereco)}`;

// "5519982604577" → "(19) 98260-4577"
export function telefoneFormatado(numero = LOJA.whatsapp) {
  const n = numero.replace(/^55/, '');
  return n.length === 11 ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}` : numero;
}
