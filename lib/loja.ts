import type { RegrasFrete } from '@/lib/pedido/regras';

// Dados da loja (nome, contato, endereço, frete, logo...).
// NÃO ficam mais escritos aqui: vêm da tabela "loja_config" do banco e o dono
// edita em Admin → Configurações da loja. Assim o mesmo código serve para
// qualquer cliente; cada loja tem o seu banco com os seus dados.
//
// Este arquivo não importa nada do servidor, então pode ser usado tanto nas
// páginas do servidor quanto nos componentes do navegador.

export interface Loja {
  nome: string;
  slogan: string;
  chamada: string; // título da página inicial quando não há banners
  chamadaDestaque: string; // final do título, com brilho na cor de destaque
  cidade: string; // ex.: "Campinas - SP" (aparece em "Retirar na loja")
  whatsapp: string; // DDI + DDD + número, só dígitos
  instagram: string; // usuário sem @
  email: string;
  endereco: string;
  maps: string; // link do Google Maps; vazio = busca pelo endereço
  horario: string;
  pagamento: string; // formas aceitas na loja física
  mensagem: string; // mensagem padrão do botão de WhatsApp
  razaoSocial: string; // exigido por lei em loja online (Decreto 7.962/2013)
  cnpj: string;
  logoUrl: string; // vazio = /logo.png
  corDestaque: string; // #rrggbb; vazio = dourado padrão
  frete: RegrasFrete;
}

// Valores usados enquanto a loja ainda não foi configurada no admin
export const LOJA_PADRAO: Loja = {
  nome: 'Minha Loja',
  slogan: 'Moda, acessórios e muito mais',
  chamada: '',
  chamadaDestaque: '',
  cidade: '',
  whatsapp: '',
  instagram: '',
  email: '',
  endereco: '',
  maps: '',
  horario: '',
  pagamento: 'Pix, cartão de crédito e débito',
  mensagem: 'Olá! Vim pelo site e gostaria de mais informações.',
  razaoSocial: '',
  cnpj: '',
  logoUrl: '',
  corDestaque: '',
  frete: {
    regiao: 15,
    regiaoCepInicio: '',
    regiaoCepFim: '',
    estado: 25,
    estadoCepInicio: '',
    estadoCepFim: '',
    outros: 40,
    gratisAcima: 0,
  },
};

export const logoDa = (loja: Pick<Loja, 'logoUrl'>) => loja.logoUrl || '/logo.png';

// Link de WhatsApp com mensagem pronta. Sem número cadastrado, abre o WhatsApp
// para a pessoa escolher o contato.
export const whatsappLink = (numero: string, texto: string) =>
  `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;

export const mapsLink = (loja: Pick<Loja, 'maps' | 'endereco'>) =>
  loja.maps || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loja.endereco)}`;

// "5519982604577" → "(19) 98260-4577"
export function telefoneFormatado(numero: string) {
  const n = numero.replace(/\D/g, '').replace(/^55/, '');
  return n.length === 11 ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}` : numero;
}
