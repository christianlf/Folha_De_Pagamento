'use server';

import { z } from 'zod';
import { podeEditarMarca, requireAdmin } from '@/lib/admin';
import { apagarFotos, atualizarLoja, type Resultado } from '@/lib/admin-acoes';

// Salva as configurações da loja (tabela loja_config, linha única).
// Tudo é conferido aqui no servidor; o banco confere de novo (checks no schema.sql).

const texto = (max: number) => z.string().trim().max(max);
const soDigitos = (v: string) => v.replace(/\D/g, '');

const cep = z
  .string()
  .transform(soDigitos)
  .refine((v) => v === '' || v.length === 8, 'CEP das faixas de frete deve ter 8 números.');

const dinheiro = z.coerce
  .number({ message: 'Valor de frete inválido.' })
  .min(0, 'Valor de frete não pode ser negativo.')
  .max(10000, 'Valor de frete muito alto.')
  .transform((v) => Math.round(v * 100) / 100);

// Só aceita logo enviada para o Storage desta loja, na pasta "marca"
const pastaLogo = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/loja/marca/`;

const ConfigSchema = z
  .object({
    nome: texto(60).min(2, 'Digite o nome da loja.'),
    slogan: texto(120),
    chamada: texto(80),
    chamadaDestaque: texto(60),
    cidade: texto(60),
    whatsapp: z
      .string()
      .transform(soDigitos)
      .transform((v) => (v.length === 10 || v.length === 11 ? `55${v}` : v)) // sem o 55, acrescenta
      .refine((v) => v === '' || (v.length >= 12 && v.length <= 13), 'WhatsApp com DDD, ex.: (19) 99999-9999.'),
    instagram: z
      .string()
      .trim()
      .transform((v) =>
        v
          .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
          .replace(/^@/, '')
          .replace(/\/.*$/, ''),
      )
      .refine((v) => /^[A-Za-z0-9._]{0,30}$/.test(v), 'Instagram: só o usuário, sem espaços.'),
    email: z.union([z.literal(''), z.string().trim().toLowerCase().email('E-mail inválido.').max(160)]),
    endereco: texto(200),
    maps: texto(500).refine((v) => v === '' || v.startsWith('https://'), 'O link do mapa deve começar com https://'),
    horario: texto(120),
    pagamento: texto(160),
    mensagem: texto(300),
    razaoSocial: texto(160),
    cnpj: texto(20),
    logoUrl: z
      .string()
      .trim()
      .refine((v) => v === '' || v.startsWith(pastaLogo()), 'Envie a logo pelo botão.'),
    corDestaque: z
      .string()
      .trim()
      .refine((v) => v === '' || /^#[0-9a-fA-F]{6}$/.test(v), 'Cor no formato #rrggbb.'),
    freteRegiao: dinheiro,
    freteRegiaoCepInicio: cep,
    freteRegiaoCepFim: cep,
    freteEstado: dinheiro,
    freteEstadoCepInicio: cep,
    freteEstadoCepFim: cep,
    freteOutros: dinheiro,
    freteGratisAcima: dinheiro,
  })
  .superRefine((d, ctx) => {
    const faixas: [string, string, string][] = [
      [d.freteRegiaoCepInicio, d.freteRegiaoCepFim, 'da região'],
      [d.freteEstadoCepInicio, d.freteEstadoCepFim, 'do estado'],
    ];
    for (const [ini, fim, nome] of faixas) {
      if (!ini !== !fim) ctx.addIssue({ code: 'custom', message: `Preencha os dois CEPs da faixa ${nome}.` });
      else if (ini && Number(ini) > Number(fim))
        ctx.addIssue({ code: 'custom', message: `Na faixa ${nome}, o CEP inicial deve ser menor que o final.` });
    }
  });

export type ConfigDados = z.input<typeof ConfigSchema>;

// Campos da "marca": só quem tem a permissão do Painel Dev altera
const CAMPOS_MARCA = 'nome, slogan, chamada, chamada_destaque, logo_url, cor_destaque, razao_social, cnpj';
interface Marca {
  nome: string;
  slogan: string;
  chamada: string;
  chamada_destaque: string;
  logo_url: string;
  cor_destaque: string;
  razao_social: string;
  cnpj: string;
}

export async function salvarConfig(dados: ConfigDados): Promise<Resultado> {
  const { supabase, user } = await requireAdmin();
  const podeMarca = podeEditarMarca(user);

  const { data: lido, error: erroLer } = await supabase
    .from('loja_config')
    .select(CAMPOS_MARCA)
    .eq('id', 1)
    .maybeSingle();
  const antigo = lido as Marca | null;
  if (erroLer || !antigo) {
    return {
      ok: false,
      erro: 'A tabela de configurações não existe no banco. Rode o supabase/schema.sql no Supabase e tente de novo.',
    };
  }

  // Sem permissão: o que veio do navegador para a marca é IGNORADO e
  // valem os valores que já estão no banco (mesmo que alguém mexa na página).
  const entrada: ConfigDados = podeMarca
    ? dados
    : {
        ...dados,
        nome: antigo.nome,
        slogan: antigo.slogan,
        chamada: antigo.chamada,
        chamadaDestaque: antigo.chamada_destaque,
        logoUrl: '', // conferida abaixo: fica a do banco
        corDestaque: antigo.cor_destaque,
        razaoSocial: antigo.razao_social,
        cnpj: antigo.cnpj,
      };

  const r = ConfigSchema.safeParse(entrada);
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? 'Dados inválidos.' };
  const d = r.data;
  if (!podeMarca) d.logoUrl = antigo.logo_url;

  const { error } = await supabase
    .from('loja_config')
    .update({
      nome: d.nome,
      slogan: d.slogan,
      chamada: d.chamada,
      chamada_destaque: d.chamadaDestaque,
      cidade: d.cidade,
      whatsapp: d.whatsapp,
      instagram: d.instagram,
      email: d.email,
      endereco: d.endereco,
      maps: d.maps,
      horario: d.horario,
      pagamento: d.pagamento,
      mensagem: d.mensagem,
      razao_social: d.razaoSocial,
      cnpj: d.cnpj,
      logo_url: d.logoUrl,
      cor_destaque: d.corDestaque.toLowerCase(),
      frete_regiao: d.freteRegiao,
      frete_regiao_cep_inicio: d.freteRegiaoCepInicio,
      frete_regiao_cep_fim: d.freteRegiaoCepFim,
      frete_estado: d.freteEstado,
      frete_estado_cep_inicio: d.freteEstadoCepInicio,
      frete_estado_cep_fim: d.freteEstadoCepFim,
      frete_outros: d.freteOutros,
      frete_gratis_acima: d.freteGratisAcima,
    })
    .eq('id', 1);
  if (error) {
    if (error.message.startsWith('MARCA:')) {
      return {
        ok: false,
        erro: 'Sem permissão para alterar a marca. Se o suporte acabou de liberar, saia e entre de novo no painel.',
      };
    }
    return { ok: false, erro: `Não foi possível salvar: ${error.message}` };
  }

  // Logo trocada: apaga a antiga do Storage
  const logoAntiga = antigo.logo_url;
  if (podeMarca && logoAntiga && logoAntiga !== d.logoUrl && logoAntiga.startsWith(pastaLogo())) {
    await apagarFotos(supabase, [logoAntiga]);
  }

  atualizarLoja();
  return { ok: true, mensagem: 'Configurações salvas. A loja já mostra as mudanças.' };
}
