import { requireAdmin } from '@/lib/admin';
import { agoraMs } from '@/lib/utils';
import { Aviso } from '@/components/admin/ui';
import BannerItem from '@/components/admin/BannerItem';
import NovoBanner from '@/components/admin/NovoBanner';
import type { BannerInicial, ProdutoParaBanner } from '@/components/admin/BannerForm';

interface Linha {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  button_text: string | null;
  button_link: string | null;
  position: number;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

const dia = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) : null; // AAAA-MM-DD

export default async function BannersPage({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { supabase } = await requireAdmin();
  const { ok, erro } = await searchParams;

  const [{ data }, { data: categorias }, { data: produtos }] = await Promise.all([
    supabase.from('banners').select('*').order('position').order('created_at'),
    supabase.from('categories').select('name, slug').order('position'),
    supabase
      .from('products')
      .select('name, slug, price, compare_at_price, images:product_images(url, position)')
      .eq('active', true)
      .order('priority', { ascending: false })
      .limit(100),
  ]);
  const banners = (data ?? []) as Linha[];
  const listaProdutos = (produtos ?? []) as unknown as {
    name: string;
    slug: string;
    price: number | string;
    compare_at_price: number | string | null;
    images: { url: string; position: number }[];
  }[];
  const produtosBanner: ProdutoParaBanner[] = listaProdutos.map((p) => ({
    nome: p.name,
    slug: p.slug,
    preco: Number(p.price),
    precoDe: p.compare_at_price == null ? null : Number(p.compare_at_price),
    capa: [...p.images].sort((a, b) => a.position - b.position)[0]?.url ?? null,
  }));

  // opções prontas para o botão do banner
  const destinos = [
    { label: 'Todos os produtos', link: '/produtos' },
    { label: 'Promoções', link: '/produtos?promocao=1' },
    ...(categorias ?? []).map((c: { name: string; slug: string }) => ({
      label: `Categoria: ${c.name}`,
      link: `/produtos?categoria=${c.slug}`,
    })),
    ...listaProdutos.map((p) => ({ label: `Produto: ${p.name}`, link: `/produto/${p.slug}` })),
  ];

  const agora = agoraMs();
  const situacao = (b: Linha) => {
    if (!b.active) return 'Desativado';
    if (b.starts_at && new Date(b.starts_at).getTime() > agora) return 'Agendado';
    if (b.ends_at && new Date(b.ends_at).getTime() < agora) return 'Encerrado';
    return 'No ar';
  };

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ouro">Banners do carrossel</h1>
          <p className="mt-1 max-w-xl text-sm text-suave">
            Aparecem grandes no topo da página inicial, passando sozinhos. Use para lançamentos, promoções e datas
            especiais. Dá para agendar quando entra e quando sai do ar.
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {ok && <Aviso tipo="ok">{ok}</Aviso>}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </div>

      <div className="mt-6">
        <NovoBanner destinos={destinos} produtos={produtosBanner} />
      </div>

      <div className="mt-6 space-y-3">
        {banners.length === 0 && (
          <p className="text-sm text-suave">
            Nenhum banner ainda. Sem banners, a página inicial mostra a logo da loja no topo.
          </p>
        )}
        {banners.map((b) => {
          const inicial: BannerInicial = {
            id: b.id,
            titulo: b.title,
            subtitulo: b.subtitle,
            imagem: b.image_url,
            textoBotao: b.button_text,
            link: b.button_link,
            ordem: b.position,
            ativo: b.active,
            inicio: dia(b.starts_at),
            fim: dia(b.ends_at),
          };
          return (
            <BannerItem
              key={b.id}
              banner={inicial}
              situacao={situacao(b)}
              destinos={destinos}
              produtos={produtosBanner}
            />
          );
        })}
      </div>
    </div>
  );
}
