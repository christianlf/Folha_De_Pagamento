'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { estilo } from '@/lib/admin-estilo';
import { enviarFoto } from '@/lib/imagem';
import { Aviso } from '@/components/admin/ui';
import { salvarProduto, type ProdutoDados } from '@/app/admin/(painel)/produtos/actions';

type Variacao = { id?: string; tamanho: string; cor: string; corHex: string; estoque: string };

export interface ProdutoInicial {
  id: string;
  nome: string;
  descricao: string;
  categoriaId: string | null;
  preco: number;
  precoPromocional: number | null;
  promoAte: string | null;
  destaque: boolean;
  novo: boolean;
  ativo: boolean;
  vendasPausadas: boolean;
  prioridade: number;
  fotos: { url: string; alt?: string }[];
  variacoes: { id: string; tamanho: string; cor: string; corHex: string | null; estoque: number }[];
}

const PRESETS: { label: string; tamanhos: string[] }[] = [
  { label: 'P · M · G · GG', tamanhos: ['P', 'M', 'G', 'GG'] },
  { label: '38 a 46', tamanhos: ['38', '40', '42', '44', '46'] },
  { label: 'Tamanho único', tamanhos: ['Único'] },
];

// aceita "189,90" ou "189.90"
const numero = (s: string) => {
  const t = s.trim().replace(/[R$\s]/g, '');
  // com vírgula: "1.299,90" → 1299.90 ; sem vírgula: "189.90" → 189.90
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return t === '' || Number.isNaN(n) ? null : n;
};
const paraTexto = (n: number | null | undefined) => (n == null ? '' : n.toFixed(2).replace('.', ','));

export default function ProdutoForm({
  categorias,
  inicial,
}: {
  categorias: { id: string; name: string }[];
  inicial?: ProdutoInicial;
}) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [categoriaId, setCategoriaId] = useState(inicial?.categoriaId ?? categorias[0]?.id ?? '');
  const [preco, setPreco] = useState(paraTexto(inicial?.preco));
  const [emPromo, setEmPromo] = useState(inicial?.precoPromocional != null);
  const [precoPromo, setPrecoPromo] = useState(paraTexto(inicial?.precoPromocional));
  const [promoAte, setPromoAte] = useState(inicial?.promoAte ?? '');
  const [destaque, setDestaque] = useState(inicial?.destaque ?? false);
  const [novo, setNovo] = useState(inicial?.novo ?? true);
  const [ativo, setAtivo] = useState(inicial?.ativo ?? true);
  const [vendasPausadas, setVendasPausadas] = useState(inicial?.vendasPausadas ?? false);
  const [prioridade, setPrioridade] = useState(String(inicial?.prioridade ?? 0));
  const [fotos, setFotos] = useState(inicial?.fotos ?? []);
  const [variacoes, setVariacoes] = useState<Variacao[]>(
    inicial?.variacoes.map((v) => ({ ...v, corHex: v.corHex ?? '', estoque: String(v.estoque) })) ?? [
      { tamanho: 'Único', cor: 'Padrão', corHex: '', estoque: '1' },
    ],
  );
  const [enviando, setEnviando] = useState(0);
  const [erro, setErro] = useState('');
  const [salvando, iniciar] = useTransition();

  const nPreco = numero(preco);
  const nPromo = numero(precoPromo);
  const desconto = emPromo && nPreco && nPromo && nPromo < nPreco ? Math.round((1 - nPromo / nPreco) * 100) : 0;

  async function adicionarFotos(lista: FileList | null) {
    if (!lista?.length) return;
    setErro('');
    const arquivos = Array.from(lista).slice(0, 10 - fotos.length);
    setEnviando((n) => n + arquivos.length);
    for (const arquivo of arquivos) {
      try {
        const url = await enviarFoto(arquivo, 'produtos');
        setFotos((f) => [...f, { url }]);
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Erro ao enviar a foto.');
      } finally {
        setEnviando((n) => n - 1);
      }
    }
  }

  const moverFoto = (i: number, dir: -1 | 1) =>
    setFotos((f) => {
      const j = i + dir;
      if (j < 0 || j >= f.length) return f;
      const c = [...f];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  const mudarVariacao = (i: number, campo: keyof Variacao, valor: string) =>
    setVariacoes((v) => v.map((x, k) => (k === i ? { ...x, [campo]: valor } : x)));

  const aplicarPreset = (tamanhos: string[]) => {
    const cor = variacoes[0]?.cor || 'Padrão';
    const corHex = variacoes[0]?.corHex || '';
    setVariacoes(tamanhos.map((t) => ({ tamanho: t, cor, corHex, estoque: '0' })));
  };

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    if (nPreco === null) return setErro('Digite o preço.');
    if (emPromo && nPromo === null) return setErro('Digite o preço promocional ou desligue a promoção.');
    if (enviando > 0) return setErro('Aguarde as fotos terminarem de enviar.');

    const dados: ProdutoDados = {
      id: inicial?.id,
      nome,
      descricao,
      categoriaId: categoriaId || null,
      preco: nPreco,
      precoPromocional: emPromo ? nPromo : null,
      promoAte: emPromo && promoAte ? promoAte : null,
      destaque,
      novo,
      ativo,
      vendasPausadas,
      prioridade: Math.max(0, Math.round(Number(prioridade) || 0)),
      fotos,
      variacoes: variacoes.map((v) => ({
        id: v.id,
        tamanho: v.tamanho.trim() || 'Único',
        cor: v.cor.trim() || 'Padrão',
        corHex: v.corHex || null,
        estoque: Math.max(0, Math.round(Number(v.estoque) || 0)),
      })),
    };

    iniciar(async () => {
      const r = await salvarProduto(dados); // se der certo, volta para a lista
      if (r && !r.ok) setErro(r.erro);
    });
  }

  const check = 'h-4 w-4 accent-[#d4af5a]';

  return (
    <form onSubmit={salvar} className="space-y-6">
      {erro && <Aviso tipo="erro">{erro}</Aviso>}

      {/* Informações */}
      <section className={estilo.card}>
        <h2 className="mb-4 font-display text-lg text-texto">Informações</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="md:col-span-2">
            <span className={estilo.label}>Nome do produto *</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              className={estilo.input}
              placeholder="Ex.: Conjunto Linho Bege"
            />
          </label>
          <label className="md:col-span-2">
            <span className={estilo.label}>Descrição</span>
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={4}
              className={estilo.input}
              placeholder="Tecido, caimento, cuidados, o que vem na caixa..."
            />
          </label>
          <label>
            <span className={estilo.label}>Categoria</span>
            <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className={estilo.input}>
              <option value="">Sem categoria</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Link href="/admin/categorias" className="mt-1 inline-block text-xs text-ouro hover:underline">
              Criar ou editar categorias
            </Link>
          </label>
        </div>
      </section>

      {/* Preço e promoção */}
      <section className={estilo.card}>
        <h2 className="mb-4 font-display text-lg text-texto">Preço e promoção</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label>
            <span className={estilo.label}>Preço normal (R$) *</span>
            <input
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              inputMode="decimal"
              required
              placeholder="189,90"
              className={estilo.input}
            />
          </label>
        </div>

        <label className="mt-5 flex items-center gap-2 text-sm text-texto">
          <input type="checkbox" checked={emPromo} onChange={(e) => setEmPromo(e.target.checked)} className={check} />
          Colocar em promoção
        </label>

        {emPromo && (
          <div className="mt-4 grid gap-4 rounded-xl border border-ouro/30 bg-ouro/5 p-4 md:grid-cols-3">
            <label>
              <span className={estilo.label}>Preço promocional (R$)</span>
              <input
                value={precoPromo}
                onChange={(e) => setPrecoPromo(e.target.value)}
                inputMode="decimal"
                placeholder="149,90"
                className={estilo.input}
              />
            </label>
            <label>
              <span className={estilo.label}>Promoção até (opcional)</span>
              <input
                type="date"
                value={promoAte}
                onChange={(e) => setPromoAte(e.target.value)}
                className={estilo.input}
              />
            </label>
            <div className="flex items-end pb-2 text-sm text-suave">
              {desconto > 0 ? (
                <span>
                  Aparece na loja com o selo <b className="text-ouro">-{desconto}%</b>
                  {promoAte ? ' e volta ao preço normal sozinho depois da data.' : '.'}
                </span>
              ) : (
                <span>O preço promocional precisa ser menor que o normal.</span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Fotos */}
      <section className={estilo.card}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg text-texto">Fotos</h2>
          <span className="text-xs text-suave">{fotos.length}/10 · a primeira é a capa</span>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {fotos.map((f, i) => (
            <div
              key={f.url}
              className="group relative aspect-[4/5] overflow-hidden rounded-lg border border-borda bg-elevado"
            >
              <Image src={f.url} alt="" fill sizes="160px" className="object-cover" />
              {i === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded bg-ouro px-1.5 py-0.5 text-[10px] font-semibold text-fundo">
                  Capa
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-fundo/80 p-1">
                <button
                  type="button"
                  onClick={() => moverFoto(i, -1)}
                  className="px-2 text-texto disabled:opacity-30"
                  disabled={i === 0}
                  aria-label="Mover para a esquerda"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => setFotos((x) => x.filter((_, k) => k !== i))}
                  className="px-2 text-xs text-red-300"
                  aria-label="Remover foto"
                >
                  remover
                </button>
                <button
                  type="button"
                  onClick={() => moverFoto(i, 1)}
                  className="px-2 text-texto disabled:opacity-30"
                  disabled={i === fotos.length - 1}
                  aria-label="Mover para a direita"
                >
                  →
                </button>
              </div>
            </div>
          ))}
          {Array.from({ length: enviando }).map((_, i) => (
            <div
              key={`env-${i}`}
              className="flex aspect-[4/5] animate-pulse items-center justify-center rounded-lg border border-borda bg-elevado text-xs text-suave"
            >
              Enviando...
            </div>
          ))}
          {fotos.length + enviando < 10 && (
            <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-borda text-center text-sm text-suave hover:border-ouro hover:text-ouro">
              <span className="text-2xl">+</span>
              Adicionar fotos
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  adicionarFotos(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          )}
        </div>
        <p className="mt-3 text-xs text-suave">
          As fotos são diminuídas automaticamente antes de enviar. Dica: fotos verticais, com fundo neutro, ficam
          melhores na loja.
        </p>
      </section>

      {/* Tamanhos e estoque */}
      <section className={estilo.card}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg text-texto">Tamanhos, cores e estoque</h2>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => aplicarPreset(p.tamanhos)}
                className="rounded-full border border-borda px-3 py-1 text-xs text-suave hover:border-ouro hover:text-ouro"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_1fr_80px_100px_40px] gap-2 text-xs text-suave sm:grid">
            <span>Tamanho</span>
            <span>Cor</span>
            <span>Cor (amostra)</span>
            <span>Estoque</span>
            <span />
          </div>
          {variacoes.map((v, i) => (
            <div key={v.id ?? `nova-${i}`} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_80px_100px_40px]">
              <input
                value={v.tamanho}
                onChange={(e) => mudarVariacao(i, 'tamanho', e.target.value)}
                placeholder="M"
                aria-label="Tamanho"
                className={estilo.input}
              />
              <input
                value={v.cor}
                onChange={(e) => mudarVariacao(i, 'cor', e.target.value)}
                placeholder="Preto"
                aria-label="Cor"
                className={estilo.input}
              />
              <input
                type="color"
                value={v.corHex || '#000000'}
                onChange={(e) => mudarVariacao(i, 'corHex', e.target.value)}
                aria-label="Amostra da cor"
                className="h-11 w-full cursor-pointer rounded-lg border border-borda bg-fundo p-1"
              />
              <input
                type="number"
                min={0}
                value={v.estoque}
                onChange={(e) => mudarVariacao(i, 'estoque', e.target.value)}
                aria-label="Estoque"
                className={estilo.input}
              />
              <button
                type="button"
                onClick={() => setVariacoes((x) => (x.length > 1 ? x.filter((_, k) => k !== i) : x))}
                className="h-11 rounded-lg text-suave hover:text-red-400"
                aria-label="Remover linha"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setVariacoes((x) => [
              ...x,
              {
                tamanho: '',
                cor: x[x.length - 1]?.cor ?? 'Padrão',
                corHex: x[x.length - 1]?.corHex ?? '',
                estoque: '0',
              },
            ])
          }
          className="mt-3 text-sm text-ouro hover:underline"
        >
          + Adicionar tamanho/cor
        </button>
        <p className="mt-2 text-xs text-suave">
          Quando o estoque chega a 0, o tamanho aparece riscado na loja. Com 3 ou menos, aparece &quot;Últimas
          unidades&quot;.
        </p>
      </section>

      {/* Exibição */}
      <section className={estilo.card}>
        <h2 className="mb-4 font-display text-lg text-texto">Como aparece na loja</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className={`${check} mt-0.5`}
            />
            <span>
              <span className="text-texto">Visível na loja</span>
              <span className="block text-suave">Desmarque para esconder sem apagar (ex.: fora de estação).</span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={vendasPausadas}
              onChange={(e) => setVendasPausadas(e.target.checked)}
              className={`${check} mt-0.5`}
            />
            <span>
              <span className="text-texto">Pausar vendas</span>
              <span className="block text-suave">
                Continua na loja, mas aparece &quot;Indisponível&quot; e não dá para comprar. Banners deste produto saem
                do ar. (Estoque zerado já bloqueia sozinho.)
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={destaque}
              onChange={(e) => setDestaque(e.target.checked)}
              className={`${check} mt-0.5`}
            />
            <span>
              <span className="text-texto">Destaque na página inicial</span>
              <span className="block text-suave">Entra na vitrine &quot;Destaques&quot; logo no começo do site.</span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={novo}
              onChange={(e) => setNovo(e.target.checked)}
              className={`${check} mt-0.5`}
            />
            <span>
              <span className="text-texto">Selo &quot;Novo&quot;</span>
              <span className="block text-suave">Mostra a etiqueta Novo na foto. Tire depois de umas semanas.</span>
            </span>
          </label>
          <label className="text-sm">
            <span className="text-texto">Prioridade</span>
            <input
              type="number"
              min={0}
              max={1000}
              value={prioridade}
              onChange={(e) => setPrioridade(e.target.value)}
              className={`${estilo.input} mt-1 max-w-32`}
            />
            <span className="mt-1 block text-suave">
              Maior número aparece primeiro. 0 = normal. Ex.: 10 para o lançamento da semana.
            </span>
          </label>
        </div>
      </section>

      <div className="sticky bottom-0 -mx-5 flex items-center justify-end gap-3 border-t border-borda bg-fundo/90 px-5 py-4 backdrop-blur md:-mx-10 md:px-10">
        <Link href="/admin/produtos" className={estilo.botaoSecundario}>
          Cancelar
        </Link>
        <button type="submit" disabled={salvando || enviando > 0} className={estilo.botao}>
          {salvando ? 'Salvando...' : enviando > 0 ? 'Enviando fotos...' : 'Salvar produto'}
        </button>
      </div>
    </form>
  );
}
