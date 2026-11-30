'use client';

import { useFormStatus } from 'react-dom';
import { estilo } from '@/lib/admin-estilo';

// Botão de enviar que mostra "Salvando..." enquanto o formulário é processado
export function BotaoSalvar({
  children = 'Salvar',
  className = estilo.botao,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? 'Salvando...' : children}
    </button>
  );
}

// Botão de excluir que pede confirmação antes
export function BotaoExcluir({
  mensagem,
  children = 'Excluir',
  className = 'rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-950/40',
}: {
  mensagem: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(mensagem)) e.preventDefault();
      }}
    >
      {pending ? 'Excluindo...' : children}
    </button>
  );
}

export function Aviso({ tipo, children }: { tipo: 'erro' | 'ok'; children: React.ReactNode }) {
  return (
    <p
      role={tipo === 'erro' ? 'alert' : 'status'}
      className={`rounded-lg border px-3 py-2 text-sm ${
        tipo === 'erro'
          ? 'border-red-900/60 bg-red-950/40 text-red-200'
          : 'border-emerald-900/60 bg-emerald-950/40 text-emerald-200'
      }`}
    >
      {children}
    </p>
  );
}
