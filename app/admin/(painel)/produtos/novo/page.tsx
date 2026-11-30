import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import ProdutoForm from '@/components/admin/ProdutoForm';

export default async function NovoProdutoPage() {
  const { supabase } = await requireAdmin();
  const { data: categorias } = await supabase.from('categories').select('id, name').order('position').order('name');

  return (
    <div className="max-w-4xl">
      <Link href="/admin/produtos" className="text-sm text-suave hover:text-ouro">
        ← Produtos
      </Link>
      <h1 className="mb-6 mt-2 font-display text-3xl text-ouro">Novo produto</h1>
      <ProdutoForm categorias={categorias ?? []} />
    </div>
  );
}
