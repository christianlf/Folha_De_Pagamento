'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import { estilo } from '@/lib/admin-estilo';
import { enviarFoto } from '@/lib/imagem';
import { Aviso } from '@/components/admin/ui';
import { salvarBanner, type BannerDados } from '@/app/admin/(painel)/banners/actions';
import { formatPrice } from '@/lib/utils';

export interface ProdutoParaBanner {
  nome: string;
  slug: string;
  preco: number; // o que o cliente paga
  precoDe: number | null; // preço normal, quando em promoção
  capa: string | null;
}

export interface BannerInicial {
  id: string;
  titulo: string;
  subtitulo: string | null;
  imagem: string;
  textoBotao: string | null;
  link: string | null;
  ordem: number;
  ativo: boolean;
  inicio: string | null;
  fim: string | null;
}

export default function BannerForm({
  inicial,
  destinos,
  produtos = [],
  aoCancelar,
}: {
  inicial?: BannerInicial;
  destinos: { label: string; link: string }[];
  produtos?: ProdutoParaBanner[];
  aoCancelar?: () => void;
}) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
  const [subtitulo, setSubtitulo] = useState(inicial?.subtitulo ?? '');
  const [imagem, setImagem] = useState(inicial?.imagem ?? '');
  const [textoBotao, setTextoBotao] = useState(inicial?.textoBotao ?? 'Ver agora');
  const [link, setLink] = useState(inicial?.link ?? '/produtos');
  const [ordem, setOrdem] = useState(String(inicial?.ordem ?? 0));
  const [ativo, setAtivo] = useState(inicial?.ativo ?? true);
  const [inicio, setInicio] = useState(inicial?.inicio ?? '');
  const [fim, setFim] = useState(inicial?.fim ?? '');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [salvando, iniciar] = useTransition();

  async function trocarImagem(arquivo?: File) {
    if (!arquivo) return;
    setErro('');
    setEnviando(true);
    try {
      setImagem(await enviarFoto(arquivo, 'banners', 2400));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao enviar a imagem.');
    } finally {
      setEnviando(false);
    }
  }

  // Preenche o banner com os dados de um produto: clicar leva direto para a compra
  function usarProduto(slug: string) {
    const p = produtos.find((x) => x.slug === slug);
    if (!p) return;
    setTitulo(p.nome);
    setSubtitulo(
      p.precoDe ? `De ${formatPrice(p.precoDe)} por ${formatPrice(p.preco)}` : `Por ${formatPrice(p.preco)}`,
    );
    if (p.capa) setImagem(p.capa);
    setTextoBotao('Comprar agora');
    setLink(`/produto/${p.slug}`);
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    if (!imagem) return setErro('Envie a imagem do banner.');
    const dados: BannerDados = {
      id: inicial?.id,
      titulo,
      subtitulo: subtitulo || null,
      imagem,
      textoBotao: textoBotao || null,
      link: link || null,
      ordem: Math.max(0, Math.round(Number(ordem) || 0)),
      ativo,
      inicio: inicio || null,
      fim: fim || null,
    };
    iniciar(async () => {
      const r = await salvarBanner(dados);
      if (r && !r.ok) setErro(r.erro);
    });
  }

  return (
    <form onSubmit={salvar} className="space-y-4">
      {erro && <Aviso tipo="erro">{erro}</Aviso>}

      {produtos.length > 0 && (
        <label className="block rounded-xl border border-ouro/30 bg-ouro/5 p-4">
          <span className={estilo.label}>Banner de produto (opcional)</span>
          <select defaultValue="" onChange={(e) => usarProduto(e.target.value)} className={estilo.input}>
            <option value="">Escolha um produto para preencher tudo automaticamente...</option>
            {produtos.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.nome} — {formatPrice(p.preco)}
              </option>
            ))}
          </select>
          <span className="mt-2 block text-xs text-suave">
            Preenche título, preço, foto e o botão &quot;Comprar agora&quot; levando à página do produto. Se o produto
            esgotar ou tiver as vendas pausadas, o banner sai do ar sozinho. Dica: troque a foto por uma horizontal para
            ficar melhor.
          </span>
        </label>
      )}

      <label className="relative block aspect-[21/9] cursor-pointer overflow-hidden rounded-xl border border-dashed border-borda bg-fundo hover:border-ouro">
        {imagem ? (
          <>
            <Image src={imagem} alt="" fill sizes="800px" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-fundo/90 via-fundo/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="font-display text-2xl text-texto">{titulo || 'Título do banner'}</p>
              {subtitulo && <p className="text-sm text-texto/80">{subtitulo}</p>}
            </div>
            <span className="absolute right-3 top-3 rounded bg-fundo/80 px-2 py-1 text-xs text-texto">
              Trocar imagem
            </span>
          </>
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-1 text-sm text-suave">
            <span className="text-2xl">+</span>
            {enviando ? 'Enviando...' : 'Enviar imagem (horizontal, de preferência 2400×1000)'}
          </span>
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => trocarImagem(e.target.files?.[0])} />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <label>
          <span className={estilo.label}>Título *</span>
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            required
            maxLength={80}
            placeholder="Novo conjunto de linho"
            className={estilo.input}
          />
        </label>
        <label>
          <span className={estilo.label}>Subtítulo</span>
          <input
            value={subtitulo}
            onChange={(e) => setSubtitulo(e.target.value)}
            maxLength={160}
            placeholder="Chegou a coleção de verão"
            className={estilo.input}
          />
        </label>
        <label>
          <span className={estilo.label}>Texto do botão</span>
          <input
            value={textoBotao}
            onChange={(e) => setTextoBotao(e.target.value)}
            maxLength={30}
            className={estilo.input}
          />
        </label>
        <label>
          <span className={estilo.label}>Para onde o botão leva</span>
          <select
            value={destinos.some((d) => d.link === link) ? link : '__outro'}
            onChange={(e) => e.target.value !== '__outro' && setLink(e.target.value)}
            className={estilo.input}
          >
            {destinos.map((d) => (
              <option key={d.link} value={d.link}>
                {d.label}
              </option>
            ))}
            <option value="__outro">Outro endereço...</option>
          </select>
          {!destinos.some((d) => d.link === link) && (
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="/produto/nome-do-produto"
              className={`${estilo.input} mt-2`}
            />
          )}
        </label>
        <label>
          <span className={estilo.label}>Começa a aparecer em (opcional)</span>
          <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={estilo.input} />
        </label>
        <label>
          <span className={estilo.label}>Sai do ar depois de (opcional)</span>
          <input type="date" value={fim} onChange={(e) => setFim(e.target.value)} className={estilo.input} />
        </label>
        <label>
          <span className={estilo.label}>Ordem no carrossel (menor primeiro)</span>
          <input
            type="number"
            min={0}
            value={ordem}
            onChange={(e) => setOrdem(e.target.value)}
            className={estilo.input}
          />
        </label>
        <label className="flex items-center gap-2 pt-6 text-sm text-texto">
          <input
            type="checkbox"
            checked={ativo}
            onChange={(e) => setAtivo(e.target.checked)}
            className="h-4 w-4 accent-[#d4af5a]"
          />
          Ativo (aparece na loja)
        </label>
      </div>

      <div className="flex justify-end gap-3">
        {aoCancelar && (
          <button type="button" onClick={aoCancelar} className={estilo.botaoSecundario}>
            Cancelar
          </button>
        )}
        <button type="submit" disabled={salvando || enviando} className={estilo.botao}>
          {salvando ? 'Salvando...' : 'Salvar banner'}
        </button>
      </div>
    </form>
  );
}
