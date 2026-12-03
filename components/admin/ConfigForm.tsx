'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import { estilo } from '@/lib/admin-estilo';
import { enviarFoto } from '@/lib/imagem';
import { logoDa, type Loja } from '@/lib/loja';
import { Aviso } from '@/components/admin/ui';
import { salvarConfig, type ConfigDados } from '@/app/admin/(painel)/configuracoes/actions';

type Campos = Omit<ConfigDados, 'freteRegiao' | 'freteEstado' | 'freteOutros' | 'freteGratisAcima'> & {
  freteRegiao: string;
  freteEstado: string;
  freteOutros: string;
  freteGratisAcima: string;
};

const cepVisivel = (v: string) => (v.length === 8 ? `${v.slice(0, 5)}-${v.slice(5)}` : v);

function deLoja(l: Loja): Campos {
  return {
    nome: l.nome,
    slogan: l.slogan,
    chamada: l.chamada,
    chamadaDestaque: l.chamadaDestaque,
    cidade: l.cidade,
    whatsapp: l.whatsapp,
    instagram: l.instagram,
    email: l.email,
    endereco: l.endereco,
    maps: l.maps,
    horario: l.horario,
    pagamento: l.pagamento,
    mensagem: l.mensagem,
    razaoSocial: l.razaoSocial,
    cnpj: l.cnpj,
    logoUrl: l.logoUrl,
    corDestaque: l.corDestaque,
    freteRegiao: String(l.frete.regiao),
    freteRegiaoCepInicio: cepVisivel(l.frete.regiaoCepInicio),
    freteRegiaoCepFim: cepVisivel(l.frete.regiaoCepFim),
    freteEstado: String(l.frete.estado),
    freteEstadoCepInicio: cepVisivel(l.frete.estadoCepInicio),
    freteEstadoCepFim: cepVisivel(l.frete.estadoCepFim),
    freteOutros: String(l.frete.outros),
    freteGratisAcima: String(l.frete.gratisAcima),
  };
}

export default function ConfigForm({ inicial, podeMarca }: { inicial: Loja; podeMarca: boolean }) {
  const [c, setC] = useState<Campos>(() => deLoja(inicial));
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();

  const muda = (campo: keyof Campos) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setC((atual) => ({ ...atual, [campo]: e.target.value }));

  async function trocarLogo(arquivo?: File) {
    if (!arquivo) return;
    setAviso(null);
    setEnviando(true);
    try {
      const url = await enviarFoto(arquivo, 'marca', 800);
      setC((atual) => ({ ...atual, logoUrl: url }));
    } catch (e) {
      setAviso({ tipo: 'erro', texto: e instanceof Error ? e.message : 'Erro ao enviar a logo.' });
    } finally {
      setEnviando(false);
    }
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    const dados: ConfigDados = {
      ...c,
      // aceita vírgula como separador de centavos (15,90)
      freteRegiao: c.freteRegiao.replace(',', '.') || '0',
      freteEstado: c.freteEstado.replace(',', '.') || '0',
      freteOutros: c.freteOutros.replace(',', '.') || '0',
      freteGratisAcima: c.freteGratisAcima.replace(',', '.') || '0',
    };
    iniciar(async () => {
      const r = await salvarConfig(dados);
      setAviso(r.ok ? { tipo: 'ok', texto: r.mensagem ?? 'Salvo.' } : { tipo: 'erro', texto: r.erro });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const campo = (
    nome: keyof Campos,
    rotulo: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> & { dica?: string; marca?: boolean } = {},
  ) => {
    const { dica, marca, ...props } = extra;
    const travado = marca && !podeMarca;
    return (
      <label className="block">
        <span className={estilo.label}>{rotulo}</span>
        <input
          value={c[nome] as string}
          onChange={muda(nome)}
          readOnly={travado}
          className={`${estilo.input} ${travado ? 'cursor-not-allowed opacity-60' : ''}`}
          {...props}
        />
        {dica && <span className="mt-1 block text-xs text-suave">{dica}</span>}
      </label>
    );
  };

  return (
    <form onSubmit={salvar} className="mt-6 space-y-6">
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

      <section className={`${estilo.card} space-y-4`}>
        <h2 className="font-display text-lg text-texto">Marca</h2>
        {!podeMarca && <Travado />}
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-borda bg-fundo p-2">
            <Image
              src={logoDa({ logoUrl: c.logoUrl })}
              alt="Logo da loja"
              width={96}
              height={96}
              className="h-24 w-24 object-contain"
            />
          </div>
          {podeMarca && (
            <div className="space-y-2">
              <label className={`${estilo.botaoSecundario} cursor-pointer`}>
                {enviando ? 'Enviando...' : 'Enviar logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => trocarLogo(e.target.files?.[0])}
                />
              </label>
              <p className="text-xs text-suave">PNG com fundo transparente fica melhor. Quadrada, até 5 MB.</p>
            </div>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {campo('nome', 'Nome da loja *', { required: true, maxLength: 60, marca: true })}
          {campo('slogan', 'Slogan', {
            maxLength: 120,
            placeholder: 'Moda masculina · Relógios · Perfumes',
            marca: true,
          })}
          {campo('chamada', 'Título da página inicial', {
            maxLength: 80,
            placeholder: 'Estilo masculino com',
            dica: 'Aparece quando não há banners cadastrados. Vazio = nome da loja.',
            marca: true,
          })}
          {campo('chamadaDestaque', 'Final do título (em destaque)', {
            maxLength: 60,
            placeholder: 'padrão importado',
            marca: true,
          })}
          <label className="block">
            <span className={estilo.label}>Cor de destaque</span>
            <div className="flex gap-2">
              <input
                type="color"
                value={c.corDestaque || '#d4af5a'}
                onChange={muda('corDestaque')}
                disabled={!podeMarca}
                className="h-11 w-14 cursor-pointer rounded-lg border border-borda bg-fundo"
                aria-label="Escolher cor"
              />
              <input
                value={c.corDestaque}
                onChange={muda('corDestaque')}
                readOnly={!podeMarca}
                placeholder="#d4af5a (dourado)"
                maxLength={7}
                className={estilo.input}
              />
            </div>
            <span className="mt-1 block text-xs text-suave">Vazio = dourado padrão.</span>
          </label>
        </div>
      </section>

      <section className={`${estilo.card} space-y-4`}>
        <h2 className="font-display text-lg text-texto">Contato e endereço</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {campo('whatsapp', 'WhatsApp com DDD', { inputMode: 'tel', placeholder: '(19) 99999-9999' })}
          {campo('instagram', 'Instagram', { placeholder: 'usuario (sem @)', maxLength: 60 })}
          {campo('email', 'E-mail de atendimento', { type: 'email', maxLength: 160 })}
          {campo('cidade', 'Cidade', { placeholder: 'Campinas - SP', maxLength: 60 })}
          <div className="md:col-span-2">{campo('endereco', 'Endereço da loja física', { maxLength: 200 })}</div>
          {campo('horario', 'Horário de atendimento', { maxLength: 120, placeholder: 'Seg a Sex 9h–19h · Sáb 9h–14h' })}
          {campo('pagamento', 'Formas de pagamento na loja', { maxLength: 160 })}
          <div className="md:col-span-2">
            {campo('maps', 'Link do Google Maps (opcional)', {
              type: 'url',
              maxLength: 500,
              dica: 'Vazio = o site busca o endereço no mapa sozinho.',
            })}
          </div>
          <label className="block md:col-span-2">
            <span className={estilo.label}>Mensagem padrão do WhatsApp</span>
            <textarea
              value={c.mensagem}
              onChange={muda('mensagem')}
              maxLength={300}
              rows={2}
              className={estilo.input}
            />
          </label>
        </div>
      </section>

      <section className={`${estilo.card} space-y-4`}>
        <h2 className="font-display text-lg text-texto">Dados da empresa</h2>
        {!podeMarca && <Travado />}
        <p className="text-xs text-suave">Exigidos por lei em loja online (aparecem no rodapé e nas políticas).</p>
        <div className="grid gap-4 md:grid-cols-2">
          {campo('razaoSocial', 'Razão social', { maxLength: 160, marca: true })}
          {campo('cnpj', 'CNPJ', { maxLength: 20, placeholder: '00.000.000/0001-00', marca: true })}
        </div>
      </section>

      <section className={`${estilo.card} space-y-4`}>
        <h2 className="font-display text-lg text-texto">Frete</h2>
        <p className="text-xs text-suave">
          Valores em reais. O CEP do cliente é conferido nesta ordem: região, estado, resto do Brasil. Retirada na loja
          é sempre grátis.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {campo('freteRegiao', 'Região da loja (R$)', { inputMode: 'decimal' })}
          {campo('freteRegiaoCepInicio', 'CEP inicial da região', { placeholder: '13000-000', maxLength: 9 })}
          {campo('freteRegiaoCepFim', 'CEP final da região', { placeholder: '13149-999', maxLength: 9 })}
          {campo('freteEstado', 'Resto do estado (R$)', { inputMode: 'decimal' })}
          {campo('freteEstadoCepInicio', 'CEP inicial do estado', { placeholder: '01000-000', maxLength: 9 })}
          {campo('freteEstadoCepFim', 'CEP final do estado', { placeholder: '19999-999', maxLength: 9 })}
          {campo('freteOutros', 'Outros estados (R$)', { inputMode: 'decimal' })}
          {campo('freteGratisAcima', 'Frete grátis acima de (R$)', {
            inputMode: 'decimal',
            dica: '0 = sem frete grátis.',
          })}
        </div>
      </section>

      <div className="flex justify-end">
        <button type="submit" disabled={salvando || enviando} className={estilo.botao}>
          {salvando ? 'Salvando...' : 'Salvar configurações'}
        </button>
      </div>
    </form>
  );
}

function Travado() {
  return (
    <p className="rounded-lg border border-borda bg-fundo px-3 py-2 text-xs text-suave">
      🔒 Esta parte é cuidada pelo suporte do site, para manter a identidade da loja e os dados legais corretos. Para
      alterar, fale com o suporte.
    </p>
  );
}
