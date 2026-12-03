'use client';

import { useActionState } from 'react';
import { estilo } from '@/lib/admin-estilo';
import { BotaoSalvar } from '@/components/admin/ui';
import { trocarSenha, type EstadoSenha } from './senha-actions';

export default function FormSenha({ modo }: { modo: 'obrigatoria' | 'conta' }) {
  const [estado, enviar] = useActionState<EstadoSenha, FormData>(trocarSenha, {});
  return (
    <form action={enviar} className="space-y-4">
      <input type="hidden" name="modo" value={modo} />
      {modo === 'conta' && (
        <label className="block">
          <span className={estilo.label}>Senha atual</span>
          <input name="atual" type="password" required autoComplete="current-password" className={estilo.input} />
        </label>
      )}
      <label className="block">
        <span className={estilo.label}>Nova senha</span>
        <input name="nova" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={estilo.input} />
        <span className="mt-1 block text-xs text-suave">Mínimo de 10 caracteres, com maiúsculas, minúsculas e números.</span>
      </label>
      <label className="block">
        <span className={estilo.label}>Repita a nova senha</span>
        <input name="confirmacao" type="password" required autoComplete="new-password" className={estilo.input} />
      </label>
      {estado.erro && (
        <p role="alert" className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-200">
          {estado.erro}
        </p>
      )}
      {estado.ok && (
        <p role="status" className="rounded-lg border border-emerald-900/60 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200">
          {estado.ok}
        </p>
      )}
      <BotaoSalvar>{modo === 'conta' ? 'Trocar senha' : 'Salvar nova senha e entrar'}</BotaoSalvar>
    </form>
  );
}
