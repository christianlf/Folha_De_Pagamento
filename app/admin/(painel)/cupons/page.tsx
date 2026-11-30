import { requireAdmin } from '@/lib/admin';
import { estilo } from '@/lib/admin-estilo';
import { Aviso, BotaoExcluir, BotaoSalvar } from '@/components/admin/ui';
import { formatPrice, agoraMs } from '@/lib/utils';
import { alternarCupom, criarCupom, excluirCupom } from './actions';

interface CupomLinha {
  id: string;
  code: string;
  tipo: 'percentual' | 'valor';
  valor: number;
  minimo: number | null;
  validade: string | null;
  limite_usos: number | null;
  usos: number;
  active: boolean;
}

export default async function CuponsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { supabase } = await requireAdmin();
  const { ok, erro } = await searchParams;
  const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
  const cupons = (data ?? []) as CupomLinha[];
  const agora = agoraMs();

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl text-ouro">Cupons</h1>
      <p className="mt-1 text-sm text-suave">
        O cliente digita o código no checkout. Use um código por campanha ou influenciador para saber de onde veio
        cada venda.
      </p>

      <div className="mt-5 space-y-2">
        {ok && <Aviso tipo="ok">{ok}</Aviso>}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </div>

      <form action={criarCupom} className={`${estilo.card} mt-6 grid gap-4 sm:grid-cols-3`}>
        <label>
          <span className={estilo.label}>Código</span>
          <input name="code" required placeholder="BEMVINDO10" className={`${estilo.input} uppercase`} />
        </label>
        <label>
          <span className={estilo.label}>Tipo</span>
          <select name="tipo" className={estilo.input} defaultValue="percentual">
            <option value="percentual">% de desconto</option>
            <option value="valor">R$ de desconto</option>
          </select>
        </label>
        <label>
          <span className={estilo.label}>Desconto</span>
          <input name="valor" type="number" step="0.01" min="0.01" required placeholder="10" className={estilo.input} />
        </label>
        <label>
          <span className={estilo.label}>Compra mínima (R$, opcional)</span>
          <input name="minimo" type="number" step="0.01" min="0" className={estilo.input} />
        </label>
        <label>
          <span className={estilo.label}>Limite de usos (opcional)</span>
          <input name="limite_usos" type="number" min="1" className={estilo.input} />
        </label>
        <label>
          <span className={estilo.label}>Válido até (opcional)</span>
          <input name="validade" type="date" className={estilo.input} />
        </label>
        <div className="sm:col-span-3">
          <BotaoSalvar>Criar cupom</BotaoSalvar>
        </div>
      </form>

      <div className="mt-6 space-y-3">
        {cupons.length === 0 && <p className="text-suave">Nenhum cupom ainda.</p>}
        {cupons.map((c) => {
          const vencido = c.validade && new Date(c.validade).getTime() < agora;
          const esgotado = c.limite_usos != null && c.usos >= c.limite_usos;
          return (
            <div key={c.id} className={`${estilo.card} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <p className="font-mono text-lg text-texto">{c.code}</p>
                <p className="text-sm text-suave">
                  {c.tipo === 'percentual' ? `${Number(c.valor)}% de desconto` : `${formatPrice(Number(c.valor))} de desconto`}
                  {c.minimo ? ` · mínimo ${formatPrice(Number(c.minimo))}` : ''}
                  {` · usado ${c.usos}${c.limite_usos ? `/${c.limite_usos}` : ''} vez(es)`}
                  {c.validade
                    ? ` · até ${new Date(c.validade).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
                    : ''}
                </p>
                <p className="mt-1 text-xs">
                  {!c.active ? (
                    <span className="text-suave">Desativado</span>
                  ) : vencido ? (
                    <span className="text-red-300">Vencido</span>
                  ) : esgotado ? (
                    <span className="text-red-300">Limite atingido</span>
                  ) : (
                    <span className="text-emerald-300">Ativo</span>
                  )}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={alternarCupom}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="ativo" value={c.active ? '1' : '0'} />
                  <BotaoSalvar className={estilo.botaoSecundario}>{c.active ? 'Desativar' : 'Ativar'}</BotaoSalvar>
                </form>
                <form action={excluirCupom}>
                  <input type="hidden" name="id" value={c.id} />
                  <BotaoExcluir mensagem={`Excluir o cupom ${c.code}?`} />
                </form>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
